import {type C,TAU,ease,glow,oval,paint,spot,tint} from '../overture/paint.ts'
import {studyRoom} from '../may/study.ts'
import {lens,shot} from '../march/camera.ts'
import {bevel} from './train.ts'
import {events} from './timing.ts'
import type {JuneArt} from './art.ts'
import {dust,bottom} from './camera.ts'
import {earth,lift,spin} from './earth.ts'
import {landed,warning} from './warning.ts'

const brown='#291a17'
function pedestal(c:C){
  spot(c,-7,254,224,41,'#130e17ed','#220e0b9c','#24100e00')
  const brass=tint(c,-64,0,64,0,...bevel)
  const shaft=tint(c,-26,0,26,0,...bevel)
  oval(c,0,246,83,17,tint(c,0,226,0,271,'#d5a262','#704130','#23161a'),0,2,brown)
  paint(c,'M-81 245V237H81V245Q80 257 0 259Q-77 258 -81 245Z',brass,1.8,brown)
  oval(c,0,237,81,14,tint(c,-51,235,45,238,'#ffe097','#c98c52','#6f462c'),0,2,brown)
  oval(c,0,237,72,11,'#123339',0,1.5,brown)
  paint(c,'M-51 236Q-13 230 -17 206H17Q14 229 51 236Q27 250 -51 236Z',shaft,1.62,brown)
  for(const [y,width] of [[237,51],[227,30],[212,20],[204,22]]){
    oval(c,0,y,width,5.6,width>40?brass:shaft,0,1.47,brown)
  }
  paint(c,'M-14 197Q0 189 14 197L18 208Q0 214 -18 208Z',shaft,1.61,brown)
  const rim=tint(c,-186,-107,144,117,'#66361f','#c9904e','#f5d28d','#ffe8ac','#97572c','#ba823e','#5a342a')
  for(const [r,w] of [[202,17],[202,12],[205,4.7],[198,1.14]]){
    oval(c,0,0,r,r,'#00000000',0,w,w===17?brown:w===4.7?'#ffe28ca8':rim)
  }
  c.save()
  for(let i=0;i<144;i++){
    c.rotate(TAU/144)
    paint(c,'M0 196.5v'+(i%4===0?8.6:4.2),null,i%4===0?1.28:.77,'#4a301bcd')
  }
  c.restore()
  c.save();c.rotate(.243)
  for(const side of [-1,1]){
    c.scale(side,side)
    paint(c,'M-9 -178L-6 -215H6L9 -178Z',tint(c,-8,0,9,0,...bevel),1.2,brown)
    oval(c,0,-215,12.1,7.6,tint(c,-9,-209,11,-215,...bevel),0,1.46,brown)
    oval(c,0,-219,7.2,5.92,tint(c,-5,-222,7,-214,...bevel),0,1.2,brown)
    paint(c,'M-9 -216Q-7 -219 -3 -218',null,1.55,'#fff3b0')
  }
  c.restore()
}

function guide(c:C,front:boolean,t:number){
  // The front half of the armillary ring lifts clear of the glass.
  // It swings up around its two side pivots to meet the machine's wheel.
  const pitch=.212+1.27*ease(86.9,89.1,t)
  c.save();c.rotate(-.079)
  function half(r:number,y:number){
    const p=new Path2D();p.ellipse(0,y,r,r*Math.sin(pitch),0,front?0:Math.PI,front?Math.PI:TAU)
    return p
  }
  const band=tint(c,-214,-3,228,19,'#79482d','#e4af70','#986138','#ffe9a4','#bf8141','#6e462a','#f0be70','#70432c')
  paint(c,half(215,0),null,16,brown)
  paint(c,half(215,0),null,12.3,band)
  paint(c,half(215,-4.21),null,1.4,'#ffe3ab')
  paint(c,half(215,3.92),null,1.46,'#774329')
  for(let i=0;i<91;i++){
    const a=i*Math.PI/90,x=Math.cos(a)*215,y=Math.sin(a)*(front?1:-1)*215*Math.sin(pitch)
    paint(c,'M'+x+' '+(y-3.81)+'v'+(i%5===0?7.56:3.97),null,i%5===0?1.46:.83,'#452313b8')
  }
  for(const i of [-1,1]){
    oval(c,215*i,0,6.2,11.89,band,0,1.3,brown)
    oval(c,215*i,0,3.7,5.9,'#25313a',0,.89,brown)
  }
  c.restore()
}

const ease2=(a:number,b:number,t:number)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*(1.6-.6*u*u)}
export function globeFrame(w:number,h:number,t:number){
  const small=w/h<1.12
  // One slow push that never rests until the ring becomes the wheel.
  const k=1.072-.084*ease2(78.32,89.22,t)
  const width=(small?Math.max(527,691*w/h):Math.max(896,565*w/h))*k
  return shot(w,h,694,282,width,small?.5:.694,small?.619:.486)
}
export function globe(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<events.call?83.9:88.9
  const f=globeFrame(w,h,t)
  const stance=ease(78.4,79.27,t),heat=landed(t)
  c.save();lens(c,f)
  studyRoom(c,a.study,f)
  c.fillStyle='rgba(5,20,36,'+(.17+.53*stance)+')'
  c.fillRect(f.left-2,f.top-1,f.width+4,bottom(f)-f.top+2)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha=1-.54*stance
  spot(c,499,132,168,142,'#ffd5905e','#f0b46100')
  spot(c,664,490,379,159,'#ffbd624f','#f2ac4600')
  c.restore()
  c.translate(694,274)
  // The hits light the desk below the globe, more with every one.
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=heat
  glow(c,0,262,330,74,'#ff3a1c4a','#d8200c1e','#a0100000');c.restore()
  // Turn the brass ring towards the same oblique view as the flywheel.
  const arc=1-.262*ease(89.19,89.92,t)
  pedestal(c)
  c.save();c.scale(arc,1);guide(c,false,t);c.restore()
  c.save();c.rotate(.243)
  earth(c,t,spin(t),lift(t));warning(c,t);c.restore()
  c.save();c.scale(arc,1);guide(c,true,t);c.restore()
  c.restore()
  c.save();lens(c,f);dust(c,f,t,23);c.restore()
}
