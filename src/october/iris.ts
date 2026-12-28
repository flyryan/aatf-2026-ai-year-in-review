import {type C,type Point,TAU,ease,paint,tint,pulse,spot,oval} from '../overture/paint.ts'
import {edge,alpha,star} from '../september/stage.ts'
import {type Camera,opening,crown,point} from './cupola.ts'

// The apparent centre of a tilted ring is above the real centre.
// Project the leaves, their lamps and the hole itself in world space.
export const openAt=27.08,clearAt=30.08
const blades=12,step=TAU/blades
export function irisSize(t:number){
  const u=ease(openAt+.116,clearAt,t)
  const tip=opening*(.003+1.036*u)
  const turn=.053*ease(openAt-.6,openAt+.12,t)+.297*u
  return {u,tip,turn}
}
const at=(cam:Camera,a:number,r:number)=>point(cam.ring(Math.PI/2-a,r,crown))
export function hole(cam:Camera,t:number){
  const {tip,turn}=irisSize(t),open=tip>=opening
  const path=new Path2D(),n=open?64:blades
  for(let i=0;i<n;i++)path.lineTo(...at(cam,turn+TAU*i/n,Math.min(tip,opening)))
  path.closePath()
  return path
}
export function iris(c:C,cam:Camera,t:number){
  if(t>clearAt)return
  const {u,turn,tip}=irisSize(t)
  if(tip>=opening)return
  const pole=cam.project(0,crown,0)
  const k=cam.f/Math.max(.42,pole.depth)
  if(pole.depth<0||pole.y<-1.64*k*opening)return
  const lamplight=pulse(t,openAt+.18,.408)
  const r=opening+.06
  const rim=(a:number,eye:Point,x:Point,guide:Point)=>{
    const line=new Path2D()
    line.moveTo(...eye);line.quadraticCurveTo(...guide,...x)
    paint(c,line,null,k*.038,tint(c,...eye,...x,'#624125','#d8a864','#6e502b'))
    edge(c,eye,at(cam,a+step,tip),k*.049,'#cf9756')
  }
  for(let i=0;i<blades;i++){
    const a=i*step+turn,b=a+step
    const eye=at(cam,a,tip),lip=at(cam,b,tip)
    const x=at(cam,a,r)
    const guide=(angle:number)=>at(cam,angle-.262*(1-u),tip+(r-tip)*.611)
    const v=Math.sin(a+.713-cam.axis)*.5+.5
    const ink=tint(c,...eye,...x,'#111f30','#203d53',v>.5?'#385763':'#2a495a','#14243a')
    const p=new Path2D()
    p.moveTo(...eye);p.quadraticCurveTo(...guide(a),...x)
    for(let j=1;j<=7;j++)p.lineTo(...at(cam,a+j*step/7,r))
    p.quadraticCurveTo(...guide(b),...lip);p.closePath()
    paint(c,p,ink,k*.04,'#140e1b')
    // The last leaf closes the ring over the first one's rim.
    if(i===blades-1)rim(turn,lip,at(cam,b,r),guide(b))
    rim(a,eye,x,guide(a))
    alpha(c,(1-u)*(.38+.55*lamplight),()=>{
      const light=(.062+lamplight*.061)*k
      const lamp=at(cam,a+.047,tip+.21*(r-tip))
      oval(c,...lamp,light,light,'#ffe6ac')
      spot(c,...lamp,light*8,light*8,'#ffce78b0','#eb813500')
    })
  }
  if(u>.001){
    c.save();c.globalCompositeOperation='lighter'
    alpha(c,(1-u)*.57,()=>{
      spot(c,...point(pole),tip*k*1.14,tip*k*1.12,'#fff5b8e8','#75dddcbe','#5a8ffe00')
      star(c,...point(pole),tip*k*.21*lamplight)
    })
    c.restore()
  }
}
