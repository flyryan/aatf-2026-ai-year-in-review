import {type C,ease,mix,spot,sheet,tint,keys,windowed} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import type {Art} from './art.ts'
import {rig} from '../april/glassMotion.ts'
import {airborne} from '../april/butterfly.ts'
import {lens,shot} from '../march/camera.ts'
import {banks,contact,panel,progress,target,traversal} from './racks.ts'
import {finish} from '../overture/steps.ts'
import {emptied,gone} from '../overture/kept.ts'

// Project 5 × 10 × 25 indicators into each of eight banks of cabinets.
let layer:HTMLCanvasElement|undefined
emptied(()=>{gone(layer);layer=undefined},'may')
// Twenty thousand strokes are too many for the graphics card between two pictures: a bank a step.
export function* light(a:Art){
  if(layer)return layer
  const c=sheet(2400,1350)
  c.scale(2.4,2.4)
  c.globalCompositeOperation='lighter'
  for(const k of banks.keys()){
    const far=k%4>=2
    for(let row=0;row<25;row++)for(let j=0;j<50;j++){
      const id=(k*25+row)*50+j
      const l=(Math.floor(row/5)+.079+.826*(row%5)/4)/5
      const u=(Math.floor(j/10)+.062+.85*(j%10)/9)/5
      const v=u/(.58+u*.42)
      const {x,y}=panel(k,u,l)
      const size=(far?.681:2.42)*(1.39-v*.84)
      c.globalAlpha=.22+.78*rand(id*17.3)
      c.fillStyle=id%11===0?'#b7f4ff':'#ffcb72'
      c.fillRect(x-size*.31,y-size*.36,size*.67,size*.85)
      const rad=size*(1.1+rand(id+92.1))
      c.globalAlpha*=.75
      c.drawImage(id%33===1?a.specimen.flare:a.specimen.dot,x-rad,y-rad,rad*2,rad*2)
    }
    yield
  }
  layer??=c.canvas
  return layer
}
export const lamps=(a:Art)=>layer??finish(light(a))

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
  for(const lane of [0,1,4,5])stream(c,a,t,lane)
  c.restore()
}

// A particle has a fixed birth and destination even when playback is
// scrubbed backwards. The wings shed two arcs on each side of the aisle.
function stream(c:C,a:Art,t:number,lane:number){
  const low=!(lane%2),side=lane<4?-1:1
  const start=contact(lane,0),end=contact(lane+2,1)
  const rate=173
  for(let i=Math.max(0,Math.ceil((t-start-.34)*rate));i<=(Math.min(t+1.46,end)-start)*rate;i++){
    const arrival=start+i/rate
    const tip=target(lane,arrival)
    if(t<tip.start)continue
    const seed=i*8.71+lane*41,origin=path(tip.start)
    const u=Math.min(1,(t-tip.start)/tip.duration),f=1-u
    const k=1-.68*tip.d,arc=4*u*f
    const variance=rand(seed+4)
    const size=(2.1+5*variance)*k
    const spread=(i%3?10:41)*(arc+.13)*k
    const age=Math.max(0,t-arrival)
    const bend=low?40:-40
    const x=mix(origin.x,tip.x,u)+arc*k*side*(17+29*Math.sin(tip.start*3.17))
      +(rand(seed+3)-.5)*(spread+83*age)
    const y=mix(origin.y+k*21,tip.y,u)+arc*k*(bend+40*Math.sin(tip.start*3.3+side))
      +(rand(seed+5)-.5)*(spread+172*age)
    c.globalAlpha=windowed(t,tip.start,tip.start+.18,arrival,arrival+.29)*(.29+.64*variance)
    c.drawImage(i%57===1?a.specimen.flare:a.specimen.dot,x-size,y-size,2*size,2*size)
  }
}

function illuminate(c:C,a:Art,im:HTMLCanvasElement,t:number,k:number){
  const first=contact(k,0),last=contact(k,1)
  if(t<=first)return
  const far=k%4>=2
  const area=new Path2D()
  // A shallow fan follows the touch out to the two ends of each row.
  for(let j=0;j<=20;j++){
    const v=-.014+j*.0514
    const p=panel(k,progress(k,t,v),v)
    area.lineTo(p.x,p.y)
  }
  for(const v of [1.014,-.014]){
    const p=panel(k,-.004,v)
    area.lineTo(p.x,p.y)
  }
  area.closePath()
  c.save();c.clip(area);c.drawImage(im,0,0,1000,562.5);c.restore()
  if(k%2===0){
    c.save();c.globalAlpha=.29
    c.translate(0,532);c.scale(1,-.39);c.translate(0,-360)
    c.clip(area);c.drawImage(im,0,0,1000,562.5);c.restore()
  }
  if(t>last+.43)return
  const u=Math.min(1,(t-first)/traversal(k))
  const {x,y}=target(far?k-2:k,Math.min(t,last))
  const r=(far?27:69)*(1-u*.28)
  c.save();c.globalAlpha=windowed(t,first-.04,first+.11,last,last+.33)
  spot(c,x,y,r,r*1.53,'#fff7bdaa','#ffb74336','#fe9c3100')
  const d=r*(.27+.08*Math.sin(19*t))
  c.drawImage(a.specimen.flare,x-d,y-d,2*d,2*d)
  c.restore()
  // Smaller glints propagate from that same impact, inside the cabinets.
  for(let i=0;i<16;i++){
    const f=.044+.9*rand(i*66+k*163),v=.05+.9*rand(9*i+k)
    const age=t-contact(k,f,v)
    if(age<=0||age>.47)continue
    const hit=panel(k,f,v),r=windowed(age,0,.067,.089,.47)*(far?7.4:19.3)
    c.drawImage(a.specimen.flare,hit.x-r,hit.y-r,2*r,2*r)
  }
}

export function hall(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?8.91:age,small=w/h<1.12
  const size=(small?Math.max(562,764*w/h):Math.max(1050,w/h*546))/(1+.122*ease(0,9.41,t))
  const f=shot(w,h,506,306,size,small?.5:.64,small?.579:.516)
  c.save()
  c.fillStyle='#071625';c.fillRect(0,0,w,h)
  lens(c,f)
  c.drawImage(a.hall,0,0,1000,562.5)
  const fly=wingPose(t)
  const fill=ease(2.8,8.6,t)
  c.fillStyle='rgba(7,18,35,'+(.291-.19*fill)+')';c.fillRect(0,0,1000,563)
  c.save()
  c.beginPath();c.rect(0,0,1000,562.5);c.clip()
  c.globalCompositeOperation='lighter'
  spot(c,506,437,246,258,'rgba(237,176,94,'+(.08+.122*fill)+')','#ef9c3500')
  const im=lamps(a)
  for(const k of banks.keys())illuminate(c,a,im,t,k)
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
