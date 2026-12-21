import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint} from '../../overture/paint.ts'
import {box} from '../../august/stage.ts'
import {sprite} from '../../october/people/stage.ts'
import {travel} from '../../september/camera.ts'
import {rand,sat} from '../../stage/math.ts'
import {alpha,bone,camera,dust,edge,flare,gold,ink,poly,room,screw,steel} from './stage.ts'
import {elbow,joint,link} from './linkage.ts'
import {hits} from './timing.ts'

const pitch=.423,floor=475,actorX=984
export const release=hits.landing-.22,arm=123,forearm=154
export const beltX=(t:number)=>504+88*(hits.landing-t)

export function packing(t:number){
  const pan=ease(45.74,46.96,t)
  const angle=mix(pitch,Math.PI/2,pan),s=Math.sin(angle),v=Math.cos(angle)
  const tray=beltX(t),seat=tray+111
  const coast=sat((t-release)/(hits.landing-release))
  const impact=sat((t-hits.landing)/.088)
  // The part and the palm acquire belt speed together. Between release
  // and contact only gravity changes the velocity of the part.
  const rise=54+92*ease(42.106,43.15,t)-99*ease(44.14,release,t)
  const lift=rise-47*coast**2+4*impact*(1-impact)*2.7
  const x=mix(536,seat,ease(42.69,44.94,t)),y=floor-lift
  const back=ease(release,46.14,t),open=ease(release,release+.116,t)*.13+ease(release+.156,release+.39,t)*.87
  const shift=388*(s-Math.sin(pitch))
  const gap=48+21*open
  const wrist:Point=[mix(x,593,back),floor-rise-111-65*ease(release,release+.272,t)-27*back-shift]
  const shoulder:Point=[actorX-.83*220,91+.83*217-shift]
  const bend=elbow(shoulder,wrist,arm,forearm,-1)
  return {tray,seat,x,y,lift,wrist,shoulder,bend,gap,s,v,shift}
}
type Packing=ReturnType<typeof packing>

export function plantView(w:number,h:number,t:number){
  const overhead=ease(45.05,46.61,t)
  return camera(w,h,
    mix(travel(t,[[42,536],[43.43,616],[44.44,617],[45.53,586]]),beltX(t),overhead),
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
  c.save();c.translate(actorX,91-p.shift);c.scale(-.83,.83)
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

function guard(c:C,p:Packing){
  // The rear guard occludes the factory wall when the lens looks down.
  // Its folding panels and bolts are fixed to the plant, unlike the belt.
  const tilt=(p.s-Math.sin(pitch))/(1-Math.sin(pitch))
  if(tilt<.01)return
  const rear=floor-148*p.s,depth=322*tilt
  c.save()
  c.beginPath();c.rect(-1030,rear-depth,2520,depth);c.clip()
  box(c,-1030,rear-depth,2520,depth,0,tint(c,0,rear-depth,0,rear,
    '#263340','#17242f','#16212a','#485460','#161d26'))
  edge(c,[-1030,rear-depth],[1490,rear-depth],4.5,'#596269')
  for(let i=-5;i<=8;i++){
    const x=i*157
    edge(c,[x,rear-depth],[x,rear-6*tilt],3.7,'#17202b')
    edge(c,[x+2,rear-depth],[x+2,rear-6*tilt],1.04,'#63737b')
    for(const dx of [15,142])screw(c,x+dx,rear-23*tilt,3.6*tilt,i)
    box(c,x+32,rear-31*tilt,93,17*tilt,3,'#253442',.74,ink)
    for(let j=0;j<11;j++)edge(c,[x+41+7.5*j,rear-26*tilt],[x+39+7.5*j,rear-19*tilt],2.65*tilt,'#111920')
  }
  c.restore()
}

function conveyor(c:C,p:Packing){
  const {s,v,tray}=p
  c.save();c.translate(tray,floor)
  c.save();c.scale(1,s)
  box(c,-1460,-158,2650,335,0,'#0c1821')
  // Rail, slats and fittings run on the same pitch as the three pockets.
  for(let i=-32;i<=23;i++){
    const x=i*42
    box(c,x,-133,39,282,3,tint(c,x,0,x+41,0,'#445460','#52636d','#354653','#233240'),1.2,ink)
    edge(c,[x+2,-132],[x+2,148],1.06,'#d5d8cc')
    for(const y of [-118,127])screw(c,x+20,y,4.1,i)
  }
  c.restore()
  const front=s*147
  box(c,-1370,front,2580,562,0,tint(c,0,front,0,front+110*v,'#202934','#364451','#1a262f','#101c27'))
  for(const y of [-149*s,front]){
    box(c,-1370,y,2580,14,0,steel(c,0,y,0,y+14),1.2,ink)
    edge(c,[-1370,y],[1210,y],1.8,'#e5ddca')
  }
  for(let i=-10;i<8;i++){
    const x=i*166-tray%166
    box(c,x,front+15,158,22*v+2,4,'#23313c',1.3,ink)
    if(v>.1){
      screw(c,x+15,front+16+11*v,5*v)
      screw(c,x+143,front+16+11*v,5*v)
      edge(c,[x+32,front+17+10*v],[x+126,front+17+10*v],3*v,'#c89959')
    }
  }
  c.restore()
}

function fixture(c:C,p:Packing){
  const {s,v,tray}=p
  c.save();c.translate(tray,floor)
  spot(c,13,42*s,264,121*s,'#131419eb','#10141d00')
  box(c,-182,-108*s-17*v,364,216*s+37*v,14,steel(c,-182,0,182,0),2.5,ink)
  box(c,-182,-108*s-17*v,364,216*s+17*v,14,tint(c,-182,0,182,0,'#596774','#293e4d','#334952','#526575'),2.4,ink)
  c.scale(1,s)
  box(c,-171,-100,342,200,9,'#1a2b37',1.5,'#9db0a6')
  for(const x of [-111,0,111]){
    box(c,x-52,-88,104,176,10,'#0b1721',2.1,'#495f69')
    box(c,x-48,-75,96,150,7,'#21303b',1.6,ink)
    for(const y of [-87,81])box(c,x-23,y,46,6,2,'#d1a65c',1.5,ink)
    for(const y of [-94,94])for(const dx of [-43,43])screw(c,x+dx,y,2.87)
  }
  c.restore()
}

// The base plate, folded ears and bored flange share one orthographic
// projection. The outlines remain rigid as the camera lifts over the belt.
function bracket(c:C,x:number,y:number,p:Packing){
  const {s,v}=p
  c.save();c.translate(x,y)
  const metal=steel(c,-56,-8,39,31)
  const sole='M-47 -60H47V-33L28 -17V25L47 41V62Q47 69 40 69H-40Q-47 69 -47 62V41L-28 25V-17L-47 -33Z'
  c.save();c.scale(1,s)
  paint(c,sole,metal,1.85,ink)
  c.translate(0,-10*v/s)
  paint(c,sole,tint(c,-43,-18,35,27,'#7e8c99','#e0e4de','#8f9aab','#d6e2d9','#797f92'),1.6,ink)
  box(c,-18,-23,36,61,17,'#384657',2,'#fff5da')
  box(c,-11,-14,22,47,10,'#17252d',1.5,'#657884')
  for(const sign of [-1,1]){
    const dx=sign*32
    oval(c,dx,53,9,9,'#2b3a49',0,1.34,'#fffce8')
    oval(c,dx,55,7,6,'#131c29',0,1.43,ink)
    edge(c,[sign*11,48],[sign*11,61],2,'#59636b')
    const a=sign*47,b=sign*28,h=29*v/s
    poly(c,[[a,-35-h],[b,-18-h],[b,23-h],[a,40-h],[a,40],[b,24],[b,-17],[a,-34]],
      steel(c,a,0,b,0),1.36,ink)
    poly(c,[[a,-35-h],[b,-18-h],[b,23-h],[a,40-h],[a-6*sign,40-h],[b-6*sign,24-h],[b-6*sign,-19-h],[a-6*sign,-35-h]],
      '#d1dadb',1.17,ink)
  }
  c.restore()
  const top=-60*s-68*v
  if(v>.04){
    c.save();c.translate(0,top);c.scale(1,v)
    paint(c,'M-47 57V5Q-47 0 -41 0H41Q47 0 47 5V57Z',
      tint(c,-48,0,48,0,'#526079','#c5cfcb','#f1e6ce','#818ea1','#b0bfc4'),1.6,ink)
    for(const dx of [-30,30]){
      oval(c,dx,20,10,10,'#465162',0,1.5,'#fcf6de')
      oval(c,dx,21,8,7,'#1c2736',0,1,ink)
    }
    edge(c,[0,11],[0,41],12,'#68798a')
    edge(c,[0,11],[0,41],8,'#d1d8d7')
    c.restore()
  }
  box(c,-47,top,94,s*9,2,metal,1.3,ink)
  edge(c,[-44,top+1],[42,top+1],1,bone)
  c.restore()
}

function reach(c:C,p:Packing){
  const {shoulder,bend,wrist}=p
  link(c,shoulder,bend,22,true);link(c,bend,wrist,21,true)
  joint(c,shoulder,28,Math.atan2(bend[1]-shoulder[1],bend[0]-shoulder[0]),true)
  joint(c,bend,20,Math.atan2(wrist[1]-bend[1],wrist[0]-bend[0]),true)
}
function palm(c:C,p:Packing){
  const {bend,wrist,gap}=p
  c.save();c.translate(...wrist)
  const ivory=tint(c,-21,4,38,33,'#818799','#fff6de','#e3dcc9','#afb3ba')
  box(c,-16,-1,32,41,7,'#515769',1.6,ink)
  paint(c,'M-27 28L-19 9Q-18 5 0 7Q21 4 22 12L36 30L31 47L-14 45Z',ivory,2.23,ink)
  joint(c,[0,0],16.2,Math.atan2(bend[1]-wrist[1],bend[0]-wrist[0]),true)
  box(c,-13,25,29,10,4,'#1b2737',1.3,ink)
  edge(c,[-8,30],[11,30],2.2,'#f9cf82')
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    for(let j=sign<0?0:2;j>=0;j--){
      const a:Point=[18+j*4,32+j*4],b:Point=[gap+8+j*4,91+j*5]
      const m=elbow(a,b,45,43,-1)
      for(const [u,v] of [[a,m],[m,b]]){
        edge(c,u,v,18.2,ink)
        edge(c,u,v,14.8,ivory)
        edge(c,u,v,3.75,'#b9b7b0')
      }
      box(c,b[0]-8,b[1]-7,12,24,3,'#323946',1.69,ink)
      for(const q of [a,m,b]){
        oval(c,...q,6.9,6.9,'#4b5261',0,1.68,ink)
        screw(c,...q,3.86,q[0])
      }
    }
    c.restore()
  }
  c.restore()
}

export const factory:Shot=(c,w,h,t,a)=>{
  const p=packing(t)
  room(c,plantView(w,h,t),a['auto-line'])
  weld(c,t,678,382,106)
  weld(c,t,844,369,75)
  glass(c,t)
  actor(c,t,a['people-apollo'],p)
  guard(c,p)
  conveyor(c,p)
  fixture(c,p)
  for(const dx of [-111,0])bracket(c,p.tray+dx,floor,p)
  alpha(c,1-p.lift/166,()=>spot(c,p.x+8,floor+14*p.s,69+p.lift*.29,108*p.s,'#0b1018f2','#10141b00'))
  reach(c,p)
  bracket(c,p.x,p.y,p)
  palm(c,p)
  const front=floor+108*p.s
  box(c,p.tray-181,front-10*p.v-3,362,22*p.v+5,4,steel(c,0,front-10*p.v-5,0,front+12*p.v),1.9,ink)
  edge(c,[p.tray-166,front-10*p.v],[p.tray+166,front-10*p.v],1.8,gold)
  flare(c,p.x+33,p.y+54*p.s,38,'#ffe8b8',.94*pulse(t,hits.landing,.085))
  dust(c,t,598,256,690,410,36)
  c.restore()
}

function glass(c:C,t:number){
  const k=.14+.05*Math.sin(3*t)
  alpha(c,k,()=>{
    c.globalCompositeOperation='screen'
    for(const x of [58,161,236]){
      poly(c,[[x,172],[x+44,181],[x+583,524],[x+516,537]],tint(c,x,176,x+515,536,'#ffe8ab','#ffd99f00'))
    }
  })
}
