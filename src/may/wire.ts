import {type C,TAU,ease,mix,oval,pulse,sheet,spot,tint,type} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import type {Art} from './art.ts'

// Pin the ink to the curved strip of paper on the roller. Each value
// marks the left margin of the sheet, from the platen to the lip.
const edge=[285,257,237,224,213,206,200,194,186,174,157]
function margin(v:number){
  const q=Math.min(9.999,Math.max(0,v*10)),i=Math.floor(q)
  return mix(edge[i],edge[i+1],q-i)
}
function report(){
  const c=sheet(690,1080)
  c.scale(3,3)
  c.save();c.translate(115,48)
  c.fillStyle='#ce761d';c.beginPath();c.arc(0,0,16,-Math.PI,0);c.fill()
  for(let i=0;i<13;i++){
    c.save();c.rotate(-Math.PI*i/12);c.fillRect(19,-1.2,8+4*(i%2),2.4);c.restore()
  }
  c.fillStyle='#223b4e';c.fillRect(-80,4,160,1.9);c.restore()
  type(c,'OpenAI',115,79,25,'#244161','700 Gotham','center')
  type(c,'Daybreak',115,115,36,'#14395a','900 Gotham','center',198)
  c.translate(0,120)
  c.fillStyle='#573321';c.fillRect(12,22,206,1.7)
  type(c,'Google',115,57,32,'#272730','700 Gotham','center')
  type(c,'ZERO-DAY',115,100,39,'#982d23','900 Gotham','center',208)
  c.fillStyle='#982d23';c.fillRect(13,112,204,2)
  type(c,'THREAT INTELLIGENCE',115,137,16,'#372827','600 Jet','center',199)
  c.fillStyle='#533f33'
  for(let j=0;j<6;j++){
    let x=16
    for(let i=0;i<7;i++){
      const w=Math.min(214-x,10+29*rand(i+653*j))
      if(w<5)break
      c.fillRect(x,153+j*9,w,2.5)
      x+=w+5
    }
  }
  c.fillRect(13,214,204,1.5)
  return c.canvas
}
let ink:HTMLCanvasElement
function print(c:C,k:number,reply:number){
  if(!k)return
  if(!ink)ink=report()
  // The leading edge of the type moves down before the new line
  // comes over the top. Draw the strip as a series of ruled surfaces.
  c.save()
  c.clip(new Path2D('M286 293 Q257 298 237 341 C185 418 212 481 157 536 L388 567 C450 528 420 400 490 331 L516 310Z'))
  const dy=242*(k-1)+120*reply
  c.globalCompositeOperation='multiply'
  for(let j=reply?0:120;j<360;j+=3){
    const y=dy+j-120
    if(y< -3||y>=236)continue
    const x=margin(y/240),dx=(margin((y+4)/240)-x)/4
    c.save();c.transform(1,.064+y*.00028,dx,1,x,294+y)
    c.drawImage(ink,0,3*j,690,9,0,0,230,3.25)
    c.restore()
  }
  c.restore()
}

const strikes=[.067,.141,.211,.289,.459,.543,.628,.756,.842,.925,1.013]
const replies=[.077,.16,.253,.417,.505,.59,.686,.773]
function feed(t:number,beats:number[]){
  return beats.reduce((v,at)=>v+ease(at,at+.081,t),0)/beats.length
}

function carriage(c:C,x:number,y:number,rx:number,ry:number,k:number){
  c.save()
  c.translate(x,y);c.scale(rx,ry)
  c.rotate(k*3.76)
  for(let i=0;i<6;i++){
    c.rotate(TAU/6)
    oval(c,0,.67,.035,.125,'#43271c')
    oval(c,.025,.67,.018,.127,'#edc98189')
  }
  c.restore()
}

export function wire(c:C,t:number,a:Art){
  const k=feed(t-1.4,strikes),reply=feed(t-6,replies)
  c.save()
  c.translate(270,32);c.scale(.45,.45)
  spot(c,395,676,523,120,'#190f0bed','#1e0d0ad6','#1b0d0800')
  spot(c,576,634,443,93,'#1b0e0cdb','#27130900')
  spot(c,365,673,365,75,'#1c110de6','#1b070500')
  c.drawImage(a.teleprinter,0,0,820,820)
  print(c,k,reply)
  carriage(c,728,308,23,38,k+reply*.47)
  carriage(c,639,534,27,49,k+reply)
  const alert=pulse(t,1.52,.36)+pulse(t,2.38,.39)+.17*ease(1.3,1.54,t)*(1-ease(4.51,6,t))
  if(alert){
    c.save();c.globalAlpha*=Math.min(1,alert)
    c.globalCompositeOperation='screen'
    spot(c,504,129,153,140,'#ffb14bde','#ed54287b','#fa321600')
    spot(c,504,128,45,56,'#fff5ac','#ff6b1595','#ff260000')
    oval(c,504,129,6.4,7,'#fff8db')
    spot(c,509,181,117,17,'#ec6226a4','#df4e1c00')
    c.restore()
  }
  c.restore()
}
