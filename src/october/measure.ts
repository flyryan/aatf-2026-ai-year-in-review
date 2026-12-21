import {type C,type Point,ease,TAU,tint,spot,pulse,oval,paint,windowed} from '../overture/paint.ts'
import {alpha,star} from '../september/stage.ts'
import {glass} from './cupola.ts'

// The numbers sit on their own arc, apart from the zeros on the glass.
// One traveling light passes all nine. Only the four primes stay lit.
const pitch=.299,period=.28,radius=265
export const numbers=[1,2,3,4,5,6,7,8,9]
export const primes=[2,3,5,7]
export const reaches=(n:number)=>82.88+period*(n-1)
const polar=(angle:number,r:number):Point=>[r*Math.sin(angle),-r*Math.cos(angle)]
const angle=(n:number)=>(n-5)*pitch
export function lamp(t:number){
  const a=angle(1)+(t-reaches(1))*pitch/period
  return polar(a,radius+36)
}
export function setting(n:number,t:number){
  const at=reaches(n),prime=primes.includes(n)
  const hit=pulse(t,at,.17)
  const lit=prime?ease(at-.103,at+.14,t):0
  const show=ease(82.23+n*.019,82.69+n*.019,t)
  const close=prime?ease(87.21+n*.056,88.32+n*.05,t):ease(86.27,87.29,t)
  const size=(.86+.14*show+hit*(.05+.086*lit))*(1-.87*close*close)
  return {p:polar(angle(n),radius),hit,lit,show:show*(1-close),size}
}

function numeral(c:C,n:number,t:number){
  const {p,hit,lit,show,size}=setting(n,t)
  if(show<=.001)return
  c.save()
  c.globalAlpha*=show
  c.translate(...p)
  c.scale(size,size)
  spot(c,0,0,57,57,'#09182b','#0d203cab','#0c223500')
  const rim=tint(c,-19,-23,27,27,'#f9cd93','#fff9c3','#dc985c','#945431','#ffc465')
  const dark=tint(c,0,-24,0,27,'#345368','#153045','#041323')
  const r=26+6.4*lit
  oval(c,0,0,r,r,dark,0,1.9+lit,rim)
  alpha(c,lit,()=>{
    spot(c,0,0,85,85,'#ffe991ad','#f8ac4273','#ff9e2900')
    oval(c,0,0,r,r,tint(c,0,-30,0,30,'#ffffff','#ffe788','#f6bf57'),0,2.15,'#fffbe0')
    oval(c,0,0,r-4,r-4,'#0000',0,1,'#b9682055')
  })
  c.textAlign='center'
  c.font='bold '+(35+9*lit)+'px Georgia,serif'
  const value=String(n),m=c.measureText(value)
  const baseline=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5
  c.fillStyle='#bed4da'
  c.fillText(value,0,baseline)
  alpha(c,lit,()=>{
    c.fillStyle='#392115'
    c.fillText(value,0,baseline)
    star(c,18,-25,6.2+hit*14)
  })
  c.restore()
}

export function count(c:C,t:number){
  if(t<=82||t>=88.8)return
  c.save()
  c.translate(glass.x,glass.y)
  c.scale(1,glass.ry/glass.rx)
  alpha(c,windowed(t,82.16,82.81,86.52,87.55),()=>{
    for(const r of [radius,radius+8]){
      const path=new Path2D()
      path.arc(0,0,r,-TAU/4+angle(.52),-TAU/4+angle(9.48))
      paint(c,path,null,r===radius?2.2:1,r===radius?'#ffdc9dca':'#ffeab66a')
    }
  })
  for(const n of numbers)numeral(c,n,t)
  alpha(c,windowed(t,82.04,82.64,85.27,85.99),()=>{
    c.globalCompositeOperation='screen'
    const [x,y]=lamp(t)
    const thread=new Path2D()
    for(let j=14;j>=0;j--)thread.lineTo(...lamp(t-j*.012))
    paint(c,thread,null,1.35,'#fff0b7b9')
    star(c,x,y,13)
    spot(c,x,y,42,42,'#fff4c5c9','#fc940000')
  })
  c.restore()
}
