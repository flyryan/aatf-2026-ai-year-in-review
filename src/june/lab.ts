import {source} from '../overture/plates.ts'
import {type C,ease,mix,oval,paint,spot,tint,type,pulse} from '../overture/paint.ts'
import {lens} from '../march/camera.ts'
import type {JuneArt} from './art.ts'
import {surround,wide,at,dust} from './camera.ts'
import {bevel} from './train.ts'
import {cues} from './timing.ts'

export const yields=[16.6,25.2]
export const drops=cues.liquid.map(([start,end],i)=>Array.from({length:5+2*i},(_,k)=>{
  const u=k/(4+2*i)
  return start+(end-start)*(1.17*u-.17*u*u)
}))
// Read both cylinders on a single linear scale. They have the same bore,
// so each engraved percentage corresponds to the same change in height.
const bottom=660,unit=5.54
export function liquid(i:number,t:number){
  const strikes=drops[i],n=strikes.reduce((s,q)=>s+ease(q,q+.22,t),0)
  const percentage=yields[i]*n/strikes.length
  const wave=strikes.reduce((s,q)=>s+(t<=q?0:Math.sin((t-q)*26)*Math.exp(-6.5*(t-q))),0)
  return {percentage,level:bottom-percentage*unit,wave}
}
const colour=[
  ['#a64f13','#df7d15','#ffe953','#fff8bc','#ffd736','#bd5710'],
  ['#096373','#27c3b9','#70f4e4','#e7fff3','#23e5db','#20819b']
]

function drop(c:C,i:number,x:number,y:number,r:number){
  const [lo,body,moon,ice]=colour[i]
  const g=tint(c,x-r,y-r,x+r,y+r,ice,moon,body,lo,ice)
  oval(c,x,y,r,r*1.12,g,0,.8,lo)
  oval(c,x-r*.29,y-r*.37,r*.2,r*.37,'#ffffffeb',.54)
  c.save();c.globalCompositeOperation='screen'
  spot(c,x,y,r*2.7,r*3.3,moon+'b5',body+'00')
  c.restore()
}

function solution(c:C,i:number,t:number){
  const {level,percentage,wave}=liquid(i,t)
  const [lo,body,moon,ice,sun,shadow]=colour[i]
  c.save()
  c.clip(new Path2D('M-81 84Q0 67 81 84V647C81 674 -81 674 -81 647Z'))
  for(const [j,q] of drops[i].entries()){
    const u=(t-q+.31)/.31
    if(u>0&&u<1){
      const dest=bottom-unit*yields[i]*j/drops[i].length
      // Perspective through the back wall makes the drop appear
      // just inside the lip. It passes behind the copper collar.
      const y=mix(85,dest,u*(.42+.58*u))
      if(y<206||y>275)drop(c,i,6+2*Math.sin(j),y,Math.min(11,33*u))
    }
  }
  if(percentage>0){
    c.save()
    c.globalAlpha=ease(0,1.04,percentage)
    const meniscus=level+wave*4
    const gradient=tint(c,-81,0,81,0,lo,body,sun,body,shadow,sun,lo)
    c.globalAlpha*=.86
    c.fillStyle=gradient;c.fillRect(-82,meniscus,164,683-meniscus)
    c.fillStyle=tint(c,0,meniscus,0,671,moon+'af',body+'6e',lo+'bb')
    c.fillRect(-82,meniscus,164,683-meniscus)
    c.globalAlpha=1
    oval(c,0,meniscus,80,10.8+wave*2.1,tint(c,-79,meniscus,82,meniscus,body,ice,moon,body),0,2.3,ice)
    for(const q of drops[i]){
      const a=t-q
      if(a<0||a>.58)continue
      const f=ease(0,.47,a)
      c.globalAlpha=1-f
      oval(c,7,meniscus,7+65*f,2+6*f,'#01010100',0,2.2,ice)
      for(const s of [-1,1,2]){
        const u=Math.min(1,a/(s===2?.33:.26))
        const k=4*u*(1-u)
        if(k>.01)drop(c,i,8+(s===2?.23:s)*u*46,meniscus-(s===2?24:41)*k,4.52*k)
      }
    }
    c.globalAlpha=1
    // Continue the painted measuring marks and cylinder reflections
    // through the liquid. Keep the glass stationary while it fills.
    const glass=new Path2D();glass.rect(-81,level-9,162,713-level);c.clip(glass)
    for(let j=0;j<20;j++){
      const y=625-j*14.5
      paint(c,'M-42 '+y+'h'+(j%4?15:30),null,1.92,'#243336aa')
    }
    paint(c,'M-42 625V300',null,2.13,'#172837b8')
    c.fillStyle=tint(c,-80,0,-50,0,'#ffffff00','#ffffff96','#ffffff00')
    c.fillRect(-80,281,31,386)
    c.fillStyle=tint(c,46,0,79,0,'#ffffff00','#ffffff72','#ffffff00')
    c.fillRect(46,280,33,388)
    paint(c,'M-62 514V648M61 391V634',null,3.2,'#fffff885')
    c.restore()
  }
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha=ease(0,6,percentage)
  spot(c,0,level+32,154,123,sun+'51',sun+'00')
  spot(c,0,685,143,30,body+'7a',body+'00')
  c.restore()
}

function gauge(c:C,i:number,t:number){
  const q=drops[i]
  const {percentage}=liquid(i,t)
  const value=percentage.toFixed(1)+'%'
  const front='M-120 -47Q0 -61 120 -47L123 33Q102 55 0 54Q-105 53 -122 33Z'
  c.save();c.translate(0,242)
  paint(c,front,tint(c,0,-52,0,54,...bevel),3.61,'#392219')
  c.scale(.948,.87);paint(c,front,tint(c,0,-57,0,52,'#40342a','#162738','#0d1824'),2.01,'#513623')
  c.scale(1/.948,1/.87)
  for(const s of [-1,1]){
    oval(c,104*s,2,6,6,'#b89156',0,2.11,'#412919')
    paint(c,'M'+(104*s-3)+' 3l7 -3',null,1.12,'#523829')
  }
  type(c,i?'AFTER':'BEFORE',0,-12,24,'#f1d6a7','600 Jet','center')
  c.globalAlpha*=ease(q[0]-.07,q[0]+.16,t)
  type(c,value,0,31,47,colour[i][2],'800 Gotham','center',182)
  c.restore()
}

const center=684,base=275
export function laboratoryView(w:number,h:number,t:number){
  const closer=ease(48.2,53.33,t),exit=ease(56.3,58.87,t)
  const d=1-.082*closer-.153*exit
  const f=wide(w,h,center+31*exit,base+5*closer+30*exit,1094*d,641*d,.688,.51)
  const size=565
  return {f,size}
}

export function lensCenter(w:number,h:number,t:number){
  const {f,size}=laboratoryView(w,h,t)
  return at(f,center+.154*size,base+(liquid(1,t).level-500)*size/1000)
}

export function laboratory(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<53.49?52.57:56.1
  const {f,size}=laboratoryView(w,h,t)
  c.save();lens(c,f)
  surround(c,a.workroom,f,-415,-166,1850,793,'#131e2c','#18141b')
  c.fillStyle=tint(c,0,-34,0,469,'#24314b84','#06142027','#59240517')
  c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  spot(c,923,121,327,359,'#ffcf8174','#ffc57000')
  dust(c,f,t,52)
  c.save();c.translate(center,base);c.scale(size/1000,size/1000)
  c.translate(-500,-500)
  spot(c,521,932,552,99,'#1c0f0ace','#150c09aa','#150b0900')
  paint(c,'M99 947L939 947L803 1001L-24 994Z','#1b0f0b45')
  c.drawImage(source(a.cylinders),0,0,1000,1000)
  for(let i=0;i<2;i++){
    c.save();c.translate(350+i*301,0)
    solution(c,i,t);gauge(c,i,t)
    const glint=pulse(t,drops[i].at(-1)!+.21,.191)
    if(glint>.007){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=glint*.76
      c.drawImage(a.specimen.flare,58-72,205-72,144,144);c.restore()
    }
    c.restore()
  }
  c.restore();c.restore()
}
