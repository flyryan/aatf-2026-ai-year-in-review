import {type C,oval,paint,tint,spot,ease,windowed,mix} from '../overture/paint.ts'
import {TAU,rand} from '../stage/math.ts'
import {PerspectiveCamera,Vector3} from 'three'
import {ceiling,travel} from './camera.ts'
import {align} from './library.ts'
import {star} from './entrance.ts'

// Two insect-sized mechanical couriers emerge against the unlit books.
// Each articulated glass wing is hinged on the brass rivet in the thorax.
// Project the long and short axes together as the wing tips towards us.
export const wingPhase=(q:number)=>q*TAU*4.27+.78*Math.sin(q*5.12)
export function wing(c:C,far:boolean,t:number,pitch:number,bank:number){
  const side=far?-1:1
  const phase=wingPhase(t)
  const flap=.865+.56*Math.sin(phase)
  const up=Math.sin(flap),out=side*Math.cos(flap)
  const fore=.31+.13*Math.sin(phase+.49)
  const dz=out*Math.sin(bank)-up*Math.cos(bank)
  const dx=fore+out*Math.sin(pitch)
  c.save()
  c.translate(far?213:224,far?121:136)
  c.transform(dx,dz,.78+.14*up,-.125-.09*side*Math.sin(phase),0,0)
  c.globalAlpha*=far?.67:.91
  const outline='M0 0C20-14 77-26 134-23C186-20 199 3 175 22Q140 52 59 31L7 6Z'
  paint(c,outline,tint(c,5,-24,11,37,'#fffbe6d6','#96d7eb59','#9fe7fa35','#ffeeab9c'),2.5,'#492d18')
  paint(c,outline,null,1.31,'#ffe8a3')
  paint(c,'M5 0L69 3L100-15L138-22M48 1Q92-16 129-21M69 3L122 2L166-17M72 5L119 34M122 2L151 32M54 1L84 36',null,1.33,'#b38351')
  paint(c,'M15 1C65-4 142 21 180 5M56-17Q117-27 158-18',null,1.51,'#fff3c2')
  c.restore()
}
export function position(t:number,w:number,h:number,i:number){
  const portrait=1-ease(.89,1.3,w/h)
  const q=t-(i?.61:0)
  const u=ease(10.34,14.72,q)
  const k=travel(q,[[7,1.21],[9.74,.799],[10.58,.704],[11.37,.682],[11.84,.582],[12.71,.555],[13.7,.48],[15.14,.403]])
  const x=w*(k+.014*Math.sin(q*5.3)+(i?.168-.054*u:0)-.078*portrait*(1-u))
  const y=h*(.56+.109*portrait+.047*Math.sin(3.43*q)+.019*Math.cos(6.5*q)+
    (i?.12-.214*u:0)-.12*u+.085*Math.sin(7*u))
  const size=Math.min(w*.53,h*.795)*(i?.65:1)*
    travel(q,[[7,.33],[9.99,.58],[10.8,.54],[11.89,.33],[12.69,.2],[14.3,.069],[15.56,.011]])
  const roll=travel(q,[[8,.06],[10,-.064],[11.6,.23],[12.21,.068],[12.9,-.22],[13.42,.049],[14.2,.13],[15.64,-.23]])+.1*Math.sin(5.3*q)
  const pitch=.32+.31*ease(11.04,13.33,q)
  const bank=.32+.19*Math.sin(q*3.46)+.048*Math.sin(7.7*t)
  const kx=size/540
  const bulb=122*Math.cos(pitch)*kx
  return {x,y,q,roll,pitch,bank,kx,presence:windowed(q,9.04,9.88,14.12,15.24),fx:x+bulb*Math.cos(roll),fy:y+bulb*Math.sin(roll)}
}

export function couriers(c:C,w:number,h:number,t:number,asset:HTMLImageElement){
  for(let i=1;i>=0;i--){
    const {x,y,q,presence,roll,pitch,bank,kx}=position(t,w,h,i)
    if(!presence)continue
    c.save()
    c.globalAlpha*=presence
    c.save();c.globalCompositeOperation='lighter'
    const trail=position(t,w,h,i)
    const length=Math.min(w,h)*.72
    let px=trail.fx,py=trail.fy
    for(let j=1;j<=28;j++){
      const f=j/28
      const p=position(t-.28*f,w,h,i)
      const tx=p.fx+length*f*(.84+f*.55),ty=p.fy+length*f*f*(i?.11:.25)
      c.strokeStyle='rgba(247,153,54,'+.39*(1-f)**1.6+')'
      c.lineWidth=Math.max(.45,kx*9*(1-f))
      c.beginPath();c.moveTo(px,py);c.lineTo(tx,ty);c.stroke()
      px=tx;py=ty
    }
    c.restore()
    c.translate(x,y);c.rotate(roll)
    c.scale(kx,kx)
    c.translate(-270,-150)
    wing(c,true,q,pitch,bank)
    c.save();c.translate(270,150);c.scale(Math.cos(pitch),1)
    c.drawImage(asset,-270,-150,540,304)
    const flicker=.71+.23*Math.sin(q*6.63)
    c.globalCompositeOperation='lighter'
    spot(c,119,0,136*flicker,113*flicker,'#fff6cd','#ffbc5a6b','#ffa43400')
    star(c,147,-13,10*(.62+flicker),t*.91)
    c.restore()
    wing(c,false,q,pitch,bank)
    oval(c,224,136,6.6,6.6,tint(c,223,130,223,143,'#ffed99','#986220','#583117'),0,1.76,'#281910')
    c.restore()
  }
}

// The round light at the top of the dome, in the same lens as the room.
// It leaves the top of the frame as the camera comes down.
let eye:PerspectiveCamera|undefined
const top=new Vector3()
export function skylight(w:number,h:number,t:number){
  eye??=new PerspectiveCamera(61,16/9,.05,135)
  align(eye,t,w,h)
  eye.updateMatrixWorld()
  top.set(0,ceiling+11.9,0).project(eye)
  return {x:w*(.5+.5*top.x),y:h*(.5-.5*top.y),ahead:top.z<1}
}

export function daylight(c:C,w:number,h:number,t:number){
  const sky=skylight(w,h,t)
  const beam=sky.ahead?windowed(t,14.7,17.98,20.9,23.1):0
  const sunX=sky.x,sunY=Math.max(sky.y,-1.7*h)
  c.save();c.globalCompositeOperation='screen'
  if(beam){
    c.save()
    c.globalAlpha*=beam
    spot(c,sunX,sunY,h*.58,h*.78,'#ffe8ad67','#ead5bc24','#88b9cd00')
    c.translate(sunX,sunY)
    // The light is widest at the opening. Start each shaft inside the glare,
    // clear at its own top edge, so no straight end can show.
    const reach=h*1.2-sunY
    const shafts=c.createLinearGradient(0,0,0,reach)
    for(const [at,color] of [[0,'#fffddd00'],[.13,'#fffddd1c'],[.52,'#ffd29c0d'],[1,'#ffe3b600']] as const)shafts.addColorStop(at,color)
    for(let i=0;i<16;i++){
      const a=rand(2572+i)-.5
      const x=h*(1.31*a+.05*Math.sin(.28*t+i)),half=h*(.012+.09*rand(227+i))
      c.fillStyle=shafts
      c.beginPath();c.moveTo(-.036*h,0);c.lineTo(x-half,reach);c.lineTo(x+half,reach);c.lineTo(h*.036,0);c.fill()
    }
    c.restore()
  }
  const fall=ease(22.08,26.38,t)
  c.globalAlpha*=1-ease(28.47,29.,t)
  for(let i=0;i<164;i++){
    const phase=rand(90+i)
    const k=(rand(71+i)*3+t*(.08+.23*phase))%1
    const a=TAU*rand(553+i)-.39*t
    const r=(.11+.89*rand(448+i))*Math.min(w,h)
    const sz=(.16+1.12*phase)*Math.max(.74,h*.001)
    const x=mix(w*(1.3*k-.15),w*.5+r*(1-k)*Math.cos(a),fall)
    const y=mix((.5+.67*Math.sin(i+.14*t))*h,h*.5+(1-k)*r*Math.sin(a),fall)
    const intensity=windowed(k,0,.19,.84,1)*(.24+.72*beam+.42*fall)*(.21+.66*phase)
    c.fillStyle='rgba(255,225,186,'+intensity+')'
    c.fillRect(x,y,sz,sz)
  }
  c.restore()
}
