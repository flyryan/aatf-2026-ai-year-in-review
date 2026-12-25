import {Matrix4,Quaternion,Vector3} from 'three'
import {position,type Hand} from '../../may/keyboard.ts'
import {mix} from '../../stage/math.ts'

// The painting of the room is 1000 units wide. Its keyboard has a true
// perspective: the two directions of its rows meet the horizon at (1725,118)
// and (-859,-399). That gives the painter's lens, and with it a place in
// space for everything that lies on the desk.
export interface Window{left:number,top:number,w:number,h:number,scale:number}
export const wide:Window={left:-100,top:-74,w:1100,h:618.75,scale:3.2/1100}
export const tall:Window={left:236,top:-246,w:694,h:1030,scale:1.62/694}
const lens=1246.6,px=500,py=281.25
const unit=(x:number,y:number,z:number)=>new Vector3(x,y,z).normalize()
const along=unit(1725-px,118-py,lens),back=unit(-859-px,-399-py,lens)
const normal=new Vector3().crossVectors(along,back).normalize()
const level=.97*((520-px)/lens*normal.x+(455-py)/lens*normal.y+normal.z)
// How far away the desk is at a point of the painting. 1 is the glass.
export const desk=(u:number,v:number)=>level/((u-px)/lens*normal.x+(v-py)/lens*normal.y+normal.z)

// The same for a shader: one over it is this times (u, v, 1).
export const ground=[normal.x/lens/level,normal.y/lens/level,(normal.z-(px*normal.x+py*normal.y)/lens)/level] as const
// How high the caps of the keys stand above the desk.
export const capsHigh=5.4

export class Space{
  // The one place from which every layer and every bone falls on the painting.
  readonly eye:Vector3
  readonly up=new Vector3(normal.x,-normal.y,-normal.z).multiplyScalar(-1).normalize()
  readonly window:Window
  constructor(window:Window){
    this.window=window
    const {left,top,w,h,scale}=window
    this.eye=new Vector3((px-left-w/2)*scale,-(py-top-h/2)*scale,lens*scale)
    if(this.up.y<0)this.up.negate()
  }
  // Metres from the middle of the pane. `far` 1 lies in the glass, less is nearer.
  at(u:number,v:number,far=1,to=new Vector3()){
    const {left,top,w,h,scale}=this.window,e=this.eye
    const x=(u-left-w/2)*scale,y=-(v-top-h/2)*scale
    return to.set(e.x+(x-e.x)*far,e.y+(y-e.y)*far,e.z*(1-far))
  }
  // Above the keys by `high` units.
  over(u:number,v:number,high:number,to=new Vector3()){
    return this.at(u,v,desk(u,v+high),to)
  }
  // The other way: where a point falls on the painting, and how far away it is.
  look(p:Vector3):[u:number,v:number,far:number]{
    const {left,top,w,h,scale}=this.window,e=this.eye,far=1-p.z/e.z
    return [(e.x+(p.x-e.x)/far)/scale+left+w/2,-(e.y+(p.y-e.y)/far)/scale+top+h/2,far]
  }
  get keys(){return this.at(520,455,desk(520,455))}
  // The desk is level while the hands are only light. As the picture closes,
  // the whole set comes upright around the middle of the keyboard.
  tilt(k:number){
    const q=new Quaternion().setFromUnitVectors(this.up,new Vector3(0,1,0)).slerp(new Quaternion(),1-k),c=this.keys
    return new Matrix4().makeTranslation(c.x,c.y,c.z).multiply(new Matrix4().makeRotationFromQuaternion(q)).multiply(new Matrix4().makeTranslation(-c.x,-c.y,-c.z))
  }
}

export interface Digit{knuckle:Vector3,bend:Vector3,tip:Vector3,press:number}
export interface Limb{shoulder:Vector3,elbow:Vector3,wrist:Vector3,digits:Digit[],near:boolean}
// Where each knuckle sits in the drawing of a paw at rest: see paws.ts.
const knuckles={
  left:{outside:[513,441],middle:[518,433],index:[538,432],thumb:[543,444]},
  right:{outside:[625,391],middle:[611,391],index:[604,393],thumb:[628,428]}
} as const
const names=['outside','middle','index','thumb'] as const
export const limb=():Limb=>({shoulder:new Vector3(),elbow:new Vector3(),wrist:new Vector3(),near:true,
  digits:names.map(()=>({knuckle:new Vector3(),bend:new Vector3(),tip:new Vector3(),press:0}))})
// The real joints of the film's rig at any moment, given their depth.
export function pose(s:Space,t:number,hand:Hand,to:Limb){
  const p=position(t,hand),near=hand==='left',j=p.joints
  to.near=near
  const [wx,wy]=j.wrist,[sx,sy]=j.shoulder,[ex,ey]=j.elbow
  const wristFar=desk(wx,wy+(near?30:26)),shoulderFar=near?.775:.90
  s.at(wx,wy,wristFar,to.wrist);s.at(sx+(near?10:4),sy+(near?14:16),shoulderFar,to.shoulder)
  // The elbow of the drawing hangs a little below the one that is solved.
  s.at(ex+(near?14:-6),ey+(near?16:2),mix(shoulderFar,wristFar,near?.40:.44)-.012,to.elbow)
  names.forEach((name,i)=>{
    const f=p.fingers[name],[kx,ky]=knuckles[hand][name],d=to.digits[i],high=near?25:23
    const lift=(1-f.press)*(name==='thumb'?4:6)
    s.over(kx+p.x,ky+p.y,high,d.knuckle)
    s.over(f.x,f.y-1,lift+1,d.tip)
    // The middle joint rides above the straight line, the way a digit curls.
    const bx=mix(kx+p.x,f.x,.60),by=Math.min(mix(ky+p.y,f.y,.35)-7,f.y-13)
    s.over(bx,by,mix(high,lift,.38)+9,d.bend)
    d.press=f.press
  })
  return to
}
