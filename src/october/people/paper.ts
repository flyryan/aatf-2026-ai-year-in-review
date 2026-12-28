import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {alpha,at,box,edge,portrait} from '../../august/stage.ts'
import {rand,sat} from '../../stage/math.ts'
import {camera,room,brass,screw,rectClip,gilt,ebony,milk} from './stage.ts'
import {signed,strokes,settle,writingAt} from './signatures.ts'
import {hub} from './printer.ts'

// A thin hairline on the return, with more ink under pressure on
// downstrokes. Both passes end at the very same point under the nib.
function ink(c:C,points:Point[],color:string,weight:number){
  const line=new Path2D(),down=new Path2D()
  line.moveTo(...points[0])
  let heavy=false
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i],[a,b]=points[i-1]
    line.lineTo(x,y)
    const press=y-b>.18*Math.abs(x-a)
    if(press){
      if(!heavy)down.moveTo(a,b)
      down.lineTo(x,y)
    }
    heavy=press
  }
  paint(c,line,null,weight*1.04,color)
  paint(c,down,null,weight*1.99,color)
}

function fountainPen(c:C,t:number,{tip:[x,y],lift}:ReturnType<typeof writingAt>){
  const laid=ease(strokes[strokes.length-1].end,settle,t)
  const angle=mix(.77+.044*Math.sin(6*t)+.0018*(x-641)+lift*.009,.185,laid)
  c.save()
  c.translate(x,y)
  // The shadow leaves the point when the pen lifts. At rest the whole
  // barrel lies near the desk and the shadow comes in close to the clip.
  c.save()
  c.translate(1+lift*.48,1+lift*1.56)
  c.rotate(angle+mix(.15,.026,laid))
  spot(c,0,-118,23+lift*.43,152,'#2515149f','#31182053','#42221300')
  spot(c,0,-56,12+lift*.6,80,'#291e2482','#42221300')
  alpha(c,1-ease(0,6,lift),()=>spot(c,0,-4,6,10,'#23182796','#23182700'))
  c.restore()
  c.rotate(angle)
  const gold=brass(c,-11,0,11,0)
  const lacquer=tint(c,-12,0,12,0,'#0c141d','#1f404c','#51727b','#172f40','#132434','#080f19')
  box(c,-11.5,-224,23,169,11,lacquer,1.55,ebony)
  box(c,-11.7,-213,23.4,7,1.7,gold,1,ebony)
  paint(c,'M-1 -210Q4 -213 4 -207L3 -142Q6 -132 1 -131Q-4 -131 -2 -142Z',gold,1,ebony)
  edge(c,[-5,-201],[-5,-93],1.3,'#b9ecfab5')
  box(c,-12,-81,24,17,2,gold,1.2,ebony)
  box(c,-12,-78,24,11,1,lacquer,1,ebony)
  for(let i=-10;i<10;i+=5)paint(c,'M'+i+' -72l2.5 -4l2.5 4l-2.5 4Z',gold)
  box(c,-11.9,-62,23.8,3,.8,gold,.8,ebony)
  paint(c,'M-10 -59H10Q7 -48 9 -34H-9Q-7 -48 -10 -59Z',lacquer,1.2,ebony)
  for(let i=0;i<5;i++)edge(c,[-8,-53+i*3],[8,-53+i*3],.84,'#121723af')
  // Two polished tines, a dark breather hole and a chased chevron.
  paint(c,'M0 0Q-3 -11 -10 -22L-7 -33H7L10 -22Q3 -11 0 0Z',gold,1.1,ebony)
  paint(c,'M0 0L-6 -22L0 -17L6 -22Z','#ffefba')
  paint(c,'M-7 -24L0 -19L7 -24M-6 -28L0 -23L6 -28',null,.82,'#7f522c')
  edge(c,[0,0],[0,-15],1,ebony)
  oval(c,0,-15,1.6,1.6,ebony)
  edge(c,[-5,-18],[-2,-8],1.1,'#fff9df')
  box(c,-10,-36,20,5,1,gold,1,ebony)
  oval(c,0,0,.93,.93,'#192735')
  c.restore()
}

// Follow the last row, then reveal the whole page as the pen comes to rest.
export function letterView(w:number,h:number,t:number):[number,number,number,number]{
  // Carry the brass highlight at the centre of the printed windmill
  // into the point of the nib. Settle before the first downstroke.
  if(t<77.74){
    const [x,y]=hub(w,h,t)
    const [a,b]=writingAt(77).tip
    const f=camera(w,h,a,b,154,117),u=ease(77.1,77.74,t)
    const [nx,ny]=at(f,a,b)
    return [mix(a+(nx-x)*f.width/w,551,u),mix(b+(ny-y)*f.width/w,510,u),154,117]
  }
  const follow=ease(77.8,79.8,t)+ease(79.15,81.38,t)
  const reveal=ease(81.05,settle,t)
  return [mix(551+91*follow,636,reveal),mix(510,333,reveal),
    mix(154+8*follow,portrait(w,h)?393:362,reveal),mix(117,459,reveal)]
}

export const letter:Shot=(c,w,h,t,a,low)=>{
  if(low)t=settle
  const view=room(c,w,h,a['people-appeal'],...letterView(w,h,t),'#211d1e')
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
  for(const mark of signed){
    for(const line of mark.strokes)ink(c,line,mark.ink,mark.weight)
  }
  const pen=writingAt(t)
  for(let i=0;i<pen.done;i++)ink(c,strokes[i].points,navy,1)
  if(pen.line.length)ink(c,pen.line,navy,1)
  // Quiet the older marks as they pass behind the text in close-up.
  const {left,top,width}=view,height=width*h/w
  c.fillStyle=portrait(w,h)?tint(c,0,top+.18*height,0,top+.37*height,'#071625f0','#07162500'):
    tint(c,left+.3*width,0,left+.505*width,0,'#071625f0','#07162500')
  c.fillRect(left,top,width,height)
  fountainPen(c,t,pen)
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
  // Approach on two paths, then alternate parcels on a single belt. They were
  // on their way outside the picture while the first one was looked at, so the
  // belt stays clear on both sides of it until they ride in.
  const near=camera(w,h,645,441,173,149),place=(i:number,t:number)=>112+1020*((t-85)*.31+i/10)
  const first=Math.ceil(((-450-112)/1020-(t-85)*.31)*10)
  if(t>=84.5)for(let i=first;place(i,t)<1132;i++){
    const x=place(i,t),was=place(i,84.5)
    if(was>near.left-30&&was<near.left+near.width+30)continue
    const v=i%2===0?-55:109,p=sat((x-403)/252)
    const angle=Math.atan(-v*6*p*(1-p)/252)
    parcel(c,x,457+v*(1-ease(0,1,p)),angle,1,x>650)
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
