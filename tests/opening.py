"""Smoke-test the standalone opening offline with Chrome, WebKit and no WebGL."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os
from film_browser import silence

root=Path(__file__).resolve().parents[1]
base=(root/'AATF-2026-Opening.html').as_uri()
out=root/'working/qa/opening'
out.mkdir(exist_ok=True,parents=True)
engine=os.getenv("ENGINE","chromium")
axe=root/"working/qa/access/node_modules/axe-core/axe.min.js"

def audit(p,state):
    if engine=="chromium" and axe.exists():
        if not p.evaluate('typeof axe !== "undefined"'):
            p.add_script_tag(path=axe)
        issues=p.evaluate('''async()=> (await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa","best-practice"]}})).violations.map(i=>[i.id,i.nodes.map(n=>[n.target,n.failureSummary])])''')
        print('axe',state,str(issues)[:350],flush=True)
        return issues
    return []

def go(p,t):
    p.evaluate('''t=>{const slider=document.getElementById('position')
        slider.value=t;slider.dispatchEvent(new Event("input"))}''',t)

def check_portrait_controls(p):
    # The transparent top of the timeline used to intercept taps on these buttons.
    expect(p.locator('#sound')).to_be_visible()
    expect(p.locator('#reduce')).to_be_visible()
    if p.evaluate('document.fullscreenEnabled'):
        expect(p.locator('#expand')).to_be_visible()
    for w,h in [(320,568),(390,844),(768,1024)]:
        p.set_viewport_size(dict(width=w,height=h))
        blocked=p.evaluate('''()=>[...document.querySelectorAll("#modes button:not([hidden])")].filter(b=>{
            const r=b.getBoundingClientRect()
            return [4,r.height/2,r.height-4].some(y=>!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+y)))
        }).map(b=>b.id)''')
        assert not blocked,(engine,w,h,blocked)
    p.set_viewport_size(dict(width=390,height=844))

def check_reveal(p):
    # A change of camera at 35.43 must preserve the full frame. The same
    # scene is projected inside the animated pupil at the switch.
    p.goto(base+'?capture')
    p.wait_for_function("typeof window.capture==='function'")
    p.evaluate('document.fonts.ready')
    for w,h in [(768,432),(344,744),(540,540),(896,384)]:
        delta=p.evaluate('''([w,h])=>{
          const screen=document.querySelector('#screen')
          const target=document.createElement('canvas')
          target.width=80;target.height=68
          const ctx=target.getContext('2d',{willReadFrequently:true})
          function frame(t){
            window.capture(t,w,h,false)
            ctx.drawImage(screen,0,0,80,68)
            return ctx.getImageData(0,0,80,68).data
          }
          const before=frame(35.42999),after=frame(35.43)
          let mean=0,bad=0
          for(let i=0;i<before.length;i+=4){
            const err=(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2]))/3
            mean+=err;bad+=err>35
          }
          return {mean:mean/(80*68),bad:bad/(80*68)}
        }''',[w,h])
        assert delta['mean']<3 and delta['bad']<.02,(w,h,delta)

def exercise(b,fallback):
    context=b.new_context(offline=True,has_touch=True,viewport={'width':1366,'height':768},reduced_motion='reduce' if fallback else 'no-preference')
    p=context.new_page();p.set_default_timeout(6500)
    silence(p)
    errors=[];violations=[]
    p.on('pageerror',lambda err: errors.append(str(err)))
    p.on('request',lambda req:errors.append(req.url[:100]) if req.url.startswith('http') else None)
    if fallback:
        p.add_init_script('''{const fn = HTMLCanvasElement.prototype.getContext;
             HTMLCanvasElement.prototype.getContext=function(kind,...opts){
                 return kind.startsWith('webgl')?null:fn.call(this,kind,...opts)
             }}''')
    p.goto(base)
    expect(p.locator('#start')).to_be_enabled()
    expect(p.locator('#start .invitation')).to_have_text('Play opening')
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed',str(fallback).lower())
    if not fallback:
        violations+=audit(p,'cover')
        for w,h in [(320,568),(390,844),(768,1024),(1024,768),(568,320),(1320,540),(1366,768)]:
            p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(75)
            bad=p.evaluate('''()=>{
              const rect=q=>document.querySelector(q).getBoundingClientRect()
              const a=rect(".brand"),b=rect("#modes"),c=rect("h1"),d=rect("#start"),e=rect(".credit")
              const overlap=(a,b)=>a.left<b.right && b.left<a.right && a.top<b.bottom && a.bottom>b.top
              return [a,b,c,d,e].some(x=>x.left<0||x.top<0||x.bottom>innerHeight+1||x.right>innerWidth+1) ||
                overlap(a,b)||overlap(a,c)||overlap(d,e)||overlap(c,d)
            }''')
            assert not bad,(engine,w,h)
    p.click('#start')
    p.wait_for_timeout(450)
    expect(p.locator('body')).to_have_attribute('data-state','playing')
    p.keyboard.press('Space')
    expect(p.locator('body')).to_have_attribute('data-state','paused')
    at=float(p.input_value('#position'))
    assert 0<at<3
    p.wait_for_timeout(120)
    assert at==float(p.input_value('#position'))
    if not fallback:
        violations+=audit(p,'paused')
    check_portrait_controls(p)
    p.tap('#sound')
    expect(p.locator('#sound')).to_have_attribute('aria-label','Enable sound')
    # A manual choice survives seeking. Test both system changes after toggling back.
    p.tap('#reduce')
    go(p,24)
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed',str(not fallback).lower())
    p.tap('#reduce')
    expect(p.locator('#reduce')).to_have_attribute('aria-pressed',str(fallback).lower())
    for reduced in [not fallback,fallback]:
        p.emulate_media(reduced_motion='reduce' if reduced else 'no-preference')
        expect(p.locator('#reduce')).to_have_attribute('aria-pressed',str(reduced).lower())
    expect(p.locator('#position')).to_have_value('24')
    expect(p.locator('body')).to_have_attribute('data-state','paused')
    p.click('#info')
    expect(p.locator('#notes')).to_be_visible()
    if not fallback:violations+=audit(p,'sources')
    p.keyboard.press('Escape')
    expect(p.locator('#notes')).not_to_be_visible()
    for w,h in [(1280,720),(390,844)]:
        p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(75)
        for t in [7.8,12.2,13.3,17.8,21.4,24,28,33.2,38,41,45.9,51,12.2]:
            go(p,t)
            ok=p.evaluate('''()=>{const c=document.querySelector("#screen"),g=c.getContext("2d");
             return g.getImageData(c.width*.5,c.height*.5,5,5).data.some((v,i)=>v>8 && i%4<3)}''')
            assert ok,(w,t)
            if t in (33.2,41) and w==390:p.screenshot(path=out/(engine+str(fallback)+'-'+str(t)+'.jpg'),quality=89)
    go(p,8)
    expect(p.locator('#caption')).to_contain_text('January 2, 2026. Boris Cherny ran five Claude Code agents in parallel.')
    go(p,13)
    expect(p.locator('#caption')).to_contain_text('writes a five')
    go(p,31)
    expect(p.locator('#caption')).to_contain_text('Navier–Stokes')
    go(p,38)
    expect(p.locator('#caption')).to_have_text('In January, 5 agents wrote code in parallel.')
    go(p,42)
    expect(p.locator('#caption')).to_have_text('By September, 10,000 agents had solved a Millennium Prize Problem.')
    go(p,52)
    expect(p.locator('#replay')).to_be_visible()
    expect(p.locator('#play')).to_be_hidden()
    expect(p.locator('#again')).to_be_hidden()
    check_portrait_controls(p)
    if not fallback:violations+=audit(p,'end')
    p.tap('#info')
    expect(p.locator('#notes')).to_be_visible()
    p.keyboard.press('Escape')
    p.locator('#position').press('ArrowLeft')
    expect(p.locator('#position')).to_have_value('51')
    expect(p.locator('#replay')).to_be_hidden()
    expect(p.locator('#play')).to_be_visible()
    expect(p.locator('#again')).to_be_visible()
    p.locator('#play').press('End')
    expect(p.locator('#replay')).to_be_focused()
    p.keyboard.press('Enter')
    expect(p.locator('#play')).to_be_focused()
    expect(p.locator('body')).to_have_attribute('data-state','playing')
    p.wait_for_timeout(180)
    assert float(p.input_value('#position'))<1.8
    p.goto(base+'#t=28')
    p.reload()
    expect(p.locator('#elapsed')).to_have_text('0:28 / 0:52')
    check_reveal(p)
    assert not errors,errors[:2]
    assert not violations, str(violations)[:350]
    print(engine, 'fallback' if fallback else 'normal', 'passed',flush=True)
    context.close()
with sync_playwright() as pw:
    b=getattr(pw,engine).launch(**({'channel':'chrome'} if engine=='chromium' else {}))
    exercise(b,False)
    exercise(b,True)
    b.close()
