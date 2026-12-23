import {type C,type Ink,type Point,sheet,spot,paint,scaled,TAU,mix} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

export type View={w:number,h:number,q:number,portrait:boolean}
export function view(width:number,height:number):View{
  const q=Math.min(width/730,height/900)
  return {w:width/q,h:height/q,q,portrait:width/height<1.16}
}

export function dissolve(c:C,a:number,pass:()=>void){
  if(a<.0005)return
  c.save()
  c.globalAlpha*=Math.min(1,a)
  pass()
  c.restore()
}
export function line(c:C,[x,y]:Point,[u,v]:Point,width:number,color:Ink){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
}
export function pen(c:C,p:Point[],fill?:Ink|null,width=0,stroke:Ink='#18111a'){
  const path=new Path2D()
  path.moveTo(...p[0])
  for(let i=1;i<p.length;i++)path.lineTo(...p[i])
  path.closePath()
  return paint(c,path,fill,width,stroke)
}
export function vignette(c:C,{w,h}:View,level=.45){
  const shade=c.createRadialGradient(w*.52,h*.48,Math.min(w,h)*.17,w*.5,h*.5,Math.hypot(w,h)*.53)
  shade.addColorStop(0,'#0a122000');shade.addColorStop(.59,'#07112325');shade.addColorStop(1,'#080e21ee')
  dissolve(c,level,()=>{c.fillStyle=shade;c.fillRect(0,0,w,h)})
}

// Cubic Hermite tracks, in film seconds. The tangent is velocity in
// world units per second, so velocity survives every matched camera move.
export type Key=[seconds:number,value:number,velocity?:number]
export function track(t:number,keys:Key[]):number{
  if(t<=keys[0][0])return keys[0][1]
  for(let i=1;i<keys.length;i++){
    const [end,b,n=0]=keys[i]
    if(end<t)continue
    const [start,a,m=0]=keys[i-1],span=end-start,u=sat((t-start)/span)
    return mix(a,b,u*u*(3-2*u))+span*u*(1-u)*((1-u)*m-u*n)
  }
  return keys[keys.length-1][1]
}

const lamps=new Map<string,HTMLCanvasElement>()
export function halo(c:C,x:number,y:number,rx:number,ry:number,kind='gold'){
  if(rx<=0||ry<=0)return
  let lamp=lamps.get(kind)
  if(!lamp){
    const colors=kind==='cyan'?['#afffffed','#5cf9ff86','#2b9ffd35','#2f89ff11','#0059ef00']:
      kind==='rose'?['#ffe0cdff','#ff977b99','#f657533b','#b2195122','#cd145000']:
      kind==='white'?['#fffffffa','#fff9ef78','#ffde9a36','#ffce7717','#ffde7400']:
      ['#fff6bffa','#ffcb6c88','#ffa8383a','#ff830c17','#fa630000']
    const target=sheet(256,256)
    spot(target,128,128,128,128,...colors)
    lamp=target.canvas;lamps.set(kind,lamp)
  }
  scaled(c,lamp,0,0,256,256,x-rx,y-ry,2*rx,2*ry)
}
let glint:Path2D
function jewel(){return glint??=new Path2D('M0 -1 C.074 -.22 .11 -.071 .82 0 C.11 .071 .074 .22 0 1 C-.074 .22 -.11 .071 -.82 0 C-.11 -.071 -.074 -.22 0 -1Z')}
export function sparkle(c:C,x:number,y:number,r:number,angle=0,color='#fffcda'){
  if(r<.01)return
  c.save();c.translate(x,y);c.rotate(angle%TAU);c.scale(r,r)
  c.fillStyle=color;c.fill(jewel());c.restore()
}
export function flash(c:C,v:View,a:number,color='#fff9da'){
  dissolve(c,a,()=>{c.fillStyle=color;c.fillRect(0,0,v.w,v.h)})
}
