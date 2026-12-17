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
          // 170.360743. Its warm light must already have faded.
          const boardExit=w===390?[170.360743]:[]
          const seams=[169,...boardExit,170.49,175,180,185,189.87,193,194.12,201.61,203,205.4,
                       206.7,208,217.60,218.14,218.84,219.1,219.285,219.35,225.04,225.058,226.24,227.477].map(t=>delta(draw(t-.00001),draw(t)))
          const still=[169.3,170,173,175,177,179,180.1,182,183.81,185.7,188.9,191,192.3,
            194,199,202,203.55,205.47,207.05,208.73,211.3,216.3,218,219.67,221.4,223.54,224.8,225.6,226.58,227.4,230.11]
            .map(t=>delta(draw(t,true),draw(t+.28,true)))
          const repeat=[169.03,169.26,169.54,169.96,170.33,171.63,173.14,176.64,177.74,
            178.28,178.62,178.93,179.07,181.72,183.73,186.4,187.2,188.4,191.1,
            193.76,194.14,197.62,198.57,200.35,201.02,201.46,202.73,203.47,204.06,205.12,205.4,206.05,206.7,207.91,208,210.31,211.82,213.5,216.75,
            217.1,217.55,218.14,218.81,219.1,219.17,219.35,219.64,220.2,220.52,221.62,222.57,224.35,225.02,225.46,226.73,227.47,228.06,229.12,231.91].map(t=>{
              const a=draw(t);draw(t<195?217.7:171.27);return delta(a,draw(t))
            })
          return {seams,still:Math.max(...still),repeat:Math.max(...repeat)}
        }""",[w,h])
        print('camera and motion',w,h,data,flush=True)
        assert max(data['seams'])<.03 and data['still']<.1 and data['repeat']<.1,data

    # Sample the same two edges before and during the push. In landscape
    # the wall must stay dark until the diagonal meets the wood. On a
    # phone the golden lip should be followed by the dark face of the slab.
    for w,h,t,points in [
        (1600,600,214.2,[(396,507),(437,501),(459,498),(595,477),(666,466)]),
        (1600,600,218.8,[(149,513),(198,506),(225,501),(389,476),(474,463)]),
        (390,844,214.2,[(98,675),(157,661),(217,646),(278,631),(350,614)]),
        (390,844,218.8,[(64,707),(130,691),(197,675),(265,658),(345,639)]),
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
    assert read(p)==232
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
    assert p.locator('#elapsed').inner_text().endswith('/ 3:52')
    p.keyboard.press('m')
    expect(p.locator('#sound')).to_have_attribute('aria-label','Enable sound')
    p.keyboard.press('m')
    for time,phrase in [(130,'77.1%'),(135,'about 100'),(143.6,'tea bag'),(151,'your phone'),
                        (159.5,'55 games'),(167,'0.51%'),(170,'27-year-old'),(176,'Opus 4.6'),(181,'181 times'),
                        (187,'Project Glasswing'),(194,'60-year-old'),(202.7,'divides another'),
                        (204,'Kimi K2.5'),(205.4,'up to 300'),(212,'271 security flaws'),
                        (222,'April 2025'),(230,'four pros')]:
        seek(p,time)
        cue=p.locator('#screen').get_attribute('aria-label')
        assert phrase in cue,cue
        expect(p.locator('#caption')).to_have_text(cue)
    for t in [167.56,169.47,170.58,172.94,177.45,178.47,181.23,184.95,186.45,189.76,193.54,194.14,198.67,200.33,201,203.32,205.6,206.7,208,210.45,213.76,217.54,218.14,218.81,219.10,219.35,219.64,220.2,222.67,224.33,225,227.32,229.6]:
        compare_seek(p,t)
    p.locator('#position').focus()
    p.keyboard.press('ArrowRight')
    assert abs(read(p)-230.6)<.03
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
    assert 211<=read(p)<212.8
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
    p.goto(base+'#t=204.24')
    state(p,'paused')
    assert read(p)==204.24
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
