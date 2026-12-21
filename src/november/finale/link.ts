// One interpretation of the N1 cutaway in the PRIME study brochure.
// The rings below are virtual inputs. The implant has no external cable.
import {type Point,type C,type Ink,type Shot,type Art,focus,track,ease,mix,sat,
  TAU,rand,pulse,windowed,dissolve,oval,paint,rect,spot,tint,line,pen,halo,
  cover,sparkle} from './stage.ts'
import {theatre} from './den.ts'

// Cue times are local to the eight-second insert, including the dissolves.
export const linkHits={
  glint:.2,device:.6,signal:1,split:1.4,arrive:1.8,
  lamps:[2.2,2.6,3,3.4,3.8,4.2,4.6,5,5.4,5.8,6.2,6.6],
  gestures:[2.6,4.2,5.8],pair:[7,7.4]
}
export function lampPoint(i:number):Point{
  const n=i%6-2.5
  return [(i<6?-196:196)+56*n,292-3.6*n*n]
}

const dark='#101824'
const amber='#ffc453',aqua='#73f5dc'
type Side=-1|1
const sides=[-1,1] as const
const color=(side:Side)=>side<0?amber:aqua
const light=(side:Side)=>side<0?'gold':'cyan'
const center=(side:Side):Point=>[side*196,65]
const radians=Math.PI/180
const radial=(a:number,r:number):Point=>[Math.cos(a)*r,Math.sin(a)*r]

// Start on the record spindle. Rise away from the wood while bringing
// the thickness of the package and its separate layers into view.
export function packagePose(t:number){
  const x=track(t,[[0,-52],[.36,-43,68],[1.38,3,8],[2.94,6],[5.41,-6],[7,1]])
  const y=track(t,[[0,-54],[.4,-66,-86],[1.11,-159,-121],[1.94,-210],[4.39,-204],[6.83,-214],[7.88,-258]])
  const size=track(t,[[0,2.78],[.33,2.21,-1.87],[1,1.42,-.59],[1.97,1.12],[5.89,1.18],[7.48,1.09]])
  const tilt=track(t,[[0,.019],[.68,.81,1.17],[1.34,1.172],[3.34,1.115],[5.76,1.183],[7.51,1.046]])
  const yaw=track(t,[[0,-.47,.21],[1.46,.18,.22],[4.51,.69,.102],[7.72,.921,.03]])
  const lift=track(t,[[0,0],[.31,.062,.58],[1.04,1],[1.55,.883],[4.13,.97],[6.61,.88],[7.7,0]])
  const roll=-.128*ease(.06,1,t)+.167*ease(1,6.68,t)
  return {x,y,size,tilt,yaw,lift,roll}
}
type Pose=ReturnType<typeof packagePose>

// Both heads travel in two dimensions, each with its own curvature and
// inertia. The changes of direction follow the three musical accents.
export function axisPoint(side:Side,t:number):Point{
  const [a,b,d]=linkHits.gestures
  const u=side<0?
    track(t,[[1.8,0],[a,65,.1],[3.38,-24,-169],[b,-80],[4.97,21,151],[d,73],[6.35,24,-114],[7,0]]):
    track(t,[[1.8,0],[a,-58],[3.45,37,109],[b,79],[4.93,14,-128],[d,-72],[6.42,-32,78],[7,0]])
  const v=side<0?
    track(t,[[1.8,0],[2.2,-65],[a,-38,165],[3.31,79],[b,-23,-149],[4.76,-68],[d,43,118],[6.18,64],[7,0]]):
    track(t,[[1.8,0],[2.31,63],[a,43,-135],[3.44,-73],[b,-19,127],[5,77],[d,28,-141],[6.29,-41],[7,0]])
  return [u,v]
}

// Both end points are on the actual headrest, including the portrait
// framing and the movement of the camera behind the chair.
export function pairedLight(w:number,h:number,t:number,side:Side){
  const f=focus(w,h)
  const view=theatre(w,h,313.6+t-8)
  const u=ease(6.77,7.5,t)
  const [x,y]=center(side)
  const [dx,dy]=axisPoint(side,t)
  return {
    x:mix(f.x+(x+dx)*f.k,view.centerX+(220+161*side)*view.zoom,u),
    y:mix(f.y+(y+dy)*f.k,view.centerY+225*view.zoom,u),
    rx:mix(24*f.k,10*view.zoom,u),
    ry:mix(24*f.k,15*view.zoom,u)
  }
}

function backdrop(c:C,w:number,h:number,t:number,a:Art){
  const {x,y,k}=focus(w,h)
  const travel=Math.max(836,y/k+305)
  const z=1.121+.103*ease(0,7.85,t)
  c.save()
  c.translate(x,y);c.scale(z,z);c.translate(-x,-y-travel*k)
  cover(c,a.plinth,w,h+travel*k,.671,.49)
  c.fillStyle='#160c1e55';c.fillRect(0,0,w,h+travel*k)
  c.restore()
  // Cool the pool of light beneath the projected controls, leaving
  // the walnut grain and warm side lighting at the edges.
  const field=ease(.02,1.86,t)
  dissolve(c,.25+.75*field,()=>{
    c.fillStyle=tint(c,0,0,0,h,'#0a0e1ba9','#011726cb','#051623b5')
    c.fillRect(0,0,w,h)
    spot(c,x,y+56*k,660*k,604*k,'#0c1d2eeb','#071c2ccd','#18293847','#05293a00')
  })
}

// A short cylindrical wall and its circular face share one projected
// rim. Rotate the inlay under the fixed light as we tip the camera.
function disc(c:C,p:Pose,z:number,r:number,h:number,metal:string[],face:Ink,inside?:()=>void){
  const sy=Math.cos(p.tilt),sz=Math.sin(p.tilt),s=1+z*.00053
  const drop=h*sz
  c.save()
  c.translate(0,-z*sz)
  c.scale(s,s)
  const lip=new Path2D()
  lip.moveTo(r,0)
  lip.lineTo(r,drop)
  lip.ellipse(0,drop,r,r*sy,0,0,Math.PI)
  lip.lineTo(-r,0)
  lip.ellipse(0,0,r,r*sy,0,Math.PI,0,true)
  paint(c,lip,tint(c,-r,0,r,0,...metal),1.6,dark)
  c.beginPath()
  c.ellipse(0,drop*.72,r,r*sy,0,.03,Math.PI-.03)
  c.strokeStyle='#17233785';c.lineWidth=.9;c.stroke()
  c.scale(1,sy)
  oval(c,0,0,r,r,face,0,1.48,dark)
  oval(c,0,0,r-1.49,r-1.49,'#0000',0,1.11,'#fff7cecb')
  if(inside){
    c.save()
    c.rotate(p.yaw)
    inside()
    c.restore()
  }
  const flare=new Path2D()
  flare.arc(0,0,r-.94,3.24,4.35)
  paint(c,flare,null,2,'#fffce6')
  c.restore()
}
const titanium=['#222735','#b8c8c2','#fffcde','#6e888e','#3b4858','#1a202d','#c99c65','#fff1ca','#495462']
const copper=['#723627','#ffdb8a','#e98547','#ab4b27','#643226','#ffcb6a','#ffc37a','#6c3120']

function circuit(c:C,t:number){
  for(let j=0;j<4;j++){
    c.save()
    c.rotate(j*TAU/4)
    for(let i=-4;i<=4;i++){
      const x=i*6.54
      const end=x*1.75
      const y=-Math.sqrt(85**2-end**2)
      const path=new Path2D()
      path.moveTo(x,-28)
      path.lineTo(x,-39)
      path.lineTo(end,y+7)
      path.lineTo(end,y)
      paint(c,path,null,2.77,'#0a3233')
      paint(c,path,null,1.44,'#e5a254')
      oval(c,end,y,2.48,2.48,'#fff2b0',0,.63,'#69322b')
    }
    for(const x of [-17,17]){
      rect(c,x-14,-71,28,23,2,'#123441',1.4,'#e5ae5a')
      rect(c,x-12,-69,24,17,2,'#081426',1.2,'#72b7b9')
      line(c,[x-9,-63],[x+8,-63],1.3,'#43878a')
      for(let k=0;k<5;k++)rect(c,x-11+4.8*k,-52,2.1,4,.35,'#fbd592')
    }
    for(let k=0;k<16;k++){
      const a=(k+.5)*TAU/64
      const [x,y]=radial(a,91)
      const phase=.5+.5*Math.cos(3*a+7*t)
      oval(c,x,y,2.31,2.31,phase>.81?'#fffdc8':'#efad5c',0,.68,'#351a1d')
    }
    c.restore()
  }
  rect(c,-32,-32,64,64,5,'#15172a',2.35,'#cc8848')
  rect(c,-27,-27,54,54,4,tint(c,-22,-21,21,17,'#6a949d','#142e43','#172b40'),1,'#cbe5d9')
  for(let i=0;i<9;i++)line(c,[-21,-20+5*i],[21,-20+5*i],1.6,'#c4eecc66')
}

function winding(c:C,t:number){
  const metal=tint(c,-75,29,70,-23,'#89351f','#ffbe65','#fffacd','#d67836','#964323','#ffe0a1','#fff4d5')
  for(let i=0;i<8;i++){
    const r=81-i*4.54
    oval(c,0,0,r,r,'#0000',0,4.46,'#662922')
    oval(c,0,0,r,r,'#0000',0,2.92,metal)
    const a=-1.97+.36*i+t*.52
    c.beginPath();c.arc(0,0,r,a,a+.36)
    c.strokeStyle='#fff2bb';c.lineWidth=1.4;c.stroke()
  }
  oval(c,0,0,39,39,tint(c,-27,-32,29,32,'#355060','#09131e','#243448'),0,2,'#94704b')
  for(let j=0;j<3;j++){
    c.rotate(TAU/3)
    rect(c,49,-3,31,6,.9,'#3823229b')
  }
}

function capsule(c:C,p:Pose,t:number){
  const {x,y,roll,size,lift}=p
  c.save()
  c.translate(x,y);c.rotate(roll);c.scale(size,size)
  c.save();c.globalCompositeOperation='screen'
  halo(c,0,0,279,178,'cyan')
  c.restore()
  const casework=tint(c,-75,-70,81,75,'#84979b','#f0e1bd','#708792','#374559')
  disc(c,p,-27-66*lift,100,12,titanium,casework,()=>{
    oval(c,0,0,91,91,'#192c38',0,2.1,'#fff1c488')
    oval(c,0,0,82,82,'#111a26',0,1.72,'#718694')
  })
  disc(c,p,-12-32*lift,94,5,copper,'#1d6c62',()=>circuit(c,t))
  disc(c,p,4+3*lift,86,14,titanium,'#687883',()=>{
    oval(c,0,0,80,80,casework,0,1.62,dark)
    oval(c,0,0,71,71,'#50616a',0,2.7,'#313a4a')
    for(const x of [-15,15])rect(c,x-9,48,18,33,2,'#faac57',1.1,'#713823')
  })
  disc(c,p,14+37*lift,88,6,titanium,'#182028',()=>winding(c,t))
  // The ceramic cover catches a long window reflection as the spun
  // copper rings resolve into the cutaway.
  dissolve(c,ease(.17,.69,t),()=>{
    const enamel=tint(c,-58,-76,79,91,'#b3c6cc','#fff8dc','#f8faf2','#b4c8cf','#8197a5')
    disc(c,p,28+68*lift,96,10,titanium,enamel,()=>{
      oval(c,0,0,88,88,'#fff9ec1d',0,1.51,'#899a9ca1')
      oval(c,0,0,86,86,'#0000',0,1,'#fffedbaf')
      spot(c,-29,-22,57,51,'#fffefaef','#fbffff00')
      for(let j=0;j<3;j++){
        const a=3.43+.28*j
        c.beginPath();c.arc(0,0,83,a,a+.228)
        c.strokeStyle='#ffffffac';c.lineWidth=1.8;c.stroke()
      }
    })
  })
  const flash=pulse(t,linkHits.glint,.115)+pulse(t,linkHits.device,.137)
  if(flash>.005){
    c.globalCompositeOperation='screen'
    halo(c,-68,-34,106*flash,51*flash)
    sparkle(c,-68,-34,32*flash,.28+t)
  }
  c.restore()
}

type Curve=[Point,Point,Point,Point]
function bezier([p,a,b,q]:Curve,u:number):Point{
  const v=1-u
  return [v*v*v*p[0]+3*v*v*u*a[0]+3*v*u*u*b[0]+u*u*u*q[0],
          v*v*v*p[1]+3*v*v*u*a[1]+3*v*u*u*b[1]+u*u*u*q[1]]
}
function trace(c:C,[p,a,b,q]:Curve,ink:Ink,width:number){
  const path=new Path2D()
  path.moveTo(...p);path.bezierCurveTo(...a,...b,...q)
  paint(c,path,null,width,ink)
}

// A brief taper gives the pulse a direction even on one paused frame.
function wave(c:C,path:Curve,phase:number,width:number,side:Side){
  if(phase<0||phase>1.26)return
  for(let i=0;i<10;i++){
    const a=sat(phase-i*.026),b=sat(phase-(i+1)*.026)
    if(a<=b)continue
    line(c,bezier(path,b),bezier(path,a),width*(1-i*.08),i<3?'#fffddf':color(side))
  }
  if(phase<=1){
    const [x,y]=bezier(path,phase)
    halo(c,x,y,width*9,width*6,light(side))
    oval(c,x,y,width,width,'#fffde7')
  }
}

// Eight fine strands per bundle fan away from the device. Their free
// ends lag its movement. A travelling glint follows each bundle inward.
function threads(c:C,p:Pose,t:number){
  const strength=ease(.14,.75,t)
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=0;i<64;i++){
    const side:Side=i<32?-1:1
    const group=Math.floor(i/8)%4
    const fan=i%8-3.5
    const rng=rand(i*51.35)
    const skew=group*.64+i*.018
    const corner=p.y+(12+26*p.lift+fan*.9)*p.size
    const tipX=side*(301+group*27+44*rng)+18*Math.cos(1.22*t+skew)
    const tipY=-337+group*78+fan*5.3+17*Math.sin(.89*t+skew)
    const path:Curve=[
      [tipX,tipY],
      [side*(222+36*rng),tipY+33+19*Math.sin(skew+t)],
      [side*(274+fan*3.7),corner-25+group*23+14*Math.sin(.82*t+skew)],
      [p.x+side*53*p.size,corner]
    ]
    const ink=tint(c,tipX,tipY,p.x,p.y,'#a2c0d000','#adc7c8a8','#82bec8ba','#efd7a3')
    dissolve(c,strength*(.28+.39*rng),()=>trace(c,path,ink,1.48))
    if(i%8!==4)continue
    const arrival=linkHits.signal+.032*group
    const phase=(t-arrival+.57)%1.6
    if(phase>.73||phase<0)continue
    wave(c,path,phase/.57,3.25,side)
  }
  c.restore()
}

function transmission(c:C,t:number){
  const {signal,split,arrive}=linkHits
  const power=ease(signal-.13,signal+.09,t)*(1-ease(6.46,7.15,t))
  if(!power)return
  const branch:Point=[0,21]
  const p=packagePose(t)
  const y0=p.y+p.size*(28+66*p.lift)*Math.sin(p.tilt)
  c.save();c.globalCompositeOperation='lighter'
  dissolve(c,power,()=>{
    // A gap and three expanding arcs separate wireless transmission
    // from the two continuous traces in the input display.
    for(let n=0;n<3;n++){
      const phase=(t-signal+.8-n*.14)%.8/.8
      const y=mix(y0,branch[1],phase)
      const width=9+phase*52
      const pulsePower=(1-phase)**.8
      dissolve(c,pulsePower,()=>{
        const path=new Path2D()
        path.moveTo(-width,y-10)
        path.quadraticCurveTo(0,y+12,width,y-10)
        paint(c,path,null,3.1,'#efc071a5')
        halo(c,0,y,width,13,'gold')
      })
    }
    for(const side of sides){
      const path:Curve=[branch,[side*40,71],[side*131,65],center(side)]
      const turn=t-split
      if(turn<0)continue
      const u=sat(turn/(arrive-split))
      for(let i=0;i<15;i++)line(c,bezier(path,u*i/15),bezier(path,u*(i+1)/15),2.55,color(side)+'98')
      wave(c,path,turn%1.6/(arrive-split),5.7,side)
    }
    const glow=pulse(t,split,.14)
    halo(c,0,21,37+61*glow,24+56*glow)
    oval(c,0,21,4.1+5.1*glow,4.1+5.1*glow,'#fff7d3')
  })
  c.restore()
}

function reticle(c:C,t:number,side:Side){
  const ink=color(side)
  const [x,y]=axisPoint(side,t)
  const sweep=ease(1.37,1.89,t)
  c.save()
  c.translate(...center(side))
  dissolve(c,sweep,()=>{
    spot(c,0,0,175,175,'#001526e8','#03192ceb','#02142621')
    for(const r of [146,104,53]){
      oval(c,0,0,r,r,'#0000',0,r===146?3:1.46,ink+(r===146?'83':'4e'))
    }
    for(let i=0;i<48;i++){
      const a=i*TAU/48
      line(c,radial(a,150),radial(a,i%6?155:161),i%6?1.41:2.19,ink+(i%6?'82':'f6'))
    }
    c.save()
    for(let k=0;k<4;k++){
      c.rotate(TAU/4)
      line(c,[0,-6],[0,-125],2.05,ink+'85')
      pen(c,[[-7,-120],[0,-134],[7,-120]],ink+'d4')
      for(let i=1;i<=4;i++)line(c,[-4,-i*26],[4,-i*26],2.2,ink+'8a')
    }
    c.restore()
  })
  // The two marks leave short-lived trajectories, with a projection
  // onto each axis so the two degrees of travel stay visible.
  dissolve(c,windowed(t,1.71,1.91,6.68,6.84),()=>{
    c.save();c.globalCompositeOperation='screen'
    c.setLineDash([4,5])
    line(c,[x,0],[x,y],1.95,ink+'ba')
    line(c,[0,y],[x,y],1.95,ink+'ba')
    c.setLineDash([])
    for(let i=23;i>=0;i--){
      const a=t-i/45
      const strength=1-i/24
      dissolve(c,strength*.85,()=>line(c,axisPoint(side,a-1/45),axisPoint(side,a),1+5*strength,ink))
    }
    c.restore()
    const flash=linkHits.gestures.reduce((n,at)=>n+pulse(t,at,.108),0)
    const angle=Math.atan2(y,x)
    c.save()
    c.globalAlpha*=ease(3,34,Math.hypot(x,y))
    c.rotate(angle)
    const spread=radians*(23+13*flash)
    c.beginPath();c.arc(0,0,146,-spread,spread)
    c.lineWidth=5;c.strokeStyle=ink;c.stroke()
    halo(c,146,0,21+14*flash,61,light(side))
    c.restore()
    line(c,[0,0],[x,y],5.1,ink+'bd')
    oval(c,0,0,7,7,ink)
    const ring=27+5*flash
    halo(c,x,y,68+41*flash,68+41*flash,light(side))
    oval(c,x,y,ring,ring,'#162638',0,3,ink)
    oval(c,x,y,19,19,ink)
    oval(c,x,y,11,11,'#fff9d6')
    if(flash>.037)sparkle(c,x,y,42*flash,.33)
  })
  c.restore()
}

function lamps(c:C,t:number){
  for(const [i,at] of linkHits.lamps.entries()){
    const side:Side=i<6?-1:1
    const [x,y]=lampPoint(i)
    const [u,v]=center(side)
    const ink=color(side)
    const dt=t-at
    const wire:Curve=[[u,v+147],[u,v+177],[x,y-58],[x,y-19]]
    const fire=ease(-.03,.025,dt)
    const fade=windowed(t,1.52+i*.016,1.91+i*.016,6.71,7.15)
    const gleam=pulse(dt,0,.085)
    dissolve(c,fade,()=>{
      trace(c,wire,ink+'65',1.86)
      wave(c,wire,1+dt/.31,4.68,side)
      oval(c,x,y,20,20,'#08182d',0,2.7,ink+'c5')
      oval(c,x,y,12,12,ink+'2c')
      dissolve(c,fire,()=>{
        halo(c,x,y,46+38*gleam,48+38*gleam,light(side))
        oval(c,x,y,15.6,15.6,ink)
        oval(c,x,y-1,8+4*gleam,8+4*gleam,'#fffddf')
      })
      if(gleam>.02)sparkle(c,x,y,39*gleam,.29)
    })
  }
}

function resolve(c:C,w:number,h:number,t:number){
  for(const side of sides){
    const {x,y,rx,ry}=pairedLight(w,h,t,side)
    const hit=linkHits.pair[side<0?0:1]
    const flash=pulse(t,hit,.138)
    const ink=color(side)
    const show=ease(6.68,6.84,t)
    dissolve(c,show,()=>{
      c.save()
      c.translate(x,y);c.scale(rx,ry)
      halo(c,0,0,7+7*flash,7+3*flash,light(side))
      oval(c,0,0,1.52,1.52,'#041622',0,.18,ink)
      oval(c,0,0,1,1,ink)
      oval(c,0,0,.62,.62,'#fffedc')
      if(flash>.041)sparkle(c,0,0,3.7*flash,.23)
      c.restore()
    })
  }
}

export const link:Shot=(c,w,h,t,a,low)=>{
  const time=low?6.684:t
  const {x,y,k}=focus(w,h)
  const p=packagePose(time)
  c.save()
  c.lineCap='round';c.lineJoin='round'
  backdrop(c,w,h,time,a)
  c.save()
  c.translate(x,y);c.scale(k,k)
  dissolve(c,1-ease(6.86,7.73,time),()=>{
    spot(c,p.x+3,p.y+92,175*p.size,66*p.size,'#150b19a6','#060d1500')
    threads(c,p,time)
    transmission(c,time)
    capsule(c,p,time)
  })
  dissolve(c,1-ease(6.73,7.3,time),()=>{
    for(const side of sides)reticle(c,time,side)
  })
  lamps(c,time)
  c.restore()
  resolve(c,w,h,time)
  c.restore()
}
