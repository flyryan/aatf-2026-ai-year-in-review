import {type C,type Set,edge,rect,brass,steel,enamel,bolt,cabinet,indicator,TAU,rand,spot,text,tint,halo,oval,
  line,paint,pen,dissolve,locate,cover,track,camera,bench,mix,ease,gold,pearl,cyan,sheet,windowed,pulse,specks,sparkle} from './stage.ts'
import {picture,spread,warm} from './layers.ts'
import type {Paints} from '../overture/paint.ts'
import {slicing} from './timing.ts'
import {plane} from '../november/workshop/aircraft.ts'

function fan(c:C,x:number,y:number,t:number,r:number){
  c.save();c.translate(x,y);c.scale(r/60,r/60)
  oval(c,0,0,61,61,'#071725',0,3,'#736c5d')
  c.rotate(t*5.12)
  for(let i=0;i<9;i++){
    c.rotate(TAU/9)
    paint(c,'M13 0C20 -17 36 -23 46 -23 Q57 -11 52 2 Q27 -3 14 8Z',tint(c,22,-24,51,4,'#233548','#4d858e','#152539'),1,'#63959e')
  }
  oval(c,0,0,52,52,'#386b7f17',0,3,'#72e1cf')
  oval(c,0,0,18,18,brass(c,-19,19),0,2,edge)
  oval(c,0,0,12,12,'#283948')
  line(c,[4,-4],[9,-4],2,pearl)
  c.restore()
}
function tower(c:C,t:number){
  c.save();c.translate(355,49)
  spot(c,4,252,190,51,'#160e14da','#271b1500')
  pen(c,[[88,-193],[126,-227],[126,188],[88,242]],'#102536',4,edge)
  pen(c,[[-128,-193],[-85,-227],[126,-227],[88,-193]],'#47717a',4,edge)
  for(const dx of [-84,50])rect(c,dx-20,227,41,25,7,edge)
  cabinet(c,-132,-196,224,427,12)
  rect(c,-111,-171,182,361,10,'#0d2434',3,'#945c32')
  rect(c,-103,-160,165,338,5,'#08121d')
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
    if(v>0&&v<1)halo(c,-265+m*v*5.3,y+33,42,47,i?'cyan':'gold')
  }
}
function film(s:Set,t:number){
  const {c,a}=s
  c.save();c.beginPath();c.rect(-323,-202,646,404);c.clip()
  c.drawImage(a.earth,-382,-201,754,423)
  const u=ease(4.67,10.73,t)
  plane(c,[-264+600*u,85-184*u+46*Math.sin(u*6.28)],-.31+.36*Math.cos(u*6.28),68,t,.5*Math.cos(u*6.28))
  rect(c,-323,128,646,74,0,'#081826d6')
  pen(c,[[-289,146],[-289,182],[-259,164]],pearl)
  line(c,[-223,164],[287,164],7,'#6d8991')
  line(c,[-223,164],[-223+510*u,164],7,cyan)
  oval(c,-223+510*u,164,12,12,pearl)
  c.restore()
}
// A single physical monitor survives the pull-back. It shows the actual
// benchmark, then a moving picture followed by the scarf comparison.
export function desktop(s:Set){
  const {c,t}=s
  const v=ease(3.72,6.21,t),join=ease(9.51,11.83,t),edit=t-11.2,open=spread(edit)
  // Leave daylight between the last digit in Opus 4.6 and the bezel.
  const z=.783+.406*(1-v)+.547*join-.27*open+.9*ease(18.1,20.1,t)**2
  const dx=(1-v+join)*168*z-46*open
  c.save();camera(s,z/.783,dx,5-11*z+26*open)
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
  c.save()
  const screen=rect(c,-324,-203,648,406,8,'#030f1d',5,'#090f12')
  c.clip(screen)
  if(t>slicing)warm(s.a as Paints)
  if(t<5.4)compare(c,t)
  dissolve(c,windowed(t,4.76,5.39,10.4,11.01),()=>film(s,t))
  pen(c,[[-315,-200],[-73,-200],[-309,124]],'#f1fcff0b')
  c.restore()
  indicator(c,309,218,6,1)
  dissolve(c,ease(10.44,11,t),()=>picture(s,edit,screen))
  c.restore()
}
