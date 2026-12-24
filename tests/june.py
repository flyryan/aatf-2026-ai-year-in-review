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

def check_scarf(p):
    # Skunky's white chin should meet the red bandana across a broad arc.
    # A detached head leaves dark space here even if the whole rig moves.
    span=p.locator('#screen').evaluate("""canvas=>{
      const {width:w,height:h}=canvas,u=Math.min(w,h)
      const copy=document.createElement('canvas')
      copy.width=w;copy.height=h
      const c=copy.getContext('2d',{willReadFrequently:true})
      c.drawImage(canvas,0,0)
      const data=c.getImageData(0,0,w,h).data
      let arc=0,best=0
      for(let x=Math.floor(w*.5);x<w;x++){
        let white=-h,contact=false
        for(let y=Math.floor(.21*h);y<.77*h;y++){
          const i=4*(y*w+x),r=data[i],g=data[i+1],b=data[i+2]
          if(r>120 && g>110 && b>100 && r-b<45)white=y
          if(r>89 && r>g*2 && r>b*1.6 && y-white<.017*u){contact=true;break}
        }
        arc=contact?arc+1:0
        best=Math.max(best,arc)
      }
      return best/u
    }""")
    assert span>.09,('gap between chin and scarf',read(p),span)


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
    # May's compass, the model train, then the magnifier.
    for t in (311,312.5,384.2,385,386.5,387.3,479.05,480.52,481.62,482.32):
        seek(p,t)
        check_scarf(p)
    for t,phrase in [(374.8,'One debug flag'),(381.47,'2 hours'),(384,'Fable 5'),(389.54,'fewer safeguards'),
                     (391.8,'50-million-line'),(395.1,'red to green'),(398.36,'over two months'),(401.3,'Stripe’s'),
                     (402.8,'Sony reported'),(408.43,'Miu Hirano'),(412.25,'silver medalist'),
                     (413.5,'suspended Fable'),(423.56,'ProofCouncil'),(430.77,'First Proof heat flow'),
                     (433.34,'essentially flawless'),(438.7,'10,080 reactions'),(442.8,'25.2%'),
                     (448.9,'without human intervention'),
                     (452.35,'~40 min'),(453.38,'within months'),(459,'Breaches will occur'),
                     (466.5,'garment workers'),(472.55,'no extra pay'),(476.6,'garment workers'),
                     (478.7,'Jalapeño'),(485.55,'9 months'),(487.8,'brain'),(497.94,'61%')]:
        if 389<t<402:
            # The yard draws one lamp and one coach at many sizes. Chrome keeps
            # its own scaled copies, and settles on them after the first frame.
            seek(p,t)
            p.keyboard.press('ArrowLeft')
            p.keyboard.press('ArrowRight')
        compare_seek(p,t)
        label=p.locator('#screen').get_attribute('aria-label')
        assert phrase in label,(t,label)
        expect(p.locator('#tilt')).to_be_hidden()
    audit(p,'player')
    activated(p,'#info')
    expect(p.locator('#month')).to_have_value('374')
    sec=p.locator('[data-sources="374"]')
    assert sec.locator('section').count()==12
    assert sec.locator('details').count()==28
    expect(sec.locator('#story-stripe-ruby')).to_contain_text('over two months')
    expect(sec.locator('#story-ace')).to_contain_text('On April 21')
    expect(sec.locator('#story-enpire')).to_contain_text('each AI coding agent with a physical robot')
    audit(p,'sources')
    activated(p,'#story-ace button')
    state(p,'playing')
    p.wait_for_function('track.currentTime>402.1&&!track.seeking')
    assert 402<=read(p)<404
    p.keyboard.press('k')
    activated(p,'#reduce')
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed','true')
    for t in (375,388,396,405,410,415,426,438,451,454,456,462,467,478,482,487,493,497):
        compare_seek(p,t)
        if t in (388,478):check_scarf(p)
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
