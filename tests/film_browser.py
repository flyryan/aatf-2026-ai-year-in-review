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
