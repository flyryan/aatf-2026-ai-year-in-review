import {source} from '../../overture/plates.ts'
import {type C,ease,mix,sheet,stops} from '../../overture/paint.ts'
import {watch} from '../../may/typingFace.ts'
import {Tube,onGlass} from '../../previously/tube.ts'
import {Calendar} from '../../previously/calendar.ts'
import type {Article} from '../../previously/article.ts'
import {cues,lamp} from './times.ts'
import {tapping} from './hand.ts'
import {type Bend,fine} from './bend.ts'

// The room of film 0:23, in the same thousand units as May's painting. This
// one has been painted on to both sides, so the camera can stand further back.
export const world={wide:{x:-303.8,y:-116.1,w:1684,h:902.7},tall:{x:0,y:-257.8,w:1000,h:1269.5}}
export type RoomArt={room:HTMLImageElement,near:HTMLImageElement,empty:HTMLImageElement,photo:HTMLImageElement,arm:HTMLImageElement,behind:HTMLImageElement}
export type Eye={k:number,x:number,y:number}
type Rect={x:number,y:number,w:number,h:number}

const middle={x:399,y:220}
// The book lies where it lay a year ago.
export function placement(phone:boolean,aspect:number){
  if(phone)return new DOMMatrix([154/410,-43/410,118/560,99/560,10,535])
  const reach=Math.max(0,Math.min(1,(aspect-1.84)/1.4))
  return new DOMMatrix([213/710,-59/710,91/431,74/431,-8-97*reach,545+26*reach])
}
// Close enough that the frame lies inside the glass.
export const inside=(w:number,h:number):Eye=>({k:Math.max(w/200,h/164),...middle})
export function wide(w:number,h:number):Eye{
  const phone=w/h<1.01,k=phone?w/838:Math.min(w/1000,h/606)
  return {k,x:Math.min(phone?440:484,1000-w/(2*k)),y:phone?318:314}
}
export function resting(w:number,h:number):Eye{
  if(w/h<1.01)return {k:w/840,x:438,y:372}
  const k=Math.min(w/1106,h/622)
  return {k,x:474,y:334}
}
const between=(a:Eye,b:Eye,u:number):Eye=>{
  if(u<=0)return a
  if(u>=1)return b
  const k=a.k*(b.k/a.k)**u,far=(1/k-1/a.k)/(1/b.k-1/a.k)
  return {k,x:mix(a.x,b.x,far),y:mix(a.y,b.y,far)}
}

// What stands on the tube: a picture in room units, drawn before the glass
// bends it. The film's own Tube does the bending.
type Show=(c:C,put:(r:Rect)=>void)=>void
class Doc{
  show:Show=()=>{}
  tube(){return {x:0,y:0,z:1,k:1}}
  page(c:C,X:number,Y:number,z:number,w:number,h:number){
    c.save()
    c.fillStyle='#02060c';c.fillRect(0,0,w,h)
    this.show(c,r=>{c.translate(X+r.x*z,Y+r.y*z);c.scale(r.w*z,r.h*z)})
    c.restore()
  }
}

// Light without a border: the rectangle that carries it is wider than any frame.
function bloom(c:C,x:number,y:number,rx:number,ry:number,...colors:string[]){
  c.save();c.translate(x,y);c.scale(rx,ry)
  c.fillStyle=stops(c.createRadialGradient(0,0,0,0,0,1),colors);c.fillRect(-60,-60,120,120)
  c.restore()
}
// The larger of two, without a corner where they change over.
function most(a:number,b:number,soft:number){
  const near=Math.max(0,1-Math.abs(a-b)/soft)
  return Math.max(a,b)+near*near*soft/4
}
export class Room{
  private face?:C
  private tube=new Tube()
  private doc=new Doc()
  private calendar=new Calendar()
  private shade?:CanvasGradient
  constructor(private art:RoomArt,private bend?:Bend){bend?.into(this.tube)}
  resize(c:C,w:number,h:number){
    this.tube.reset()
    this.shade=stops(c.createRadialGradient(w*.47,h*.46,Math.min(w,h)*.18,w*.5,h*.48,Math.hypot(w,h)*.55),['#130f0800','#100c0b02','#160c0d18','#0a050850'])
  }
  vignette(c:C,w:number,h:number,level:number){
    c.save();c.globalAlpha=level;c.fillStyle=this.shade!;c.fillRect(0,0,w,h);c.restore()
  }
  // The camera of the first eleven seconds, before it turns to the page.
  leaving(w:number,h:number,t:number){
    const u=ease(.35,cues.room.wide,t),far=wide(w,h)
    const eye=between(inside(w,h),far,u*(1.7-.7*u))
    // It never quite stands still.
    const drift=1+.016*ease(cues.room.wide-1.4,cues.room.leave+1,t)
    return {...eye,k:eye.k*drift}
  }
  returning(w:number,h:number,t:number){
    const rest=resting(w,h),phone=w/h<1.01
    const from:Eye={k:rest.k*(phone?1.13:1.2),x:rest.x+(phone?-14:-26),y:rest.y+(phone?16:30)}
    const s=(t-cues.lampOn)/(cues.page.leave+.4-cues.lampOn),u=Math.max(0,Math.min(1,s))
    return between(from,rest,1-(1-u)**2.6)
  }
  // The film's last picture fills the frame, then the frame turns out to be a tube.
  // As long as nothing is bent it lies on the screen pixel for pixel.
  private news(w:number,h:number,t:number,view:{left:number,top:number,right:number,bottom:number},bow:number){
    if(w/h<1.01){
      // Upright, the glass takes a piece from the middle, below the headline.
      const top=Math.max(100,view.top+3-26*bow),bottom=Math.min(340,view.bottom-3+26*bow)
      const left=most(261,view.left+3,16),width=-most(-276,view.left-view.right+6,40),height=width*h/w
      return {x:left,y:top-(height-bottom+top)*mix(.5,.62,ease(.3,2.6,t)),w:width,h:height}
    }
    // Wide, it stays on the screen until the edge of the glass comes in, and from
    // there on it stays on the glass. All of it is there, as an old monitor shows a
    // wide film: with a dark strip above and below. The headline keeps its distance
    // from the edge, and what little falls off is on the right.
    const a=w/h,across=290+30*Math.max(0,Math.min(1,(a-1.8)/.55))
    const width=-most(-across,view.left-view.right+6,40),height=width/a
    return {x:most(294-.058*across,view.left+3,16),y:most(middle.y-across/a/2,view.top+3,16),w:width,h:height}
  }
  draw(c:C,w:number,h:number,t:number,camera:DOMMatrix,zoom:number,low:boolean,film?:(seconds:number,w:number,h:number)=>HTMLCanvasElement){
    const tall=w/h<1.01,at=world[tall?'tall':'wide'],back=t>=cues.window
    c.save()
    c.transform(camera.a,camera.b,camera.c,camera.d,camera.e,camera.f)
    const inv=camera.inverse(),quad=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>inv.transformPoint({x,y}))
    const left=Math.min(...quad.map(p=>p.x))-3,top=Math.min(...quad.map(p=>p.y))-3
    const right=Math.max(...quad.map(p=>p.x))+3,bottom=Math.max(...quad.map(p=>p.y))+3
    this.walls(c,at,left,top,right,bottom)
    const {gaze,nod,perk}=this.acting(t,low)
    if(!back&&right>445)this.arm(c,t,low)
    if(right>550)this.head(c,g=>watch(g,gaze,this.art.near,this.art.empty,back?.2:.3+.4*ease(1.5,4,t),undefined,nod,perk,[]))
    const u=back?1:ease(.1,2.9,t)
    if(back)this.newYear(w,h,1.7-1.25*Math.max(0,Math.min(1,(t-cues.digit.start)/(cues.digit.lands-cues.digit.start))),low,c.getTransform())
    else if(film){
      const r=this.news(w,h,t,{left,top,right,bottom},u),share=r.w*zoom/w,s=share>.52?1:.5
      const W=Math.round(w*s),H=Math.round(h*s)
      if(this.bend){const m=c.getTransform();this.bend.show(film,t,W,H,r,m.e,m.f)}
      else{const frame=film(t,W,H);this.doc.show=(g,put)=>{put(r);g.drawImage(frame,0,0,1,1)}}
    }
    // A hair of focus keeps the tube from holding one frame for good.
    this.tube.draw(c,this.doc as unknown as Article,{left,right,top,bottom},zoom,w,h,u,1e-6,ease(.3,3.1,back?9:t))
    this.bend?.hide()
    this.glow(c,t,back)
    c.restore()
  }
  // The film cuts the turning head out with a mask, and some graphics cards let
  // the outermost pixel of a mask through: a line across the dark wall that comes
  // and goes. So he turns on a canvas of his own, and only its inside comes over.
  private head(c:C,turn:(g:C)=>void){
    const m=c.getTransform(),{width:w,height:h}=c.canvas
    const x=558*m.a+m.e,y=26*m.d+m.f,r=905*m.a+m.e,b=367*m.d+m.f
    const x0=Math.max(-3,Math.floor(x)-2),y0=Math.max(-3,Math.floor(y)-2),x1=Math.min(w+3,Math.ceil(r)+2),y1=Math.min(h+3,Math.ceil(b)+2)
    if(x1-x0<8||y1-y0<8)return
    if(!this.face||this.face.canvas.width<x1-x0||this.face.canvas.height<y1-y0)this.face=sheet(Math.ceil((x1-x0)/64)*64,Math.ceil((y1-y0)/64)*64)
    const g=this.face
    g.resetTransform();g.clearRect(0,0,g.canvas.width,g.canvas.height);g.imageSmoothingQuality='high'
    g.setTransform(m.a,0,0,m.d,m.e-x0,m.f-y0);turn(g)
    const l=Math.max(0,Math.ceil(x)+1),t=Math.max(0,Math.ceil(y)+1),W=Math.min(w,Math.floor(r)-1)-l,H=Math.min(h,Math.floor(b)-1)-t
    if(W<1||H<1)return
    c.save();c.resetTransform();c.drawImage(g.canvas,l-x0,t-y0,W,H,l,t,W,H);c.restore()
  }
  // The same beat as beside the page: he taps with the pencil and looks.
  private arm(c:C,t:number,low:boolean){
    c.drawImage(source(this.art.behind),440,350,300,220)
    const lift=low?0:tapping(t),x=655,y=517
    c.save();c.translate(x,y);c.rotate(.072*lift);c.translate(-x,-y)
    c.drawImage(source(this.art.arm),440,350,300,220)
    c.restore()
  }
  private walls(c:C,at:Rect,left:number,top:number,right:number,bottom:number){
    c.fillStyle='#0a1420';c.fillRect(left,top,right-left,bottom-top)
    const im=source(this.art.room),k=im.width/at.w,l=im.height/at.h
    // Above and below the painting the dark goes on.
    if(top<at.y)c.drawImage(im,0,0,im.width,40,at.x,top,at.w,at.y-top+1)
    if(bottom>at.y+at.h)this.floor(c,im,at,bottom)
    const x=Math.max(left,at.x),y=Math.max(top,at.y),r=Math.min(right,at.x+at.w),b=Math.min(bottom,at.y+at.h)
    c.drawImage(im,(x-at.x)*k,(y-at.y)*l,(r-x)*k,(b-y)*l,x,y,r-x,b-y)
    if(at===world.tall)this.night(c,at,left,right,bottom)
  }
  private floor(c:C,im:HTMLImageElement|ImageBitmap,at:Rect,bottom:number){
    c.drawImage(im,0,im.height-24,im.width,24,at.x,at.y+at.h-1,at.w,bottom-at.y-at.h+1)
  }
  // Where the painting ends the light ends too.
  private night(c:C,at:Rect,left:number,right:number,bottom:number){
    const y=at.y+at.h
    if(bottom<=y)return
    const g=c.createLinearGradient(0,y-210,0,y+30)
    g.addColorStop(0,'#070b1400');g.addColorStop(.5,'#070b1496');g.addColorStop(1,'#070b14')
    c.fillStyle=g;c.fillRect(left,y-210,right-left,bottom-y+212)
  }
  // The New Year's painting of a year ago and its calendar, on the tube. `year` runs as
  // in src/previously/calendar.ts. Called once ahead, it lies on the card in time.
  newYear(w:number,h:number,year:number,low:boolean,m:DOMMatrix){
    const im=this.art.photo,W=214*im.naturalWidth/im.naturalHeight,r={x:middle.x-W*.516,y:middle.y-107,w:W,h:214}
    const paint=(g:C)=>{g.drawImage(source(im),0,0);this.calendar.draw(g,year,low)}
    if(!this.bend){this.doc.show=(g,put)=>{put(r);g.scale(1/im.naturalWidth,1/im.naturalHeight);paint(g)};return}
    // As fine as it gets bent, so nothing is scaled down twice.
    const z=Math.min(1,W*Math.max(fine,resting(w,h).k*1.5)/im.naturalWidth),pw=Math.round(im.naturalWidth*z),ph=Math.round(im.naturalHeight*z)
    this.bend.paint([year,low,pw].join(),pw,ph,g=>{g.scale(pw/im.naturalWidth,ph/im.naturalHeight);paint(g)},r,m.e,m.f,Math.hypot(m.a,m.b))
  }
  private glow(c:C,t:number,back:boolean){
    c.save();c.globalCompositeOperation='screen'
    if(back){
      const land=Math.exp(-Math.max(0,t-cues.digit.lands)/.9)*ease(cues.digit.lands-.05,cues.digit.lands+.05,t)
      c.globalAlpha=.16+.35*land+.02*Math.sin(t*2.1)
      bloom(c,399,215,330,250,'#ffd58a66','#ff9f5a20','#ff8a4a00')
    }else{
      c.globalAlpha=ease(1.6,3.4,t)*(.55+.08*Math.sin(t*1.7)+.05*Math.sin(t*4.1))
      bloom(c,470,270,420,300,'#7e8dff3a','#5566d81c','#33409000')
      // The lamp's own circle lies on the open book, so one sees it early.
      c.globalAlpha=.62*ease(2.2,4,t)
      bloom(c,150,556,215,104,'#ffd89a78','#ffc06a42','#ff9a3a16','#ff8a2a00')
    }
    c.restore()
    const dark=1-lamp(t)
    if(dark>0){c.save();c.globalCompositeOperation='multiply';c.globalAlpha=dark;c.fillStyle='#31456e';c.fillRect(-900,-900,3000,3000);c.restore()}
  }
  private acting(t:number,low:boolean){
    if(low)return {gaze:.41,nod:0,perk:0}
    if(t<cues.window)return {gaze:.29+.04*t+.75*ease(cues.room.leave-.75,cues.room.leave+.1,t),nod:.9*ease(cues.room.leave-.5,cues.room.leave+.5,t),perk:0}
    // From the page up to the year on the tube.
    const s=t-cues.lampOn,rise=ease(2.35,3.05,s),down=cues.looksDown
    // Down again: first the eyes, then the head. The camera follows him.
    const up=rise*(1-ease(down+.14,down+.72,t)),eyes=rise*(1-ease(down,down+.4,t))
    return {gaze:.41+.02*s+.8*(1-eyes),nod:.92*(1-up)-.05*ease(3,3.2,s)*(1-ease(3.2,3.7,s)),perk:.7*ease(3.7,4.1,s)*(1-ease(5.2,7,s))}
  }
}
export {onGlass}
