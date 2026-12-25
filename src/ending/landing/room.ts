import {source} from '../../overture/plates.ts'
import {type C,ease,mix,sheet,stops} from '../../overture/paint.ts'
import {watch} from '../../may/typingFace.ts'
import {Tube,onGlass} from '../../previously/tube.ts'
import {Calendar} from '../../previously/calendar.ts'
import type {Article} from '../../previously/article.ts'
import {cues,lamp} from './times.ts'
import {tapping} from './hand.ts'
import {type Bend,fine} from './bend.ts'
import type {Long} from './long.ts'
import {seat} from './seat.ts'

// The room of film 0:23, in the same thousand units as May's painting. The long
// room around it, with the window, and he on his stool come from long.ts.
export const world={wide:{x:-303.8,y:-116.1,w:1684,h:902.7},tall:{x:0,y:-257.8,w:1000,h:1269.5}}
export type RoomArt=Record<'near'|'tail'|'empty'|'photo'|'arm'|'behind',HTMLImageElement>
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
// All of it: window, lamp, page, monitor, and he with his stool.
export function whole(w:number,h:number):Eye{
  if(w/h<1.01)return {k:w/960,x:548,y:372}
  const k=Math.max(h/945,w/2110)
  return {k,x:w/h<1.6?545:515,y:475}
}
// Closer, on what matters when the lamp goes out: window, lamp, page, he.
export function middling(w:number,h:number):Eye{
  const a=w/h
  if(a<1.01)return {k:w/985,x:158,y:262}
  const k=Math.max(h/760,w/2000)
  return {k,x:a<1.6?70:35+(a-1.78)*170,y:357}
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
const blank='#02060c'
class Doc{
  show:Show=()=>{}
  tube(){return {x:0,y:0,z:1,k:1}}
  page(c:C,X:number,Y:number,z:number,w:number,h:number){
    c.save()
    c.fillStyle=blank;c.fillRect(0,0,w,h)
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
  constructor(private art:RoomArt,private long:Long,private bend?:Bend){bend?.into(this.tube)}
  resize(c:C,w:number,h:number){
    this.tube.reset()
    this.shade=stops(c.createRadialGradient(w*.47,h*.46,Math.min(w,h)*.18,w*.5,h*.48,Math.hypot(w,h)*.55),['#130f0800','#100c0b02','#160c0d18','#0a050850'])
  }
  vignette(c:C,w:number,h:number,level:number){
    c.save();c.globalAlpha=level;c.fillStyle=this.shade!;c.fillRect(0,0,w,h);c.restore()
  }
  // One camera, one place. It backs out of the tube to the whole room, follows
  // him along the desk, and stands closer when the lamp goes out.
  eye(w:number,h:number,t:number):Eye{
    const all=whole(w,h),first=cues.scoot[0].start,settled=cues.room.leave
    if(t<17){
      const u=ease(.35,cues.room.wide,t),far=between(inside(w,h),wide(w,h),u*(1.7-.7*u))
      const out=between(far,all,ease(cues.room.wide-1.1,first,t))
      const go=ease(first-.1,settled+.5,t)
      return {k:out.k*(1+.10*go),x:out.x-(w/h<1.01?70:95)*go,y:out.y-14*go}
    }
    if(t<cues.window){
      const m=middling(w,h)
      return {...m,k:m.k*(1+.04*ease(cues.lampOff-1,cues.word.first,t))}
    }
    // Back along the desk with him, and in on the year.
    const rest=resting(w,h),phone=w/h<1.01,near:Eye={k:rest.k*(phone?1.10:1.12),x:rest.x+(phone?-10:-14),y:rest.y+(phone?10:18)}
    const start={...all,x:all.x-(phone?170:60)*(1-ease(cues.back+.2,cues.scoot[7].start,t))}
    const s=Math.max(0,Math.min(1,(t-cues.keys)/(cues.page.leave+.4-cues.keys)))
    return between(between(start,near,ease(cues.scoot[6].start,cues.keys+1.1,t)),rest,1-(1-s)**2.2)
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
  draw(c:C,w:number,h:number,t:number,camera:DOMMatrix,zoom:number,low:boolean,film?:(seconds:number,w:number,h:number)=>HTMLCanvasElement,level=1,sheet?:DOMMatrix){
    const back=t>=cues.window,here=seat(t,low).pose==='here'
    this.long.room(c,w,h,t,camera,level,sheet)
    c.save()
    c.globalAlpha=level
    c.transform(camera.a,camera.b,camera.c,camera.d,camera.e,camera.f)
    const inv=camera.inverse(),quad=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>inv.transformPoint({x,y}))
    const left=Math.min(...quad.map(p=>p.x))-3,top=Math.min(...quad.map(p=>p.y))-3
    const right=Math.max(...quad.map(p=>p.x))+3,bottom=Math.max(...quad.map(p=>p.y))+3
    if(here){
      this.painted(c,left,top,right,bottom)
      const {gaze,nod,perk}=this.acting(t,low)
      if(!back&&right>445)this.arm(c,t,low)
      if(right>550)this.head(c,g=>watch(g,gaze,this.art.near,this.art.empty,back?.2:.3+.4*ease(1.5,4,t),undefined,nod,perk,[]))
      this.cut(c,this.art.tail,{x:940,y:200,w:240,h:560},left,top,right,bottom)
    }
    // By the light of the window alone the tube is the painted dark one.
    if(lamp(t)>.5){
      const u=back?1:ease(.1,2.9,t),asleep=t>17&&t<cues.keys
      if(asleep){this.bend?.sleep(blank);this.doc.show=()=>{}}
      else if(back)this.newYear(w,h,1.7-1.25*Math.max(0,Math.min(1,(t-cues.digit.start)/(cues.digit.lands-cues.digit.start))),low,c.getTransform(),low?1:Math.min(1,(t-cues.keys)/.45))
      else if(film){
        const r=this.news(w,h,t,{left,top,right,bottom},u),share=r.w*zoom/w,s=share>.52?1:.5
        const W=Math.round(w*s),H=Math.round(h*s)
        if(this.bend){const m=c.getTransform();this.bend.show(film,t,W,H,r,m.e,m.f,u===0&&r.x<left+3.5&&r.y<top+3.5&&r.x+r.w>right-3.5&&r.y+r.h>bottom-3.5)}
        else{const frame=film(t,W,H);this.doc.show=(g,put)=>{put(r);g.drawImage(frame,0,0,1,1)}}
      }
      // A hair of focus keeps the tube from holding one frame for good.
      this.tube.draw(c,this.doc as unknown as Article,{left,right,top,bottom},zoom,w,h,u,1e-6,ease(.3,3.1,back?9:t))
      this.bend?.hide()
    }
    this.glow(c,t,back)
    if(here)this.floor(c,left,right,bottom)
    c.restore()
  }
  // He, in front of everything that lies on the desk, and what his arms throw on it.
  him(c:C,w:number,h:number,t:number,camera:DOMMatrix,low:boolean,level=1){
    const {pose}=seat(t,low)
    if(pose==='here'||level<=0)return
    this.long.him(c,w,h,t,camera,low,level)
    c.save();c.globalAlpha=level;c.transform(camera.a,camera.b,camera.c,camera.d,camera.e,camera.f)
    const inv=camera.inverse(),a=inv.transformPoint({x:0,y:h}),b=inv.transformPoint({x:w,y:h})
    this.floor(c,Math.min(a.x,b.x)-300,Math.max(a.x,b.x)+300,Math.max(a.y,b.y)+3);c.restore()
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
  // May's own painting of him at the keyboard, as sharp as the first pictures
  // need it. Around it the long room goes on in the same light.
  private painted(c:C,left:number,top:number,right:number,bottom:number){
    this.cut(c,this.art.near,world.tall,left,top,right,bottom)
  }
  private cut(c:C,image:HTMLImageElement,at:Rect,left:number,top:number,right:number,bottom:number){
    const im=source(image),k=im.width/at.w,l=im.height/at.h
    const x=Math.max(left,at.x),y=Math.max(top,at.y),r=Math.min(right,at.x+at.w),b=Math.min(bottom,at.y+at.h)
    if(r-x<1||b-y<1)return
    c.drawImage(im,(x-at.x)*k,(y-at.y)*l,(r-x)*k,(b-y)*l,x,y,r-x,b-y)
  }
  // Where the painting ends the light ends too.
  private floor(c:C,left:number,right:number,bottom:number){
    if(bottom<=790)return
    const g=c.createLinearGradient(0,790,0,1008)
    g.addColorStop(0,'#070b1400');g.addColorStop(.5,'#070b1482');g.addColorStop(1,'#070b14')
    c.fillStyle=g;c.fillRect(left,790,right-left,bottom-788)
  }
  // The New Year's painting of a year ago and its calendar, on the tube. `year` runs as
  // in src/previously/calendar.ts. Called once ahead, it lies on the card in time.
  newYear(w:number,h:number,year:number,low:boolean,m:DOMMatrix,awake=1){
    const im=this.art.photo,W=214*im.naturalWidth/im.naturalHeight,r={x:middle.x-W*.516,y:middle.y-107,w:W,h:214}
    // An old tube takes a moment to light up.
    const on=awake>=1?1:Math.round(ease(0,1,awake)*20)/20
    const paint=(g:C)=>{
      g.drawImage(source(im),0,0);this.calendar.draw(g,year,low)
      if(on<1){g.save();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1-on;g.fillStyle='#02060c';g.fillRect(0,0,g.canvas.width,g.canvas.height);g.restore()}
    }
    if(!this.bend){this.doc.show=(g,put)=>{put(r);g.scale(1/im.naturalWidth,1/im.naturalHeight);paint(g)};return}
    // As fine as it gets bent, so nothing is scaled down twice.
    const z=Math.min(1,W*Math.max(fine,resting(w,h).k*1.5)/im.naturalWidth),pw=Math.round(im.naturalWidth*z),ph=Math.round(im.naturalHeight*z)
    this.bend.paint([year,low,pw,on].join(),pw,ph,g=>{g.scale(pw/im.naturalWidth,ph/im.naturalHeight);paint(g)},r,m.e,m.f,Math.hypot(m.a,m.b))
  }
  private glow(c:C,t:number,back:boolean){
    c.save();c.globalCompositeOperation='screen'
    if(lamp(t)<.99&&!back)c.globalAlpha=0
    else if(back){
      const land=Math.exp(-Math.max(0,t-cues.digit.lands)/.9)*ease(cues.digit.lands-.05,cues.digit.lands+.05,t)
      c.globalAlpha=(.16+.35*land+.02*Math.sin(t*2.1))*ease(cues.keys,cues.keys+.6,t)
      bloom(c,399,215,330,250,'#ffd58a66','#ff9f5a20','#ff8a4a00')
    }else{
      c.globalAlpha=ease(1.6,3.4,t)*(t>17?0:1)*(.55+.08*Math.sin(t*1.7)+.05*Math.sin(t*4.1))
      bloom(c,470,270,420,300,'#7e8dff3a','#5566d81c','#33409000')
      // The lamp's own circle lies on the open book, so one sees it early.
      c.globalAlpha=.62*ease(2.2,4,t)
      bloom(c,150,556,215,104,'#ffd89a78','#ffc06a42','#ff9a3a16','#ff8a2a00')
    }
    c.restore()
  }
  private acting(t:number,low:boolean){
    if(low)return {gaze:.41,nod:0,perk:0}
    // He watches the news. Then he looks over to the page.
    if(t<cues.window){const over=ease(cues.looksOver,cues.looksOver+.5,t);return {gaze:.29+.04*Math.min(t,7)+.75*over,nod:.9*ease(cues.looksOver+.1,cues.looksOver+.6,t),perk:0}}
    // His paws are on the keys, his eyes on the tube, and the year turns.
    const s=t-cues.keys,down=cues.looksDown,rise=ease(-.55,-.05,s)
    // Down again: first the eyes, then the head. The camera follows him.
    const up=rise*(1-ease(down+.14,down+.72,t)),eyes=rise*(1-ease(down,down+.4,t)),land=t-cues.digit.lands
    return {gaze:.41+.02*s+.8*(1-eyes),nod:.92*(1-up)-.05*ease(-.1,.1,s)*(1-ease(.1,.6,s)),perk:.7*ease(0,.4,land)*(1-ease(.9,2,land))}
  }
}
export {onGlass}
