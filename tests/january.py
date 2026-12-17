"""Exercise the combined cut offline. Run after npm run january.

uv run --offline --with playwright python tests/january.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/january.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from film_browser import audit,seek,state,snapshot,read,engine

root=Path(__file__).resolve().parents[1]
base=(root/'AATF-2026-January.html').as_uri()
out=root/'working/qa/january'/('checks-'+engine)
out.mkdir(parents=True,exist_ok=True)

def check_frames(p):
    p.goto(base+'?capture')
    p.wait_for_function("typeof window.capture==='function'")
    for w,h in [(1000,563),(390,844),(571,571),(1000,420)]:
        data=p.evaluate("""([w,h])=>{
          const cv=document.querySelector('canvas')
          const small=document.createElement('canvas');small.width=128;small.height=76
          const q=small.getContext('2d',{willReadFrequently:true})
          function draw(t,low=false){
            capture(t,w,h,low)
            q.drawImage(cv,0,0,128,76)
            const values=q.getImageData(0,0,128,76).data
            return values
          }
          const delta=(a,b)=>{
            let err=0
            for(let i=0;i<a.length;i++)err+=Math.abs(a[i]-b[i])
            return err/a.length
          }
          const cover=delta(draw(51.9999),draw(52))
          const trans=delta(draw(72.23999),draw(72.24))
          const still=[53,59,64,76,83,89].map(t=>delta(draw(t,true),draw(t+.28,true)))
          const repeat=[56.3,60.4,66.18,71.2,74.94,79.17,87.43,91.38].map(t=>{
            const a=draw(t);draw(t-3.64)
            return delta(a,draw(t))
          })
          return {cover,trans,still,repeat}
        }""",[w,h])
        print('seek',w,h,data,flush=True)
        assert data['cover']<.1 and data['trans']<.32,data
        assert max(data['repeat'])<.1 and max(data['still'])<.1,data
def exercise(browser,low=False):
    context=browser.new_context(offline=True,has_touch=True,viewport={'width':1280,'height':720},reduced_motion='reduce' if low else 'no-preference')
    p=context.new_page();p.set_default_timeout(14000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda req:errors.append(req.url[:100]) if req.url.startswith('http') else None)
    if low:
        p.add_init_script("""{const fn=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:fn.call(this,t,...a)}}""")
    p.goto(base)
    expect(p.locator('.invitation')).to_have_text("Play January")
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed',str(low).lower())
    assert p.locator('#chapterNotes section').count()==4
    assert p.locator('#chapterNotes details').count()==21
    if not low:audit(p,'cover')
    for w,h in [(320,568),(390,844),(768,1024),(568,320),(844,390),(1024,768),(1440,900)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(45)
        blocked=p.evaluate("""()=>[...document.querySelectorAll('#poster button,#modes button:not([hidden])')].filter(b=>{
           const r=b.getBoundingClientRect()
           return r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight||
             !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height*.5))
        }).map(b=>b.id)""")
        assert not blocked,(w,h,blocked)
        if not low:p.screenshot(path=out/('poster-%d.jpg'%w))
    p.locator('#start').click()
    state(p,'playing')
    p.wait_for_function("document.getElementById('position').valueAsNumber>52.08")
    assert 52<read(p)<53.88,read(p)
    p.keyboard.press('k');state(p,'paused')
    if not low:audit(p,'paused')
    assert p.locator('#elapsed').inner_text().endswith('/ 1:32')
    p.keyboard.press('m');expect(p.locator('#sound')).to_have_attribute('aria-label','Enable sound')
    p.keyboard.press('m')
    seek(p,76.3)
    assert not p.locator('#guide').count()
    assert 'steer' not in p.locator('#screen').get_attribute('aria-label').lower()
    assert 'steer' not in p.locator('#story-m4').text_content().lower()
    assert p.locator('#screen').evaluate("el=>!['grab','grabbing'].includes(getComputedStyle(el).cursor)")
    before=snapshot(p)
    p.mouse.move(813,526);p.mouse.down();p.mouse.move(1035,525,steps=6)
    assert before==snapshot(p) and read(p)==76.3
    p.mouse.move(1445,519);p.mouse.up()
    state(p,'paused')
    p.keyboard.press('ArrowLeft')
    assert abs(read(p)-71.3)<.03
    p.keyboard.press('ArrowRight')
    assert abs(read(p)-76.3)<.03 and snapshot(p)==before
    p.locator('#position').focus()
    p.keyboard.press('ArrowRight')
    assert abs(read(p)-77.3)<.03
    p.set_viewport_size(dict(width=390,height=844))
    p.locator('#screen').evaluate("el=>el.focus()")
    seek(p,85.25)
    p.keyboard.press('s')
    expect(p.locator('#notes')).to_be_visible()
    if not low:audit(p,'sources')
    p.screenshot(path=out/'sources.jpg')
    assert p.locator('#story-a3').evaluate("el=>Math.abs(el.getBoundingClientRect().y-document.querySelector('#reader').getBoundingClientRect().y)<40")
    p.locator('#chapterNotes details').first.locator('summary').click()
    expect(p.locator('#chapterNotes details').first.locator('p').first).to_be_visible()
    p.locator('#story-m4 button').click()
    state(p,'playing')
    p.wait_for_timeout(190)
    assert 72<=read(p)<73.7
    p.keyboard.press('s');state(p,'paused')
    p.keyboard.press('Escape');state(p,'playing')
    p.keyboard.press('k')
    seek(p,92);state(p,'end')
    p.locator('#replay').click();state(p,'playing')
    assert 52<=read(p)<53.8
    p.keyboard.press('r');state(p,'playing')
    assert read(p)<1.38
    p.keyboard.press('k')
    p.reload()
    p.locator('#full').click()
    state(p,'playing')
    assert read(p)<1.4
    p.keyboard.press('k')
    if not low:check_frames(p)
    assert not errors,errors
    print(engine,'fallback' if low else 'regular','passed',flush=True)
    context.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if engine=='webkit' else pw.chromium.launch(channel="chrome")
    exercise(browser)
    exercise(browser,True)
    browser.close()
