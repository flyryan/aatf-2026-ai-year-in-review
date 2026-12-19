from pathlib import Path
from playwright.sync_api import expect
import os

root=Path(__file__).resolve().parents[1]
engine=os.getenv("ENGINE","chromium")
axe=root/'working/qa/access/node_modules/axe-core/axe.min.js'

def silence(page):
    """Run the real media clock and mute controls without laptop speaker output."""
    page.add_init_script("""{
      const play=HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play=function(...args){
        this.muted=true
        this.volume=0
        if(!this.muted||this.volume!==0)throw Error('Test media output is still enabled')
        return play.apply(this,args)
      }
      if(window.AudioNode){
        const connect=AudioNode.prototype.connect
        AudioNode.prototype.connect=function(output,...args){
          if(output===this.context.destination)return output
          return connect.call(this,output,...args)
        }
      }
    }""")

def audit(p,state):
    if engine!='chromium' or not axe.exists():return
    if not p.evaluate('typeof axe !== "undefined"'):p.add_script_tag(path=axe)
    issues=p.evaluate("""async()=> (await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa","best-practice"]}})).violations.map(i=>[i.id,i.nodes.map(n=>[n.target,n.failureSummary])])""")
    print('axe',state,len(issues),str(issues)[:390],flush=True)
    assert not issues,(state,issues[:2])

def seek(p,t):
    p.evaluate("""t=>{
      const bar=document.getElementById('position')
      bar.value=t
      bar.dispatchEvent(new Event('input'))
    }""",t)

def state(p,name):
    expect(p.locator('body')).to_have_attribute('data-state',name)
def snapshot(p):
    return p.locator('canvas').evaluate('c=>c.toDataURL("image/jpeg",.8)')
def read(p):
    return p.evaluate("document.getElementById('position').valueAsNumber")

def compare_seek(p,t,*,allow_blend_rounding=False):
    # Check the real pixels before JPEG quantization. Identical draw calls can
    # round a few anti-aliased samples differently between frames.
    seek(p,t)
    p.locator('#screen').evaluate("""c=>{
        // Keep the actual film canvas on its playback renderer. Repeated
        // getImageData calls on it switch Chrome to software rasterization.
        const copy=document.createElement('canvas')
        copy.width=c.width;copy.height=c.height
        const q=copy.getContext('2d',{willReadFrequently:true})
        window.readFilmFrame=()=>{
            q.drawImage(c,0,0)
            return q.getImageData(0,0,c.width,c.height)
        }
        window.beforeSeek=readFilmFrame()
    }""")
    p.keyboard.press('ArrowLeft')
    assert abs(read(p)-(t-5))<.03
    p.keyboard.press('ArrowRight')
    assert abs(read(p)-t)<.03
    delta=p.locator('#screen').evaluate("""c=>{
        const before=window.beforeSeek
        delete window.beforeSeek
        if(before.width!==c.width||before.height!==c.height)throw Error('Canvas size changed during seek')
        const a=before.data, b=readFilmFrame().data
        delete window.readFilmFrame
        let sum=0,peak=0,n=0,local=0
        const stride=Math.ceil(c.width/16)
        const errors=new Uint32Array(stride*Math.ceil(c.height/16))
        for(let i=0;i<a.length;i++){
          const diff=Math.abs(a[i]-b[i])
          if(!diff)continue
          sum+=diff;peak=Math.max(peak,diff);n++
          const pixel=i>>2
          const block=((pixel/c.width)>>4)*stride+((pixel%c.width)>>4)
          errors[block]+=diff
          local=Math.max(local,errors[block])
        }
        return {peak,mean:sum/(c.width*c.height*3),local:local/(16*16*3),channels:n}
    }""")
    print('round trip',engine,t,delta,flush=True)
    # A single edge pixel can vary by more than an entire flat region.
    # Require <.001/255 mean RGB error overall and <1/255 per 16px square
    # so that a changed numeral or a single missing tile also fails.
    # WebKit can round the first translucent canvas composite differently
    # from a cached redraw. Only allow that one-bit difference when a test
    # explicitly exercises a blend. Keep the local error bound as well.
    rounded=allow_blend_rounding and engine=='webkit' and delta['peak']<=1
    assert (delta['mean']<.001 or rounded) and delta['local']<1,delta


def windmill_layout(p,w,h):
    problems=p.evaluate("""()=>{
      const root=document.getElementById('puzzle').shadowRoot
      const bounds=s=>root.querySelector(s).getBoundingClientRect()
      const title=bounds('h1'),status=bounds('#playStatus')
      const bad=[]
      const disjoint=(a,b)=>a.bottom<=b.top||a.right<=b.left||b.bottom<=a.top||b.right<=a.left
      const exit=document.getElementById('returnFilm')
      if(!disjoint(title,exit.getBoundingClientRect())&&getComputedStyle(root.querySelector('h1')).textAlign!=='center')bad.push('exit')
      if(title.bottom>status.top)bad.push('title')
      for(const button of [...root.querySelectorAll('button:not(:disabled)'),exit]){
        const r=button.getBoundingClientRect()
        if(!r.width || button.closest('#wheels')&&!button.hasAttribute('data-ready'))continue
        if(r.width<43.9||r.height<43.9||r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
          bad.push([button.id||button.dataset.place,r.toJSON()])
        else if(!button.contains(button.getRootNode().elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
          bad.push([button.id||button.dataset.place,'overlap'])
        if(button.closest('#wheels')&&(!disjoint(r,title)||!disjoint(r,status)))bad.push('covered wheel')
      }
      return bad
    }""")
    assert not problems,(w,h,problems)


def check_windmill(p,low,layout,seconds):
    expect(p.locator('#challenge')).to_be_visible()
    if not low:
        audit(p,'end')
        layout(p,'end')
    p.locator('#challenge').tap()
    expect(p.locator('#playroom')).to_be_visible()
    status=p.locator('#playStatus')
    expect(status).to_have_text('Tap the red marble to start.')
    if not low:
        audit(p,'table')
        layout(p,'table')
    p.set_viewport_size(dict(width=390,height=844))
    p.wait_for_timeout(130)
    def wheel(n):
        return p.locator(f'#wheels [data-place="{n}"]')
    wheel(9).tap()
    expect(status).to_contain_text('turn its wheel clockwise')
    wheel(1).tap()
    expect(p.locator('#count')).to_have_text('1 move')
    wheel(6).tap()
    expect(status).to_contain_text('roll one space')
    expect(wheel(7)).to_have_attribute('data-ready','')
    wheel(7).focus()
    p.keyboard.press('Enter')
    expect(p.locator('#count')).to_have_text('3 moves')
    expect(p.locator('#hint')).to_be_enabled()
    p.locator('#hint').tap()
    expect(p.locator('#wheels .suggested')).to_have_count(1)
    p.keyboard.press('u')
    expect(p.locator('#count')).to_have_text('2 moves')
    expect(wheel(6)).to_be_focused()
    p.keyboard.press('ArrowRight')
    expect(p.locator('#count')).to_have_text('3 moves')
    p.locator('#watch').tap()
    expect(p.locator('#mode')).to_have_text('Paused')
    p.locator('#advance').tap()
    expect(p.locator('#mode')).to_have_text('Playing')
    expect(p.locator('#mode')).to_have_text('Paused')
    expect(p.locator('#step')).to_have_text('1 / 24')
    p.locator('#stop').select_option(label='Windmill')
    expect(p.locator('#step')).to_have_text('24 / 24')
    p.keyboard.press('Escape')
    expect(p.locator('#count')).to_have_text('3 moves')
    p.locator('#reset').tap()
    expect(p.locator('#count')).to_have_text('0 moves')
    if low:
        for move in [9,6,7,7,4,4,4,1,1,1,0,0,3,4,4,7,8,7,4,4,4,5,2,10]:
            wheel(move).focus()
            p.keyboard.press('Enter')
        expect(status).to_contain_text('shortest route')
        expect(p.locator('#count')).to_have_text('24 moves')
        audit(p,'solved')
        p.locator('#reset').tap()
    p.keyboard.press('k')
    p.keyboard.press('s')
    state(p,'end')
    assert read(p)==seconds
    expect(p.locator('#notes')).to_be_hidden()
    p.keyboard.press('Escape')
    expect(p.locator('#playroom')).to_be_hidden()
    expect(p.locator('#challenge')).to_be_focused()
    p.locator('#challenge').tap()
    expect(p.locator('#count')).to_have_text('0 moves')
    p.locator('#returnFilm').tap()
    expect(p.locator('#playroom')).to_be_hidden()
    state(p,'end')
