import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,paint,pulse,spot,tint} from '../../overture/paint.ts'
import {sprite} from '../../october/people/stage.ts'
import {travel} from '../../september/camera.ts'
import {rand,sat} from '../../stage/math.ts'
import {alpha,camera,dust,edge,flare,gold,ink,room} from './stage.ts'
import {elbow,joint,link} from './linkage.ts'
import {type Project,belt,carrier,casting,face,finish,flat,floor,local,panel,solid,stationLens,tray,walkway} from './castings.ts'
import {hits} from './timing.ts'

export const release=hits.landing-.22,arm=171,forearm=179
export const beltX=(t:number)=>504+88*(hits.landing-t)
const shoulderX=821,shoulderDepth=-235
const reach=67
function trackX(t:number){
  const overhead=ease(45.05,46.61,t)
  return mix(travel(t,[[42,536],[43.43,616],[44.44,617],[45.53,586]]),beltX(t),overhead)
}

export function packing(t:number){
  const tray=beltX(t),seat=tray+111
  const coast=sat((t-release)/(hits.landing-release))
  const impact=sat((t-hits.landing)/.088)
  // The part and the palm acquire belt speed together. Between release
  // and contact only gravity changes the velocity of the part.
  const rise=54+92*ease(42.106,43.15,t)-99*ease(44.14,release,t)
  const lift=rise-47*coast**2+4*impact*(1-impact)*2.7
  const x=mix(536,seat,ease(42.69,44.94,t)),y=floor-lift
  const back=ease(release+.152,46.38,t),open=ease(release,release+.216,t)
  const gap=flat+20*open
  const wrist:Point=[mix(x,729,back),floor-rise-111-85*ease(release,release+.47,t)-14*back]
  const depth=-reach-212*back
  // Solve in the vertical plane through the two joints, then fold that
  // plane back into the cell. The shoulder stays on the far side of the belt.
  const dx=shoulderX-wrist[0],dd=shoulderDepth-depth,r=Math.hypot(dx,dd)
  const shoulder:Point=[wrist[0]+r,floor-151]
  const bend=elbow(shoulder,wrist,arm,forearm,-1)
  // Swivel the elbow around the shoulder-to-wrist line as the upper
  // arm comes forward. The forearm must pass outside the fingers.
  const turn=.36+.79*ease(42.76,43.64,t)-1.07*ease(45.4,46.07,t)
  const dz=wrist[1]-shoulder[1],length=Math.hypot(dz,r)
  function space([u,v]:Point):[number,number,number]{
    const off=((u-wrist[0])*dz+(v-wrist[1])*r)/length
    const rotate=off*(Math.cos(turn)-1)/length
    const radial=u-wrist[0]+rotate*dz,side=off*Math.sin(turn)
    return [wrist[0]+(radial*dx-side*dd)/r,depth+(radial*dd+side*dx)/r,floor-v-rotate*r]
  }
  const grip:[number,number,number]=[wrist[0],depth+reach,floor-wrist[1]-111]
  return {tray,seat,x,y,lift,wrist,shoulder,bend,gap,space,grip,...stationLens(t,trackX(t))}
}
type Packing=ReturnType<typeof packing>

export function plantView(w:number,h:number,t:number){
  return camera(w,h,trackX(t),
    travel(t,[[42,386],[43.38,331],[44.41,355],[45.62,372],[46.84,floor]]),
    travel(t,[[42,294],[43.42,516],[44.5,535],[45.55,525],[47,393]]),
    travel(t,[[42,243],[43.43,433],[44.5,425],[45.55,394],[47,290]]))
}

function weld(c:C,t:number,x:number,y:number,seed:number){
  const flash=.42+.32*Math.sin(t*43+seed)+.21*Math.cos(t*34+seed)
  flare(c,x,y,50,'#ffe3a6',flash)
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<22;i++){
    const u=(rand(i+seed)+t*(1.9+rand(i)*.87))%1
    const dx=(rand(2*i+seed)-.5)*118,dy=-32-rand(i*7+seed)*110
    const pos=(a:number):Point=>[x+a*dx,y+a*(dy+a*135)]
    edge(c,pos(Math.max(0,u-.087)),pos(u),.5+rand(i+109),'rgba(255,203,123,'+(1-u)+')')
  }
  c.restore()
}

function actor(c:C,t:number,im:HTMLImageElement,p:Packing){
  const anchor=p.space(p.shoulder),size=.913*p.scale(...anchor)
  c.save();c.translate(...p.project(...anchor));c.scale(-size,size);c.translate(-220,-217)
  const head='M213 35H373V181L293 173L273 146L223 140Z'
  const body=new Path2D(head)
  body.rect(111,8,326,801)
  c.save();c.clip(body,'evenodd')
  sprite(c,im,547)
  c.restore()
  paint(c,'M254 134L279 117L307 144L291 170L273 157Z','#383844',2.4,ink)
  c.translate(276,143)
  const tilt=.08+.272*ease(42.7,44.45,t)-.113*ease(45.45,46.02,t)
  c.rotate(tilt);c.translate(-276,-143);c.clip(new Path2D(head))
  sprite(c,im,547)
  flare(c,320,111,9,'#9affef',.3+.52*pulse(t,hits.landing,.16))
  c.restore()
}

// Light from the tall windows, in the dust of the hall. It is steady and its
// sides are soft.
function glass(c:C){
  alpha(c,.17,()=>{
    c.globalCompositeOperation='screen'
    for(const x of [80,183,258]){
      c.save();c.translate(x+150,280);c.rotate(.605)
      spot(c,0,0,330,30,'#ffe8ab','#ffe2a56e','#ffd99f00')
      c.restore()
    }
  })
}

// The rubber pads touch the two flats. The two links of each digit
// retain their lengths as they open around the casting.
export function digit(gap:number):[Point,Point,Point]{
  const a:Point=[27,80],b:Point=[gap+9,20]
  return [a,elbow(a,b,42,41,1),b]
}

function grasp(c:C,p:Packing){
  const root=local(p.project,...p.grip)
  const shell=['#838596','#faf2d8','#ded9ca','#9d9faa']
  const metal=finish(c,root,-41,-9,80,18,89,...shell)
  solid(c,root,panel(-14,-reach,28,reach+8,4),95,112,metal,'#495665')
  solid(c,root,panel(-11,-reach+18,22,reach-26,4),112,114,'#233949','#384b54',.96)
  for(const d of [-39,-33,-27])edge(c,root(-6,d,114),root(6,d,114),1.93,'#ffca72')
  solid(c,root,panel(-17,-12,34,24,4),83,105,metal,'#495665')
  solid(c,root,panel(-39,-15,78,30,5),73,93,metal,
    finish(c,root,-39,15,78,0,79,...shell),1.5)
  edge(c,root(-12,15,83),root(12,15,83),7.8,ink)
  edge(c,root(-8,15,83),root(8,15,83),2.31,gold)
  for(const dir of [-1,1]){
    const jaw:Project=(x,d,h)=>root(x*dir,d,h)
    const [a,m,b]=digit(p.gap)
    const steel=finish(c,jaw,p.gap,-10,14,18,18,'#4d5d6b','#bdc9c6','#475b69')
    solid(c,root,panel(dir*p.gap+(dir>0?0:-5),-13,5,26),2,18,'#30404b','#1a232c',1.32)
    solid(c,root,panel(dir*p.gap+(dir>0?5:-15),-13,10,26,2),0,29,metal,steel,1.36)
    for(const [u,v] of [[a,m],[m,b]]){
      const [x,y]=jaw(u[0],0,u[1]),q=jaw(v[0],0,v[1])
      edge(c,[x,y],q,16.7,ink)
      edge(c,[x,y],q,13.89,tint(c,x-5,y-6,x+6,y+7,...shell))
      edge(c,[x,y],q,3.35,'#617080')
    }
    for(const v of [a,m,b])joint(c,jaw(v[0],0,v[1]),8.2,0,true)
  }
  const wrist=p.project(...p.space(p.wrist))
  const [x,y]=p.project(...p.space(p.bend))
  joint(c,wrist,19,Math.atan2(y-wrist[1],x-wrist[0]),true)
}

function armature(c:C,p:Packing){
  const [a,b,w]=[p.shoulder,p.bend,p.wrist].map(v=>p.project(...p.space(v)))
  link(c,a,b,24,true)
  joint(c,a,28,Math.atan2(b[1]-a[1],b[0]-a[0]),true)
  link(c,b,w,21,true)
  joint(c,b,21,Math.atan2(w[1]-b[1],w[0]-b[0]),true)
}

function part(c:C,p:Project,x:number,h:number){
  const q=local(p,x,0,0)
  alpha(c,1-h/180,()=>{
    const [u,v]=q(7+h*.25,10+h*.37,0)
    const [a,b]=q(63+h*.25,10+h*.37,0),[f,g]=q(7+h*.25,110+h*.37,0)
    c.save();c.transform(a-u,b-v,f-u,g-v,u,v)
    spot(c,0,0,1.43+h*.005,1.12+h*.003,'#040912e0','#08101b00')
    c.restore()
  })
  alpha(c,1-ease(0,58,h),()=>{
    face(c,local(q,6+h*.25,8+h*.37,0),casting,0,'#060f1ba3')
  })
  carrier(c,local(q,0,0,h))
}

export const factory:Shot=(c,w,h,t,a)=>{
  const p=packing(t),lens=p.project
  const frame=plantView(w,h,t),shift=473*p.rise
  room(c,{...frame,top:frame.top+shift},a['auto-line'])
  weld(c,t,678,382,106)
  weld(c,t,844,369,75)
  glass(c)
  c.translate(0,shift)
  walkway(c,lens)
  actor(c,t,a['people-apollo'],p)
  belt(c,lens,p.tray)
  // The preceding full fixture and the next empty one ride at a fixed
  // spacing. Only the centre fixture gets a delivery in this shot.
  for(const i of [-1,0,1]){
    const x=p.tray+i*540
    if(lens(x+182,125,0)[0]<frame.left||lens(x-182,-125,0)[0]>frame.left+frame.width)continue
    tray(c,local(lens,x,0,0))
    if(i<=0)for(const dx of [-111,0,111]){
      if(i===0&&dx===111)continue
      part(c,lens,x+dx,0)
    }
  }
  armature(c,p)
  part(c,lens,p.x,p.lift)
  grasp(c,p)
  flare(c,...lens(p.x+28,67,18),32,'#ffe8b8',.94*pulse(t,hits.landing,.085))
  dust(c,t,598,256,690,410,36)
  c.restore()
}
