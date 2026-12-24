// The complex points of y² + y = x³ − x form a torus. Its real points
// are two rings around it. Each multiple of P = (0, 0) lies .310541 of
// a turn further on, and lands on the opposite ring. All are rational.
import {type C,type Point,TAU,pearl,cyan,gold,line,text,oval,rect,dissolve,halo,sparkle,spot,ease,pulse,mix,edge} from './stage.ts'
import type {Art} from './stage.ts'
import {source} from '../overture/plates.ts'

export const step=.3105407,count=34
export const labels=['(0, 0)','(1, 0)','(−1, −1)','(2, −3)','(¼, −⅝)','(6, 14)']
// Six steps that can be followed one at a time. Then they come too fast to count.
export const found=(n:number)=>n<6?.78+.44*n:3.42+2.05*(1-(1-(n-6)/(count-6))**1.6)
// Shared with tools/december-torus.py, which traces the glass.
const tilt=.66,minor=.43,cs=Math.cos(tilt),sn=Math.sin(tilt)
const ring=[.62,.62+Math.PI]

type Spot={at:Point,near:number}
export function place(u:number,v:number):Spot{
  const r=1+minor*Math.cos(v),x=r*Math.cos(u),z=r*Math.sin(u),y=minor*Math.sin(v)
  // Facing the lens when the surface normal turns towards it.
  const near=Math.sin(v)*sn+Math.cos(v)*Math.sin(u)*cs
  return {at:[x,-(y*cs-z*sn)],near}
}
function thread(c:C,f:(q:number)=>Spot,n:number,color:string,width:number,front:number,back:number){
  let path=new Path2D(),side:boolean|null=null
  const lay=()=>{
    if(side===null)return
    c.save();c.globalAlpha*=side?front:back;c.lineWidth=width*(side?1:.7);c.strokeStyle=color;c.stroke(path);c.restore()
  }
  for(let i=0;i<=n;i++){
    const {at,near}=f(i/n)
    if(side!==near>0){if(side!==null){path.lineTo(...at);lay()};path=new Path2D();path.moveTo(...at);side=near>0}
    else path.lineTo(...at)
  }
  lay()
}
const turn=(t:number)=>.31*t-.5
const roll=(t:number)=>.17*Math.sin(t*.42)
export function where(n:number,t:number){
  return place(TAU*step*(n+1)+turn(t),ring[n%2]+roll(t))
}
// r is the radius to the middle of the tube. Draw in torus units.
export function donut(c:C,a:Art,t:number,r:number,names=1){
  c.save();c.scale(r,r)
  // In the arch it is a small emblem. Keep the rings and drop the crowd.
  const small=1-ease(40,150,r),px=mix(1,.42,small)/r
  c.drawImage(source(a.torus),-1.5,-1.06,3,2.12)
  const u0=turn(t),v0=roll(t)
  for(let i=0;i<20;i++)thread(c,q=>place(TAU*i/20+u0,TAU*q),46,'#b9fff3',1.3*px,.42,.12)
  for(let i=0;i<8;i++)thread(c,q=>place(TAU*q,TAU*i/8+v0+.62+TAU/16),72,'#b9fff3',1.3*px,.42,.12)
  const draw=ease(.15,1.05,t)
  if(draw>0)for(const v of ring){
    c.save();c.lineCap='round'
    thread(c,q=>place(TAU*q*draw+u0,v+v0),110,'#ffb443',11*px,.32,.12)
    thread(c,q=>place(TAU*q*draw+u0,v+v0),110,'#ffeebb',3.6*px,1,.4)
    c.restore()
  }
  for(let n=0;n<count;n++){
    const on=found(n)
    if(t<on-.3||(small>.6&&n>10))continue
    // A spark leaves the last point and crosses the glass to the next.
    if(t<on){
      if(!n)continue
      const q=ease(on-.3,on,t),from=where(n-1,t).at,to=where(n,t).at
      const bow=(u:number):Point=>[mix(from[0],to[0],u),mix(from[1],to[1],u)-.36*Math.sin(Math.PI*u)]
      if(n<9)for(let k=0;k<9;k++){
        const u=q-k*.035
        if(u>0)dissolve(c,(1-k/9)*.8,()=>oval(c,...bow(u),(4.6-k*.38)*px,(4.6-k*.38)*px,'#fff0b8'))
      }
      if(n<9)halo(c,...bow(q),.12,.12,'gold')
      continue
    }
    const {at,near}=where(n,t),hit=pulse(t,on+.03,.13),lit=near>0?1:.33
    dissolve(c,lit,()=>{
      const s=(n<6?8.6:5.6)*px
      halo(c,...at,s*(4.4+7*hit),s*(4.4+7*hit),n%2?'cyan':'gold')
      oval(c,...at,s,s,'#fffbe3',0,1.4*px,'#7b431c')
      if(hit>.05)sparkle(c,...at,(9+28*hit)*px,n)
    })
  }
  c.restore()
  if(names<=0)return
  for(let n=0;n<labels.length;n++){
    const on=found(n),{at:[x,y],near}=where(n,t)
    const show=names*ease(on+.02,on+.16,t)*(1-ease(found(n+2)-.05,found(n+2)+.3,t))*ease(-.12,.12,near)
    dissolve(c,show,()=>{
      const w=labels[n].length*17.5+30,X=x*r,Y=y*r-52
      rect(c,X-w/2,Y-27,w,43,11,'#0a2232e8',1.6,n%2?cyan:gold)
      text(c,labels[n],X,Y+6,29,pearl,'600 Jet','center')
    })
  }
}
