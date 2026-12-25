import {type C,type Art,TAU,rect,oval,line,paint,spot,text,halo,sparkle,dissolve,ease,mod,rand,sheet} from './stage.ts'
import {emptied} from '../overture/kept.ts'

// A white electric I-PACE with the fifth-generation sensor suite, painted as
// one long cel. The drawing is laid out in millimetres of the real car: the
// nose is at 0, the road is at 0 and Y runs up. One unit of the set is U mm.
export const U=.175
const front=840,rear=3830,tread=381 // axles on a 2,990 mm wheelbase, tyre radius
export const ground=71 // the road, in the set
const centre=2312 // the middle of the car stands on the optical axis
export const radius=tread*U,axles=[front,rear].map(x=>(x-centre)*U),hub=ground-radius
export const lamp={x:(236-centre)*U,y:ground-752*U}

// Speed along the coast road, in units per second. Lane paint, lamps, tyres
// and reflections all read this one odometer, so nothing slips.
export const pace=662
export const travel=(t:number,shift:number,size:number)=>pace*t-shift/size
export const turn=(way:number)=>-way/radius

// The body rides on its springs while the wheels stay on the road. It is
// level again before the camera pushes in on the lamp.
export function ride(t:number){
  const live=1-ease(4.1,5.2,t)
  const heave=live*(.72*Math.sin(t*5.1)+.38*Math.sin(t*8.3+1.1))
  const pitch=live*(.0013*Math.sin(t*3.7+.6)+.0006*Math.sin(t*7.1))
  return {heave,pitch,x:-pitch*(lamp.y-hub),y:heave+pitch*lamp.x}
}

const body:Box=[-75.83,2060.83,4783.33,1926.67],nose:Box=[-75.83,1230,1575.83,1100]
type Box=[x:number,y:number,w:number,h:number]
const outline='M-72 724L-72 708L-68 698L-32 673L-18 528L11 517L24 374L44 280L58 246L92 200L327 191L328 184L1317 150L1328 139L3379 157L3383 168L4335 224L4328 212L4402 183L4602 224L4690 275L4702 328L4677 330L4681 422L4665 557L4672 772L4688 806L4688 888L4678 912L4684 1047L4675 1098L4658 1124L4630 1140L4482 1175L3874 1378L3939 1388L3954 1400L3947 1416L3936 1421L3661 1488L3460 1515L3502 1532L3447 1563L3360 1590L3243 1607L3119 1609L3106 1623L3078 1628L3092 1642L3098 1660L3078 1688L2838 1730L2661 1743L2639 1820L2609 1869L2578 1890L2509 1902L2489 2043L2432 2055L2342 2056L2278 2045L2253 1902L2186 1890L2157 1870L2122 1811L2102 1728L1948 1708L1946 1697L1879 1678L1858 1641L1845 1548L1852 1516L1928 1505L1712 1456L1535 1388L1301 1267L1142 1172L1008 1088L972 1085L965 1139L942 1155L905 1162L872 1159L832 1136L817 1105L568 1102L500 1078L453 1021L443 988L288 933L107 844L50 807L28 781L12 746L-46 751L-65 740Z'
const glass=[
  'M1420 1080C1510 1155 1610 1228 1720 1288L1690 1082Z',
  'M1752 1306C1960 1408 2270 1452 2566 1458L2502 1114C2200 1096 1950 1086 1724 1084Z',
  'M2676 1456C2880 1452 3010 1444 3140 1426L3140 1166C2960 1146 2800 1130 2616 1118Z',
  'M3170 1420C3340 1392 3480 1330 3560 1222L3550 1208C3420 1194 3300 1180 3170 1168Z',
  'M1050 1084C1200 1190 1400 1318 1610 1412L1660 1420C1480 1320 1330 1200 1190 1080Z',
  'M3870 1368L4470 1172L4180 1190L3840 1330Z'
].join('')
// Painted enamel between the windows and the sills, without the arches.
const flank='M60 720C200 700 380 740 470 780C600 850 1000 880 1130 760C1260 640 1318 480 1318 262L3368 268C3375 660 3560 850 3835 852C4130 850 4300 640 4300 440L4660 560L4676 960C4690 1060 4640 1140 4480 1170L3860 1376L3936 1421L3661 1488C3000 1545 2200 1548 1640 1425L1050 1090L300 930L80 800Z'
const drum='M2262 1902L2504 1902L2486 2036C2440 2044 2320 2044 2280 2036Z'
// The outline of the lens, and the J-shaped light guides inside it.
const lens='M52 757C182 811 372 849 552 851C502 783 422 730 315 714C230 702 142 692 74 692C58 711 50 734 52 757Z'
const blade='M80 710C196 706 296 716 352 742L424 824M196 714L248 788'
const ways=new Map<string,Path2D>()
const cut=(d:string)=>{let p=ways.get(d);if(!p)ways.set(d,p=new Path2D(d));return p}

function millimetres(c:C,pass:()=>void){
  c.save();c.translate(-centre*U,ground);c.scale(U,-U)
  pass()
  c.restore()
}
// Clip in millimetres, then go on drawing in units of the set.
function millimetresClip(c:C,d:string){
  const p=new Path2D()
  p.addPath(cut(d),new DOMMatrix([U,0,0,-U,-centre*U,ground]))
  c.clip(p)
}
function cel(c:C,im:CanvasImageSource,[x,y,w,h]:Box){
  c.drawImage(im,(x-centre)*U,ground-y*U,w*U,h*U)
}

// Street lamps stand on the near kerb, out of shot. Their pools slide under
// the car and their light runs down the enamel at the same place.
const spacing=980
const pools=(way:number)=>[0,1,2].map(i=>mod(way+430,spacing)+(i-1.5)*spacing)

// Open the shutter for the turn a wheel makes in half a frame. The mean of
// the exposures keeps the openings between the spokes see-through.
let exposures=new WeakMap<CanvasImageSource&object,HTMLCanvasElement>()
function blurred(im:HTMLImageElement){
  let el=exposures.get(im)
  if(!el){
    const n=9,size=im.naturalWidth||im.width,q=sheet(size,size)
    q.globalCompositeOperation='lighter';q.globalAlpha=1/n
    for(let i=0;i<n;i++){
      q.save();q.translate(size/2,size/2);q.rotate(.105*((i+.5)/n-.5))
      q.drawImage(im,-size/2,-size/2);q.restore()
    }
    exposures.set(im,el=q.canvas)
  }
  return el
}
function wheel(c:C,im:HTMLImageElement,x:number,way:number,warm:number,sharp:boolean){
  const r=radius
  c.save()
  // The contact patch: a loaded tyre is flat where it meets the road.
  c.beginPath();c.rect(x-r*1.2,hub-r*1.2,r*2.4,ground-hub+r*1.2);c.clip()
  c.translate(x,hub+1.1)
  oval(c,0,0,r*.68,r*.68,'#0b0c13')
  // The brake belongs to the axle. It stays put while the spokes go round.
  oval(c,0,0,r*.47,r*.47,brushed(c,r*.47),0,.9,'#15131a')
  for(const q of [.42,.36,.3])arc(c,r*q,0,TAU,.35,'#3a363d66')
  oval(c,0,0,r*.24,r*.24,'#201e26',0,.8,'#121118')
  for(let i=0;i<10;i++){
    const a=TAU*i/10+.2
    oval(c,r*.4*Math.cos(a),r*.4*Math.sin(a),.75,.75,'#1d1b22')
  }
  paint(c,caliper(r),'#3b3a44',1.1,'#131219')
  line(c,[r*.41,-r*.18],[r*.46,r*.13],1,'#8c8a92')
  spot(c,0,-r*.62,r*.8,r*.66,'#05060be8','#05060b9a','#05060b00')
  c.save();c.rotate(turn(way))
  const R=r*512/508
  c.drawImage(sharp?im:blurred(im),-R,-R,2*R,2*R)
  c.restore()
  // Fixed light: the arch shades the crown, the dusk catches the lip and
  // each lamp slides past on the metal.
  oval(c,0,0,r,r,shade(c,r))
  glint(c,r*.652,-.5,.95,1.5,'255,205,158',.6+.4*warm)
  glint(c,r*.652,2.85,.9,1.2,'169,189,224',.6)
  glint(c,r*.955,-.35,.85,1.3,'255,196,150',.3+.36*warm)
  glint(c,r*.955,3.05,.8,1.1,'142,165,207',.34)
  c.restore()
}
function brushed(c:C,r:number){
  const g=c.createConicGradient(.5,0,0)
  ;['#8f8b90','#d9d2cc','#77747d','#a9a4a6','#efe2d2','#7d7a83','#a29da0','#8f8b90'].forEach((v,i)=>g.addColorStop(i/7,v))
  return g
}
function caliper(r:number){
  const p=new Path2D()
  p.arc(0,0,r*.5,-.46,.42);p.arc(0,0,r*.31,.36,-.4,true);p.closePath()
  return p
}
function shade(c:C,r:number){
  const g=c.createLinearGradient(-r*.2,-r,r*.2,r)
  g.addColorStop(0,'#05060de0');g.addColorStop(.3,'#05060d7a');g.addColorStop(.62,'#05060d10')
  g.addColorStop(.86,'#7a86b01c');g.addColorStop(1,'#05060d66')
  return g
}
// A highlight on a turned edge, brightest in the middle and gone at both ends.
function glint(c:C,r:number,angle:number,spread:number,width:number,rgb:string,level:number){
  const n=22
  c.lineCap='butt';c.lineWidth=width
  for(let i=0;i<n;i++){
    const u=(i+.5)/n*2-1,a=angle+u*spread,d=spread/n
    c.beginPath();c.arc(0,0,r,a-d,a+d+.004)
    c.strokeStyle=`rgba(${rgb},${level*(1-u*u)**1.6})`;c.stroke()
  }
}
function arc(c:C,r:number,from:number,to:number,width:number,color:string){
  c.beginPath();c.arc(0,0,r,from,to)
  c.lineCap='round';c.lineWidth=width;c.strokeStyle=color;c.stroke()
}

// Under the car, before it is drawn: the pools of the street lamps, its own
// image in the damp asphalt, then the shadow it stands in.
let puddle:{key:CanvasImageSource,el:HTMLCanvasElement}|undefined
emptied(()=>{puddle=undefined;exposures=new WeakMap()})
function mirrored(a:Art){
  const key=a.robotaxi
  if(puddle?.key!==key){
    const w=600,q=sheet(w,Math.round(w*body[3]/body[2])+34),k=w/body[2],top=(body[1])*k
    // Small on purpose: the enlargement is the blur of the wet road.
    q.imageSmoothingQuality='high'
    q.translate(0,top);q.scale(1,-1)
    q.drawImage(key,0,0,w,body[3]*k)
    for(const x of [front,rear]){
      const r=tread*k
      q.drawImage(a['robotaxi-wheel'],(x-body[0])*k-r,top-2*r,2*r,2*r)
    }
    q.setTransform(1,0,0,1,0,0)
    q.globalCompositeOperation='destination-in'
    const g=q.createLinearGradient(0,0,0,q.canvas.height)
    g.addColorStop(0,'#000c');g.addColorStop(.22,'#0009');g.addColorStop(.6,'#0003');g.addColorStop(1,'#0000')
    q.fillStyle=g;q.fillRect(0,0,w,q.canvas.height)
    puddle={key,el:q.canvas}
  }
  return puddle!.el
}
export function under(c:C,a:Art,way:number){
  for(const x of pools(way)){
    spot(c,x,ground+58,330,78,'#ffcf8a4a','#ffb56a22','#ff9d5200')
    spot(c,x,ground+58,120,30,'#ffe4b03a','#ffd08a00')
  }
  const el=mirrored(a),w=body[2]*U
  dissolve(c,.34,()=>c.drawImage(el,(body[0]-centre)*U,ground-1,w,el.height*w/600*.82))
  for(let i=0;i<26;i++){
    const deep=rand(i*13+4),x=mod(rand(i*5+1)*2600+way*(.96+.16*deep),2600)-1300
    spot(c,x,ground+14+230*deep**1.3,90+230*rand(i*3+7),1.6+3.6*deep,i%3?'#222a3aa8':'#d9b7a03c','#28303f00')
  }
  spot(c,0,ground+4,452,34,'#05070fe6','#070a14a8','#0a0d1a00')
  for(const x of axles)spot(c,x+3,ground+1,66,9,'#020309f2','#02030900')
}

const letters='WAYMO'
function wordmark(c:C,x:number,y:number,size:number,gap:number,color:string){
  // Set letter by letter, like the vinyl on the door.
  const advance=[1.13,.86,.86,1.03,0]
  let at=x
  for(const [i,ch] of [...letters].entries()){
    text(c,ch,at,y,size,color,'700 Gotham')
    at+=size*(advance[i]*.82+gap)
  }
}

export function robotaxi(c:C,a:Art,t:number,way:number,size:number,low:boolean){
  const lit=pools(way),{heave,pitch}=ride(t)
  const warm=(x:number)=>lit.reduce((v,p)=>v+Math.exp(-(((x-p)/150)**2)),0)
  c.save();c.imageSmoothingQuality='high'
  c.save();c.translate(0,hub+heave);c.rotate(pitch);c.translate(0,-hub)
  cel(c,a.robotaxi,body)
  // Same master at full size, for the push into the lamp.
  if(size>1.35)cel(c,a['robotaxi-nose'],nose)
  signs(c)
  scanner(c,t)
  enamel(c,lit,t)
  c.restore()
  axles.forEach(x=>wheel(c,a['robotaxi-wheel'] as HTMLImageElement,x,way,Math.min(1,warm(x)),low))
  c.restore()
}
function signs(c:C){
  const at=(x:number)=>(x-centre)*U,up=(y:number)=>ground-y*U
  wordmark(c,at(2930),up(650),14.6,.17,'#5d6272')
  wordmark(c,at(486),up(1006),3.5,.1,'#f3f1ea')
  wordmark(c,at(2000),up(1650),3,.1,'#e9e6df')
}

// The upper drum spins. Its square window crosses the near side once a turn
// and a smaller one follows on the far side.
function scanner(c:C,t:number){
  millimetres(c,()=>{
    c.save();c.clip(cut(drum))
    for(const [phase,w,h,y] of [[0,122,96,1968],[Math.PI,58,64,1974]]){
      const q=mod(t*7.4+phase,TAU),z=Math.cos(q)
      if(z<=.02)continue
      const x=2383+112*Math.sin(q),W=w*z
      rect(c,x-W/2,y-h/2,W,h,Math.min(24*z,W/2),'#6a6370',7,'#08090e')
      rect(c,x-W*.36,y+h*.06,W*.72,h*.3,Math.min(14*z,W/5),`rgba(238,205,190,${.26*z})`)
    }
    c.restore()
    // Glints on the two small lidars and the status ring.
    const g=.5+.5*Math.sin(t*7.4)
    rect(c,884+36*g,972,9,104,4,'#ffffffb8')
    rect(c,2114,1715,536,22,5,`rgba(92,164,255,${.32+.22*g})`)
  })
  c.save();c.globalCompositeOperation='screen'
  spot(c,(2380-centre)*U,ground-1722*U,62,8,'#5da8ff88','#3d86ff2e','#2b6cff00')
  c.restore()
}

// Dusk cools the white enamel. Wherever a street lamp stands it is warm and
// bright again, and the same lamp streaks across the glass.
function enamel(c:C,lit:number[],t:number){
  const mm=(x:number)=>x/U+centre
  millimetres(c,()=>{
    c.save();c.clip(cut(outline));c.globalCompositeOperation='multiply'
    const dusk=c.createLinearGradient(0,150,0,1500),deep=.55+.45*ease(1.4,6,t)
    const tone=(a:number,r:number,g:number,b:number)=>{
      const v=a*deep;return `rgb(${255-(255-r)*v},${255-(255-g)*v},${255-(255-b)*v})`
    }
    dusk.addColorStop(0,tone(1,138,146,184));dusk.addColorStop(.4,tone(1,190,196,220))
    dusk.addColorStop(.72,tone(1,226,223,230));dusk.addColorStop(1,tone(1,244,228,220))
    c.fillStyle=dusk;c.fillRect(-100,120,4900,1960)
    c.restore()
    c.save();c.clip(cut(flank));c.globalCompositeOperation='soft-light'
    for(const p of lit){
      const x=mm(p)
      if(x<-1500||x>6200)continue
      spot(c,x,1010,1000,700,'#fff2d2ff','#ffe0aec0','#ffcf8c00')
    }
    c.restore()
    // A narrow highlight follows the shoulder from bonnet to haunch.
    c.save();c.clip(cut(flank));c.globalCompositeOperation='screen'
    for(const p of lit){
      const x=mm(p)
      if(x<-900||x>5600)continue
      const y=930+(x-1300)*.052
      spot(c,x,y,640,58,'#fff4d89c','#ffe6b83c','#ffd08a00')
      spot(c,x-90,470+(x-1300)*.016,700,46,'#fff0d450','#ffdca21c','#ffdca200')
    }
    c.restore()
    c.save();c.clip(cut(glass));c.globalCompositeOperation='screen'
    for(const p of lit){
      const x=mm(p)*1.12-280
      if(x<200||x>5400)continue
      c.save();c.translate(x,1270);c.transform(1,0,.62,1,0,0)
      spot(c,0,0,170,330,'#ffe2b0a8','#ffc98a4a','#ffb76c00')
      rect(c,120,-300,34,600,0,'#ffe9c840')
      c.restore()
    }
    // Houses across the road, reflected low in the glass.
    for(let i=0;i<16;i++){
      const x=1100+mod(rand(i*7+2)*3600+t*1250,3600),w=70+150*rand(i*5+3)
      c.save();c.translate(x,1060);c.transform(1,0,.28,1,0,0)
      c.fillStyle=i%3?'#c9dcff12':'#ffe0b21a'
      c.fillRect(0,0,w,110+190*rand(i*11+5))
      c.restore()
    }
    c.restore()
    // Tail lamp, glowing into the evening.
    c.save();c.globalCompositeOperation='screen'
    spot(c,4440,1012,330,120,'#ff3b2a66','#ff2f1f22','#ff2a1a00')
    c.restore()
  })
}

// Low beams with a flat cut-off: almost level along the top, feathered
// down to a long pool on the road that brightens where the beam lands.
export function beam(c:C,t:number){
  const {x,y}=lamp,s=ride(t),n=7
  c.save();c.globalCompositeOperation='screen'
  c.save();c.translate(s.x,s.y)
  const air=c.createLinearGradient(x,0,x-880,0)
  air.addColorStop(0,'#fff2c42c');air.addColorStop(.2,'#ffe6a016');air.addColorStop(.6,'#ffdd8a08');air.addColorStop(1,'#ffdb7a00')
  for(let i=1;i<=n;i++){
    const q=i/n
    paint(c,`M${x} ${y-2}L${x-900} ${y-8-34*q}V${y+20+210*q}L${x} ${y+4}Z`,air)
  }
  c.restore()
  spot(c,x-330,ground+24,390,46,'#ffeeb080','#ffd98234','#ffcf6a00')
  spot(c,x-215,ground+13,170,18,'#fff8d870','#ffe9a800')
  // Its image in the damp road, straight below the lamp.
  spot(c,x-6,ground+66,17,92,'#fff2c466','#ffe08a22','#ffd56a00')
  c.restore()
}
export function headlamp(c:C,a:Art,t:number){
  const {x,y}=lamp,s=ride(t),fire=ease(4.7,6.25,t)
  c.save();c.translate(s.x,s.y)
  const glow=(level:number)=>dissolve(c,level,()=>{
    halo(c,x,y,104+fire*177,66+fire*163,'white')
    halo(c,x,y,118+fire*173,8+fire*31)
  })
  // Add light to the white wing while it drives. The push in carries the
  // denser glow that the desk lamp picks up in the next room.
  c.save();c.globalCompositeOperation='screen';glow(1-fire);c.restore()
  glow(fire)
  // Lens, amber corner and light guides stay legible inside the glare.
  c.save()
  millimetresClip(c,lens)
  dissolve(c,.62,()=>cel(c,a['robotaxi-nose'],nose))
  c.restore()
  millimetres(c,()=>{
    c.globalCompositeOperation='screen';c.lineCap='round';c.lineJoin='round'
    for(const [w,v] of [[54,'#bfe0ff26'],[30,'#e8f3ff66'],[13,'#fffffff2']] as const){
      c.lineWidth=w;c.strokeStyle=v;c.stroke(cut(blade))
    }
  })
  sparkle(c,x,y,21+fire*33)
  c.restore()
}
