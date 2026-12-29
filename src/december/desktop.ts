import {type C,type Set,edge,rect,brass,steel,enamel,bolt,cabinet,indicator,TAU,rand,spot,text,tint,halo,oval,
  line,paint,pen,dissolve,locate,camera,bench,mix,sat,ease,gold,pearl,cyan,windowed} from './stage.ts'
import {picture,spread,warm} from './layers.ts'
import type {Paints} from '../overture/paint.ts'
import {slicing} from './timing.ts'
import {plane} from '../november/workshop/aircraft.ts'

// The computer has its own work with the clip. Its fans speed up as it goes in,
// and slow down again when the answer is there.
const load=(t:number)=>windowed(t,6.1,6.8,9.5,10.4)
const since=(t:number)=>t<=0?0:t<.7?t*t/1.4:t-.35
export const turned=(t:number)=>t*5.12+8*(since(t-6.1)-since(t-9.6))
function fan(c:C,x:number,y:number,t:number,r:number){
  c.save();c.translate(x,y);c.scale(r/60,r/60)
  oval(c,0,0,61,61,'#071725',0,3,'#736c5d')
  c.rotate(turned(t))
  for(let i=0;i<9;i++){
    c.rotate(TAU/9)
    paint(c,'M13 0C20 -17 36 -23 46 -23 Q57 -11 52 2 Q27 -3 14 8Z',tint(c,22,-24,51,4,'#233548','#4d858e','#152539'),1,'#63959e')
  }
  oval(c,0,0,52,52,'#386b7f17',0,3,'#72e1cf')
  dissolve(c,load(t),()=>{halo(c,0,0,76,76,'cyan');oval(c,0,0,55,55,'transparent',0,5,'#b9fff0')})
  oval(c,0,0,18,18,brass(c,-19,19),0,2,edge)
  oval(c,0,0,12,12,'#283948')
  line(c,[4,-4],[9,-4],2,pearl)
  c.restore()
}
function tower(c:C,t:number){
  c.save();c.translate(338,49)
  spot(c,4,252,190,51,'#160e14da','#271b1500')
  pen(c,[[88,-193],[126,-227],[126,188],[88,242]],'#102536',4,edge)
  pen(c,[[-128,-193],[-85,-227],[126,-227],[88,-193]],'#47717a',4,edge)
  for(const dx of [-84,50])rect(c,dx-20,227,41,25,7,edge)
  cabinet(c,-132,-196,224,427,12)
  rect(c,-111,-171,182,361,10,'#0d2434',3,'#945c32')
  rect(c,-103,-160,165,338,5,'#08121d')
  dissolve(c,load(t)*.5,()=>rect(c,-103,-160,165,338,5,tint(c,0,-160,0,178,'#2f9a94','#0d3440','#2f9a94')))
  for(const y of [-87,97])fan(c,-20,y,t,72)
  rect(c,-110,-20,180,53,4,'#162936',2.4,'#c49e64')
  text(c,'RTX 5090',-20,17,27,pearl,'700 Jet','center',158)
  paint(c,'M-102 -160H27L-103 77ZM50 -160H60V-136L-103 155V120Z','#a4e5fa17')
  indicator(c,35,209,6,1)
  for(let i=0;i<10;i++)line(c,[-94+i*10,203],[-94+i*10,214],3,edge)
  c.restore()
}
function compare(c:C,t:number){
  const sky='#071c2b'
  rect(c,-323,-202,646,404,7,tint(c,-300,-200,310,186,sky,'#113b46',sky))
  text(c,'GPQA Diamond',0,-124,46,pearl,'700 Gotham','center')
  line(c,[-268,-98],[268,-98],2,'#ecca7377')
  for(let i=0;i<2;i++){
    const color=i?cyan:gold,y=-36+i*112
    const m=i?88:91,start=.31+i*.69
    const v=ease(start,start+1.18,t)
    text(c,i?'Qwen4-35B-A3B':'Claude Opus 4.6',-267,y,36,pearl,'700 Gotham')
    text(c,i?'88%':'91%',265,y,44,color,'900 Gotham','right')
    rect(c,-265,y+20,530,28,9,'#06121e',2,'#527378')
    if(v>0)rect(c,-265,y+20,m*v*5.3,28,8,tint(c,0,y+20,0,y+48,pearl,color,i?'#2aa29c':'#d8873e'))
    for(let j=1;j<10;j++)line(c,[-265+j*53,y+21],[-265+j*53,y+47],2,sky+'aa')
    if(v>0&&v<1)dissolve(c,windowed(v,0,.06,.94,1),()=>halo(c,-265+m*v*5.3,y+33,42,47,i?'cyan':'gold'))
  }
}
// The clip that goes to the model. A plane flies over the ocean, then turns
// toward the sunrise, on one curve from the left edge to the sun.
const route=[[-372,128],[170,122],[338,-8],[-41,-68]] as const
export function flight(t:number){
  const u=Math.max(0,Math.min(1,(t-4.5)/5.7)),v=1-u
  const [x,y]=[0,1].map(i=>v**3*route[0][i]+3*v*v*u*route[1][i]+3*v*u*u*route[2][i]+u**3*route[3][i])
  const [dx,dy]=[0,1].map(i=>v*v*(route[1][i]-route[0][i])+2*v*u*(route[2][i]-route[1][i])+u*u*(route[3][i]-route[2][i]))
  return {u,at:[x,y] as [number,number],angle:Math.atan2(dy,dx),size:mix(98,36,ease(.2,1,u))}
}
// What the model says about it, each word as the plane does it.
export const answer=[
  ['A','plane','flies','over','the','ocean,'].map((word,i)=>[6.5+i*.17,word] as const),
  ['then','turns','toward','the','sunrise.'].map((word,i)=>[7.84+i*.25,word] as const)
]
function film(s:Set,t:number){
  const {c,a}=s,{u,at,angle,size}=flight(t)
  c.save();c.beginPath();c.rect(-323,-202,646,404);c.clip()
  c.drawImage(a.earth,-382,-201,754,423)
  dissolve(c,1-ease(.96,1,u),()=>plane(c,at,angle,size,t,.75*windowed(u,.4,.62,.7,.95)))
  rect(c,-323,128,646,74,0,'#081826d6')
  pen(c,[[-289,146],[-289,182],[-259,164]],pearl)
  line(c,[-223,164],[287,164],7,'#6d8991')
  line(c,[-223,164],[-223+510*u,164],7,cyan)
  oval(c,-223+510*u,164,12,12,pearl)
  c.restore()
}
// The film shrinks from the whole screen into a prompt, held by a paper clip.
function prompt(s:Set,t:number){
  const {c}=s,sent=ease(5.62,6.42,t),k=mix(1,.63,sent)
  if(sent>0)rect(c,-323,-202,646,404,0,tint(c,0,-202,0,202,'#0b2333','#061521'))
  c.save();c.translate(96*sent,-60*sent);c.scale(k,k)
  dissolve(c,sent,()=>rect(c,-333,-212,666,424,20,'#17384a',4,'#8fc4d6'))
  film(s,t)
  dissolve(c,ease(6.05,6.4,t),()=>{
    // Its upper end stays inside the screen.
    c.translate(-318,-150);c.rotate(-.2);c.lineCap=c.lineJoin='round'
    for(const [width,color] of [[17,edge],[9,'#f2d48e']] as const)
      paint(c,'M-15 -34V46A17 17 0 0 0 19 46V-40A27 27 0 0 0 -35 -40V52A37 37 0 0 0 39 52V-18',null,width,color)
  })
  c.restore()
  dissolve(c,ease(6.2,6.45,t),()=>{oval(c,-252,88,8,8,cyan);text(c,'Qwen4',-234,98,28,cyan,'700 Gotham')})
  answer.forEach((words,i)=>{
    const said=words.filter(([from])=>t>=from).map(([,word])=>word).join(' ')
    if(said)text(c,said,-260,140+i*43,39,pearl,'700 Gotham','left',562)
  })
}
// A single physical monitor stands here for both scenes. It shows the actual
// benchmark and a film that goes to the model, and after the locks the scarf.
// `edit` goes on with the clock of `qwen` where that one ends.
const seen=11.2
const smoother=(x:number)=>{x=sat(x);return x*x*x*(x*(6*x-15)+10)}
// The computer's power lamp, in the monitor's units, and how large its brass rim
// is there. It grows to `lock`, the size at which the next scene begins.
const lamp={x:373,y:258,r:6*1.44}
export const lock=330
// Leave daylight between the last digit in Opus 4.6 and the bezel.
// Pulled back, the prompt stays clear of the headline's shade, and inside an
// upright frame.
function lens(tall:boolean,t:number,joining:boolean){
  const v=ease(3.72,6.21,t),join=joining?ease(9.51,11.83,t):0,open=joining?spread(t-seen):0
  const far=tall?.79:.875,z=far+(1.189-far)*(1-v)+(1.33-far)*join-.27*open+(joining?.9*ease(18.1,20.1,t)**2:0)
  return {z,dx:(1-v+join)*168*z-46*open+(tall?0:20)*v*(1-join),dy:5-11*z+26*open}
}
// Where the middle of the monitor stands in the picture of `edit`, and how large one of its units is.
export function monitor(s:Pick<Set,'x'|'y'|'k'|'tall'>,t:number){
  const {z,dx,dy}=lens(s.tall,seen+t,true)
  return {x:s.x+s.k*(dx-168*z),y:s.y+s.k*dy,size:z*s.k}
}
function desk(s:Set,t:number,{z,dx,dy}:ReturnType<typeof lens>,screen:(path:Path2D)=>void){
  const {c}=s
  c.save();camera(s,z/.783,dx,dy)
  bench(s,'study',.724,134,.46,1.13)
  locate(s,.783)
  // Worktop, cable, and rubber feet stay together throughout the move.
  c.save();c.translate(-166,20);c.scale(.75,.75)
  paint(c,'M0 252Q-45 351 289 314 Q450 307 504 201',null,13,edge)
  paint(c,'M0 250Q-45 347 289 311 Q450 304 504 200',null,3,'#916651')
  c.restore()
  tower(c,t)
  c.translate(-168,0)
  spot(c,0,304,349,45,'#1d0f10fa','#211d1b00')
  rect(c,-83,178,166,110,9,tint(c,-81,0,82,0,'#182633','#557282','#839794','#112633'),3,edge)
  rect(c,-154,273,308,32,12,steel(c,273,306),3,edge)
  cabinet(c,-355,-234,710,469,19)
  screen(rect(c,-324,-203,648,406,8,'#030f1d',5,'#090f12'))
  c.restore()
}
const shine=(c:C)=>pen(c,[[-315,-200],[-73,-200],[-309,124]],'#f1fcff0b')
export function qwen(s:Set){
  const {c,t}=s,v=lens(s.tall,t,false)
  // At the end the camera goes into the computer's power lamp. Sizes multiply, so it moves
  // along their logarithm, and the lamp comes to the middle of the stage as fast as it grows.
  const full=lock/(lamp.r*v.z),Z=full**smoother((t-10.36)/.84),near=(1-1/Z)/(1-1/full)
  const x=s.k*(v.dx+lamp.x*v.z),y=s.k*(v.dy+lamp.y*v.z)
  c.save()
  if(Z>1){c.translate(s.x+x*(1-near),s.y+y*(1-near));c.scale(Z,Z);c.translate(-s.x-x,-s.y-y)}
  desk(s,t,v,path=>{
    c.save();c.clip(path)
    if(t>slicing)warm(s.a as Paints)
    if(t<5.4)compare(c,t)
    dissolve(c,ease(4.76,5.39,t),()=>prompt(s,t))
    shine(c);c.restore()
    indicator(c,309,218,6,1)
  })
  c.restore()
}
export function edit(s:Set){
  const {c}=s,t=seen+s.t
  desk(s,t,lens(s.tall,t,true),path=>{
    c.save();c.clip(path);shine(c);c.restore()
    indicator(c,309,218,6,1)
    dissolve(c,ease(10.44,11,t),()=>picture(s,s.t,path))
  })
}
