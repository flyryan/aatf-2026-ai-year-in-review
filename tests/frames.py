"""Deterministic viewport checks for the local build. No hosted targets."""
import os, re, sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

base = os.environ.get("REVIEW_URL", "http://127.0.0.1:4741/")
if urlparse(base).hostname not in ("127.0.0.1","localhost") and not base.startswith("file:///"):
    raise ValueError("Run against a local build")
root = Path("working/qa")
moments = [0.2, 1.3, 3.7, 5.8, 9.7, 13.5, 16.7, 18.5, 22.3, 26, 32, 37, 44, 50, 57,
           64, 69, 73, 80, 84, 91, 96.6, 104, 114, 120, 132, 139, 146, 152, 163,
           167.6, 171, 176, 181.8, 182.6, 184.1, 188, 192, 196.5, 207, 218, 225,
           231, 235, 238, 241, 245, 247]

def run(play):
    engine=os.getenv("ENGINE", "chromium")
    if engine=="chromium":
        opts=dict(channel="chrome",args=['--mute-audio','--enable-unsafe-swiftshader'])
    else:
        opts={}
    if os.getenv("FALLBACK"):
        opts["args"].append("--disable-webgl")
    browser=getattr(play,engine).launch(**opts)
    wf=browser.new_context(reduced_motion="no-preference")
    wf.set_offline(base.startswith("file:///"))
    page=wf.new_page()
    page.set_default_timeout(9000)
    errors=[]
    page.on("pageerror",lambda error:errors.append(str(error)))
    page.on("console",lambda msg: errors.append(msg.text) if msg.type=="error" else None)
    checks=[tuple(map(int,s.split("x"))) for s in sys.argv[1:]] or [(1366,768),(390,844)]
    marks=[float(x) for x in os.getenv("SNAPS","").split()] if os.getenv("SNAPS") else moments
    for width,height in checks:
        dest=root/(os.getenv('TAG','')+str(width)+"x"+str(height))
        dest.mkdir(exist_ok=True,parents=True)
        page.set_viewport_size({"width":width,"height":height})
        page.goto(base,wait_until="networkidle")
        page.locator("#runtime").get_by_text(re.compile(r'\d+:\d\d')).or_(page.locator("#runtime:not(:empty)")).first.wait_for(state='visible')
        page.evaluate("document.fonts.ready")
        page.screenshot(path=dest/'home.jpg',quality=89)
        page.locator("#sound").click()
        page.locator('#poster button').click()
        page.locator('[data-do=play]').click()
        page.locator('[aria-label=Play][data-do=play]').wait_for()
        for moment in marks:
            page.locator('#seek input').evaluate("""(el,value)=>{el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))}""",str(moment))
            page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            page.evaluate("Promise.all(Array.from(document.images).map(img=>img.decode().catch(()=>null)))")
            page.evaluate("new Promise(r=>requestAnimationFrame(r))")
            bounds=page.evaluate("""()=>{
              const rect=s=>document.querySelector(s).getBoundingClientRect()
              const cast=rect('#cast img') // may be absent in the prologue
              const top=rect('header').bottom,bot=rect('#transport').top,text=rect('#copy')
              return [top,bot,text.top,text.bottom,text.left,text.right,document.querySelector('#dimension').hidden,document.body.dataset.view]
            }""".replace("const cast=rect('#cast img')",""))
            a,b,x,y,l,r,fallback,view=bounds
            if view=='story' and (x<a-8 or y>b or l<0 or r>width+1):
                print('collision',width,height,moment,[round(z) for z in bounds[:6]],flush=True)
            if (view=='home' or not os.getenv('FALLBACK') and fallback):
                errors.append('Wrong state at '+str(moment)+' '+str(bounds))
            if not os.getenv('CHECK_ONLY'):
                page.screenshot(path=dest/('%04d.jpg'%round(moment*10)),quality=87)
        print("Frames",dest,len(marks),len(errors),'errors',flush=True)
    browser.close()
    if errors:
        print(list(dict.fromkeys(errors))[:8])
        raise AssertionError('Frame capture failed')
if __name__=='__main__':
    with sync_playwright() as p:run(p)
