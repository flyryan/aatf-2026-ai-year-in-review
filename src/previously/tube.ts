import {type C,ease,sheet,spot,tint} from '../overture/paint.ts'
import {glass} from '../may/winter.ts'
import type {Article} from './article.ts'
import {emptied,gone} from '../overture/kept.ts'
import {whole} from '../stage/whole.ts'

// The crown of the tube sits above the center of its bezel. The top and
// bottom bows have different slopes because the viewer is to its right.
// Work in the studio's 1000-unit coordinates all the way up to the glass.
const vertical=(u:number,b:number)=>1-b*(.065*u*u+.036*u)
const horizontal=(v:number,b:number)=>1-b*.034*v*v
const bendY=(u:number,y:number,b:number)=>220+(y-220)*vertical(u,b)+b*(2.2*u*u-11.3*u)
const bendX=(x:number,v:number,b:number)=>399+(x-399)*horizontal(v,b)+b*5.6*v

export function onGlass(x:number,y:number,b:number){
  const top=bendY((x-399)/121,y,b)
  return {x:bendX(x,(top-220)/102,b),y:top}
}
type Bounds={left:number,right:number,top:number,bottom:number}
export class Tube{
  // The page, the page with bent lines, and with bent columns, too.
  private sheets:C[]=[]
  private wide?:HTMLCanvasElement
  constructor(){emptied(me=>me.reset(),this,'look back')}
  reset(){this.free();gone(this.wide);this.wide=undefined}
  private free(){for(const {canvas} of this.sheets.splice(0))canvas.width=canvas.height=0}
  // One of the three large canvases, if any is missing. Made in one go when the camera begins to
  // move, they held it up for three pictures on an iPad.
  ahead(w:number,h:number){
    if(this.sheets.length>2)return
    const c=sheet(Math.ceil(w*1.48+142),Math.ceil(h*1.86+142));c.fillStyle='#f9f9f7';c.fillRect(0,0,c.canvas.width,c.canvas.height)
    this.sheets.push(c)
  }

  // Bend the scanlines, then the columns. Each pass transforms disjoint
  // integer strips in the unscaled direction. No triangle edges or seams
  // across letterforms, even when a single word spans the viewport.
  private project(doc:Article,bounds:Bounds,zoom:number,b:number,focus:number,w:number,h:number){
    const box=doc.tube(w,h)
    const left=Math.max(256,bounds.left-13*b-1),top=Math.max(92,bounds.top-22*b-1)
    const right=Math.min(544,bounds.right+13*b+1),bottom=Math.min(348,bounds.bottom+22*b+1)
    const scale=Math.min(Math.max(3.25,zoom*1.15),(w*1.48+140)/(right-left),(h*1.86+140)/(bottom-top))
    const W=Math.ceil((right-left)*scale),H=Math.ceil((bottom-top)*scale)
    if(this.sheets[0]&&(W>this.sheets[0].canvas.width||H>this.sheets[0].canvas.height))this.free()
    while(this.sheets.length<3)this.ahead(w,h)
    // Back on the first one, Safari would copy all of it for the strips that were just taken from it.
    const [src,tmp,out]=this.sheets
    src.resetTransform()
    doc.page(src,(box.x-left)*scale,(box.y-top)*scale,scale*box.z,W,H,focus,1)
    const height=(top+bottom)*.5-220,width=(left+right)*.5-399
    const step=Math.max(4,Math.min(35,Math.floor(3.8*scale)))
    tmp.resetTransform();tmp.fillStyle='#f9f9f7';tmp.fillRect(0,0,W,H)
    for(let i=0;i<W;i+=step){
      const dx=Math.min(step,W-i),a=i+dx*.5
      const u=(left+a/scale-399)/121
      const slope=b*((4.4*u-11.3)-height*(.13*u+.036))/121
      tmp.setTransform(1,slope,0,vertical(u,b),0,(bendY(u,top,b)-top)*scale-slope*a)
      tmp.drawImage(src.canvas,i,0,dx,H,i,0,dx,H)
    }
    out.resetTransform();out.fillStyle='#f9f9f7';out.fillRect(0,0,W,H)
    for(let j=0;j<H;j+=step){
      const dy=Math.min(step,H-j),a=j+dy*.5
      const v=(top+a/scale-220)/102
      const slope=b*(5.6-.068*v*width)/102
      out.setTransform(horizontal(v,b),0,slope,1,(bendX(left,v,b)-left)*scale-slope*a,0)
      out.drawImage(tmp.canvas,0,j,W,dy,0,j,W,dy)
    }
    out.resetTransform()
    return {image:out.canvas,W,H,left,top,scale}
  }
  draw(c:C,doc:Article,edges:Bounds,zoom:number,w:number,h:number,b:number,focus:number,light:number){
    if(edges.right<275||edges.left>523||edges.top>332||edges.bottom<113)return
    c.save()
    c.clip(glass)
    const fixed=zoom<=3.25/1.15&&b===1&&focus===0
    if(fixed&&this.wide){
      c.drawImage(this.wide,256,92,288,256)
    }else{
      const view=fixed?{left:256,top:92,right:544,bottom:348}:edges
      const {image,W,H,left,top,scale}=this.project(doc,view,zoom,b,focus,w,h)
      if(fixed){
        const still=sheet(W,H)
        still.drawImage(image,0,0,W,H,0,0,W,H)
        this.wide=still.canvas
      }
      c.drawImage(image,0,0,W,H,left,top,W/scale,H/scale)
    }
    // Specular light stays on the tube while the eye refocuses behind it.
    c.globalAlpha=light
    c.fillStyle=tint(c,273,193,524,181,'#05182780','#153d580c','#ffffff00','#26547513','#09193370')
    c.fillRect(268,105,270,233)
    c.fillStyle=tint(c,399,113,411,326,'#0a1c305c','#90abb314','#c1d7eb0d','#3b525927')
    c.fillRect(268,105,270,233)
    spot(c,298,143,78,64,'#fff9df57','#f9ffff00')
    c.fillStyle=tint(c,288,135,341,205,'#fff9d65c','#fcfaff00')
    c.beginPath();c.moveTo(294,133);c.quadraticCurveTo(308,127,332,125)
    c.lineTo(302,206);c.lineTo(285,202);c.quadraticCurveTo(284,166,294,133);c.fill()
    const fade=1-ease(1.5,7.2,zoom)
    if(fade>0){
      c.globalAlpha=light*fade*.11;c.strokeStyle='#07192c';c.lineWidth=.39
      for(let i=-107;i<114;i+=2.16){
        c.beginPath()
        for(let k=-1.1;k<1.12;k+=.08){
          const p=onGlass(399+k*121,220+i,b)
          if(k===-1.1)c.moveTo(p.x,p.y)
          else c.lineTo(p.x,p.y)
        }
        c.stroke()
      }
    }
    c.restore()
    c.save();c.globalAlpha=light
    c.lineWidth=1.56;c.strokeStyle='#0e1725d8';c.stroke(glass)
    // A graphics card gives this rim a pass of its own, a little larger than the glass. Its
    // edge would stay on the set as a thin line.
    whole(c)
    c.restore()
  }
}
