"""After npm run april, run offline with Chrome and WebKit.

uv run --offline --with playwright python tests/april.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/april.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from film_browser import audit, seek, state, read, engine, compare_seek, silence

root = Path(__file__).resolve().parents[1]
base = (root/'AATF-2026-April.html').as_uri()
out = root/'working/qa/april'/('checks-'+engine)
out.mkdir(parents=True,exist_ok=True)
sizes = [(320,568),(390,844),(412,915),(530,690),(571,571),(768,1024),(480,320),
         (568,320),(720,450),(844,390),(1000,420),(1120,1000),(1280,720),(1440,900)]

def controls(p,selector,w,h):
    bad=p.evaluate("""selector=>[...document.querySelectorAll(selector)].filter(b=>{
      const r=b.getBoundingClientRect()
      return r.width && (r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
        !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*.5)))
    }).map(b=>[b.id,JSON.stringify(b.getBoundingClientRect())])""",selector)
    assert not bad,(w,h,bad)

def layout(p,mode):
    for w,h in sizes:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(80)
        p.screenshot(path=out/(mode+'-'+str(w)+'.jpg'),quality=81)
        if mode=='poster':
            controls(p,'#poster button,#modes button',w,h)
        elif mode=='end':
            controls(p,'#bar button,#modes button,#position',w,h)
        else:
            controls(p,'#playroom button',w,h)
            fits=p.evaluate("""()=>{
              const [title,status,launch,rotate] = ['gameTitle','playStatus','launch','rotate']
                .map(id=>document.getElementById(id).getBoundingClientRect())
              const disjoint=(a,b)=>a.bottom<=b.top||a.right<=b.left||b.bottom<=a.top||b.right<=a.left
              const stacked=matchMedia('(max-aspect-ratio:28/25)').matches
              const center=(rotate.x+rotate.width/2)/innerWidth
              return Math.abs(center-(stacked?.5:.662))<.005
                     &&title.bottom<=status.top&&disjoint(status,launch)&&disjoint(status,rotate)
                     &&launch.width>=44&&launch.height>=44&&rotate.width>=44&&rotate.height>=44
            }""")
            assert fits,('game',w,h)

def frames(p):
    p.goto(base+'?capture')
    p.wait_for_function("typeof window.capture==='function'")
    for w,h in [(1000,563),(390,844),(320,794),(571,571),(1120,1000),(1000,420),(1080,400)]:
        data=p.evaluate("""([w,h])=>{
          const cv=document.querySelector('#screen')
          const small=document.createElement('canvas');small.width=160;small.height=90
          const q=small.getContext('2d',{willReadFrequently:true})
          function draw(t,low=false){
            capture(t,w,h,low)
            q.drawImage(cv,0,0,160,90)
            return q.getImageData(0,0,160,90).data
          }
          function delta(a,b){
            let total=0
            for(let j=0;j<a.length;j++)total+=Math.abs(a[j]-b[j])
            return total/a.length
          }
          // At 390 × 844 the island clears the edge just before
          // 172.698350. Its warm light must already have faded.
          const boardExit=w===390?[172.698350]:[]
          // Check the overlapping wings as their tips pass one another.
          const wingPasses=[174.66968,190.69840,192.50704]
          // At 187.20 the counter and last light change together.
          // Check the crest of the glow once all 181 lights are on.
          // Impact sparks deliberately switch on at contact. Check the
          // frames on either side here, then sample the contact below.
          const seams=[169,...boardExit,173,173.78,...wingPasses,175.55,175.86,176,179,184,187.264,189,189.13,
                       193.87,194.35,197,198.12,205.61,207,209.4,
                       211.2,213,221.60,222.14,222.84,223.1,223.285,223.35,228.5799,228.5801,229.04,229.72,230.08,
                       230.24,231.477,232.13,232.55,232.87,233.19].map(t=>delta(draw(t-.00001),draw(t)))
          // The reduced-motion flight changes stills at 209.4 and 211.2.
          const still=[169.3,170.8,172.54,174,177,179,181,183,184.1,186,187.81,189.7,192.9,195,196.3,
            198,203,206,207.55,209.47,210.85,211.3,212.73,215.3,220.3,222,223.67,225.4,227.54,228.8,229.6,230.58,231.4,234.11]
            .map(t=>delta(draw(t,true),draw(t+.28,true)))
          const repeat=[169.03,169.26,169.54,169.96,170.72,171.54,172.29,173.39,174.33,175.63,177.14,180.64,181.74,
            182.28,182.62,182.93,183.07,185.72,187.73,190.4,191.2,192.4,195.1,
            197.76,198.14,201.62,202.57,204.35,205.02,205.46,206.73,207.47,208.06,209.12,209.4,210.05,210.7,211.91,212,214.31,215.82,217.5,220.75,
            221.1,221.55,222.14,222.81,223.1,223.17,223.35,223.64,224.2,224.52,225.62,226.57,227.54,228.35,
            228.58,229.02,229.46,229.91,230.73,231.47,232.06,232.62,232.97,233.12,235.91].map(t=>{
              const a=draw(t);draw(t<199?221.7:175.27);return delta(a,draw(t))
            })
          return {seams,still:Math.max(...still),repeat:Math.max(...repeat)}
        }""",[w,h])
        print('camera and motion',w,h,data,flush=True)
        assert max(data['seams'])<.03 and data['still']<.1 and data['repeat']<.1,data

    # Sample rendered contact, separately from the trajectory tests.
    # Both forehands hide the ball behind the black side. The two hits
    # on Ace's red side must show ivory surrounded by red rubber.
    for w,h,contacts in [
        (1280,720,[(209,404,14),(988,331,11),(212,410,15),(999,304,13)]),
        (390,844, [(76,511,6),(271,478,5),(82,513,6),(267,467,6)]),
        (1600,600,[(259,332,18),(1240,242,13),(262,340,18),(1255,210,16)]),
    ]:
        for i,(x,y,r) in enumerate(contacts):
            t=(225.62,226.57,227.54,228.58)[i]
            centre,rim=p.evaluate("""([t,w,h,x,y,r])=>{
              capture(t,w,h)
              const c=document.querySelector('#screen').getContext('2d')
              const sample=u=>[...c.getImageData(u,y,1,1).data].slice(0,3)
              return [sample(x),sample(Math.round(x+r*1.7))]
            }""",[t,w,h,x,y,r])
            if i%2:
                assert min(centre)>165 and rim[0]>rim[1]+60,('Ace',w,t,centre,rim)
            else:
                assert max(centre)<100,('forehand',w,t,centre)

    # Sample the same two edges before and during the push. In landscape
    # the wall must stay dark until the diagonal meets the wood. On a
    # phone the golden lip should be followed by the dark face of the slab.
    for w,h,t,points in [
        (1600,600,218.2,[(396,507),(437,501),(459,498),(595,477),(666,466)]),
        (1600,600,222.8,[(149,513),(198,506),(225,501),(389,476),(474,463)]),
        (390,844,218.2,[(98,675),(157,661),(217,646),(278,631),(350,614)]),
        (390,844,222.8,[(64,707),(130,691),(197,675),(265,658),(345,639)]),
    ]:
        contrasts=p.evaluate("""([w,h,t,points])=>{
          capture(t,w,h)
          const c=document.querySelector('#screen').getContext('2d')
          return points.map(([x,y])=>{
            const pixels=c.getImageData(x-1,y-12,3,19).data
            const red=i=>(pixels[i*12]+pixels[i*12+4]+pixels[i*12+8])/3
            if(w>h)return red(17)-Math.max(red(0),red(3),red(6))
            return Math.max(red(9),red(10),red(11))-Math.min(red(12),red(13),red(14))
          })
        }""",[w,h,t,points])
        assert min(contrasts)>(11 if w>h else 40),('workbench edge',w,t,contrasts)

def game(p,low):
    expect(p.locator('#challenge')).to_be_visible()
    if not low:
        audit(p,'end')
        layout(p,'end')
    p.locator('#challenge').tap()
    expect(p.locator('#playroom')).to_be_visible()
    expect(p.locator('#playStatus')).to_contain_text('start the windmill')
    if not low:
        audit(p,'table')
        layout(p,'table')
    p.set_viewport_size(dict(width=390,height=844))
    p.wait_for_timeout(130)
    p.locator('#launch').tap()
    expect(p.locator('#playStatus')).to_have_text('The marble stopped at the gap.')
    expect(p.locator('#launch')).to_have_attribute('aria-disabled','true')
    expect(p.locator('#launch')).to_have_attribute('tabindex','-1')
    p.locator('#rotate').tap()
    expect(p.locator('#playStatus')).to_have_text('You started the windmill in two moves.',timeout=6500)
    if not low:audit(p,'solved')
    p.locator('#resetGame').tap()
    p.locator('#rotate').focus()
    p.keyboard.press('Enter')
    expect(p.locator('#playStatus')).to_have_text('The bridge lines up with the track.')
    expect(p.locator('#launch')).to_be_focused()
    p.keyboard.press('Space')
    expect(p.locator('#playStatus')).to_have_text('You started the windmill in two moves.',timeout=6500)
    expect(p.locator('#resetGame')).to_be_focused()
    p.keyboard.press('Enter')
    expect(p.locator('#rotate')).to_be_focused()
    p.keyboard.press('k')
    p.keyboard.press('ArrowLeft')
    p.keyboard.press('s')
    state(p,'end')
    assert read(p)==236
    expect(p.locator('#notes')).to_be_hidden()
    p.keyboard.press('Escape')
    expect(p.locator('#playroom')).to_be_hidden()
    expect(p.locator('#challenge')).to_be_focused()
    p.locator('#challenge').tap()
    p.locator('#rotate').tap()
    p.locator('#resetGame').tap()
    expect(p.locator('#rotate')).to_be_enabled()
    p.locator('#returnFilm').tap()
    expect(p.locator('#playroom')).to_be_hidden()
    state(p,'end')

def exercise(browser,low=False):
    context=browser.new_context(offline=True,has_touch=True,viewport={'width':1280,'height':720},
                                reduced_motion='reduce' if low else 'no-preference')
    p=context.new_page()
    silence(p)
    p.set_default_timeout(14000)
    errors=[]
    p.on('pageerror',lambda e:errors.append((str(e),e.stack)))
    p.on('request',lambda r:errors.append(r.url[:100]) if r.url.startswith('http') else None)
    if low:
        p.add_init_script("""{const fn=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:fn.call(this,t,...a)}}""")
    p.goto(base)
    expect(p.locator('.invitation')).to_have_text('Play April')
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed',str(low).lower())
    for start,n in [(52,21),(92,27),(131,28),(169,25)]:
        month=p.locator('[data-sources="'+str(start)+'"]')
        assert month.locator('section').count()==(5 if start==169 else 4)
        assert month.locator('details').count()==n
    if not low:
        audit(p,'cover')
        layout(p,'poster')
    p.locator('#start').click()
    state(p,'playing')
    p.wait_for_function("document.getElementById('position').valueAsNumber>169.08")
    assert 169<read(p)<171
    p.keyboard.press('k')
    state(p,'paused')
    if not low:audit(p,'paused')
    expect(p.locator('#challenge')).to_be_hidden()
    assert p.locator('#elapsed').inner_text().endswith('/ 3:56')
    p.keyboard.press('m')
    expect(p.locator('#sound')).to_have_attribute('aria-label','Enable sound')
    p.keyboard.press('m')
    for time,phrase in [(130,'77.1%'),(135,'about 100'),(143.6,'tea bag'),(151,'your phone'),
                        (159.5,'55 games'),(167,'0.51%'),(170,'butterfly'),(174,'27-year-old'),(180,'Opus 4.6'),(185,'181 times'),
                        (191,'Project Glasswing'),(198,'60-year-old'),(206.7,'divides another'),
                        (208,'Kimi K2.5'),(209.4,'up to 300'),(216,'271 security flaws'),
                        (226,'April 2025'),(234,'four pros')]:
        seek(p,time)
        cue=p.locator('#screen').get_attribute('aria-label')
        assert phrase in cue,cue
        expect(p.locator('#caption')).to_have_text(cue)
    for t in [167.56,169.47,170.58,171.54,172.92,174.58,176.94,181.45,182.47,185.23,188.95,190.45,193.76,197.54,198.14,202.67,204.33,205,207.32,209.6,210.7,212,214.45,217.76,221.54,222.14,222.81,223.10,223.35,223.64,224.2,226.67,228.33,229,231.32,233.6]:
        compare_seek(p,t)
    p.locator('#position').focus()
    p.keyboard.press('ArrowRight')
    assert abs(read(p)-234.6)<.03
    p.set_viewport_size(dict(width=320,height=568))
    p.keyboard.press('s')
    expect(p.locator('#month')).to_have_value('169')
    expect(p.locator('#story-s22')).to_be_visible()
    if not low:audit(p,'sources')
    assert p.locator('#story-s22').evaluate("e=>Math.abs(e.getBoundingClientRect().top-document.querySelector('#reader').getBoundingClientRect().top)<40")
    for report in p.locator('[data-sources="169"] details').all():
        report.locator('summary').click()
        expect(report.locator('p').first).to_be_visible()
        assert p.locator('#reader').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    for at,story in [('0','openingSource'),('52','story-s3'),('92','story-m17'),('131','story-m25'),('169','story-w25')]:
        p.locator('#month').select_option(at)
        expect(p.locator('#'+story)).to_be_visible()
    p.locator('#story-w29 button').click()
    state(p,'playing')
    p.wait_for_timeout(175)
    assert 215<=read(p)<216.8
    p.keyboard.press('s')
    state(p,'paused')
    p.keyboard.press('Escape')
    state(p,'playing')
    p.keyboard.press('k')
    p.keyboard.press('End')
    state(p,'end')
    game(p,low)
    p.locator('#replay').click()
    state(p,'playing')
    assert 169<=read(p)<170.6
    p.keyboard.press('r')
    assert read(p)<1.6
    p.keyboard.press('k')
    p.reload()
    p.locator('#full').click()
    state(p,'playing')
    assert read(p)<1.6
    p.keyboard.press('k')
    p.goto('about:blank')
    p.goto(base+'#t=208.24')
    state(p,'paused')
    assert read(p)==208.24
    assert 'Kimi K2.5' in p.locator('#screen').get_attribute('aria-label')
    assert '300' not in p.locator('#screen').get_attribute('aria-label')
    if not low:frames(p)
    assert not errors,errors
    print(engine,'fallback' if low else 'regular','passed',flush=True)
    context.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if engine=='webkit' else pw.chromium.launch(channel='chrome')
    exercise(browser)
    exercise(browser,True)
    browser.close()
