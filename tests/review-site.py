"""Exercise the staged review with the same security headers as the live Worker.

Run from the project root with the Wrangler preview URL or https://2026.aatf.ai/.
The browser uses the real audio clock with speaker output suppressed.
"""
from base64 import b64decode
from hashlib import sha256
from os import environ
from pathlib import Path
from time import monotonic
from urllib.parse import urlsplit
import argparse
from playwright.sync_api import sync_playwright, expect
from film_browser import silence, state, read, seek

cli = argparse.ArgumentParser()
cli.add_argument('url')
cli.add_argument('--phone', action='store_true')
cli.add_argument('--through', action='store_true', help='Also play from the opening to the game without seeking')
args = cli.parse_args()
base=args.url.rstrip('/')+'/'
host=urlsplit(base).netloc
site=Path(environ.get('REVIEW_OUTPUT','working/overture/site'))
july=(site/'july').is_dir()
august=(site/'august/earth.webp').is_file()
september=(site/'september').is_dir()
september_checks=[
    (676,'Atlas'),(683,'Worlds 2'),(689,'$12.93 billion'),(697,'98.6%'),(706,'11 days'),
    (712,'Navier–Stokes'),(718,'90 years'),(725,'10,000'),(729,'Codex'),(735,'130 billion'),
    (741,'88 hours'),(745,'vortex'),(753,'break down'),(759,'Lean'),(766,'166-page'),
    (773,'Pocket FM'),(780,'Amodei'),(786,'26%'),(792,'paused training'),(799,'100 open'),
    (806,'725 times'),(813,'Pandoc'),(821,'enzyme'),(828,'UN'),(836,'Medicare'),
    (844,'kitchen'),(851,'audits'),(860,'$5.47'),(869,'Argon')
] if september else []
august_checks=[
    (584,'Astra'),(590,'cyclone'),(597,'Codex'),(604,'Riemann'),(610,'1080p video'),
    (615,'American Sign Language'),(623,'about 11%'),(630,'word choice'),(635,'reinforcement'),
    (642,'183 public ARC-AGI-3 levels'),(648,'1,500 meters'),(655,'Jalapeño'),(662,'700 OpenAI'),
    (668,'nerves'),(672,'the room clearly') ] if august else []
months=['January','February','March','April','May','June']+(['July'] if july else [])+(['August'] if august else [])+(['September'] if september else [])
duration=873 if september else 673 if august else (580 if july else 498)
kind='webkit' if args.phone else 'chrome'
out=Path('working/qa/hosted')/host.replace(':','-')/('review-'+kind)
out.mkdir(parents=True,exist_ok=True)
errors=[]

def wait_for(p,js,seconds=12):
    # Keep the policy active and avoid eval on the page.
    deadline=monotonic()+seconds
    while not p.evaluate(js):
        if monotonic()>deadline:
            raise AssertionError((js,errors,p.evaluate('[document.body.dataset.state,track?.currentTime]')))
        p.wait_for_timeout(60)

def take(p,name,canvas=False):
    # In WebKit the screenshot command inserts its own style tag. The
    # public CSP blocks that tag. Read native pixels and check DOM separately.
    if canvas or args.phone:
        data=p.evaluate("(document.querySelector('#playroom[open] #puzzle')?.shadowRoot?.querySelector('canvas')||document.querySelector('#screen')).toDataURL('image/jpeg',.95).split(',')[1]")
        (out/(name+'.jpg')).write_bytes(b64decode(data))
    else:
        p.screenshot(path=out/(name+'.jpg'),quality=92,caret='initial')

def ready(p):
    try:
        expect(p.locator('#start .invitation')).to_have_text('Play film',timeout=35000)
    except AssertionError:
        print('Load errors',errors,flush=True)
        raise
    expect(p.locator('#start time')).to_have_text(f'{duration//60}:{duration%60:02}')
    expect(p.locator('#chapters button')).to_have_text(months)
    assert p.evaluate("""()=>[...document.querySelectorAll('#chapters button')].every(
        b=>b.getAttribute('aria-label')==='Play from '+b.textContent)""")
    wait_for(p,f"track.readyState>0 && Math.abs(track.duration-{duration})<.05")
    if p.locator('meta[name="film-audio"]').count():
        assert p.evaluate(f'track.seekable.length>0 && track.seekable.end(0)>{duration-.1}')
        if p.evaluate('document.body.dataset.state==="poster"'):
            assert p.evaluate(r"""()=>performance.getEntriesByType('resource').every(e=>
              !/\/(january|february|march|april|may|june|july|august|september)\//.test(e.name))""")
    assert p.evaluate('track.paused && !track.muted && track.volume===1')
    assert not errors,errors

def check_headline(p,t):
    # The accessible caption can be correct even when WebKit caches an
    # invisible glyph run. Check the picture during playback, before
    # screenshots or DOM changes can cause a corrective repaint.
    coverage=p.evaluate("""()=>{
        const canvas=document.getElementById('screen')
        const w=Math.floor(canvas.width*.42),h=Math.floor(canvas.height*.24)
        const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data
        let n=0
        for(let j=0;j<pixels.length;j+=4){
            if(pixels[j]>232 && pixels[j+1]>187 && pixels[j+2]>92)n++
        }
        return n/(w*h)
    }""")
    assert coverage>.01,('missing headline',kind,t,coverage)

def check_site(p):
    paths=sorted(f for f in site.rglob('*') if f.is_file() and f.name!='_headers')
    # Hash the bytes actually served, including the seekable audio and all
    # poster sizes. Cloudflare adds a separate policy ahead of robots.txt.
    for f in paths:
        path='' if f.name=='index.html' else f.relative_to(site).as_posix()
        s,directives,digest=p.evaluate("""async path=>{
          const r=await fetch('/'+path,{cache:'no-store'})
          let bytes=await r.arrayBuffer()
          if(path==='robots.txt'){
            const own=new TextDecoder().decode(bytes).split('# END Cloudflare Managed Content').pop()
            bytes=new TextEncoder().encode(own.trimStart())
          }
          const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
          return [r.status,r.headers.get('x-robots-tag'),Array.from(hash,v=>v.toString(16).padStart(2,'0')).join('')]
        }""",path)
        # Search engines may list the page and show its cover. Nothing else.
        listed=path in ('','cover.jpg','robots.txt')
        assert s==200 and listed!=('noindex' in (directives or '')) and digest==sha256(f.read_bytes()).hexdigest(),(path,s,directives,digest)
    for f in (site/'audio').glob('*.m4a'):
        data=f.read_bytes()
        assert data==(Path('public')/months[-1].lower()/('review.m4a' if september else 'score.m4a')).read_bytes()
        endpoint=base+'audio/'+f.name
        for start,end in [(0,1),(11129,42380),(len(data)-917,len(data)-1)]:
            r=p.request.get(endpoint,headers={'Range':f'bytes={start}-{end}'})
            assert r.status==206 and r.headers['content-range']==f'bytes {start}-{end}/{len(data)}'
            assert r.body()==data[start:end+1]
        assert p.request.get(endpoint,headers={'Range':f'bytes={len(data)}-'}).status==416
    for path in ['research/','AATF-2026-Editorial-Outline.html','AATF-AI-Year-in-Review-2026.html','_headers','art/march/usage.json','art/april/usage.json','may.html','art/may/usage.json','may/score.m4a','june.html','june/score.m4a','art/june/usage.json','july.html','july/score.m4a','august.html','august/score.m4a','art/august/usage.json','september.html','september/review.m4a','art/september/usage.json','public/','working/']:
        assert p.request.get(base+path).status==404,path
    print(len(paths),'files match. Private project and staging paths absent.',flush=True)

def layout(p):
    # Test the 200% zoom layouts for 844x390, 1280x720 and 1440x900.
    sizes=[(320,568),(355,568),(356,568),(360,740),(390,844),(412,915),(430,932),(431,932),(530,690),(571,571),(768,1024),
           (399,252),(400,239),(422,195),(640,360),(720,450),(320,240),(356,284),(512,304),
           (480,320),(568,320),(710,420),(711,420),(844,390),(1000,420),(1120,1000),(1280,720),(1440,900)]
    for w,h in sizes:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(100)
        bad=p.evaluate("""()=>[...document.querySelectorAll('#poster button,#modes button')].filter(b=>{
          const r=b.getBoundingClientRect()
          return r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
             !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))||r.height<43.99||r.width<43.99
        }).map(b=>[b.id||b.innerText,b.getBoundingClientRect().toJSON()])""")
        assert not bad,(w,h,bad)
        # Measure the visible text, not the button box. Short labels such as
        # May used to have larger gaps on both sides despite equal flex gaps.
        gaps,rows=p.evaluate("""()=>{
          const text=[...document.querySelectorAll('#chapters button')].map(b=>{
            const range=document.createRange()
            range.selectNodeContents(b)
            return range.getBoundingClientRect()
          })
          return [text.slice(1).flatMap((r,i)=>Math.abs(r.top-text[i].top)<1?[r.left-text[i].right]:[]),text.map(r=>r.top)]
        }""")
        split=5 if september else 4
        narrow=w<400 or (w<480 and w/h<=28/25)
        lines=2 if (september and narrow) or (august and w<356) else 1
        assert len(gaps)==len(months)-lines and min(gaps)>15 and max(gaps)-min(gaps)<.5,(w,h,gaps)
        if lines==2:
            assert min(rows[split:])-max(rows[:split])>=43.99,(w,h,rows)
            for group in (rows[:split],rows[split:]):
                assert max(group)-min(group)<1,(w,h,rows)
        else:
            assert max(rows)-min(rows)<1,(w,h,rows)
        overlaps=p.evaluate("""()=>{
          const box=selector=>document.querySelector(selector).getBoundingClientRect()
          const controls=[...document.querySelectorAll('#poster button,#poster h1,#modes')]
          return ['.brand','.credit','#start'].filter(selector=>{
            const r=box(selector)
            return controls.some(control=>{
              if(control.matches(selector))return false
              const c=control.getBoundingClientRect()
              return r.right>c.left && r.left<c.right && r.bottom>c.top && r.top<c.bottom
            })
          })
        }""")
        assert not overlaps,(w,h,overlaps)
        print(kind,w,h,'text gaps',[round(g,2) for g in gaps],flush=True)
        take(p,'cover-'+str(w))
    print(kind,len(sizes),'cover layouts checked',flush=True)

def activate(p,key):
    target=p.locator(key)
    if args.phone:target.tap()
    else:target.click()

def game(p):
    activate(p,'#challenge')
    expect(p.locator('#playroom')).to_be_visible()
    activate(p,'#wheels [data-place="9"]')
    expect(p.locator('#playStatus')).to_contain_text('turn its wheel clockwise')
    activate(p,'#wheels [data-place="6"]')
    expect(p.locator('#wheels [data-place="7"]')).to_have_attribute('data-ready','')
    expect(p.locator('#playStatus')).to_contain_text('roll one space')
    activate(p,'#wheels [data-place="7"]')
    expect(p.locator('#count')).to_have_text('3 moves')
    expect(p.locator('#hint')).to_be_enabled()
    activate(p,'#hint')
    expect(p.locator('#wheels .suggested')).to_have_count(1)
    take(p,'next-move')
    activate(p,'#undo')
    expect(p.locator('#count')).to_have_text('2 moves')
    activate(p,'#reset')
    expect(p.locator('#count')).to_have_text('0 moves')
    activate(p,'#returnFilm')
    state(p,'end')

with sync_playwright() as pw:
    browser=pw.webkit.launch() if args.phone else pw.chromium.launch(channel='chrome')
    context=browser.new_context(viewport={'width':390,'height':844} if args.phone else {'width':1440,'height':900},
        has_touch=args.phone,is_mobile=args.phone,device_scale_factor=2 if args.phone else 1)
    p=context.new_page()
    silence(p)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:175]) if m.type=='error' else None)
    p.on('request',lambda r:errors.append(r.url[:145]) if urlsplit(r.url).netloc not in ('',host) else None)
    def failed(r):
        # Reloading or seeking cancels the obsolete audio range. WebKit
        # reports this as "cancelled" and Chrome as "net::ERR_ABORTED".
        if r.failure=='net::ERR_ABORTED':return
        if r.failure=='cancelled' and urlsplit(r.url).path.startswith('/audio/score-'):return
        errors.append((r.failure,r.url[:115]))
    p.on('requestfailed',failed)
    p.on('response',lambda r:errors.append((r.status,r.url[:115])) if r.status>=400 else None)
    p.add_init_script("""{
        window.seeks=0
        window.Audio=new Proxy(window.Audio,{construct(T,args){
          window.track=new T(...args)
          track.addEventListener('seeking',()=>window.seeks++)
          track.addEventListener('error',()=>console.error('Media error',track.error?.code))
          return track
        }})
        // The hosted page brings the film's sound along.
        document.addEventListener('loadstart',e=>{
          if(e.target.id!=='soundtrack'||e.target===window.track)return
          window.track=e.target
          track.addEventListener('seeking',()=>window.seeks++)
          track.addEventListener('error',()=>console.error('Media error',track.error?.code))
        },true)
        window.addEventListener('securitypolicyviolation', e=>console.error(e.violatedDirective,e.blockedURI))
    }""")
    opened=monotonic()
    r=p.goto(base,wait_until='commit')
    assert r.status==200 and 'noindex' not in r.headers.get('x-robots-tag','')
    assert "default-src 'self'" in r.headers.get('content-security-policy','')
    ready(p)
    print(kind,host,'ready',round(monotonic()-opened,2),'s',flush=True)
    assert p.evaluate('track.paused && track.currentTime===0')
    take(p,'cover')
    if not args.phone:layout(p)
    if args.through:
        activate(p,'#start')
        state(p,'playing')
        start=monotonic()
        for t in [2,9,24,38,49,52.1,66,77,86,92.1,106,118,129,131.25,135.5,144,150.3,151.4,157.83,158.37,161,166,
                  172,176,184,188,194,201,209,213.3,216.5,221,225.1,227.5,231,235,237.2,240,246.8,248.8,253,261,266.8,268,272,280,294,303,311,318,327,338,349,357,365,366,367.5,372.5,
                  374.2,379,389,397,405,411,419,430,440,449,455,461,469,477,482,490,496]+(
                  [498.4,501,508,514,520,529,536,543,549,557,565,572,576] if july else [])+[time for time,_ in august_checks+september_checks]:
            wait_for(p,f"Number(document.getElementById('position').value)>={t}",28)
            dt=p.evaluate('Math.abs(track.currentTime-Number(document.querySelector("#position").value))')
            assert dt<.35,(t,dt)
            if t>=580 or t in (66,77,176,184,194,201,209,221,235,240,253,268,294,303,311,338,349,365,367.5,372.5,
                     379,389,397,405,411,419,430,440,449,455,461,469,482,490,496):
                check_headline(p,t)
            take(p,'run-'+str(t),True)
        wait_for(p,"document.body.dataset.state==='end'")
        assert p.evaluate('seeks')==0
        print(kind,'continuous play',round(monotonic()-start,2),'seconds, no restarts',flush=True)
        game(p)
        p.wait_for_load_state('networkidle')
        p.reload()
        ready(p)
    for offset in [0,52,92,131,169,238,374]+([498] if july else [])+([580] if august else [])+([673] if september else []):
        if offset:
            p.wait_for_load_state('networkidle')
            p.reload()
            ready(p)
        activate(p,'#start' if not offset else f'#chapters button[data-jump="{offset}"]')
        state(p,'playing')
        wait_for(p,f"!track.paused&&!track.seeking&&track.currentTime>{offset+.15}")
        assert offset<=read(p)<offset+2.5
        assert p.evaluate('track.muted && track.volume===0')
        p.keyboard.press('k')
        state(p,'paused')
        activate(p,'#info')
        expect(p.locator('#notes')).to_be_visible()
        expect(p.locator('#month')).to_have_value(str(offset))
        expect(p.locator(f'[data-sources="{offset}"]')).to_be_visible()
        if offset==673:
            notes=p.locator('[data-sources="673"]')
            expect(notes.locator('section')).to_have_count(20)
            expect(notes.locator('details')).to_have_count(28)
            jump=notes.locator('#story-sol-science button').get_attribute('data-jump')
            assert abs(float(jump)-(673+109*5/3))<1e-6
        if offset==580:
            notes=p.locator('[data-sources="580"]')
            expect(notes.locator('section')).to_have_count(14)
            expect(notes.locator('details')).to_have_count(29)
            expect(notes.locator('#story-w53 button')).to_have_attribute('data-jump','626')
        if offset==374:
            june=p.locator('[data-sources="374"]')
            expect(june.locator('section')).to_have_count(12)
            expect(june.locator('details')).to_have_count(28)
            activate(p,'#story-ace button')
            state(p,'playing')
            wait_for(p,"!track.seeking&&track.currentTime>402.1")
            assert 402<=read(p)<405
            p.keyboard.press('k')
            state(p,'paused')
            continue
        activate(p,'#close')
        state(p,'paused')
    print(kind,'opening,',len(months),'chapter jumps and Sources passed',flush=True)
    for time,phrase in [(135,'about 100'),(144,'tea bag'),(151.45,'your phone'),(159.5,'55 games'),(167,'0.51%'),
                        (174,'27-year-old'),(185,'181 times'),(198,'60-year-old'),(208,'Kimi K2.5'),
                        (214,'300'),(216.6,'271 security flaws'),(228,'April 2025'),(235,'four pros'),
                        (239,'two more'),(250,'MolmoAct 2'),(261,'220,000'),(268,'zero-day'),(273,'Daybreak'),
                        (280,'power plant'),(293,'93 AI agents'),(303,'Make it snow.'),(311,'Erdős'),
                        (322,'nine pairs'),(337,'9 of 353'),(341,'44 of 492'),(346,'10,000'),
                        (356,'$65 billion'),(363,'hundreds'),(369,'11 days'),(379,'One debug flag'),(389,'Fable 5'),
                        (397,'50-million-line'),(405,'Sony'),(411,'Miu Hirano'),(419,'suspended Fable'),(430,'ProofCouncil'),
                        (440,'10,080 reactions'),(449,'without human intervention'),(455,'Australia and New Zealand'),
                        (461,'Breaches will occur'),(469,'garment workers'),(482,'9 months'),(496,'61% word accuracy')]+(
                        [(501,'Fable'),(508,'AtCoder'),(514,'World Cup'),(520,'conjecture'),(529,'Hugging Face'),
                         (536,'Hugging Face asked Claude Opus and Fable to analyze its logs. Both refused.'),(543,'Open-weight GLM-5.2 analyzed Hugging Face’s 17,000+ log entries in hours instead of days.'),(549,'Kimi'),(557,'workers'),(565,'20%'),(572,'38.3%')] if july else [])+august_checks+september_checks:
        seek(p,time)
        wait_for(p,"!track.seeking && !document.getElementById('screen').hasAttribute('aria-busy')")
        label=p.locator('#screen').get_attribute('aria-label')
        assert abs(read(p)-time)<.03 and phrase in label,(time,phrase,label)
        take(p,'seek-'+str(time),True)
    if september:
        # Reduced motion caches the current still, but the chapters share
        # one screen. Returning to a cached time must draw the still again.
        activate(p,'#reduce')
        expect(p.locator('#reduce')).to_have_attribute('aria-pressed','true')
        def picture(second):
            seek(p,second)
            wait_for(p,"!track.seeking && !document.getElementById('screen').hasAttribute('aria-busy')")
            return p.locator('#screen').evaluate("c=>c.toDataURL('image/jpeg',.78)")
        first=picture(725)
        assert first!=picture(800)
        assert first==picture(725)
        activate(p,'#reduce')
    seek(p,duration)
    state(p,'end')
    wait_for(p,"!document.getElementById('screen').hasAttribute('aria-busy')")
    game(p)
    activate(p,'#replay')
    state(p,'playing')
    # A late chapter jump can leave the opening art unloaded. On replay,
    # wait for the first moving frame before leaving the page. The document
    # may have already reached networkidle long before the replay request.
    wait_for(p,"!track.paused && !track.seeking && track.currentTime > .15 && !document.getElementById('screen').hasAttribute('aria-busy')")
    assert read(p)<2
    p.keyboard.press('k')
    state(p,'paused')
    p.wait_for_load_state('networkidle')
    p.goto('about:blank')
    p.goto(base+'#t=169')
    ready(p)
    state(p,'paused')
    assert read(p)==169 and 'butterfly' in p.locator('#screen').get_attribute('aria-label')
    p.wait_for_load_state('networkidle')
    p.goto('about:blank')
    p.goto(base+'#t=238')
    ready(p)
    state(p,'paused')
    assert read(p)==238 and 'mathematicians' in p.locator('#screen').get_attribute('aria-label')
    p.wait_for_load_state('networkidle')
    p.goto('about:blank')
    p.goto(base+'#t=374')
    ready(p)
    state(p,'paused')
    assert read(p)==374 and 'Claude' in p.locator('#screen').get_attribute('aria-label')
    if july:
        p.wait_for_load_state('networkidle')
        p.goto('about:blank')
        p.goto(base+'#t=498')
        ready(p)
        state(p,'paused')
        assert read(p)==498 and 'Fable' in p.locator('#screen').get_attribute('aria-label')
    if august:
        p.wait_for_load_state('networkidle')
        p.goto('about:blank')
        p.goto(base+'#t=580')
        ready(p)
        state(p,'paused')
        assert read(p)==580 and 'Astra' in p.locator('#screen').get_attribute('aria-label')
    if september:
        p.wait_for_load_state('networkidle')
        p.goto('about:blank')
        p.goto(base+'#t=673')
        ready(p)
        state(p,'paused')
        assert read(p)==673 and 'Atlas' in p.locator('#screen').get_attribute('aria-label')
    assert p.evaluate('track.paused && !track.muted')
    assert not errors,errors
    print(kind,'seeking, windmill, replay and direct links passed',flush=True)
    if not args.phone:check_site(p)
    assert not errors,errors
    browser.close()
    print('PASS',kind,base,flush=True)
