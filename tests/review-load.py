"""Local network checks for the hosted player. Run against wrangler dev --local.

    python tests/review-load.py http://127.0.0.1:8787 [--phone]
    python tests/review-load.py http://127.0.0.1:8787 --through-september
"""
import argparse
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright
from film_browser import silence, state, seek

parser=argparse.ArgumentParser()
parser.add_argument('url')
parser.add_argument('--phone',action='store_true')
parser.add_argument('--sustained',action='store_true',help='Play the May camera move and London flight at 1.6 Mbps in Chrome')
parser.add_argument('--through-september',action='store_true',help='Extend the Chrome network check through the hospital shot at the end of September')
args=parser.parse_args()
if args.through_september and args.phone:
    parser.error('--through-september uses Chrome network throttling and cannot run with --phone')
base=args.url.rstrip('/')+'/'
assert urlsplit(base).hostname in ('127.0.0.1','localhost','::1')

with sync_playwright() as pw:
    browser=pw.webkit.launch() if args.phone else pw.chromium.launch(channel='chrome',args=['--mute-audio'])
    ctx=browser.new_context(is_mobile=args.phone,has_touch=args.phone,
        viewport=dict(width=390,height=844) if args.phone else dict(width=1280,height=720))
    p=ctx.new_page()
    silence(p)
    errors=[]
    requests=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:requests.append(urlsplit(r.url).path))
    p.add_init_script("""{
      window.Audio=new Proxy(window.Audio,{construct(T,args){window.track=new T(...args);return track}})
      document.addEventListener('loadstart',e=>{if(e.target.id==='soundtrack')window.track=e.target},true)
      const draw=CanvasRenderingContext2D.prototype.drawImage
      window.missing=[]
      CanvasRenderingContext2D.prototype.drawImage=function(im,...args){
        if(im instanceof HTMLImageElement&&(!im.complete||!im.naturalWidth))missing.push(im.src)
        if(im instanceof HTMLImageElement&&im.src.includes('/overture/studio'))window.room=new URL(im.src).pathname
        return draw.call(this,im,...args)
      }
    }""")
    def wait(js,seconds=10):
        deadline=monotonic()+seconds
        while not p.evaluate(js):
            assert monotonic()<deadline,(js,errors)
            p.wait_for_timeout(35)

    def load(at=''):
        p.goto('about:blank')
        requests.clear()
        p.goto(base+('#t='+str(at) if at!='' else ''),wait_until='commit')
        wait("document.querySelector('#start:not(:disabled)')&&document.querySelector('body:not(.loading)')")

    if (args.sustained or args.through_september) and not args.phone:
        session=ctx.new_cdp_session(p)
        session.send('Network.enable')
        session.send('Network.emulateNetworkConditions',dict(offline=False,latency=115,
            downloadThroughput=200000,uploadThroughput=250000))
        def uninterrupted(start,end):
            p.goto('about:blank')
            p.goto(base+f'#t={start}',wait_until='commit')
            wait("document.body?.dataset.state==='paused'&&track.readyState>=1",40)
            p.evaluate("""()=>{
                window.stops=[]
                const screen=document.querySelector('#screen')
                new MutationObserver(records=>{
                  if(records.some(r=>r.attributeName==='aria-busy'))stops.push(track.currentTime)
                }).observe(screen,{attributes:true,attributeFilter:['aria-busy']})
                // A streamed audio range can stall without a pause event or
                // any missing scene art. Exclude initial buffering on seek.
                track.addEventListener('playing',()=>{
                    track.addEventListener('waiting',()=>stops.push(['audio',track.currentTime]))
                },{once:true})
                track.addEventListener('pause',()=>{if(!track.ended)stops.push(['pause',track.currentTime])})
            }""")
            p.keyboard.press('k')
            wait(f'track.currentTime>{end}',end-start+25)
            assert not p.evaluate('stops'),p.evaluate('stops')
            assert not p.evaluate('missing'),p.evaluate('missing')
            p.keyboard.press('k')

        uninterrupted(274,299)
        september=p.locator('#chapters button[data-jump="673"]').count()
        if args.through_september:
            assert september, 'The served cut must contain September'
            # Enter via August with a cold cache and let all twenty scenes
            # load as they do on a continuous play. Leave room for auto-pause.
            uninterrupted(668,872.35)
            print('PASS. All September scenes played at 1.6 Mbps without an audio or scene stall.')
        elif september:
            # Begin in the operating room. Load the airship and the river
            # for the first time while the last August caption is visible.
            uninterrupted(668,689)
            print('PASS. The London flight reached the clouds at 1.6 Mbps without stopping.')
        session.detach()
        # A second visit can reuse the exact version of the same art.
        load(290)
        wait("document.body.dataset.state==='paused'")
        transfers=p.evaluate("""()=>performance.getEntriesByType('resource')
          .filter(r=>/\\/may\\/(typing-room|empty-keys)\\.webp\\?v=/.test(r.name))
          .map(r=>r.transferSize)""")
        assert transfers==[0,0],transfers
        print('PASS. Cold 1.6 Mbps May playback, no scene pauses and both monitor images reused.')
    if not args.phone:
        # Count bytes already arriving for in-flight requests, including
        # media requests that the browser can end early after metadata.
        cdp=ctx.new_cdp_session(p)
        sizes=[]
        cdp.send('Network.enable')
        cdp.on('Network.dataReceived',lambda r:sizes.append(r['encodedDataLength']))
        cdp.send('Network.emulateNetworkConditions',dict(offline=False,latency=60,
            downloadThroughput=1_250_000,uploadThroughput=512_000))
        load()
        elapsed=p.evaluate("Math.round(performance.now())")
        print('10 Mbps, 60ms latency. Play enabled at',elapsed,'ms after',sum(sizes),'response bytes.')
        assert sum(sizes)<3_000_000,sizes[-10:]
        assert not any(url.startswith(('/january/','/february/','/march/','/april/','/may/','/june/','/july/','/august/','/september/')) for url in requests)
        cdp.detach()
    else:
        # WebKit can initialize a direct link before the stylesheet arrives.
        # The paused film should fill the phone without a tap or rotation.
        sheets=[]
        p.route('**/assets/*.css',sheets.append,times=1)
        load(383)
        assert len(sheets)==1
        sheets[0].continue_()
        wait("""()=>{
          const c=document.querySelector('#screen')
          return c.clientWidth===390 && c.clientHeight===844 &&
            c.width===390*devicePixelRatio && c.height===844*devicePixelRatio
        }""")
        state(p,'paused')
        wait("track.paused&&!track.seeking&&Math.abs(track.currentTime-383)<.05")
        print('PASS. A delayed stylesheet sized the paused train scene to the phone.')

    # The animated cover and a paused opening should use just one room.
    # On rotation, keep the previous painting until the other one arrives.
    first,second='/overture/studio.webp','/overture/studio-phone.webp'
    if args.phone:first,second=second,first
    load()
    wait(f"window.room==='{first}'&&!document.querySelector('#still.waiting')")
    assert second not in requests and not p.evaluate('window.missing')
    assert p.evaluate('track.paused && track.currentTime===0')
    load(9)
    wait(f"window.room==='{first}'")
    assert second not in requests
    rotated=[]
    p.route('**'+second+'*',rotated.append,times=1)
    size=p.viewport_size
    p.set_viewport_size(dict(width=size['height'],height=size['width']))
    expect(p.locator('#screen')).to_have_js_property('clientWidth',size['height'])
    deadline=monotonic()+8
    while not rotated and monotonic()<deadline:p.wait_for_timeout(40)
    assert rotated and p.evaluate(f"window.room==='{first}'&&!missing.length")
    rotated.pop().continue_()
    wait(f"window.room==='{second}'")
    p.set_viewport_size(size)
    wait(f"window.room==='{first}'")
    assert not p.evaluate('missing') and requests.count(first)==requests.count(second)==1
    assert p.evaluate('track.paused && Math.abs(track.currentTime-9)<.05')
    print('PASS. The cover loads one background and a paused rotation paints the other once.')

    # Hold back one plate after a real chapter click. The user can still
    # pause. Completing the download must respect that choice.
    load()
    held=[]
    p.route('**/june/panel.webp*',lambda r:held.append(r))
    p.locator('#chapters button[data-jump="374"]').click()
    expect(p.locator('#status progress')).to_be_visible()
    assert held and p.evaluate('track.paused')
    p.keyboard.press('k')
    held.pop().continue_()
    wait("!document.querySelector('#screen[aria-busy]')")
    state(p,'paused')
    # WebKit can finish painting the frame before it receives metadata.
    # The media element cannot seek until then. Check the visible position
    # immediately, then the independent decoder clock after the seek.
    assert p.evaluate('track.paused&&document.querySelector("#position").valueAsNumber===374')
    wait("track.readyState>=1&&!track.seeking")
    assert p.evaluate('track.paused&&Math.abs(track.currentTime-374)<.05')
    p.keyboard.press('k')
    wait('!track.paused&&track.currentTime>374.1')
    p.keyboard.press('k')
    assert not p.evaluate('window.missing')
    # June borrows Skunky's head, torso and tail, but not his opening set.
    assert not set(requests).intersection([first,second,'/overture/desk.webp','/overture/stock.webp'])

    # The same image must be retried even on WebKit, which can remember
    # an interrupted download after reassigning the original image URL.
    load(0)
    attempts=[]
    def fail_once(route):
        attempts.append(route.request.url)
        if len(attempts)==1:route.abort()
        else:route.continue_()
    p.route('**/march/board.webp*',fail_once)
    seek(p,163)
    expect(p.locator('#status')).to_contain_text('retry')
    p.keyboard.press('k')
    wait('!track.paused&&track.currentTime>163.2')
    p.keyboard.press('k')
    assert len(attempts)==2 and not p.evaluate('window.missing')

    # The latest jump wins, even when an earlier one completes later.
    p.route('**/overture/skyline.webp*',lambda r:held.append(r))
    seek(p,32)
    expect(p.locator('#status progress')).to_be_visible()
    seek(p,134)
    wait("!document.querySelector('#screen[aria-busy]')&&!track.seeking")
    held.pop().continue_()
    wait("performance.getEntriesByType('resource').some(e=>new URL(e.name).pathname.endsWith('skyline.webp'))")
    assert p.evaluate('track.paused&&Math.abs(track.currentTime-134)<.05')
    assert not p.evaluate('window.missing')
    load(0)
    p.evaluate("""()=>{
      const bar=document.querySelector('#position')
      bar.dispatchEvent(new PointerEvent('pointerdown'))
      for(let i=1;i<=490;i++){
        bar.value=String(i)
        bar.dispatchEvent(new Event('input'))
      }
      window.dispatchEvent(new PointerEvent('pointerup'))
    }""")
    wait("!document.querySelector('#screen[aria-busy]')&&Math.abs(track.currentTime-490)<.05")
    assert not any(url.startswith(('/april/','/february/')) for url in requests)
    assert not p.evaluate('window.missing')
    if p.locator('#chapters button[data-jump="673"]').count():
        # Start each shot without a preceding chapter to supply any art.
        # The extended film replaces August's old pair of London paintings.
        for t,expected in [(529,'/july/door-front.'),(614,'/august/skylight.'),
                           (671,'/september/balustrade.'),(836,'/september/registry.'),
                           (844,'/september/grocer.'),(871,'/september/nightwatch.')]:
            load(t)
            wait("document.body.dataset.state==='paused'&&!document.querySelector('#screen[aria-busy]')")
            assert any(path.startswith(expected) for path in requests),(t,expected,requests)
            assert not p.evaluate('window.missing')
            assert not any(path.startswith(('/august/thames.', '/august/lookout.')) for path in requests)
            if t==844:
                # The kitchen no longer borrows the observatory pose.
                assert not any(path.startswith(('/september/portrait.', '/september/coat.', '/september/paw.')) for path in requests)
            if t==871:
                assert any(path.startswith('/september/nightwatch.') for path in requests)
        print('PASS. Direct links loaded the vault, cabin, railing, archive, kitchen and night scene.')
    assert not errors,errors
    print('PASS. Cold chapter pause, retry, competing seeks and rapid scrubbing.')
    browser.close()
