import {type C,ease,mix,spot,sheet,tint,keys,TAU,windowed,pulse} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import type {Art} from './art.ts'
import {rig} from '../april/glassMotion.ts'
import {airborne} from '../april/butterfly.ts'
import {lens,shot} from '../march/camera.ts'

// Project 5 × 10 × 25 indicators into each of eight banks of cabinets.
const banks=[
  [101,203,324,333,68,494,319,486],
  [32,-127,327,127,49,44,328,262],
  [385,374,437,411,384,483,436,478],
  [386,237,434,317,386,331,434,396],
  [883,147,660,331,927,504,673,485],
  [795,-146,655,126,829,8,652,248],
  [619,377,579,408,625,479,582,475],
  [603,245,568,316,602,334,565,386]
]
let layer:HTMLCanvasElement|undefined
export function lamps(a:Art){
  if(layer)return layer
  const c=sheet(2400,1350)
  c.scale(2.4,2.4)
  c.globalCompositeOperation='lighter'
  for(const [k,[x0,y0,x1,y1,x2,y2,x3,y3]] of banks.entries()){
    const far=k%4>=2
    for(let row=0;row<25;row++)for(let j=0;j<50;j++){
      const id=(k*25+row)*50+j
      const l=(Math.floor(row/5)+.079+.826*(row%5)/4)/5
      const u=(Math.floor(j/10)+.062+.85*(j%10)/9)/5
      const v=u/(.58+u*.42)
      const x=mix(mix(x0,x1,v),mix(x2,x3,v),l)
      const y=mix(mix(y0,y1,v),mix(y2,y3,v),l)
      const size=(far?.681:2.42)*(1.39-v*.84)
      c.globalAlpha=.22+.78*rand(id*17.3)
      c.fillStyle=id%11===0?'#b7f4ff':'#ffcb72'
      c.fillRect(x-size*.31,y-size*.36,size*.67,size*.85)
      const rad=size*(1.1+rand(id+92.1))
      c.globalAlpha*=.75
      c.drawImage(id%33===1?a.specimen.flare:a.specimen.dot,x-rad,y-rad,rad*2,rad*2)
    }
  }
  layer=c.canvas
  return layer
}

// Fly away from the lens down the aisle, with the dorsal side visible.
// The camera follows the banks. The hindwings lag their leading edges.
export function path(t:number){
  const v=ease(0,10.7,t),sweep=.91*t-.22
  const x=500+109*Math.sin(sweep)*(1-v*.74)-135*(1-ease(-.52,2.56,t))
  const y=302+35*Math.cos(sweep*1.64)+288*(1-ease(-.28,2.16,t))+65*ease(7.4,11,t)
  return {x,y}
}
export function wingPose(t:number){
  const {x,y}=path(t)
  const flap=(u:number)=>{
    const stroke=(.5+.5*Math.cos(4.93*u+.31*Math.sin(1.45*u)))**1.66
    return .072+.781*stroke*(1-.68*windowed(t,3.6,5.32,6.1,7.63))
  }
  const sway=.91*t-.22
  return rig({x,y,size:keys(t,[[-1,.55],[1.47,.348],[3.94,.415],[6.48,.334],[8.45,.162],[10.87,.023]]),
    heading:Math.PI-.62*Math.cos(sway)*(1-.68*ease(6,10,t)),
    pitch:1.03+.21*Math.sin(sway*1.64)-.52*ease(7.21,10.9,t),
    bank:-.31*Math.sin(sway)+.045*Math.sin(4.5*t),angle:flap(t),lag:flap(t-.075),
    twist:.048*Math.sin(t*3.46),hover:1,display:.82,perched:0,scoop:0})
}
function trails(c:C,t:number,a:Art){
  c.save();c.globalCompositeOperation='lighter'
  for(let j=0;j<484;j++){
    const age=mod(t*.51+rand(j+21),1),g=path(t-2.41*age)
    if(t<2.41*age)continue
    const span=19+age*61,seed=j*17.6
    const x=g.x+span*(rand(seed)-.5)+Math.sin(j*1.5+age)*age*64
    const y=g.y+39+(rand(seed+3)-.46)*span+age*age*102
    const d=2+6*rand(seed+65)
    c.globalAlpha=(1-age)*.84*ease(.04,.22,age)*(1-ease(7.3,10.3,t))
    c.drawImage(j%35===0?a.specimen.flare:a.specimen.dot,x-d,y-d,d*2,d*2)
  }
  for(const side of [-1,1]){
    for(let j=0;j<330;j++){
      const u=mod(.276*t+rand(j*37.6+side),1)
      const v=t-u*2.1
      if(v<1.34)continue
      const born=path(v)
      const x=mix(born.x,500+side*529,u)
      const f=rand(j*5.1+122)
      const y=mix(born.y+16,355+96*Math.sin(u*5.3+side),u)
        +(rand(j+25)-.52)*(j%3?13:59)+76*Math.sin(TAU*u-.88*t)*Math.sin(Math.PI*u)
      const r=1+f*6.44
      c.globalAlpha=windowed(t,1.44,2.85,7.11,9.3)*windowed(u,0,.22,.82,1)*(.35+.54*f)
      c.drawImage(a.specimen.dot,x-r,y-r,2*r,2*r)
    }
  }
  c.restore()
}
export function hall(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?6.6:age,small=w/h<1.12
  const size=(small?Math.max(562,764*w/h):Math.max(1050,w/h*546))/(1+.122*ease(0,9.41,t))
  const f=shot(w,h,506,306,size,small?.5:.64,small?.579:.516)
  c.save()
  c.fillStyle='#071625';c.fillRect(0,0,w,h)
  lens(c,f)
  c.drawImage(a.hall,0,0,1000,562.5)
  const fly=wingPose(t)
  const fill=ease(2.05,7.24,t)
  c.fillStyle='rgba(7,18,35,'+(.291-.19*fill)+')';c.fillRect(0,0,1000,563)
  c.save()
  c.beginPath();c.rect(0,0,1000,562.5);c.clip()
  c.globalCompositeOperation='lighter'
  spot(c,506,437,246,258,'rgba(237,176,94,'+(.08+.122*fill)+')','#ef9c3500')
  const im=lamps(a)
  for(const side of [-1,1]){
    const distance=ease(1.74+(side===1?.19:0),7.15,t),reach=distance*505
    if(!reach)continue
    const left=side===1?500:500-reach
    c.save();c.beginPath();c.rect(left,0,reach,562.5);c.clip()
    c.drawImage(im,0,0,1000,562.5)
    c.restore()
    spot(c,500+reach*side,285,63,309,'#ffca6b51','#fd903700')
    c.save();c.globalAlpha*=.263
    c.translate(0,533);c.scale(1,-.206);c.translate(0,-479)
    c.beginPath();c.rect(left,0,reach,479);c.clip()
    c.drawImage(im,0,0,1000,562.5)
    c.restore()
    for(let j=0;j<22;j++){
      const dx=92+349*rand(j*45+10*side),y=112+314*rand(j+22)
      const flash=pulse(reach,dx,28)
      if(flash<.015)continue
      const r=7+22*rand(794+j)
      c.save();c.globalAlpha*=flash
      c.drawImage(a.specimen.flare,500+side*dx-r,y-r,2*r,2*r);c.restore()
    }
  }
  c.restore()
  // Anchor the falloff to the room, including when an edge leaves frame.
  c.fillStyle=tint(c,0,0,0,127,'#071625','#07162500');c.fillRect(0,-1,1001,129)
  c.fillStyle=tint(c,0,482,0,562,'#07162500','#071625');c.fillRect(0,482,1001,82)
  for(const x of [0,1000]){
    c.fillStyle=tint(c,x,0,x===0?119:908,0,'#071625','#07162500')
    c.fillRect(x?908:-1,0,121,565)
  }
  trails(c,t,a)
  airborne(c,a.specimen,fly,14.76+.89*t/10)
  c.restore()
}
