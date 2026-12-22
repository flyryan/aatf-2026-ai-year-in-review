import {type C} from '../overture/paint.ts'
import {loadCels,decode} from '../overture/stream.ts'
import {prints,reserve} from './exposures.ts'

type SetOf<P extends string>=Record<P,HTMLImageElement>
type Main=SetOf<'frames'|'frames-phone'>
type Extra=SetOf<'still'|'still-phone'>

// The filmstrip already has a frame from every movement. If a browser
// loses its 3D context, start with the nearest of those six and decode
// the intermediate prints without blocking the soundtrack.
export class PrintCut{
  private extra?:Extra
  constructor(private main:Main){}
  async prepare(){
    if(this.extra)return
    const art=await loadCels('astra',['still','still-phone'] as const)
    await Promise.all(Object.values(art).map(decode))
    this.extra=art
  }
  draw(c:C,t:number){
    const {width:w,height:h}=c.canvas
    const tall=h>w,aux=reserve.indexOf(t)
    let image=this.main[tall?'frames-phone':'frames'],rows=2
    let i=prints.indexOf(t)
    if(this.extra&&aux>=0){
      image=this.extra[tall?'still-phone':'still']
      rows=4
      i=aux
    }else if(i<0){
      i=0
      for(let j=1;j<prints.length;j++){
        if(Math.abs(prints[j]-t)<Math.abs(prints[i]-t))i=j
      }
    }
    const sw=image.naturalWidth/3,sh=image.naturalHeight/rows
    const sx=(i%3)*sw,sy=Math.floor(i/3)*sh
    // Keep both flukes on square and very tall screens. At odd
    // aspect ratios the photograph sits on a soft spill of its own light.
    const fit=Math.min(w/sw,h/sh),cover=Math.max(w/sw,h/sh)
    const scale=Math.min(cover,fit*1.071)
    const show=(s:number)=>c.drawImage(image,sx+1,sy+1,sw-2,sh-2,(w-sw*s)/2,(h-sh*s)/2,sw*s,sh*s)
    if(cover>scale){
      c.save()
      c.fillStyle='#071826';c.fillRect(0,0,w,h)
      c.filter='blur('+Math.round(.028*Math.min(w,h))+'px)'
      c.globalAlpha=.43
      show(cover*1.16)
      c.restore()
    }
    show(scale)
  }
}
