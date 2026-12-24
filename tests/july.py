"""Check the offline July film with Chrome and ENGINE=webkit."""
from playwright.sync_api import expect,sync_playwright
from film_browser import audit,compare_seek,engine,read,root,seek,silence,state

url=(root/'AATF-2026-July.html').as_uri()
phone=engine=='webkit'
faults=[]
scenes=[
    (500.2,'Fable 5'),(509.2,'AtCoder'),(516.25,'48 World Cup teams'),
    (521.89,'in three dimensions'),(529.63,'escaped a sandbox'),
    (537.14,'Hugging Face asked Claude Opus and Fable to analyze its logs. Both refused.'),(545.35,'Open-weight GLM-5.2 analyzed Hugging Face’s 17,000+ log entries in hours instead of days.'),
    (551.4,'Moonshot released Kimi K3’s weights. The model has 2.8 trillion parameters. GPT-3 had 175 billion parameters. Kimi K3 has 16 times as many.'),
    (559.3,'1,100+ tech workers'),(566.1,'costs by 20%'),(572.62,'13.3% to 38.3%'),
    (577.27,'13.3% to 38.3%')]

def press(target):
    if phone:page.locator(target).tap()
    else:page.locator(target).click()

def load(fragment=''):
    page.goto(url+fragment)
    expect(page.locator('#start .invitation')).to_have_text('Play July',timeout=25000)
    expect(page.locator('#start time')).to_have_text('1:22')
    expect(page.locator('#full time')).to_have_text('9:40')
    assert page.evaluate('track.paused && !track.muted && track.volume===1')
    assert not faults,faults

def start(target,at):
    press(target)
    state(page,'playing')
    page.wait_for_function('at=>track.currentTime>at+.06&&!track.seeking',arg=at)
    assert at<=read(page)<at+2
    assert page.evaluate('track.muted&&track.volume===0')  # Output protection in this test only
    page.keyboard.press('k')
    state(page,'paused')

with sync_playwright() as pw:
    b=pw.webkit.launch() if phone else pw.chromium.launch(channel='chrome',args=['--mute-audio'])
    page=b.new_page(offline=True,has_touch=phone,is_mobile=phone,viewport={'width':390,'height':844} if phone else {'width':1280,'height':720})
    silence(page)
    page.add_init_script("""{window.Audio=new Proxy(window.Audio,{construct(T,args){return window.track=new T(...args)}})}""")
    page.on('pageerror',lambda e:faults.append(str(e)))
    page.on('console',lambda m:faults.append(m.text[:200]) if m.type=='error' else None)
    page.on('request',lambda r:faults.append(r.url[:120]) if r.url.startswith('http') else None)
    load()
    audit(page,'cover')
    start('#start',498)
    for t,phrase in scenes:
        compare_seek(page,t)
        label=page.locator('#screen').get_attribute('aria-label')
        assert phrase in label,(t,label)
        expect(page.locator('#tilt')).to_be_hidden()
    # Include the glass, safe, hinge crossing, desk pan, replies, switch and panel strikes.
    for t in (498.52,511.95,525.94,528.5,528.88,529.7,530.46,530.95,531.7,531.76,532.23,533.2,533.6,535.8,536.64,538.45,540.82,541.3,542.54,544.39,545.73,546.87,548.47,549.59,551.41,553.5,561.79,569.17,571.26,574.8,576.42,577.16,578.81,579.62):
        compare_seek(page,t,allow_blend_rounding=True)
    audit(page,'player')
    press('#info')
    expect(page.locator('#month')).to_have_value('498')
    sec=page.locator('[data-sources="498"]')
    assert sec.locator('section').count()==9  # the three breach captions share one source entry
    expect(sec.locator('#story-w49')).to_contain_text('17,000 log entries')
    response=sec.locator('#story-w49')
    expect(response).to_contain_text('Claude Opus and Fable')
    expect(response).to_contain_text('GLM-5.2')
    expect(response.locator('a[href="https://huggingface.co/blog/agent-intrusion-technical-timeline"]')).to_have_count(1)
    kimi=sec.locator('#story-b10')
    expect(kimi).to_contain_text('2.8 trillion in total, 16 times as many')
    expect(kimi.locator('a[href="https://arxiv.org/abs/2005.14165"]')).to_have_count(1)
    expect(kimi.locator('a[href="https://huggingface.co/moonshotai/Kimi-K3"]')).to_have_count(1)
    expect(sec.locator('details summary',has_text='Open Secure AI Alliance')).to_have_count(1)
    expect(sec.locator('#story-open-secure')).to_have_count(0)
    assert sec.locator('a[href^="https://"]').count()>=40
    audit(page,'sources')
    start('#story-w49 button',526)
    press('#reduce')
    expect(page.locator('#reduce')).to_have_attribute('aria-pressed','true')
    for t,_ in scenes:compare_seek(page,t)
    seek(page,580)
    state(page,'end')
    expect(page.locator('#elapsed')).to_have_text('9:40 / 9:40')
    start('#replay',498)
    page.goto('about:blank')
    load('#t=541')
    state(page,'paused')
    assert read(page)==541
    start('#play',541)
    page.goto('about:blank')
    load()
    start('#full',0)
    assert not faults,faults
    print('PASS',engine,flush=True)
    b.close()
