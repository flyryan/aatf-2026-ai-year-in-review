import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {rand,sat,fract} from '../../stage/math.ts'
import {room,brass,screw,rectClip,gilt,ebony,milk,tau} from './stage.ts'

function nib(c:C,t:number,x:number,y:number,lift:number){
  c.save()
  c.translate(x,y-lift)
  c.rotate(.86+.048*Math.sin(15*t)+.022*lift)
  c.save()
  c.translate(10+lift,5+lift)
  spot(c,0,-130,19,158,'#412412c5','#693b1500')
  c.restore()
  const metal=brass(c,-12,0,12,0)
  box(c,-11,-221,22,185,11,tint(c,-11,0,12,0,'#130e14','#283344','#6e7f86','#242533','#110d15'),2,'#100e15')
  box(c,-12,-67,24,27,3,metal,1.4,ebony)
  box(c,-9,-49,18,20,2,tint(c,-8,0,9,0,'#171521','#5e686e','#130e15'),1.4,ebony)
  paint(c,'M0 0L-10 -23L-7 -30H7L10 -23Z',metal,1.1,ebony)
  edge(c,[0,0],[0,-15],1.1,ebony)
  oval(c,0,-16,2,2,ebony)
  edge(c,[-4,-190],[-4,-79],1.4,'#d5e6e787')
  box(c,-11,-199,22,5,1,metal,1,ebony)
  c.restore()
}

// A calligraphic flourish instead of fabricated names. The pen and the
// ink use identical samples, even when seeking directly into a stroke.
function mark(j:number,u:number):Point{
  const x=514+j%3*91,y=303+Math.floor(j/3)*34
  const phase=tau*u*(4+Math.floor(rand(j)*4))
  const r=Math.max(0,1-u*3),ink=rand(j+5),slant=rand(j+61)-.45
  return [x+u*(58+rand(j+31)*12)+(2+2*ink+8*r)*Math.sin(phase+ink*5),
    y-(r*(10+6*ink)+5)*Math.sin(phase*(.69+.54*ink))+5*Math.cos(phase*.45+j)+4*Math.sin(j*5)-u*(6+9*slant)]
}

export const letter:Shot=(c,w,h,t,a,low)=>{
  if(low)t=81.95
  const open=ease(78.15,81.73,t)
  room(c,w,h,a['people-appeal'],mix(w/h<1.12?629:560,636,open),mix(305,333,open),
    mix(w/h<1.12?286:182,362,open),mix(147,459,open),'#211d1e')
  const navy='#27374c'
  label(c,'Open letter',632,168,42,navy,'900 Gotham','center',256)
  edge(c,[500,190],[764,190],1.7,navy)
  for(let row=0;row<4;row++){
    const y=210+row*13
    for(let col=0;col<(row===3?3:6);col++){
      const x=501+col*44
      edge(c,[x,y],[x+32+rand(row*7+col)*8,y],4.2,'#575553b0')
    }
  }
  for(let j=0;j<24;j++){
    const start=j%3===0?77.55+j/3*.52:78.3+Math.floor(j/3)*.36+(j%3)*.27
    const u=sat((t-start)/.38)
    if(u===0)continue
    const line=new Path2D()
    line.moveTo(...mark(j,0))
    for(let n=1;n<=80*u;n++)line.lineTo(...mark(j,n/80))
    line.lineTo(...mark(j,u))
    paint(c,line,null,1.25+rand(j+4)*.7,navy)
  }
  const row=Math.floor(Math.min(7,Math.max(0,(t-77.55)/.52)))
  const p=t-77.55-row*.52,switchRow=row===7?0:ease(.38,.52,p)
  const [x,y]=mark(row*3,sat(p/.38)),[nx,ny]=mark((row+1)*3,0)
  const off=ease(81.57,82.21,t),swoop=19*Math.sin(switchRow*Math.PI)
  nib(c,t,mix(x,nx,switchRow)+off*277,mix(y,ny,switchRow)-off*99,swoop+off*17)
  c.restore()
}

function parcel(c:C,x:number,y:number,angle:number,size:number,reviewed:boolean){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(size,size)
  oval(c,1,5,30,18,'#1f182679')
  box(c,-27,-13,54,33,2,'#b6733c',1.4,ebony)
  box(c,-27,-17,54,33,2,tint(c,-26,-16,27,19,'#fff5cd','#e3a859'),1.4,ebony)
  edge(c,[0,-16],[0,18],6,'#b4603b')
  edge(c,[-26,0],[26,0],4,'#b4603b')
  if(reviewed){
    oval(c,7,-3,12,12,'#205857',0,1.4,gilt)
    paint(c,'M0 -2L6 3L14 -9',null,2.6,milk)
  }
  c.restore()
}

function track(c:C,y:number,t:number){
  const p=new Path2D()
  p.moveTo(-350,y)
  p.lineTo(403,y)
  p.bezierCurveTo(487,y,571,457,655,457)
  p.lineTo(1100,457)
  paint(c,p,null,60,ebony)
  paint(c,p,null,57,brass(c,0,391,0,511))
  paint(c,p,null,48,'#253138')
  c.save()
  c.setLineDash([2,15])
  c.lineDashOffset=-t*1020*.31
  c.lineCap='butt'
  c.lineWidth=40
  c.strokeStyle='#978271'
  c.stroke(p)
  c.restore()
}

function counter(c:C,x:number,y:number,month:string,n:string,f:number){
  box(c,x,y,306,63,5,'#191921',2,'#92683c')
  label(c,month,x+14,y+42,30,milk,'700 Gotham')
  c.save()
  rectClip(c,x+99,y+2,202,59,4)
  c.translate(x+201,y+33)
  const angle=f*Math.PI
  const k=Math.cos(angle)
  c.scale(1,Math.abs(k)+.005)
  box(c,-101,-31,202,61,3,tint(c,0,-31,0,32,'#26323a','#35414a','#22262e'))
  label(c,k>0?'—':n,0,13,38,gilt,'900 Gotham','center',189)
  c.restore()
  edge(c,[x+100,y+31],[x+299,y+31],1,'#14161e9f')
  for(const a of [100,299])box(c,x+a-3,y+25,6,12,1,brass(c,0,y+25,0,y+37),1,ebony)
}

function board(c:C,t:number){
  c.save()
  const drop=ease(84.52,85.65,t)
  c.translate(680,265-517*(1-drop)+6*pulse(t,85.73,.15))
  c.rotate(.023*Math.sin(t*5)*(1-ease(85.4,87.12,t)))
  for(const x of [-132,132]){
    edge(c,[x,-1300],[x,-100],8,ebony)
    edge(c,[x,-1300],[x,-100],4,'#aa8460')
  }
  box(c,-176,-102,352,221,17,'#1c171d9e')
  box(c,-176,-110,352,222,17,brass(c,-116,-120,66,112),3,ebony)
  box(c,-168,-102,336,206,13,tint(c,0,-102,0,101,'#3d5154','#1a252f'),2,ebony)
  for(const x of [-154,154])screw(c,x,-85,5)
  label(c,'Daily merges',0,-61,28,milk,'700 Gotham','center')
  counter(c,-153,-47,'May','≈2,500',ease(85.51,86.2,t))
  counter(c,-153,26,'Sep','30,000+',ease(86.6,87.21,t))
  c.restore()
}

export const scion:Shot=(c,w,h,t,a,low)=>{
  if(low)t=88.7
  const wide=ease(84.55,86.32,t),inset=ease(87.17,90.76,t)
  room(c,w,h,a['people-exchange'],mix(645,679,wide),mix(441,335,wide)-inset*27,
    mix(173,480,wide)-inset*72,mix(149,382,wide)-inset*35)
  for(const x of [372,644,843]){
    box(c,x-10,x===372?566:464,20,910,2,brass(c,x-10,0,x+10,0),2,ebony)
    screw(c,x,x===372?605:496,6)
  }
  track(c,402,t)
  track(c,566,t)
  // Approach on two paths, then alternate parcels on a single belt.
  const sync=ease(84.62,86,t)
  for(let i=0;i<10;i++){
    const phase=fract((t-85)*.31+i/10)
    const x=112+1020*phase
    const v=i%2===0?-55:109,p=sat((x-403)/252)
    const angle=Math.atan(-v*6*p*(1-p)/252)
    alpha(c,sync*ease(112,245,x),()=>parcel(c,x,457+v*(1-ease(0,1,p)),angle,1,x>650))
  }
  const focus=mix(384,649,ease(82.52,84.17,t))+356*ease(84.5,85.51,t)
  alpha(c,1-ease(85,85.56,t),()=>parcel(c,focus,402+55*ease(403,655,focus),0,1.46,t>=84.45))
  const down=ease(83.91,84.45,t)*(1-ease(84.45,84.74,t))
  c.save()
  c.translate(649,319+127*down)
  box(c,-11,-1300,22,1281,3,brass(c,-11,0,11,0),2,ebony)
  box(c,-40,-40,80,30,4,brass(c,-31,-47,-31,-10),2.5,ebony)
  box(c,-34,-12,68,11,1,'#854731',2,ebony)
  c.restore()
  board(c,t)
  c.fillStyle=tint(c,0,598,0,686,'#0e1a2600','#0e1a26')
  c.fillRect(-500,598,2200,1110)
  c.fillStyle=tint(c,0,-32,0,110,'#0e1a26','#0e1a2600')
  c.fillRect(-500,-1800,2200,1910)
  c.restore()
}
