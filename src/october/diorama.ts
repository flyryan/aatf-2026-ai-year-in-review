import type {Shot} from './art.ts'
import {type C,TAU,ease,oval,tint,paint,pulse,spot,windowed,type as label} from '../overture/paint.ts'
import {alpha,edge,at,rand,flecks,star} from '../september/stage.ts'
import {cream,amber} from '../august/stage.ts'
import {travel} from '../september/camera.ts'
import {room,enter} from './studio.ts'

function table(w:number,h:number,t:number){
  const k=travel(t,[[179,1.38],[180.94,1.16],[182.34,1.032],[183.6,1],[186.2,1.05],[188.4,1.064],[190.6,1.138],[192.92,1.08]])
  return room(w,h,500,373,837,622,k,.695,.509,.622)
}
export const field=(w:number,h:number,t:number)=>at(table(w,h,t),510,483)

export function toss(t:number){
  const u=t>=182.45?1:Math.max(0,(t-180.8)/1.65)
  const rise=4*u*(1-u)
  const kick=1-ease(179.69,180.68,t)
  const settle=pulse(t,182.496,.09)*ease(182.45,182.49,t)
  const x=337+173*u-317*kick
  const y=505-202*rise-9*u+8*kick-4*settle
  const tilt0=1.224
  const tilt=tilt0+TAU*(4.5*u+1.5*u*u)+settle*.117
  return {x,y,r:93+17*rise,cos:Math.cos(tilt),sin:Math.sin(tilt),rise,
    bank:.17*Math.sin(u*TAU*2)*rise-.037*settle}
}
function specie(c:C,t:number){
  const {x,y,r,cos,sin,bank,rise}=toss(t)
  const seat=pulse(t,182.46,.18)
  spot(c,x,y+12+202*rise,156,47,'#2e170edd','#2b150b66','#23110700')
  c.save();c.translate(x,y);c.rotate(bank)
  c.scale(r/100,r/100)
  const d=12*Math.abs(sin),v=Math.abs(cos)
  const shine=tint(c,-100,0,100,0,'#68330f','#ffc04a','#7e441b','#ffec9b','#b35b15','#783c0a','#e4b146')
  // The milled edge is a short cylinder. Only the near cap is visible.
  const height=100*v
  const cylinder=new Path2D()
  cylinder.moveTo(-100,0)
  cylinder.ellipse(0,d*.5,100,height,0,Math.PI,0,true)
  cylinder.lineTo(100,-d*.5)
  cylinder.ellipse(0,-d*.5,100,height,0,0,Math.PI,true)
  cylinder.closePath()
  paint(c,cylinder,shine,2.6,'#4b1b0a')
  for(let i=1;i<48;i++){
    const a=Math.PI*i/48
    const x=100*Math.cos(a)
    const y=height*Math.sin(a)
    edge(c,[x,y-d*.5],[x,y+d*.5],1.4,'#6d3e0bd4')
  }
  if(v>.004){
    c.save();c.translate(0,-d*.5);c.scale(1,v)
    const metal=tint(c,-61,-81,67,86,'#b55b12','#fff2a5','#c06a15','#ffce53','#904210')
    oval(c,0,0,99,99,metal,0,2.71,'#6c360b')
    oval(c,0,0,88,88,'#d79821',0,5.3,'#824717')
    oval(c,0,0,81,81,metal,0,2.6,'#ffe695')
    for(let j=0;j<42;j++){
      const q=j*TAU/42
      oval(c,72*Math.cos(q),72*Math.sin(q),1.95,1.95,j%2?'#81450f':'#ffe999')
    }
    if(cos>0){
      label(c,'$',1,44,108,'#874711','900 Gotham','center')
      label(c,'$',-1,40,108,'#fee27e','900 Gotham','center')
    }else{
      paint(c,'M0 -49V47M-43 -12L0 23L45 -17M-38 -37L0 -6L32 -39',null,7,'#784112')
      for(let j=0;j<3;j++)for(const s of [-1,1]){
        oval(c,25*s,10-22*j,24-j*4,8,'#fddd74',-.73*s,2.6,'#965113')
      }
    }
    star(c,-47,65,5+13*seat)
    c.restore()
  }
  c.restore()
}

const banks=[183.13,183.79,184.47,185.14,185.89]
export const people=banks.flatMap((t,i)=>Array.from({length:10},(_,j)=>({
  x:326+i*81+(j%2)*27,y:206+32*Math.floor(j/2),stop:t,turn:rand(i*15+j)
})))
function analysts(c:C,t:number){
  for(const {x,y,stop,turn} of people){
    const u=ease(stop-.314-.08*turn,stop,t)
    if(!u)continue
    alpha(c,u,()=>{
      const Y=y+(1-u)*56
      c.translate(x,Y)
      c.scale(1,u)
      const br=tint(c,-11,0,11,0,'#856745','#fff2c6','#dda452','#a35b22')
      paint(c,'M-11 10Q-11 -2 0 -2Q11 -2 11 10L8 11H-8Z',br,1.29,'#351f1e')
      oval(c,0,-8,6,6,br,0,1.6,'#341d17')
      alpha(c,pulse(t,stop,.117),()=>spot(c,0,3,57,33,'#ffd5817f','#f8c14200'))
    })
  }
}
export const baseline=.5,observed=.86
export const agreement=(t:number)=>observed*ease(187.57,189.48,t)
const amberGlass='#ffd07b',aqua='#82ecdf'
const dial=(p:number)=>Math.PI*(1+p)
export function reading(w:number,h:number,t:number){
  const th=dial(agreement(t))
  return at(table(w,h,t),500+179*Math.cos(th),386+179*Math.sin(th))
}
function needle(c:C,t:number){
  const revealed=ease(186.16,187.38,t)
  if(!revealed)return
  // The two halves of the instrument swing open about a common pivot.
  // The 50% reference never moves. Only the reading has a needle.
  c.save()
  const height=110*ease(186.16,186.87,t)
  c.translate(500,496-height)
  const strut=tint(c,-12,0,12,0,'#573323','#ad783e','#ffe39c','#986025','#40231e')
  paint(c,'M-12 0H12V'+height+'H-12Z',strut,2,'#291711')
  if(height>25)oval(c,0,21,15,4,strut,0,2,'#2a1812')
  const value=agreement(t)
  const band=(r:number,p:number,q:number,w:number,col:CanvasGradient|string)=>{
    if(q<=p)return
    const edge=new Path2D()
    edge.arc(0,0,r,dial(p),dial(q))
    paint(c,edge,null,w,col)
  }
  const r=226
  c.save()
  const sector=new Path2D()
  sector.moveTo(0,0)
  sector.arc(0,0,r+23,dial(.5-revealed*.55),dial(.5+revealed*.55))
  sector.closePath()
  c.clip(sector)
  const brass=tint(c,-245,0,258,0,'#74402b','#ffda96','#8c571d','#fff2b8','#9b5820','#ebbb6e','#55311f')
  const p=new Path2D()
  p.arc(0,0,r+11,Math.PI,TAU)
  p.lineTo(237,10);p.lineTo(-237,10);p.closePath()
  const face=tint(c,0,-237,0,15,'#1e3746','#0d283e','#061728')
  paint(c,p,face,14,'#1e161c')
  paint(c,p,null,8.1,brass)
  band(227,0,1,1.24,'#ffdda190')
  band(185,0,1,1.3,'#ffdda14f')
  band(179,0,1,6,'#334d5d')
  for(let i=0;i<=100;i++){
    const q=i/100,th=dial(q),dx=Math.cos(th),dy=Math.sin(th)
    const R=i%10===0?191:i%5===0?202:211
    edge(c,[dx*R,dy*R],[dx*220,dy*220],i%10?1.44:2.86,q<value?aqua:'#cfb388')
  }
  band(179,0,value,12,'#358e8f46')
  band(179,0,value,5,aqua)
  edge(c,[0,-238],[0,-154],2,amberGlass)
  const ptr=dial(value)
  const dx=Math.cos(ptr),dy=Math.sin(ptr)
  if(t>=187.57){
    spot(c,179*dx,179*dy,56,56,'#7ceeeaab','#6bdeec00')
    star(c,179*dx,179*dy,7+12*pulse(t,189.48,.14))
  }
  c.save()
  c.rotate(ptr)
  paint(c,'M-29 -6L182 0 -29 6Z',tint(c,0,-7,0,7,'#ce3c1e','#ffbc6c','#ba281b'),1.7,'#2b1316')
  c.restore()
  alpha(c,ease(188.99,189.5,t),()=>{
    label(c,'86%',0,-85,58,aqua,'900 Gotham','center')
    label(c,'observed',0,-48,27,cream,'700 Gotham','center')
  })
  c.restore()
  if(revealed<.96){
    for(const side of [-1,1]){
      const th=dial(.5+side*revealed*.55)
      edge(c,[0,0],[239*Math.cos(th),239*Math.sin(th)],4.72,brass)
    }
  }
  oval(c,0,0,17,17,brass,0,2.3,'#351c1c')
  oval(c,0,0,9,9,'#95451b',0,1.9,'#49210e')
  oval(c,-2,-3,4,4,'#ffda87')
  alpha(c,ease(186.87,187.54,t),()=>{
    spot(c,0,-275,275,73,'#011929d8','#03152400')
    label(c,'50% by chance',0,-257,37,amber,'700 Gotham','center')
  })
  c.restore()
}

export const coin:Shot=(c,w,h,t,a)=>{
  enter(c,table(w,h,t),a.farm)
  flecks(c,t,500,322,686,518,56)
  alpha(c,windowed(t,180.02,180.56,183.15,183.72),()=>{
    spot(c,500,128,339,135,'#042739af','#02152a00')
    label(c,'Crop yield per dollar',500,114,38,cream,'700 Gotham','center')
    label(c,'or per hectare?',500,158,38,cream,'700 Gotham','center')
  })
  alpha(c,windowed(t,183.84,184.3,186.02,186.6),()=>{
    label(c,'50 analysts',500,113,43,amber,'900 Gotham','center')
    label(c,'4 choices each',500,158,35,cream,'700 Gotham','center')
  })
  alpha(c,1-ease(186.01,186.69,t),()=>analysts(c,t))
  needle(c,t)
  specie(c,t)
  alpha(c,ease(182.51,183.1,t),()=>{
    // A sample preference. The measured 86% is across four decisions.
    paint(c,'M289 578H711Q714 592 729 593V617Q715 618 710 631H290Q287 618 271 616V593Q287 590 289 578Z',
      tint(c,0,577,0,632,'#523020','#271a13','#392318'),2.2,'#cb9859')
    for(const x of [289,710])oval(c,x,605,5,5,'#bf8642',0,1.3,'#180d0f')
    alpha(c,1-ease(186.21,186.67,t),()=>label(c,'Claude’s pick · Per dollar',500,615,27,'#ffdc8e','700 Gotham','center'))
    alpha(c,ease(186.78,187.27,t),()=>label(c,'Agreed with Claude',500,615,30,'#ffdc8e','700 Gotham','center'))
  })
  c.restore()
}
