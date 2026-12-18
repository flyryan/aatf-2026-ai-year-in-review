
import {type C,type Point,ease,mix,oval,paint,pulse,sheet,spot,tint,windowed,TAU} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {mod,rand} from '../stage/math.ts'
import {earth} from '../june/earth.ts'
import {dust} from '../june/camera.ts'
import {dolly} from '../march/camera.ts'
import {at,amber,cubic,filament,flare,lens,mint,panorama,shot,stage} from './frame.ts'
import {beat} from './timing.ts'
import type {JulyArt} from './art.ts'

const centre:Point=[635,157],windowLight:Point=[841,136]
const iron='#2e201f'
export function hallView(w:number,h:number,t:number){
  const small=w/h<1.12
  const start=shot(w,h,...centre,small?166:202,small?.5:.68,small?.626:.513)
  const room=stage(w,h,607,198,886,455,.67,.516,.636)
  const ready=dolly(start,room,...centre,ease(42.13,46.37,t))
  const globe=stage(w,h,...centre,613,335,.679,.51,.613)
  const close=dolly(ready,globe,...centre,ease(47.96,52.41,t))
  const street=shot(w,h,...windowLight,small?197:264,small?.5:.648,small?.602:.528)
  return dolly(close,street,...windowLight,ease(53.39,56.82,t))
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

function prisms(c:C,t:number){
  // Each glass tile rises from a hinged mount on a note of the harp.
  for(let i=0;i<8;i++){
    const angle=(i+.5)*TAU/8,begin=(96+.5*i)*beat
    const u=ease(begin-.19,begin+.49,t),glow=pulse(t,begin+.28,.22)
    const send=ease(49.2,50.79,t)
    c.save();c.rotate(angle);c.translate(0,-109-5*u)
    paint(c,'M-2 0V-15H2V0Z',tint(c,-2,0,2,0,'#975131','#fbe5a6','#744226'),.66,iron)
    oval(c,0,2,5.2,5.2,'#c4884f',0,1,iron)
    oval(c,0,2,2.71,2.71,'#ffe7af',0,.79,iron)
    c.translate(0,-14);c.scale(1,.036+.964*u)
    const brass=tint(c,-16,-23,19,-4,'#926344','#ffdf92','#97613b','#ffe099')
    const shield='M-25 -10L0 -26L25 -10Q21 7 0 15Q-21 7 -25 -10Z'
    paint(c,shield,brass,1.36,iron)
    c.save();c.scale(.83,.79)
    const glass=paint(c,shield,tint(c,16,2,-11,-19,'#317378','#85dace','#f5ffcf','#5b9990'),1.51,'#594236')
    c.clip(glass)
    paint(c,'M-25 -10L0 -26L-3 -5L0 15Z','#2f857c80')
    paint(c,'M-3 -5L25 -10L0 15Z','#167a766b')
    paint(c,'M0 -26L-3 -5L0 15M-25 -10L-3 -5L25 -10',null,.85,'#fbffcb')
    const edge=mod(54*t+137*i,197)-73
    const gleam=tint(c,edge-12,-9,edge+10,-2,'#fffbdc00','#fffbddc4','#fffbdc00')
    c.fillStyle=gleam;c.fillRect(-29,-27,58,50)
    c.restore()
    flare(c,-4,-5,17,mint,glow)
    c.restore()
    // At the second cue, the flow reverses, spilling outward through
    // every facet. Packets carry the same light to the waiting machines.
    if(send>0){
      const th=angle-Math.PI/2
      const point=(u:number):Point=>{
        const r=58+282*u,spin=th+.11*Math.sin((u-.27)*Math.PI*1.9)
        return [r*Math.cos(spin),r*Math.sin(spin)]
      }
      const start=(112+.5*i)*beat
      const head=ease(start-1.02,start+.55,t)
      c.save();c.globalAlpha*=send*(1-ease(53.5,55.66,t))
      if(head>0){
        filament(c,point,0,head,mint,.92)
        flare(c,...point(head),14,amber)
        for(let j=0;j<38;j++){
          const u=mod((t-start)*(.47+.18*rand(i+j))+rand(19*j+i),1)
          if(u>head)continue
          const [x,y]=point(u)
          const r=.54+1.12*rand(93*j+i)
          c.fillStyle=j%4===0?'#e5faf0':'#a3f1d8'
          c.fillRect(x+18*(rand(j*31+i)-.5)*u,y+18*(rand(j*7)-.5)*u,r,r)
        }
      }
      c.restore()
    }
  }
}
function signal(c:C,t:number){
  const restore=1-ease(49.32,50.56,t)
  for(let i=0;i<6;i++){
    const start=42.74+.5*beat*i
    const a:Point=[i%2?121:68,234+19*i]
    const d:Point=[519-8*Math.sin(i),157+(i-2.5)*29]
    const p=(u:number)=>cubic(a,[258,310-8*i],[384,85+61*i],d,u)
    const head=ease(start,start+1.08,t)
    if(head<=0)continue
    c.save();c.globalAlpha*=restore
    filament(c,p,0,head,amber,.9)
    for(let k=0;k<3;k++){
      const x=mod((t-start)*.83+.343*k,1)
      if(x<head)flare(c,...p(x),8.4,amber,.73)
    }
    c.restore()
  }
}
// Both the foot and brass rim are clipped out of the same original.
// Pin the full-resolution decode so zooming in and seeking back never
// changes the level of detail Chromium selects for the two pieces.
let brass:HTMLCanvasElement|undefined
export function prepareBrass(plate:HTMLImageElement){
  if(!brass){
    const face=sheet(plate.naturalWidth,plate.naturalHeight)
    face.drawImage(source(plate),0,0)
    brass=face.canvas
  }
  return brass
}
export function releaseBrass(){brass=undefined}
function instrument(c:C,t:number,plate:HTMLImageElement){
  const casting=prepareBrass(plate)
  const k=.456
  c.save();c.translate(...centre)
  spot(c,-12,224,142,23,'#0d0912e2','#130f1c99','#10091200')
  c.save()
  const shoe=new Path2D('M-132 96H132V241H-132Z')
  c.clip(shoe)
  c.drawImage(casting,-307.5*k,-292*k,615*k,820*k)
  c.restore()
  spot(c,0,0,183,185,'#a1ffe28f','#80fde857','#ffd27600')
  for(let i=0;i<2;i++)meridian(c,t,i,false)
  c.save();c.scale(.346,.346)
  earth(c,92,-94+(t-42)*32+92*ease(49.64,53.72,t))
  c.restore()
  for(let i=0;i<2;i++)meridian(c,t,i,true)
  // Clip to the annulus and pedestal to exclude stray transparency at
  // the edge of the cel. Keep the full detail of the engraved brass.
  const hoop=new Path2D()
  hoop.arc(0,0,114,0,TAU);hoop.arc(0,0,85,0,TAU,true)
  c.save();c.clip(hoop,'evenodd')
  c.drawImage(casting,-307.5*k,-292*k,615*k,820*k)
  c.restore()
  prisms(c,t)
  const th=(t-43)*.81
  for(let i=0;i<4;i++){
    const u=th+i*TAU/4
    const x=Math.sin(u)*98,y=Math.cos(u)*98
    flare(c,x,y,11.4,'#fff1c2',.74*pulse(y,-57,39))
  }
  c.restore()
}
export function hall(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?(t<50?47:52.5):t
  const f=hallView(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.rotunda,f,'#0a1a29','#192022')
  signal(c,q)
  instrument(c,q,a.armillary)
  dust(c,f,q,92)
  c.save();c.globalCompositeOperation='screen'
  const sun=windowed(q,53.32,55.38,55.97,56.88)
  spot(c,...windowLight,153,257,'#fff1ac79','#ffe0a627','#ffe19f00')
  flare(c,...windowLight,57+45*sun,amber,sun)
  c.restore()
  c.restore()
}
