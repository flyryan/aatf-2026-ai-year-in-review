"""Check the local June player. Run under Chromium and ENGINE=webkit."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from film_browser import silence, seek, state, read, audit, compare_seek, engine

root=Path(__file__).resolve().parents[1]
base=(root/'AATF-2026-June.html').as_uri()
faults=[]
phone=engine=='webkit'
sizes=[(320,568),(390,844),(430,932),(530,690),(571,571),(768,1024),(480,320),(568,320),
       (720,450),(844,390),(1000,420),(1120,1000),(1280,720),(1440,900),(1920,690)]

def activated(p,button):
    if phone:p.locator(button).tap()
    else:p.locator(button).click()

def controls(p,selectors):
    for w,h in sizes:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(61)
        hidden=p.evaluate("""selectors=>[...document.querySelectorAll(selectors)].filter(b=>{
          const r=b.getBoundingClientRect(), t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          return r.width && (r.left<-.51 || r.top<-.51 || r.right>innerWidth+.51 ||
             r.bottom>innerHeight+.51 || !b.contains(t))
        }).map(b=>b.id||b.innerText)""",selectors)
        assert not hidden,(w,h,hidden)
    p.set_viewport_size({'width':390,'height':844} if phone else {'width':1440,'height':900})

def open_player(p,url):
    p.goto(url)
    expect(p.locator('#start .invitation')).to_have_text('Play June',timeout=25000)
    expect(p.locator('#start time')).to_have_text('2:04')
    expect(p.locator('#full time')).to_have_text('8:18')
    assert p.evaluate('track.paused && !track.muted && track.volume===1')
    assert not faults,faults


with sync_playwright() as pw:
    b=pw.webkit.launch() if phone else pw.chromium.launch(channel='chrome')
    p=b.new_page(offline=True,has_touch=phone,is_mobile=phone,viewport={'width':390,'height':844} if phone else {'width':1280,'height':720})
    silence(p)
    p.add_init_script("""{window.Audio=new Proxy(window.Audio,{construct(T,args){return window.track=new T(...args)}})}""")
    p.on('pageerror',lambda e:faults.append(str(e)))
    p.on('console',lambda m:faults.append(m.text[:224]) if m.type=='error' else None)
    p.on('request',lambda r:faults.append(r.url[:140]) if r.url.startswith('http') else None)
    open_player(p,base)
    controls(p,'#poster button,#modes button')
    audit(p,'cover')
    activated(p,'#start')
    state(p,'playing')
    p.wait_for_function('track.currentTime>374.1&&!track.seeking')
    assert 374<=read(p)<376
    assert p.evaluate('track.muted&&track.volume===0')  # test-only output protection
    p.keyboard.press('k')
    state(p,'paused')
    seek(p,319)
    expect(p.locator('#tilt')).to_be_visible()
    for t,phrase in [(374.8,'One setting'),(381.47,'two hours'),(384,'Fable 5'),(389.54,'fewer safeguards'),
                     (393.8,'Sony reported'),(399.43,'Miu Hirano'),(403.25,'silver medalist'),
                     (404.5,'suspended Fable'),(414.56,'ProofCouncil'),(421.77,'heat flow'),
                     (424.34,'under eight hours'),(429.7,'10,080 reactions'),(433.8,'25.2%'),
                     (438.4,'chromosome 22'),(441.73,'genetic test'),(448.9,'robot training'),
                     (452.35,'about 40'),(453.38,'cyberattacks'),(459,'37 AI-assisted'),
                     (466.5,'garment workers'),(472.55,'no extra pay'),(476.6,'garment workers'),
                     (478.7,'Jalapeño'),(485.55,'Codex-Spark'),(487.8,'brain'),(497.94,'61%')]:
        compare_seek(p,t)
        label=p.locator('#screen').get_attribute('aria-label')
        assert phrase in label,(t,label)
        expect(p.locator('#tilt')).to_be_hidden()
    audit(p,'player')
    activated(p,'#info')
    expect(p.locator('#month')).to_have_value('374')
    sec=p.locator('[data-sources="374"]')
    assert sec.locator('section').count()==12
    assert sec.locator('details').count()==27
    expect(sec.locator('#story-ace')).to_contain_text('On April 21')
    audit(p,'sources')
    activated(p,'#story-ace button')
    state(p,'playing')
    p.wait_for_function('track.currentTime>393.1&&!track.seeking')
    assert 393<=read(p)<395
    p.keyboard.press('k')
    activated(p,'#reduce')
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed','true')
    for t in (375,388,395,405,417,425,439,451,454,456,462,467,478,482,487,493,497):
        compare_seek(p,t)
    seek(p,498)
    state(p,'end')
    expect(p.locator('#elapsed')).to_have_text('8:18 / 8:18')
    controls(p,'#bar button,#modes button,#position')
    activated(p,'#replay')
    state(p,'playing')
    assert 374<=read(p)<376
    p.goto('about:blank')
    open_player(p,base+'#t=463')
    state(p,'paused')
    assert read(p)==463
    activated(p,'#play')
    state(p,'playing')
    p.wait_for_function('track.currentTime>463.1&&!track.seeking')
    assert 463<=read(p)<465
    p.goto('about:blank')
    open_player(p,base)
    activated(p,'#full')
    state(p,'playing')
    assert 0<=read(p)<2
    assert not faults,faults
    print('PASS',engine,flush=True)
    b.close()
