
import {type C,type Point,ease,mix,oval,paint,pulse,sheet,spot,tint,windowed,TAU} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {mod,rand,sat} from '../stage/math.ts'
import {earth} from '../june/earth.ts'
import {dust} from '../june/camera.ts'
import {dolly} from '../march/camera.ts'
import {at,amber,filament,flare,lens,mint,panorama,shot,stage} from './frame.ts'
import {type Route,centre,facet,radial,rim,routes,sealed} from './signals.ts'
import type {JulyArt} from './art.ts'

const windowLight:Point=[841,136]
const iron='#2e201f'
export function hallView(w:number,h:number,t:number){
  const small=w/h<1.12
  const start=shot(w,h,...centre,small?227:312,small?.5:.68,small?.626:.513)
  const room=stage(w,h,607,198,866,445,.67,.516,.636)
  const ready=dolly(start,room,...centre,ease(49.94,51.85,t))
  const globe=stage(w,h,...centre,716,383,.679,.51,.613)
  const close=dolly(ready,globe,...centre,ease(52.23,54.36,t))
  const street=shot(w,h,...windowLight,small?197:264,small?.5:.648,small?.602:.528)
  return dolly(close,street,...windowLight,ease(54.02,56.82,t))
}
export const outOfHall=(w:number,h:number,t:number)=>at(hallView(w,h,t),...windowLight)

// One brass gimbal on either side of the planet. The near half passes
// in front of the equator, the opposite half behind the poles.
function meridian(c:C,t:number,i:number,front:boolean){
  const r=i?90:80
  const a=i?1.08+.27*Math.sin(.72*t):-.46+.18*Math.sin(.68*t)
  const tilt=i?.48+.14*Math.sin((t-43)*1.66):.346-.16*Math.sin((t-43)*1.14)
  c.save();c.rotate(a)
  const p=new Path2D()
  const off=front?0:Math.PI
  p.ellipse(0,0,r,r*tilt,0,off,off+Math.PI)
  const alloy=tint(c,-r,-6,r,6,'#854320','#deb572','#895230','#de9958','#fff5be','#ba7841')
  paint(c,p,null,5.83,iron);paint(c,p,null,4.26,alloy)
  c.translate(0,-.95);paint(c,p,null,.72,'#ffefb4')
  for(const x of [-r,r]){
    oval(c,x,.71,3.97,3.97,'#af7b48',0,.83,iron)
    oval(c,x,.71,1.77,1.77,'#fff1ae',0,.64,iron)
  }
  c.restore()
}

// A strip of light fills the inset channel, following the head of
// each pulse. Draw each section once even when later pulses retrace it.
function channel(c:C,t:number){
  const latch=ease(routes.at(-1)!.hit,sealed,t)
  for(const sign of [1,-1]){
    let extent=0
    for(const r of routes){
      if(t<r.join)continue
      const arc=(r.angle+TAU/4)*sign
      extent=Math.max(extent,arc*sat((t-r.join)/(r.hinge-r.join)))
    }
    if(!extent)continue
    extent=mix(extent,Math.PI,latch)
    const path=(u:number)=>radial(-TAU/4+sign*u*extent,rim)
    c.save();c.globalAlpha*=.76-.56*ease(sealed,sealed+1.1,t)
    filament(c,path,0,1,amber,1.71)
    c.restore()
    if(latch>0&&latch<1)flare(c,...path(1),11,amber)
  }
  const dock=pulse(t,sealed,.2)
  flare(c,rim,0,32,amber,dock)
  const contact=Math.max(...routes.map(r=>pulse(t,r.join,.093)))
  oval(c,-rim,0,5.7,5.7,'#dca564',0,1.19,iron)
  oval(c,-rim,0,3.64,3.64,t<routes[0].join?'#5d3927':'#ffed9e',0,.89,'#785039')
  flare(c,-rim,0,15,amber,contact)
}

function receive(c:C,t:number,r:Route){
  if(t<r.launch||t>r.hit+.41)return
  // Two nested glows share one non-looping tip. The tail continues
  // round the rim after the head has entered the hinge.
  const end=Math.min(r.hit,t)
  c.save()
  c.globalAlpha*=1-ease(r.join,r.join+.55,t)
  filament(c,r.input,0,sat((t-r.launch)/(r.join-r.launch)),amber,.77)
  flare(c,...r.input(0),18,amber,pulse(t,r.launch,.18))
  c.restore()
  c.save();c.globalAlpha*=1-ease(r.hit,r.hit+.33,t)
  for(const [seconds,weight] of [[.36,1.42],[.13,2.14]]){
    const start=Math.max(t-seconds,r.launch)
    if(start>=end)continue
    filament(c,u=>r.position(mix(start,end,u)),0,1,seconds>.3?amber:'#fff5ba',weight,22)
  }
  flare(c,...r.position(end),15,amber)
  c.restore()
}

function prism(c:C,t:number,r:Route){
  const open=ease(r.hinge,r.hit,t),lit=ease(r.hit-.02,r.hit+.09,t)
  const glow=open*pulse(t,r.hit,.161),release=pulse(t,r.send,.156)
  c.save();c.rotate(r.angle)
  paint(c,'M-2 -103V-117H2V-103Z',tint(c,-2,0,2,0,'#975131','#fbe5a6','#744226'),.66,iron)
  oval(c,0,-109,5.2,5.2,'#c4884f',0,1,iron)
  oval(c,0,-109,2.71,2.71,lit?'#ffefac':'#664536',0,.79,iron)
  c.translate(0,-110);c.scale(1,.042+.958*open);c.translate(0,-18)
  const brass=tint(c,-16,-23,19,-4,'#926344','#ffdf92','#97613b','#ffe099')
  const shield='M-25 -10L0 -26L25 -10Q21 7 0 15Q-21 7 -25 -10Z'
  paint(c,shield,brass,1.36,iron)
  c.save();c.scale(.83,.79)
  const glass=paint(c,shield,tint(c,16,2,-11,-19,'#317378','#85dace','#f5ffcf','#5b9990'),1.51,'#594236')
  c.clip(glass)
  paint(c,'M-25 -10L0 -26V15Z','#2f857c80')
  paint(c,'M0 -6.33L25 -10L0 15Z','#167a766b')
  paint(c,'M0 -26V15M-25 -10L0 -6.33L25 -10',null,.85,'#fbffcb')
  c.save();c.globalAlpha*=.88*(1-lit)
  c.fillStyle='#123034';c.fillRect(-29,-27,58,50);c.restore()
  const edge=-48+98*ease(r.hit,r.hit+.84,t)
  if(edge>-47&&edge<49){
    c.fillStyle=tint(c,edge-12,-9,edge+10,-2,'#fffbdc00','#ffffe5ef','#fffbdc00')
    c.fillRect(-29,-27,58,50)
  }
  c.restore()
  c.restore()
  const [x,y]=radial(r.angle,facet)
  flare(c,x,y,32,amber,glow)
  flare(c,x,y,28,mint,release)
  if(lit){
    c.save();c.globalAlpha*=lit*(.47+.23*pulse(t,sealed,.63))
    c.globalCompositeOperation='screen'
    spot(c,x,y,33,33,'#9fffe4','#34ffdab1','#6bffd900')
    c.restore()
  }
}

// The public release is a separate cue. Rays begin at the centre of
// each charged pane, with a little refraction as they leave the glass.
function distribute(c:C,t:number,r:Route,i:number){
  if(t<=r.send||t>=55.66)return
  const head=sat((t-r.send)/1.04)
  c.save();c.globalAlpha*=1-ease(54.75,55.66,t)
  filament(c,r.output,0,head,mint,1.14)
  filament(c,r.output,Math.max(0,head-.14),head,'#ffffe5',1.78,12)
  flare(c,...r.output(head),16,mint)
  for(let j=0;j<47;j++){
    const u=mod((t-r.send)*(.42+.12*rand(i+j))+rand(19*j+i),1)
    if(u>head)continue
    const [x,y]=r.output(u),size=.56+1.16*rand(93*j+i)
    c.fillStyle=j%4===0?'#fffadc':'#a3f1d8'
    c.fillRect(x+36*(rand(j*31+i)-.5)*u,y+36*(rand(j*7)-.5)*u,size,size)
  }
  c.restore()
}

// Each successful contact reflects in the glass and adds to the light
// on the planet. The last two arcs meet, and a wave passes inward.
function illuminate(c:C,t:number){
  c.save()
  const charge=routes.reduce((v,r)=>v+ease(r.hit,r.hit+.33,t),0)/routes.length
  const wave=ease(sealed,sealed+.66,t)
  c.save();c.globalAlpha*=.57*(1-charge)
  oval(c,0,0,62.5,62.5,'#08182d')
  c.restore()
  c.globalCompositeOperation='screen'
  for(const r of routes){
    const u=(t-r.hit)/.9
    if(u<0||u>1)continue
    const [x,y]=radial(r.angle,86-42*u)
    c.save();c.globalAlpha*=Math.sin(Math.PI*u)**2
    spot(c,x,y,39,39,'#a1fff2','#53f2da65','#4af9dc00')
    c.restore()
  }
  if(wave>0&&wave<1){
    c.save();c.globalAlpha*=Math.sin(Math.PI*wave)**.65
    const radius=95-94*wave
    oval(c,0,0,radius,radius,'#72f3e51e',0,2,'#ffe9a1dc')
    oval(c,0,0,radius,radius,'#0000',0,12,'#9efff532')
    c.restore()
  }
  const sheen=pulse(t,sealed+.58,.34)
  flare(c,0,0,35,amber,sheen)
  c.globalAlpha*=charge*.29+sheen*.32
  spot(c,0,0,96,96,'#d3ffee','#43eeffa8','#45ebcb00')
  c.restore()
}

// Clip in the original painting's coordinates once. Clipping a rescaled
// image on every frame made WebKit shade the brass differently on a seek.
type Casting={foot:(c:C)=>void,ring:(c:C)=>void}
let brass:Casting|undefined
export function prepareBrass(plate:HTMLImageElement){
  if(brass)return brass
  const sx=plate.naturalWidth/(615*.456),sy=plate.naturalHeight/(820*.456)
  const x0=plate.naturalWidth/2,y0=292*.456*sy
  function part(mask:Path2D,r:number,top:number,bottom:number){
    const x=Math.floor(x0-r*sx)-1,y=Math.floor(y0+top*sy)-1
    const w=Math.ceil(x0+r*sx)-x+1,h=Math.ceil(y0+bottom*sy)-y+1
    const p=sheet(w,h)
    p.setTransform(sx,0,0,sy,x0-x,y0-y)
    p.clip(mask,'evenodd')
    p.resetTransform()
    p.drawImage(source(plate),-x,-y)
    return (c:C)=>c.drawImage(p.canvas,(x-x0)/sx,(y-y0)/sy,w/sx,h/sy)
  }
  const hoop=new Path2D()
  hoop.arc(0,0,114,0,TAU)
  hoop.arc(0,0,85,0,TAU,true)
  const shoe=new Path2D('M-132 96H132V241H-132Z')
  brass={foot:part(shoe,132,96,241),ring:part(hoop,114,-114,114)}
  return brass
}
export function releaseBrass(){brass=undefined}
function instrument(c:C,t:number,plate:HTMLImageElement){
  const casting=prepareBrass(plate)
  c.save();c.translate(...centre)
  spot(c,-12,224,142,23,'#0d0912e2','#130f1c99','#10091200')
  casting.foot(c)
  c.save();c.globalAlpha*=.23+.77*ease(routes[0].hit,sealed,t)
  spot(c,0,0,183,185,'#a1ffe28f','#80fde857','#ffd27600')
  c.restore()
  for(let i=0;i<2;i++)meridian(c,t,i,false)
  c.save();c.scale(.346,.346)
  earth(c,92,-94+(t-42)*32+92*ease(49.64,53.72,t))
  c.restore()
  illuminate(c,t)
  for(let i=0;i<2;i++)meridian(c,t,i,true)
  casting.ring(c)
  channel(c,t)
  for(const r of routes)prism(c,t,r)
  for(const r of routes)receive(c,t,r)
  routes.forEach((r,i)=>distribute(c,t,r,i))
  c.restore()
}
export function hall(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?54.4:t
  const f=hallView(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.rotunda,f,'#0a1a29','#192022')
  c.save();c.globalAlpha*=.34*(1-ease(50.48,sealed,q))
  c.fillStyle='#041831';c.fillRect(f.left,f.top,f.width,f.width*h/w)
  c.restore()
  instrument(c,q,a.armillary)
  dust(c,f,q,92)
  c.save();c.globalCompositeOperation='screen'
  const sun=windowed(q,53.32,55.38,55.97,56.88)
  spot(c,...windowLight,153,257,'#fff1ac79','#ffe0a627','#ffe19f00')
  flare(c,...windowLight,57+45*sun,amber,sun)
  c.restore()
  c.restore()
}
