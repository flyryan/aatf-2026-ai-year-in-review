"""Check the local May player. Run under Chromium and ENGINE=webkit."""
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
from film_browser import silence, seek, state, read, audit, compare_seek, engine

root=Path(__file__).resolve().parents[1]
base=(root/'AATF-2026-May.html').as_uri()
out=root/'working/qa/may'/('controls-'+engine)
out.mkdir(exist_ok=True,parents=True)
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
        if '#tilt' in selectors:p.screenshot(path=out/f'board-{w}.jpg',quality=92)
        assert not hidden,(w,h,hidden)
    p.set_viewport_size({'width':390,'height':844} if phone else {'width':1440,'height':900})

def open_player(p,url):
    p.goto(url)
    expect(p.locator('#start .invitation')).to_have_text('Play May',timeout=25000)
    expect(p.locator('#start time')).to_have_text('2:16')
    expect(p.locator('#full time')).to_have_text('6:14')
    assert p.evaluate('track.paused && !track.muted && track.volume===1')
    assert not faults,faults

def visible_ink(p):
    # Read the canvas before any screenshot or layout invalidation. A repaint
    # can hide WebKit's failure to draw text first painted at zero opacity.
    ink=p.locator('#screen').evaluate("""c=>{
        const w=Math.floor(c.width*.35), h=Math.floor(c.height*.2)
        const pixels=c.getContext('2d').getImageData(0,0,w,h).data
        let count=0
        for(let i=0;i<pixels.length;i+=4){
            if(pixels[i]>234 && pixels[i+1]>194 && pixels[i+2]>95)count++
        }
        return count/(w*h)
    }""")
    assert ink>.01,(engine,read(p),ink)

def touch_rail(b):
    # Native WebKit taps exercise the slider in board(). Chromium also
    # supports a continuous finger drag across the projected brass bar.
    p=b.new_page(offline=True,is_mobile=True,has_touch=True,device_scale_factor=2.75,
                 viewport={'width':390,'height':844})
    silence(p)
    p.on('pageerror',lambda e:faults.append(str(e)))
    p.goto(base+'#t=317.7')
    state(p,'paused')
    device=p.context.new_cdp_session(p)
    slider=p.locator('#angle')
    for w,h in [(390,844),(844,390),(320,568),(768,1024),(430,932)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_function('w=>document.querySelector("#screen").clientWidth===w',arg=w)
        p.evaluate('()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))')
        for sign,end in [(1,30),(-1,0)]:
            r=p.locator('#pinGrip').bounding_box()
            def point(i):
                return dict(x=r['x']+r['width']*(.5+sign*i*.028),
                            y=r['y']+r['height']/2-sign*i*r['width']*.004,id=1)
            device.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[point(0)]))
            values=[]
            for i in range(1,11):
                device.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[point(i)]))
                values.append(float(slider.input_value()))
            device.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            expect(slider).to_have_value(str(end))
            state(p,'paused')
            assert read(p)==317.7
            assert any(0<v<30 for v in values),values
            assert all(sign*(y-x)>=0 for x,y in zip(values,values[1:])),values
    p.locator('#play').tap()
    state(p,'playing')
    expect(slider).to_be_hidden()
    p.locator('#tiltInvite').focus()
    p.keyboard.press('Enter')
    state(p,'paused')
    expect(slider).to_be_focused()
    p.close()
    print('Continuous touch drags, rotation and keyboard activation passed',flush=True)

def board(p):
    seek(p,315.6)
    activated(p,'#play')
    state(p,'playing')
    expect(p.locator('#tiltInvite')).to_be_visible()
    p.screenshot(path=out/'invite.jpg',quality=95)
    activated(p,'#tiltInvite')
    state(p,'paused')
    frozen=read(p)
    assert 315.6<=frozen<318.2
    expect(p.locator('#tiltInvite')).to_be_hidden()
    expect(p.locator('#pinGrip')).to_be_visible()
    def drag(direction):
        r=p.locator('#pinGrip').bounding_box()
        x,y=r['x']+r['width']/2,r['y']+r['height']/2
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x+direction*r['width']*.08,y,steps=5)
        angle=float(p.locator('#angle').input_value())
        assert 0<angle<30,angle
        p.mouse.move(x+direction*r['width']*.31,y,steps=6)
        p.mouse.up()
        state(p,'paused')
        assert frozen==read(p)
    drag(1)
    expect(p.locator('#angle')).to_have_attribute('aria-valuetext','30 degrees, 9 pairs one inch apart')
    drag(-1)
    expect(p.locator('#angle')).to_have_attribute('aria-valuetext','0 degrees, 7 pairs one inch apart')
    seek(p,317.7)
    expect(p.locator('#tilt')).to_be_visible()
    controls(p,'#tilt input,#pinGrip,#modes button,#bar button,#position')
    state(p,'paused')
    p.locator('#angle').focus()
    p.keyboard.press('Home')
    expect(p.locator('#angle')).to_have_attribute('aria-valuetext','0 degrees, 7 pairs one inch apart')
    start=p.locator('#screen').evaluate('c=>c.toDataURL()')
    p.keyboard.press('End')
    expect(p.locator('#angle')).to_have_attribute('aria-valuetext','30 degrees, 9 pairs one inch apart')
    assert p.locator('#screen').evaluate('c=>c.toDataURL()')!=start
    p.keyboard.press('ArrowLeft')
    expect(p.locator('#angle')).to_have_attribute('aria-valuetext','29.9 degrees, 7 pairs one inch apart')
    assert read(p)==317.7
    p.keyboard.press('Home')
    r=p.locator('#angle').bounding_box()
    x,y=r['x']+r['width']-2,r['y']+r['height']/2
    if phone:p.touchscreen.tap(x,y)
    else:p.mouse.click(x,y)
    expect(p.locator('#angle')).to_have_attribute('aria-valuetext','30 degrees, 9 pairs one inch apart')
    p.screenshot(path=out/'nine.jpg',quality=95)
    audit(p,'paused board')
    activated(p,'#play')
    state(p,'playing')
    expect(p.locator('#tilt')).to_be_hidden()
    expect(p.locator('#pinGrip')).to_be_hidden()
    p.wait_for_function('track.currentTime>317.8')
    p.keyboard.press('k')
    state(p,'paused')
    assert 317.7<read(p)<319.7
    seek(p,322)
    expect(p.locator('#angle')).to_have_attribute('aria-valuetext','30 degrees, 9 pairs one inch apart')
    seek(p,328)
    expect(p.locator('#tilt')).to_be_hidden()
    print('Pin control, resize, suspension and resume passed',flush=True)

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
    p.wait_for_function('track.currentTime>238.1&&!track.seeking')
    assert 238<=read(p)<240
    p.wait_for_function("document.getElementById('position').valueAsNumber>240.2")
    visible_ink(p)
    p.keyboard.press('k')
    state(p,'paused')
    board(p)
    for t,phrase in [(239,'two more'),(250,'MolmoAct 2'),(261,'220,000'),(268,'zero-day'),(273,'Daybreak'),
        (280,'power plant'),(284,'3 of 10'),(293,'93 AI agents'),(303,'Make it snow.'),
        (311,'Erdős'),(322,'nine pairs'),(326,'OpenAI’s model proved'),(329,'an inch apart'),(333,'Nine mathematicians'),(337,'AlphaProof Nexus solved 9 of 353'),(341,'44 of 492'),(346,'10,000'),(356,'$65 billion'),(363,'hundreds'),(369,'11 days')]:
        seek(p,t)
        assert abs(read(p)-t)<.01
        label=p.locator('#screen').get_attribute('aria-label')
        assert phrase in label,(t,label)
        compare_seek(p,t)
    activated(p,'#info')
    expect(p.locator('#month')).to_have_value('238')
    sec=p.locator('[data-sources="238"]')
    assert sec.locator('section').count()==12
    assert sec.locator('details').count()==23
    print('Scene descriptions, arbitrary seeking and 12 film notes and 23 additional reports passed',flush=True)
    audit(p,'sources')
    activated(p,'#story-s24 button')
    state(p,'playing')
    p.wait_for_function('track.currentTime>309.1&&!track.seeking')
    assert 309<=read(p)<311
    p.keyboard.press('k')
    activated(p,'#reduce')
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed','true')
    for i,t in enumerate([241,252,263,268,273,280,284,291,296,304,312,317,322,326,331,341,350,358,371]):
        seek(p,t)
        p.screenshot(path=out/f'reduced-{i}.jpg',quality=88)
    seek(p,374);state(p,'end')
    controls(p,'#bar button,#modes button,#position')
    activated(p,'#replay');state(p,'playing')
    assert 238<=read(p)<240
    p.goto('about:blank')
    open_player(p,base+'#t=319')
    state(p,'paused')
    expect(p.locator('#tilt')).to_be_visible()
    assert read(p)==319
    if not phone:touch_rail(b)
    assert not faults,faults
    print('PASS',engine,flush=True)
    b.close()
