"""Check the lamp shading at the final cut and prop positions on the desk."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os
import sys

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv) > 1 else (root / "AATF-2026-Opening.html").as_uri()
engine = os.environ.get("ENGINE", "chromium")
with sync_playwright() as pw:
    b = getattr(pw, engine).launch(**({"channel": "chrome"} if engine == "chromium" else {}))
    p = b.new_page()
    p.goto(url + "?capture")
    expect(p.locator("#start .invitation")).to_have_text("Play opening", timeout=20000)
    # The lettering fades, but the lamp behind it must stay shaded until
    # the shot changes. Count only pixels that brighten as the text fades.
    flash = p.evaluate("""()=>{
      const c=document.getElementById('screen').getContext('2d')
      const results=[]
      for(const [w,h] of [[640,360],[344,744],[495,495],[530,400],[772,320]]){
        for(const reduced of [false,true]){
          const portrait=w/h<1.12
          const sample=t=>{
            window.capture(t,w,h,reduced)
            return c.getImageData(0,0,portrait?w:w*.34,portrait?h*.21:h*.48).data
          }
          const before=sample(44.7)
          function brighter(t){
            const now=sample(t)
            let increase=0
            for(let i=0;i<now.length;i+=4){
              increase+=Math.max(0,(now[i]-before[i])+2*(now[i+1]-before[i+1])+(now[i+2]-before[i+2]))
            }
            return increase/now.length
          }
          let worst=brighter(44.9699)
          for(let i=1;i<=16;i++)worst=Math.max(worst,brighter(44.7+i/60))
          results.push({w,h,reduced,worst,cut:brighter(44.97)})
        }
      }
      return results
    }""")
    for row in flash:
        print(engine, 'shade', row)
    assert all(r['worst']<2 and r['cut']>25 for r in flash), flash
    results = p.evaluate("""()=>{
      const canvas=document.getElementById('screen'), c=canvas.getContext('2d')
      const image=c.drawImage,rect=c.fillRect,gradient=c.createLinearGradient
      let desk,book,pencil
      c.drawImage=function(im,x,y,w,h,...extra){
        if(!desk && im instanceof HTMLImageElement){
          desk=this.getTransform().translate(x,y).scale(w/im.width,h/im.height)
        }
        return image.call(this,im,x,y,w,h,...extra)
      }
      c.fillRect=function(x,y,w,h){
        if(x===-7 && y===-5)book=this.getTransform()
        return rect.call(this,x,y,w,h)
      }
      c.createLinearGradient=function(x,y,u,v){
        if(x===0 && y===-7 && u===0 && v===7)pencil=this.getTransform()
        return gradient.call(this,x,y,u,v)
      }
      const mark=(m,x,y)=>new DOMPoint(x,y).matrixTransform(m)
      const result=[]
      for(const [w,h] of [[640,360],[344,744],[360,640],[495,495],[530,400],[772,320]]){
        let outside=0,worst=0,travel=0,frames=0
        for(const [start,finish] of [[0,3],[12.15,15.6],[44.98,48.45]]){
          let anchor,first
          const count=start>40?106:15
          for(let i=0;i<=count;i++){
            desk=book=pencil=null
            window.capture(start+(finish-start)*i/count,w,h)
            if(!desk||!book||(start>40&&!pencil))throw Error('Missing prop at '+start)
            const inverse=desk.inverse()
            for(const [x,y] of [[0,0],[w,0],[0,h],[w,h]]){
              const q=mark(inverse,x,y)
              // Stay in the bare wood on desk.webp. The prop lamp extends
              // to y=389 on the left and y=285 over the notebook.
              outside=Math.max(outside,240-q.x,q.x-1880,398-q.y,q.y-1296)
            }
            const points=[mark(book,-7,-5),mark(book,380,400)]
            if(start>40){
              points.push(mark(pencil,0,0),mark(pencil,176,0))
              first ??= points[2]
              travel=Math.max(travel,Math.hypot(points[2].x-first.x,points[2].y-first.y))
            }
            // Move each point back into the original wood texture, in pixels.
            const local=points.map(q=>q.matrixTransform(inverse))
            anchor ??= local
            local.forEach((q,k)=>worst=Math.max(worst,Math.hypot(q.x-anchor[k].x,q.y-anchor[k].y)))
            frames++
          }
        }
        result.push({w,h,frames,worst,travel,outside})
      }
      return result
    }""")
    b.close()
for row in results:
    print(engine, {k: round(v, 5) for k,v in row.items()})
assert all(r["travel"] > 3 and r["worst"] < .01 and r["outside"] < .01 for r in results), results
