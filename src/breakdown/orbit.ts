import {Vector3} from 'three'
import type {Clear} from './api.ts'

// Where the reader stands. The hands move a goal and the eye follows it.
export const fov=30
const k=Math.tan(fov*Math.PI/360),{sin,cos,min,max,exp}=Math
const clamp=(v:number,a:number,b:number)=>max(a,min(b,v))
type Place={x:number,y:number,z:number,yaw:number,pitch:number,far:number}
export type Point=readonly [number,number,number]
// What has to fit: the corners of the page, the top of the tree, the moon.
const all:Point[]=[[-18,0,-11.5],[18,0,-11.5],[-18,0,11.6],[18,0,11.6],[5.7,17.6,-9],[2.9,12.4,-4.4],[-3,5,-9]]
// On a phone the poem is on the sheet, so the town can come closer.
const town:Point[]=[[-4.6,0,-9],[16.6,0,-9],[-4.6,0,10.4],[16.6,0,10.4],[5.7,16.4,-9],[2.9,12,-4.4]]
const front={yaw:.2,pitch:.45},middle=new Vector3(3,3,0)
export class Orbit{
  private goal:Place={x:0,y:0,z:0,yaw:0,pitch:0,far:60}
  private is?:Place
  private near=1
  private far0=60
  private moved=false
  private w=1;private h=1
  private clear:Clear={left:0,top:0,width:1,height:1}
  constructor(){this.home()}
  resize(w:number,h:number,clear:Clear){
    this.w=w;this.h=h;this.clear=clear
    this.fit()
  }
  // As close as it can be with every point inside the clear part. The eye
  // turns round a place in the middle of the town.
  private frame(points:readonly Point[],yaw:number,pitch:number,about:Vector3){
    const {width,height}=this.clear,kx=k*width/this.h,ky=k*height/this.h
    const back=new Vector3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)),right=new Vector3(cos(yaw),0,-sin(yaw)),up=back.clone().cross(right)
    let a=-1e9,b=-1e9,c=-1e9,d=-1e9
    const p=new Vector3()
    for(const o of points){
      p.set(...o)
      const x=p.dot(right),y=p.dot(up),z=p.dot(back)
      a=max(a,x+kx*z);b=max(b,-x+kx*z);c=max(c,y+ky*z);d=max(d,-y+ky*z)
    }
    const depth=about.dot(back)
    return {at:right.multiplyScalar((a-b)/2).addScaledVector(up,(c-d)/2).addScaledVector(back,depth),
      far:max((a+b)/2/kx,(c+d)/2/ky)*1.03-depth}
  }
  // The whole page, or something between that and the town alone.
  private fit(){
    const {width:a,height:b}=this.clear,tall=clamp((1.2-a/b)/.4,0,1)
    const wide=this.frame(all,front.yaw,front.pitch,middle),close=this.frame(town,front.yaw,front.pitch,middle)
    wide.at.lerp(close.at,tall);this.far0=wide.far+(close.far-wide.far)*tall
    if(!this.moved){const {x,y,z}=wide.at;Object.assign(this.goal,{x,y,z})}
  }
  home(){
    this.near=1;this.moved=false
    Object.assign(this.goal,front)
    this.fit()
  }
  turn(turn:number,tilt:number){this.goal.yaw+=turn;this.goal.pitch=clamp(this.goal.pitch+tilt,.1,1.42)}
  // Closer, towards whatever is under the fingers.
  zoom(by:number,to?:Vector3){
    const was=this.near;this.near=clamp(was*by,.62,9)
    const g=this.goal,s=1-was/this.near
    if(this.near<=1){this.moved=false;this.fit();return}
    if(!to||s<0)return
    this.moved=true
    g.x=clamp(g.x+(to.x-g.x)*s,-17,17);g.y=clamp(g.y+(to.y-g.y)*s,.4,14);g.z=clamp(g.z+(to.z-g.z)*s,-12,12)
  }
  // Somewhere else to look for a while. The hands still turn and zoom.
  look(points:readonly Point[],about:Vector3,ease=1){
    const {at,far}=this.frame(points,this.goal.yaw,this.goal.pitch,about),g=this.goal
    g.x+=(at.x-g.x)*ease;g.y+=(at.y-g.y)*ease;g.z+=(at.z-g.z)*ease;g.far+=(far/this.near-g.far)*ease
  }
  aim(yaw:number,pitch:number){this.goal.yaw=yaw;this.goal.pitch=pitch}
  step(dt:number,still:boolean,framed=true){
    if(framed)this.goal.far=this.far0/this.near
    this.is??={...this.goal}
    const q=still?1:1-exp(-dt*7.5),a=this.is,b=this.goal
    for(const n of ['x','y','z','yaw','pitch'] as const)a[n]+=(b[n]-a[n])*q
    a.far*=(b.far/a.far)**q
  }
  // Be there already, for the first frame.
  settle(){this.is=undefined}
  get angles(){const {yaw,pitch}=this.is??this.goal;return {yaw,pitch}}
  get far(){return this.is?.far??this.goal.far}
  view(sway=0){
    const {x,y,z,yaw,pitch,far}=this.is??this.goal,t=yaw+sway,at=new Vector3(x,y,z)
    return {at,eye:new Vector3(x+far*sin(t)*cos(pitch),y+far*sin(pitch),z+far*cos(t)*cos(pitch))}
  }
  // The middle of the picture sits in the middle of the clear part. In canvas
  // pixels: the whole picture, then the window that is drawn.
  window(ratio:number):[number,number,number,number,number,number]{
    const {left,top,width,height}=this.clear,W=this.w*ratio,H=this.h*ratio
    return [W,H,(this.w/2-left-width/2)*ratio,(this.h/2-top-height/2)*ratio,W,H]
  }
  // Half of what the clear part shows at this distance, across and up.
  shows(far:number):[number,number]{return [far*k*this.clear.width/this.h,far*k*this.clear.height/this.h]}
}
