"""Exercise the combined cut offline. Run after npm run february.

uv run --offline --with playwright python tests/february.py
ENGINE=webkit PLAYWRIGHT_BROWSERS_PATH="$PWD/working/qa/browsers" uv run --offline --with playwright python tests/february.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from film_browser import audit,seek,state,read,engine,compare_seek,silence

root=Path(__file__).resolve().parents[1]
base=(root/'AATF-2026-February.html').as_uri()
out=root/'working/qa/february'/('checks-'+engine)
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
          const fold=delta(draw(120.99999),draw(121))
          const still=[94,99.2,103,106.2,109,115.2,121.15,123,125,128].map(t=>delta(draw(t,true),draw(t+.28,true)))
          const repeat=[92.48,96.5,99.42,103.41,106.45,107.55,109.84,111.85,112.9,113.5,117,120.9,121.6,122.6,125.5,127.6,128.25,129,130.7].map(t=>{
            const a=draw(t);draw(t-3.64)
            return delta(a,draw(t))
          })
          return {cover,trans,fold,still,repeat}
        }""",[w,h])
        print('seek',w,h,data,flush=True)
        assert data['cover']<.1 and data['trans']<.32 and data['fold']<.1,data
        assert max(data['repeat'])<.1 and max(data['still'])<.1,data
def exercise(browser,low=False):
    context=browser.new_context(offline=True,has_touch=True,viewport={'width':1280,'height':720},reduced_motion='reduce' if low else 'no-preference')
    p=context.new_page();p.set_default_timeout(14000)
    silence(p)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda req:errors.append(req.url[:100]) if req.url.startswith('http') else None)
    if low:
        p.add_init_script("""{const fn=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(t,...a){return t.startsWith('webgl')?null:fn.call(this,t,...a)}}""")
    p.goto(base)
    expect(p.locator('.invitation')).to_have_text("Play February")
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed',str(low).lower())
    assert p.locator('[data-sources="52"] section').count()==4
    assert p.locator('[data-sources="92"] section').count()==4
    assert p.locator('[data-sources="92"] details').count()==27
    assert p.locator('[data-sources="52"] details').count()==21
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
    p.wait_for_function("document.getElementById('position').valueAsNumber>92.08")
    assert 92<read(p)<93.88,read(p)
    p.keyboard.press('k');state(p,'paused')
    if not low:audit(p,'paused')
    assert p.locator('#elapsed').inner_text().endswith('/ 2:11')
    p.keyboard.press('m');expect(p.locator('#sound')).to_have_attribute('aria-label','Enable sound')
    p.keyboard.press('m')
    for time,phrase in [(93.6,'16 Claude'),(102.6,'x86'),(109.3,'Engineers reviewed them all.'),(116.9,'Lyria 3'),(121.8,'more than doubled'),(123,'31.1%'),(130,'77.1%')]:
        seek(p,time)
        assert phrase in p.locator('#screen').get_attribute('aria-label')
        expect(p.locator('#caption')).to_have_text(p.locator('#screen').get_attribute('aria-label'))
    compare_seek(p,122.45)  # From the tile flip back through the music box.
    compare_seek(p,128.25)  # The last sail and the glint on the brass spindle.
    compare_seek(p,109.3)
    p.locator('#position').focus()
    p.keyboard.press('ArrowRight')
    assert abs(read(p)-110.3)<.03
    p.set_viewport_size(dict(width=390,height=844))
    p.locator('#screen').evaluate("el=>el.focus()")
    p.keyboard.press('s')
    expect(p.locator('#notes')).to_be_visible()
    expect(p.locator('#month')).to_have_value('92')
    if not low:audit(p,'sources')
    p.screenshot(path=out/'sources.jpg')
    assert p.locator('#story-a5').evaluate("el=>Math.abs(el.getBoundingClientRect().y-document.querySelector('#reader').getBoundingClientRect().y)<40")
    more=p.locator('[data-sources="92"] details').first
    more.locator('summary').click()
    expect(more.locator('p').first).to_be_visible()
    assert p.locator('#reader').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
    p.set_viewport_size(dict(width=320,height=568))
    expect(p.locator('#heading')).to_have_text('Sources')
    expect(p.locator('#month')).to_have_accessible_name('Browse sources by chapter')
    assert p.locator('#month').evaluate("""el=>{
      const box=el.getBoundingClientRect()
      return box.width>=100 && box.left>=document.querySelector('#heading').getBoundingClientRect().right &&
        box.right<=document.querySelector('#close').getBoundingClientRect().left
    }""")
    if not low:p.screenshot(path=out/'sources-320.jpg')
    p.set_viewport_size(dict(width=390,height=844))
    p.locator('#month').select_option('0')
    expect(p.locator('#openingSource')).to_be_visible()
    expect(p.locator('#story-a5')).to_be_hidden()
    p.locator('#month').select_option('52')
    expect(p.locator('#story-s3')).to_be_visible()
    p.locator('#story-m4 button').click()
    state(p,'playing')
    p.wait_for_timeout(190)
    assert 72<=read(p)<73.7
    p.keyboard.press('s');state(p,'paused')
    expect(p.locator('#month')).to_have_value('52')
    p.keyboard.press('Escape');state(p,'playing')
    p.keyboard.press('s');state(p,'paused')
    p.locator('#month').select_option('92')
    p.locator('#story-lyria3 button').click()
    state(p,'playing')
    p.wait_for_timeout(190)
    assert 113<=read(p)<114.7
    p.keyboard.press('k')
    seek(p,128)
    p.keyboard.press('s')
    expect(p.locator('#story-m17')).to_be_visible()
    assert p.locator('#story-m17').evaluate("el=>Math.abs(el.getBoundingClientRect().y-document.querySelector('#reader').getBoundingClientRect().y)<40")
    if not low:p.screenshot(path=out/'gemini-notes.jpg')
    medical=p.locator('[data-sources="92"] details').filter(has_text='missed the need for emergency care')
    medical.locator('summary').click()
    expect(medical.locator('p').first).to_contain_text('incorrectly recommended care in 24–48 hours')
    if not low:medical.screenshot(path=out/'health-note.jpg')
    p.locator('#story-m17 button').click()
    state(p,'playing')
    p.wait_for_timeout(180)
    assert 121<=read(p)<122.7
    p.keyboard.press('k')
    seek(p,131);state(p,'end')
    p.locator('#replay').click();state(p,'playing')
    assert 92<=read(p)<93.8
    p.keyboard.press('r');state(p,'playing')
    assert read(p)<1.38
    p.keyboard.press('k')
    p.reload()
    p.locator('#full').click()
    state(p,'playing')
    assert read(p)<1.4
    p.keyboard.press('k')
    p.goto('about:blank')  # Follow the timestamp in a fresh document.
    p.goto(base+'#t=125.5')
    state(p,'paused')
    assert read(p)==125.5
    assert '31.1%' in p.locator('#screen').get_attribute('aria-label')
    assert '77.1%' not in p.locator('#screen').get_attribute('aria-label')
    if not low:check_frames(p)
    assert not errors,errors
    print(engine,'fallback' if low else 'regular','passed',flush=True)
    context.close()

with sync_playwright() as pw:
    browser=pw.webkit.launch() if engine=='webkit' else pw.chromium.launch(channel="chrome")
    exercise(browser)
    exercise(browser,True)
    browser.close()
