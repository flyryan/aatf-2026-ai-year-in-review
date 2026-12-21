import {type C,oval,paint,pulse,spot,tint,type as text,windowed} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {star} from '../../september/stage.ts'
import type {Pose} from './craft.ts'

// Cutaway, in the plane of the gold bus. The scan passes over the existing
// skin. The illustrated tray is recessed inside its four corner posts.
export const scan=[5.63,7.18,10.08,11.47] as const
export const charges=[7.4,8.2,9.0,9.8]
const brass='#d2a357',dark='#100f1a'
function traces(c:C,t:number,side:number){
  c.save();c.rotate(side*Math.PI/2)
  const routing=tint(c,0,-101,0,-49,'#395c5c',brass,'#cb8f4e','#f4d081')
  for(let j=-8;j<=8;j++){
    const x=j*5.65, outer=x*1.55, pad=-97+Math.abs(j%3)*3
    const route=new Path2D()
    route.moveTo(outer,pad)
    route.lineTo(outer,-86+Math.abs(j%2)*3)
    route.lineTo(x,-86+Math.abs(outer-x)+Math.abs(j%2)*3)
    route.lineTo(x,-49)
    paint(c,route,null,2.35,'#041728')
    paint(c,route,null,1.02,routing)
    oval(c,outer,pad,1.92,1.92,'#c3a772',0,.81,dark)
    oval(c,outer,pad,.91,.91,'#132036')
    // Each packet follows its own copper run inwards from the edge.
    const dt=t-charges[side]+.55-.018*Math.abs(j)
    if(dt<=0||dt>=.66)continue
    const y=pad+49*dt/.66
    const light=tint(c,0,y-22,0,y+7,'#33f7fc00','#77fff790','#fffdea','#31fbfa00')
    paint(c,route,null,2.23,light)
  }
  for(let j=0;j<17;j++){
    const x=-49+6.14*j
    box(c,x-1.8,-62,3.65,11,1,'#eac281',.86,dark)
    edge(c,[x-1,-60],[x+1,-60],1,'#fff1b6')
  }
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1)
    for(let j=0;j<5;j++){
      const x=80-j*3.95
      paint(c,`M${x} -63 v${x-61} l-8 8`,null,1.1,'#658587')
    }
    for(let j=0;j<3;j++){
      const y=-65+10.6*j
      box(c,85,y,13,6.4,1,'#192632',1,dark)
      for(const a of [85,94])box(c,a,y,4,6.4,.8,'#e9c792',.73,dark)
    }
    c.restore()
  }
  const bolt=tint(c,75,-81,86,-70,'#6c4a36','#fff0a4',brass)
  oval(c,80,-76,6.2,6.2,'#041529',0,1,'#526a78')
  oval(c,80,-77,5.18,5.18,bolt,0,1.1,dark)
  edge(c,[77,-79],[83,-75],1.7,'#4c3223')
  c.restore()
}

function silicon(c:C,t:number){
  const lit=charges.reduce((v,at)=>v+pulse(t,at,.19),0)
  // A small vertical separation between the board, carrier and package.
  box(c,-55,-47,116,116,6,'#02101cb3')
  box(c,-54,-54,110,110,5,'#07121b',1.65,dark)
  box(c,-56,-57,110,110,5,tint(c,-48,-55,33,57,'#82adc1','#356588','#132543'),1.56,dark)
  box(c,-51,-52,100,100,3,null,1.12,'#d4a566')
  box(c,-45,-46,91,91,4,'#5c3622',1.9,dark)
  box(c,-48,-50,91,91,4,tint(c,-47,-47,46,47,'#965326','#fff6bf','#c1873d','#ffe0a3'),1.53,dark)
  box(c,-42,-44,79,79,2,tint(c,0,-42,15,31,'#1a2a45','#174862','#0a263c','#101938'),1.9,dark)
  alpha(c,.63+.23*lit,()=>{
    for(let i=0;i<10;i++){
      const x=-37+i*7
      for(const y of [-39,-31,15,23])box(c,x,y,6,6,1,'#6be9e326',.57,'#95e6df66')
    }
  })
  const x=44*Math.sin(2.32*t)
  box(c,-41,-43,77,77,2,tint(c,x-39,-32,x+27,15,'#ccfbff00','#bffaff2c','#73c5fb00'))
  box(c,-41,-43,77,77,2,null,1.3,'#99f7eb')
  text(c,'TPU',-2.3,5,25,'#fff7dd','900 Gotham','center',68)
  oval(c,-51,-52,2.16,2.16,'#ffef88',0,.7,dark)
  alpha(c,lit,()=>{
    const i=charges.findIndex(at=>Math.abs(t-at)<.4)
    c.rotate(i*Math.PI/2)
    spot(c,0,-57,69,21,'#6df9ffc6','#62ecff39','#29e7fb00')
    star(c,0,-53,7.7)
  })
}

export function payload(c:C,p:Pose,t:number){
  const scanAmount=windowed(t,...scan)
  if(!scanAmount)return
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.scale(p.scale,p.scale)
  c.translate(6,-57)
  c.transform(.375,.19,-.378,.26,0,0)
  const sweep=scanAmount*252-126
  c.save();c.beginPath();c.rect(-120,-120,120+sweep,240);c.clip()
  // Two walls catch the low sun. The opposite lips cast a shadow on the board.
  box(c,-112,-112,224,224,9,tint(c,106,-91,-102,99,'#835127','#fff4ac','#b67a34','#ecc280'),2.1,dark)
  box(c,-107,-107,214,214,6,tint(c,-107,-108,83,88,'#14131a','#70462a','#ae7f44'),2,dark)
  c.clip(paint(c,'M-102 -100H107V106H-102Z',tint(c,0,-102,0,102,'#051827','#164850','#052235')))
  for(let i=0;i<4;i++)traces(c,t,i)
  silicon(c,t)
  c.restore()
  if(scanAmount<1){
    const w=windowed(sweep,-126,-102,102,126)
    alpha(c,w,()=>{
      c.globalCompositeOperation='screen'
      spot(c,sweep,0,18,156,'#fffbd7','#71f7ff4f','#2edbea00')
      edge(c,[sweep,-106],[sweep,106],1.8,'#fff5b7')
      star(c,sweep,-93,8)
    })
  }
  c.restore()
}
