import type {Shot} from '../art.ts'
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,stops,windowed,sheet} from '../../overture/paint.ts'
import {box,plane,filament,cubic} from '../../august/stage.ts'
import {travel} from '../../september/camera.ts'
import {rand} from '../../stage/math.ts'
import {alpha,brass,bone,camera,copper,dust,edge,flare,gold,hoop,ink,label,ring,room,screw,star} from './stage.ts'
import {elapsed,hits} from './timing.ts'
import {radius as lcd} from './prototypes.ts'
import {emptied} from '../../overture/kept.ts'

// The instrument sits behind the open proof on September's desk.
export const pivot:Point=[694,150],radius=98
const cold='#8dffed',warm='#ffe080'
const polar=(a:number,r:number):Point=>[r*Math.sin(a),-r*Math.cos(a)]
export const angle=(hours:number)=>TAU*hours/(24*12)
const tilt=(t:number)=>.124*ease(19,20.24,t)
export function direction(t:number,now:boolean){
  const hours=elapsed(t)
  return angle(now?hours.november:hours.september)
}
export function tip(t:number):Point{
  const [x,y]=polar(direction(t,true),87)
  return [x+pivot[0],y+pivot[1]+x*tilt(t)]
}
export function timeView(w:number,h:number,t:number){
  const [x,y]=pivot,[tx,ty]=tip(t)
  const widen=travel(t,[[19,0],[19.93,.47],[21.4,.93],[22.57,1],[23.53,.72],[24.23,.58],[26.68,.45],[28.81,.62]])
  const rise=ease(28.87,30.06,t)
  const scale=Math.exp(-2.42*rise)
  const a=travel(t,[[19,0],[19.85,.93],[20.6,1]])
  const width=mix(142*radius/lcd,278+94*widen,a)
  const height=mix(139*radius/lcd,298+68*widen,a)
  return camera(w,h,mix(x-46*widen,tx,rise),mix(y+16*a+48*widen,ty,rise),width*scale,height*scale)
}

function gear(c:C,x:number,y:number,r:number,n:number,a:number){
  c.save();c.translate(x,y);c.rotate(a)
  const metal=brass(c,-r,-.8*r,r,.92*r)
  const p=new Path2D()
  for(let i=0;i<n;i++)for(const [q,s] of [[0,.83],[.24,.83],[.36,1],[.76,1],[.87,.83]]){
    p.lineTo(...polar((i+q)*TAU/n,r*s))
  }
  p.closePath()
  p.moveTo(.62*r,0);p.arc(0,0,.62*r,0,-TAU,true)
  paint(c,p,metal,.72,ink)
  for(let i=0;i<5;i++)edge(c,[0,0],polar(TAU*i/5,.69*r),r*.146,metal)
  screw(c,0,0,r*.22)
  c.restore()
}

let enamel:HTMLCanvasElement|undefined
emptied(()=>{enamel=undefined},'november')
function dial(){
  if(enamel)return enamel
  const c=sheet(1072,1072)
  c.translate(536,536);c.scale(4.7,4.7)
  c.lineJoin='round';c.lineCap='round'
  const g=stops(c.createRadialGradient(-19,-28,5,0,0,101),
    ['#275458','#1b434c','#102f38','#0b2534','#0c2530','#0b1625'])
  oval(c,0,0,105,105,g,0,1,ink)
  for(let j=0;j<56;j++){
    const p=new Path2D()
    for(let i=0;i<=48;i++){
      const a=i*TAU/48,b=j*TAU/56
      p.lineTo(26*Math.cos(a)+29*Math.cos(b),26*Math.sin(a)+29*Math.sin(b))
    }
    paint(c,p,null,.32,'#c1e1c037')
  }
  for(let i=0;i<121;i++){
    const [x,y]=polar(rand(i*38)*TAU,rand(i)*82)
    const r=.22+.58*rand(i+48)**7
    oval(c,x,y,r,r,'#fff1c166')
  }
  const metal=brass(c,-86,-45,83,47)
  hoop(c,103,6.6,metal)
  ring(c,0,0,98,.86,'#ffe49d')
  ring(c,0,0,85,1.12,metal)
  ring(c,0,0,80,.49,'#ffe09a8c')
  ring(c,0,0,57,1.31,metal)
  for(let i=0;i<144;i++){
    const major=i%12===0,quarter=i%3===0
    const a=i*TAU/144
    edge(c,polar(a,major?86:quarter?89:92),polar(a,95),major?2.17:quarter?1.29:.62,major?bone:'#dcaf6d')
  }
  for(let i=0;i<10;i++){
    const [x,y]=polar((i+.5)*TAU/10,103)
    screw(c,x,y,2.1,i)
  }
  oval(c,0,31,22,19,tint(c,0,14,0,48,'#07151a','#282024'),0,1.12,metal)
  return enamel=c.canvas
}

// The chapter ring remains engraved when the backlight goes out.
// Clear its lettering before the nib fills the frame.
export const dialLight=(t:number)=>1-ease(29.034,29.247,t)

function casing(c:C,t:number){
  spot(c,-3,151,179,27,'#2e1713cd','#250f1300')
  spot(c,21,144,171,18,'#1e1016e9','#200b1000')
  const base=brass(c,-117,100,147,149)
  for(const dir of [-1,1]){
    c.save();c.scale(dir,1)
    paint(c,'M77 71C119 65 134 13 115 -51Q159 38 106 97L116 119H58Z',
      copper(c,83,41,127,64),1.83,ink)
    paint(c,'M119 -9Q136 32 89 78L104 82Q135 44 119 -9Z','#f7c574',.7,ink)
    oval(c,111,143,19,6,ink)
    box(c,99,127,22,18,6,base,1.5,ink)
    c.restore()
  }
  oval(c,2,4,112,112,copper(c,-76,-98,58,92),0,1.83,ink)
  oval(c,0,0,109,109,base,0,1.37,ink)
  c.drawImage(dial(),-536/4.7,-536/4.7,1072/4.7,1072/4.7)
  alpha(c,dialLight(t),()=>{
    for(let i=0;i<12;i++){
      const [x,y]=polar(i*TAU/12,69)
      label(c,String(i),x,y+.48,15.9,'#fff2c4','700 Gotham')
    }
    label(c,'DAYS',0,-42,10.5,'#ffe095','700 Gotham')
  })
  c.save()
  c.beginPath();c.ellipse(0,31,21,18,0,0,TAU);c.clip()
  const {september,november}=elapsed(t)
  const rate=t*1.74+(september+november)*.043
  gear(c,-8,32,12,12,rate)
  gear(c,10,26,9,9,-rate*12/9)
  gear(c,9,42,8,8,rate*12/8)
  c.restore()
  ring(c,0,0,109,.72,'#ffcf85')
}

function needle(c:C,a:number,now:boolean,t:number){
  const effect=now?pulse(t,hits.november[1],.25):pulse(t,hits.september[1],.25)
  const tip=now?'M0 -87L8 -61L3 -55L2 11L0 15L-2 11L-3 -55L-8 -61Z':
    'M0 -87Q-14 -71 -4 -63L-3 -53L-2 9L-5 14L0 19L5 14L2 9L3 -53L4 -63Q14 -71 0 -87Z'
  const shine=now?tint(c,-7,0,7,0,'#a9512d','#ffcd57','#fff3a9','#f0aa3a','#814325'):
    tint(c,-7,0,7,0,'#16687b','#52c8cc','#d4fff8','#70ddd4','#144a57')
  c.save();c.rotate(a)
  c.save();c.translate(2,3);paint(c,tip,'#051119ac',1.7,'#05111937');c.restore()
  paint(c,tip,shine,1.32,ink)
  edge(c,[0,-84],[0,-60],.72,ink)
  oval(c,0,-65,1.5,1.5,ink)
  if(effect>.004)flare(c,0,-86,16,now?warm:cold,effect)
  c.restore()
}

function progress(c:C,t:number,now:boolean){
  const a=direction(t,now)
  if(a<.001)return
  const r=now?88:93
  const p=new Path2D()
  p.arc(0,0,r,-TAU*.25,a-TAU*.25)
  const tone=now?warm:cold
  paint(c,p,null,7.6,tone+'31')
  paint(c,p,null,2.7,tone)
  star(c,...polar(a,r),3.44+1.2*Math.sin(t*5.4))
}

// Each split window rolls to a whole number at the exact instant the
// hand reaches it. Both remain open through the completed comparison.
function counters(c:C,t:number){
  const {september,november}=elapsed(t)
  const reveal=windowed(t,19.245,19.53,28.847,29.104)
  const base=brass(c,-130,72,116,149)
  box(c,-133,83,266,60,9,base,1.5,ink)
  box(c,-131,81,262,58,9,tint(c,0,84,0,142,'#4c5c56','#192f35','#0f222b','#1e3337'),1.4,ink)
  box(c,-127,84,254,52,6,null,.74,'#c19862')
  edge(c,[0,87],[0,134],1.26,'#b98752')
  for(const now of [false,true]){
    const x=now?63:-63
    const title=now?'November':'September'
    const value=now?november:september/24
    const tone=now?warm:cold
    const k=now?ease(23.8,24.29,t):1
    box(c,x-56,104,112,27,3,tint(c,0,104,0,131,'#071019','#15252b','#08101b'),.78,'#b78151')
    alpha(c,reveal,()=>label(c,title,x,94.6,14.6,bone,'700 Gotham'))
    const n=Math.floor(value+1e-8)
    const turn=ease(.79,1,value-n)
    c.save()
    c.beginPath();c.rect(x-56,105,112,25);c.clip()
    if(!k)edge(c,[x-9,117],[x+9,117],1.74,'#9e8762')
    alpha(c,k*reveal,()=>{
      for(let j=0;j<=1;j++){
        const unit=now?'hour':'day'
        label(c,String(n+j)+' '+unit+(n+j===1?'':'s'),x,118+(j-turn)*28,21.1,tone,'900 Gotham',106)
      }
    })
    c.restore()
    const p=pulse(t,now?26.78:23.34,.19)
    alpha(c,p,()=>spot(c,x,118,79,21,tone+'47',tone+'00'))
  }
  for(const x of [-126,126])screw(c,x,108,2.58)
}

// Register the checking strokes to the very same page used in September.
const leftPage=plane([389,336],[516,306],[611,392],[462,446])
const proof=plane([539,308],[640,287],[752,377],[641,414])
function pages(c:C,t:number){
  const {september,november}=elapsed(t)
  for(let i=0;i<11;i++){
    const y=.094+i*.074
    for(const now of [false,true]){
      const a=now?november/30:september/264
      const amount=ease(i,i+1,a*11)
      if(!amount)continue
      const u=mix(.062,.83-.23*rand(i),amount)
      const page=now?leftPage:proof
      const p=page(.06,y),q=page(u,y)
      c.save()
      edge(c,p,q,1.06,now?'#d1845191':'#21696079')
      const [x,z]=q
      star(c,x,z,4*(1-amount)+.8)
      if(amount>.86)paint(c,'M'+(x+1.4)+' '+(z-1)+'l2.3 2 4.2 -6',null,1.46,'#146054')
      c.restore()
    }
  }
  for(let i=0;i<7;i++){
    const u=(t*.427+i/7)%1,glow=windowed(t,19.67,20.36,26.74,27.76)
    const curve=(q:number)=>cubic([579,347],[410-14*i,207],[592,219],[681,163],q)
    alpha(c,.65*glow*Math.sin(u*Math.PI)**2,()=>{
      filament(c,curve,Math.max(0,u-.144),u,gold,1.4)
      star(c,...curve(u),4.2)
    })
  }
}

export const fermat:Shot=(c,w,h,t,a)=>{
  const f=timeView(w,h,t)
  room(c,f,a.folio,'#0a1626')
  pages(c,t)
  c.save();c.translate(...pivot);c.transform(1,tilt(t),0,1,0,0)
  casing(c,t)
  progress(c,t,false)
  progress(c,t,true)
  needle(c,direction(t,false),false,t)
  alpha(c,ease(23.86,24.28,t),()=>needle(c,direction(t,true),true,t))
  oval(c,0,0,8.8,8.8,brass(c,-6,-8,8,6),0,1.04,ink)
  oval(c,0,0,5.3,5.3,tint(c,-4,-4,4,5,'#dee9b8','#367a84','#193e55'),0,.88,ink)
  oval(c,-1.7,-1.9,1.46,1.18,'#fff6d6')
  counters(c,t)
  alpha(c,.23+.07*Math.sin(t*2.86),()=>spot(c,-39,-55,67,37,'#f8d47aab','#f8c37300'))
  const moved=ease(28.78,29.91,t)
  flare(c,...polar(direction(t,true),87*moved),13.3,'#ffcf71',windowed(t,28.76,29.14,30,30.21))
  c.restore()
  dust(c,t,560,268,511,360,53)
  c.restore()
}
