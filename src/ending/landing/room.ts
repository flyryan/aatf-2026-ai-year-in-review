import {source} from '../../overture/plates.ts'
import {type C,ease,mix,sheet,stops} from '../../overture/paint.ts'
import {Tube,onGlass} from '../../previously/tube.ts'
import {Calendar} from '../../previously/calendar.ts'
import type {Article} from '../../previously/article.ts'
import {upright} from '../shape.ts'
import {cues,lamp,golden} from './times.ts'
import {type Bend,fine,rate} from './bend.ts'
import {at as presses,roll,stands} from './eve.ts'

// The room of film 0:23, in the same thousand units as May's painting. The camera's
// place and the desk in metres are in space.ts, the paintings in long.ts.
export type RoomArt=Record<'near'|'photo',HTMLImageElement>
export type Eye={k:number,x:number,y:number}
type Rect={x:number,y:number,w:number,h:number}
type Edges={left:number,top:number,right:number,bottom:number}

const middle={x:399,y:220}
// The pad on the desk: a true rectangle in the measured room, 25 by 15.2 cm wide and
// 17 by 23.2 cm upright. These are its corners in the picture, in room units, from the
// upper left one around.
export const corners=(phone:boolean):readonly (readonly [number,number])[]=>phone?[[3,543.4],[172.7,495.1],[308.9,567.7],[125.7,634.1]]:[[-22.8,563.2],[227.7,490],[316.4,534],[53,623.7]]
// The same without perspective, at most five units off.
export const placement=(phone:boolean)=>new DOMMatrix(phone?[.4304,-.14,.2312,.1458,-.37,547.93]:[.3618,-.1147,.1908,.1212,-25.99,567.33])
// Close enough that the frame lies inside the glass.
export const inside=(w:number,h:number):Eye=>({k:Math.max(w/200,h/164),...middle})
export function wide(w:number,h:number):Eye{
  const phone=upright(w,h),k=phone?w/838:Math.min(w/1000,h/606)
  return {k,x:Math.min(phone?440:484,1000-w/(2*k)),y:phone?318:314}
}
export function resting(w:number,h:number):Eye{
  if(upright(w,h))return {k:w/840,x:438,y:372}
  const k=Math.min(w/1106,h/622)
  return {k,x:474,y:334}
}
// What has to be in the frame, in room units, left, top, right and bottom; and where the
// rest of the screen goes: -.5 all of it to the left or up, .5 right or down.
const frames={
  room:[[-105,-105,1400,745,0,-.12],[-20,-100,1130,760,0,0]],
  over:[[-125,-60,1290,745,-.05,-.12],[-22,-60,1020,760,0,0]],
  click:[[-110,-62,1060,672,.05,-.10],[-20,-60,930,690,0,-.02]],
  burst:[[-60,-365,1490,690,-.06,-.10],[0,-440,1300,690,0,-.03]],
  turned:[[-40,-70,1150,700,0,-.1],[20,-70,1010,760,0,0]],
  year:[[10,60,940,592,0,0],[70,60,850,640,0,.02]]
} as const
export function framed(name:keyof typeof frames,w:number,h:number,closer=1):Eye{
  const [x0,y0,x1,y1,sx,sy]=frames[name][upright(w,h)?1:0],a=w/h,W=Math.max(x1-x0,(y1-y0)*a),H=W/a
  return {k:w/W*closer,x:(x0+x1)/2+sx*(W-(x1-x0)),y:(y0+y1)/2+sy*(H-(y1-y0))}
}
// From one place to the other at an even speed: `starts` and `stops` say which part of the
// time it needs to get going and to slow down.
function glides(from:number,to:number,starts:number,stops:number,t:number){
  const u=Math.min(1,Math.max(0,(t-from)/(to-from))),soft=(x:number)=>x**3-x**4/2
  const gone=starts*soft(Math.min(1,u/starts))+Math.max(0,Math.min(u,1-stops)-starts)+stops*(.5-soft(Math.min(1,(1-u)/stops)))
  return gone/(1-starts/2-stops/2)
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
  private tube=new Tube()
  private doc=new Doc()
  private calendar=new Calendar()
  private shade?:CanvasGradient
  private monitor?:HTMLCanvasElement
  constructor(private art:RoomArt,private bend?:Bend){bend?.into(this.tube)}
  resize(c:C,w:number,h:number){
    this.tube.reset()
    this.shade=stops(c.createRadialGradient(w*.47,h*.46,Math.min(w,h)*.18,w*.5,h*.48,Math.hypot(w,h)*.55),['#130f0800','#100c0b02','#160c0d18','#0a050850'])
  }
  vignette(c:C,w:number,h:number,level:number){
    c.save();c.globalAlpha=level;c.fillStyle=this.shade!;c.fillRect(0,0,w,h);c.restore()
  }
  // What of the picture is in the frame, as long as the camera is in its first place. It
  // backs out of the tube to the whole room, leans after him, and stays with the light.
  eye(w:number,h:number,t:number):Eye{
    const [goes]=cues.scoot,at=(name:keyof typeof frames,closer=1)=>framed(name,w,h,closer)
    if(t<cues.rise[0]){
      const u=ease(.35,cues.room.wide,t)
      return between(between(inside(w,h),at('room'),u*(1.7-.7*u)),at('over'),ease(goes.start-.1,cues.room.leave+.3,t))
    }
    if(t<cues.close){
      // It is closest when the lamp clicks, stands while the room is dark, and goes to
      // the window once his head has turned there.
      const on=between(at('click',1+.0157*ease(cues.rise[1]-.2,cues.lampOff,t)),at('burst'),glides(...cues.aside as [number,number],.28,.62,t))
      return {...on,k:on.k*(1+.03*ease(cues.window,cues.window+3.6,t))}
    }
    // From the window back to the desk with him, and in on the year.
    const year=between(at('turned'),at('year'),ease(cues.turned-.5,cues.digit.lands+.6,t))
    // It starts as it left him at the window, and goes along with him.
    const left=at('burst')
    return between({...left,k:left.k*1.03},between({...year,k:year.k*(1+.08*ease(cues.digit.start-.8,cues.nod+.2,t))},resting(w,h),ease(cues.digit.lands+.6,cues.page.leave+.4,t)),glides(...cues.along as [number,number],.36,.44,t))
  }
  // The film's last picture fills the frame, then the frame turns out to be a tube.
  // As long as nothing is bent it lies on the screen pixel for pixel.
  private news(w:number,h:number,t:number,view:{left:number,top:number,right:number,bottom:number},bow:number){
    if(upright(w,h)){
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
  // May's own painting of the monitor, as sharp as the first pictures need it. It is
  // the same drawing as in the room's painting, and gives way to that one.
  sharp(c:C,t:number){
    const level=1-ease(1.8,3.6,t)
    if(level<=0)return
    const m=this.monitor??=this.cutOut()
    c.save();c.globalAlpha=level;c.drawImage(m,around.x,around.y,around.w,around.h);c.restore()
  }
  cutOut(){
    const im=this.art.near,k=im.naturalWidth/1000,c=sheet(around.w*k,around.h*k),{width:w,height:h}=c.canvas
    c.drawImage(source(im),around.x*k,(around.y+257.8)*k,w,h,0,0,w,h)
    c.globalCompositeOperation='destination-in'
    for(const [x,y,X,Y] of [[0,0,1,0],[1,0,0,0],[0,0,0,1],[0,1,0,0]]){
      const g=c.createLinearGradient(x*w,y*h,X*w,Y*h)
      g.addColorStop(0,'#0000');g.addColorStop(.07,'#000');c.fillStyle=g;c.fillRect(0,0,w,h)
    }
    return this.monitor=c.canvas
  }
  // What stands on the tube, in room units. It is on until the lamp goes off and again for
  // the new year; between the two it is the painted dark one.
  shows=(t:number)=>t<=cues.lampOff||t>=cues.keys
  glass(c:C,w:number,h:number,t:number,zoom:number,{left,top,right,bottom}:Edges,low:boolean,film:(seconds:number,w:number,h:number)=>HTMLCanvasElement){
    const back=t>=cues.keys,u=back?1:ease(.1,2.9,t)
    if(!back&&t>=stands&&this.bend)this.bend.turn(roll(t),zoom)
    else if(back)this.newYear(w,h,1.7-1.25*Math.max(0,Math.min(1,(t-cues.digit.start)/(cues.digit.lands-cues.digit.start))),low,c.getTransform(),low?1:Math.min(1,(t-cues.keys)/.45))
    else{
      const r=this.news(w,h,t,{left,top,right,bottom},u),share=r.w*zoom/w,s=share>.52?1:.5
      const W=Math.round(w*s),H=Math.round(h*s)
      if(this.bend){const m=c.getTransform();this.bend.show(film,Math.min(t,presses),W,H,r,m.e,m.f,u===0&&r.x<left+3.5&&r.y<top+3.5&&r.x+r.w>right-3.5&&r.y+r.h>bottom-3.5,Math.round(presses*rate));if(t>presses)this.bend.turn(roll(t),zoom)}
      else{const frame=film(t,W,H);this.doc.show=(g,put)=>{put(r);g.drawImage(frame,0,0,1,1)}}
    }
    // A hair of focus keeps the tube from holding one frame for good.
    this.tube.draw(c,this.doc as unknown as Article,{left,right,top,bottom},zoom,w,h,u,1e-6,ease(.3,3.1,back?9:t))
    this.bend?.hide()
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
  // The tube's light round it. In room units.
  glow(c:C,t:number){
    c.save();c.globalCompositeOperation='screen'
    for(const [much,x,y,rx,ry,...colors] of glows(t)){c.globalAlpha=much;bloom(c,x,y,rx,ry,...colors)}
    c.restore()
  }
}
// How much of it, where, how wide and high, and its colour from the middle to the edge. While
// the camera flies the card draws it with the room (long.ts), only the first of them.
export function glows(t:number):(readonly [much:number,x:number,y:number,rx:number,ry:number,middle:string,half:string,edge:string])[]{
  if(t>=cues.keys){
    const g=golden(t),on=ease(cues.keys,cues.keys+.6,t)*(.24+.35*g*Math.exp(-Math.max(0,t-cues.digit.lands)/.9)+.02*Math.sin(t*2.1))
    return ([[on*g,399,215,330,250,'#ffd58a66','#ff9f5a20','#ff8a4a00'],[on*(1-g),399,215,330,250,'#8fccff66','#4f8fe020','#2f60c000']] as const).filter(([much])=>much>0)
  }
  const much=ease(1.6,3.4,t)*(.55+.08*Math.sin(t*1.7)+.05*Math.sin(t*4.1))*lamp(t)
  return much>.002?[[much,470,270,420,300,'#7e8dff3a','#5566d81c','#33409000']]:[]
}
// Where May's monitor is cut out of her painting.
const around={x:142,y:58,w:420,h:396}
export {onGlass}
