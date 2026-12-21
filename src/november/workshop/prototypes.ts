import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {box,filament} from '../../august/stage.ts'
import {travel} from '../../september/camera.ts'
import {alpha,brass,bone,camera,dust,edge,flare,gold,hoop,ink,jade,label,ring,room,screw,steel,track,wire} from './stage.ts'
import {hits} from './timing.ts'
import type {Shot} from '../art.ts'

export const centers:Point[]=[[383,234],[628,222],[541,443]]
const phone=centers[0],hub=centers[1],display=centers[2]
export const radius=58
export const speakerRadius=103
export const tagLight=(t:number)=>windowed(t,13.95,14.16,17.56,17.73)

export function prototypesView(w:number,h:number,t:number){
  // One lineup for the three power-ups. Keep all the nameplates in
  // view through the low-motion hold, then push through the unlabelled LCD.
  const x=travel(t,[[14,500],[14.65,503],[15.57,516],[16.43,520],[17.73,521],[18.25,555],[18.91,display[0]]])
  const y=travel(t,[[14,316],[14.65,321],[15.57,326],[16.43,342],[17.73,346],[18.24,431],[18.63,443]])
  const sw=travel(t,[[14,523],[14.75,503],[15.6,499],[16.6,497],[17.73,486],[18.28,268],[18.57,229],[19,142]])
  const sh=travel(t,[[14,461],[14.8,458],[15.6,451],[16.6,442],[17.73,439],[18.28,207],[18.57,182],[19,139]])
  return camera(w,h,x,y,sw,sh)
}

function diode(c:C,x:number,y:number,t:number,on:number,r=4.5){
  const live=ease(on-.047,on+.064,t)
  oval(c,x,y,r+1.44,r+1.44,ink)
  oval(c,x,y,r,r,tint(c,x-r,y-r,x+r,y+r,'#dedcc5','#795841','#302126'))
  alpha(c,live,()=>{
    oval(c,x,y,r,r,bone)
    spot(c,x,y,5*r,5*r,'#fff5aa99','#f7942b00')
    flare(c,x,y,7*r,'#ffd062',pulse(t,on,.155))
  })
}

function medallion(c:C,t:number,x:number,y:number,text:string,width:number){
  alpha(c,tagLight(t),()=>{
    box(c,x-width*.5,y-13,width,26,4,brass(c,x-width*.54,y-3,x+width*.5,y+10),1.2,ink)
    box(c,x-width*.5+2,y-11,width-4,22,2,tint(c,x,y-10,x,y+10,'#fff3ce','#fad582','#ffdaa1'))
    label(c,text,x,y+.5,18.9,ink,'700 Gotham',width-9)
  })
}

let mesh:Path2D|undefined
function vents(){
  if(mesh)return mesh
  const p=new Path2D()
  for(let row=0;row<8;row++){
    const r=45+4.51*row,count=52+4*row
    for(let i=0;i<count;i++){
      const angle=TAU*(i+.5*(row%2))/count
      const x=r*Math.cos(angle),y=r*Math.sin(angle)
      if(Math.min(Math.abs(x),Math.abs(y))<3)continue
      p.moveTo(x+1.46,y);p.arc(x,y,1.46,0,TAU)
    }
  }
  return mesh=p
}
function speakerphone(c:C,t:number){
  const [x,y]=phone
  c.save();c.translate(x,y)
  spot(c,11,14,148,141,'#140d14ff','#111015b2','#17202200')
  oval(c,3,9,speakerRadius,speakerRadius,steel(c,-88,-16,89,85),0,2.1,ink)
  oval(c,0,0,speakerRadius,speakerRadius,tint(c,-80,-91,82,84,'#ffc56a','#e7dec5','#fdf6d6','#d2bea4','#59483e'),0,2,ink)
  hoop(c,98,4.4,brass(c,-73,-55,78,62))
  oval(c,0,0,85,85,tint(c,-73,-47,67,52,'#354a51','#1b2d35','#48595b','#253d41'),0,1.8,ink)
  paint(c,vents(),'#11131d')
  ring(c,0,0,40,2.6,brass(c,-29,-29,23,26))
  oval(c,0,0,35,35,tint(c,-31,-33,26,27,'#0a3734','#29574e','#163238'),0,1.4,ink)
  const lit=ease(hits.boot[0]-.05,hits.boot[0]+.06,t)
  const receiver='M-21 -5Q0 -18 21 -5Q24 -3 21 5L13 7Q9 7 9 0Q0 -3 -9 0Q-9 6 -13 7L-21 5Q-24 -3 -21 -5Z'
  paint(c,receiver,'#989279',1.37,ink)
  alpha(c,lit,()=>{
    paint(c,receiver,jade)
    const k=ease(14.55,14.98,t)
    for(let i=0;i<3;i++){
      const arc=new Path2D()
      const a=i*TAU/3-.44
      arc.arc(0,0,90,a,a+k*1.96)
      paint(c,arc,null,11,'#3ad89855')
      paint(c,arc,null,4.6,jade)
    }
    spot(c,0,0,81,81,'#31d7a357','#71f3ad00')
  })
  for(let i=0;i<4;i++){
    const a=(i+.5)*Math.PI*.5
    screw(c,89*Math.cos(a),89*Math.sin(a),3.7)
  }
  medallion(c,t,0,56,'Speakerphone',153)
  diode(c,0,-62,t,hits.boot[0])
  flare(c,0,0,63,'#fff4a3',pulse(t,14,.107))
  c.restore()
}

function voiceHub(c:C,t:number){
  const [x,y]=hub
  const on=hits.boot[1]
  c.save();c.translate(x,y);c.rotate(-.065)
  spot(c,13,15,166,134,'#080c17f7','#120c1298','#13162700')
  box(c,-105,-72,216,179,35,steel(c,-100,-42,105,89),2,ink)
  box(c,-109,-83,216,179,35,tint(c,-91,-63,87,79,'#ebcf8e','#ffc47a','#c68146','#8c472b'),2.4,ink)
  box(c,-103,-77,204,166,29,tint(c,-93,-72,94,81,'#25434e','#142030','#1e333a','#0d1a28'),1.6,ink)
  const live=ease(on-.036,on+.062,t)
  // A six-port microphone around a backlit voice meter.
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    oval(c,76*Math.cos(a),48*Math.sin(a)-16,3.55,3.55,'#0c1019',0,1.2,'#bb9560')
  }
  oval(c,0,-16,47,47,'#0b1a24',0,3.5,brass(c,-49,-46,43,33))
  for(let j=-4;j<=4;j++){
    const h=2+live*(9+17*Math.cos(j*1.61-t*8)**2)*(1-.18*Math.abs(j))
    const x=j*7
    edge(c,[x,-16-h],[x,-16+h],4,live>.15?gold:'#423e3b')
  }
  alpha(c,live,()=>{
    ring(c,0,-16,41,1.45,gold)
    spot(c,0,-16,77,69,'#ffd57a66','#ffc15800')
  })
  medallion(c,t,0,60,'Voice hub',117)
  for(const x of [-87,86])for(const y of [-61,73])screw(c,x,y,3.63,x+y)
  diode(c,71,60,t,on)
  c.restore()
}

// A tiny original fox on the handheld's LCD. The tail and four feet are
// separate pixels. It crouches, springs after each tick and lands again.
const fox=[
  '         y     y ',
  '         yy   yy ',
  '    y    yrwwwry ',
  '   yy    rryyyyr ',
  '  yyr   rykyyyky ',
  '  yr    rywyywyyr',
  '  rrr   rywwwwwkk',
  '   rr  rrrywwwyr ',
  '    rrryyyrywr   ',
  '     ryyyyyyyr   ',
  '      rrwwwwr    '
]
const hues:Record<string,string>={y:'#ffc86e',r:'#ec6e3f',w:'#fffae6',k:'#0e1723'}
function foxAt(c:C,t:number,p:Point,dir:number,jump:number){
  c.save();c.translate(...p);c.scale(dir*1.68,1.68);c.translate(-9,-6)
  const step=Math.sin(22*t)
  for(const [y,row] of fox.entries())for(const [x,s] of [...row].entries()){
    if(s===' ')continue
    c.fillStyle=hues[s]
    c.fillRect(x,y+(x<6?Math.round(1.3*step):0),1.04,1.04)
  }
  for(let i=0;i<2;i++){
    c.fillStyle=hues.y
    c.fillRect(6+i*5,11,2,1+(i===0?1:-1)*Math.round(step)+1-jump)
  }
  c.restore()
}

export function chase(t:number){
  // Delay the fox by one anticipation beat. Its nose never crosses the
  // lit tip even when a direct seek lands in the middle of a spring.
  const angle=(t:number)=>-2.34+hits.chase.reduce((s,v)=>s+1.68*ease(v-.114,v+.052,t),0)
  const tip=angle(t)
  const theta=angle(t-.178)-.587
  const jump=hits.chase.reduce((s,v)=>s+pulse(t,v+.156,.095),0)
  const r=33.8-8.4*jump
  return {tip,jump,point:[r*Math.cos(theta),r*Math.sin(theta)] as Point,dir:Math.sin(theta)>0?-1:1}
}
const handoff=(t:number)=>ease(18.49,19.018,t)

function lcd(c:C,t:number){
  const {tip,jump,point,dir}=chase(t)
  const fade=handoff(t)
  const angle=mix(tip,TAU*.75,fade)
  oval(c,0,0,radius,radius,tint(c,-39,-43,36,44,'#203542','#0a243b','#103441'),0,1.4,ink)
  for(let i=0;i<60;i++){
    const a=TAU*i/60,x=Math.sin(a),y=-Math.cos(a),u=i%5===0?44:50
    edge(c,[x*u,y*u],[x*53,y*53],i%5===0?1.8:.68,i%5===0?'#fcdc95':'#91cfb9')
  }
  c.save();c.rotate(angle)
  edge(c,[-8,0],[40,0],2,'#f8bc47')
  oval(c,0,0,3.8,3.8,'#ffc77d',0,.74,ink)
  flare(c,40,0,8.1+3*jump,'#ffc52f')
  c.restore()
  alpha(c,(1-fade)*ease(16.28,16.48,t),()=>foxAt(c,t,point,dir,jump))
  for(let j=-55;j<55;j+=1.7){
    const r=Math.sqrt(radius**2-j**2)
    edge(c,[-r,j],[r,j],.38,'#01071455')
  }
}

function pocket(c:C,t:number){
  const live=ease(hits.boot[2]-.032,hits.boot[2]+.058,t)
  c.save();c.translate(...display)
  spot(c,45,12,183,123,'#10121bff','#130c169f','#09121500')
  ring(c,169,-54,31,7.5,ink)
  ring(c,169,-54,31,5.3,steel(c,143,-86,185,-29))
  box(c,141,-64,30,19,6,brass(c,0,-64,0,-45),2,ink)
  // The bezel projects beyond the red shell, with a little exposed row
  // of speaker holes and two freely depressible thumb controls.
  box(c,-82,-78,250,174,40,tint(c,0,-14,15,96,'#974039','#754133','#3d292d','#73342f'),2.3,ink)
  box(c,-87,-87,250,174,40,tint(c,-87,-72,125,82,'#ffb86d','#ed7250','#ca4736','#8c2c2d'),2.3,ink)
  box(c,-82,-82,239,162,36,null,1.8,'#ffbb778a')
  oval(c,-1,3,73,73,'#7c322c',0,1.7,ink)
  oval(c,0,0,71,71,tint(c,-51,-58,52,54,'#29404f','#13242f','#274251'),0,1.5,ink)
  hoop(c,65,4.3,brass(c,-57,-39,37,42))
  oval(c,0,0,radius,radius,tint(c,-27,-22,35,41,'#17242c','#31383b','#141f2f'),0,1.7,ink)
  alpha(c,live,()=>lcd(c,t))
  for(const [i,x] of [95,130].entries()){
    const hit=hits.chase.reduce((s,v,j)=>s+(i===j%2?pulse(t,v,.059):0),0)
    const y=18-i*10
    oval(c,x,y+3,13.8,13.8,ink)
    oval(c,x,y+hit*3,12.7,12.7,brass(c,x-7,y-11,x+6,y+11),0,1.3,ink)
    if(i)edge(c,[x-5,y],[x+5,y],2,ink)
    else oval(c,x,y,4.1,4.1,'#0000',0,1.65,ink)
  }
  for(let j=0;j<4;j++)edge(c,[98+j*9,-45],[93+j*9,-21],3.8,ink)
  medallion(c,t,101,58,'Pocket pet',107)
  for(const x of [-60,136])screw(c,x,-61,3.24,x)
  diode(c,63,-61,t,hits.boot[2],4.1)
  c.restore()
}

function upperLead(){
  const lead:Point[]=[]
  const segment=(a:Point,b:Point,d:Point)=>{
    for(let i=1;i<=30;i++){
      const u=i/30,v=1-u
      lead.push([v*v*a[0]+2*u*v*b[0]+u*u*d[0],v*v*a[1]+2*u*v*b[1]+u*u*d[1]])
    }
  }
  segment([396,187],[482,90],[543,114])
  segment([543,114],[598,124],[631,195])
  return lead
}
const lead2:Point[]=[[688,294],[688,335],[567,335],[567,382]]
const feeds=[upperLead(),lead2].map(track)

export const prototypes:Shot=(c,w,h,t,a)=>{
  const f=prototypesView(w,h,t)
  room(c,f,a['diode-mat'])
  wire(c,'M396 187Q482 90 543 114Q598 124 631 195',7.2,'#4b2a24','#db9254')
  wire(c,'M688 269L688 335H567V394',7.4,'#7d3d29','#fab472')
  wire(c,'M300 258Q275 267 278 312Q283 388 353 366Q412 344 422 405Q435 463 368 512Q277 566 297 668',5.4,'#1c2327','#49636b')
  for(const [i,curve] of feeds.entries()){
    const u=ease(hits.boot[i]+.078,hits.boot[i+1],t)
    alpha(c,windowed(u,0,.086,.92,1),()=>{
      filament(c,curve,Math.max(0,u-.23),u,gold,1.64)
      flare(c,...curve(u),11,'#ffc758')
    })
  }
  speakerphone(c,t);voiceHub(c,t);pocket(c,t)
  dust(c,t,506,317,572,521,27)
  c.restore()
}
