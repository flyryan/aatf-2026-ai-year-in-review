import {type C,type Ink,type Point,type as text,TAU,ease,mix,oval,paint,pulse,spot,tint} from '../../overture/paint.ts'
import {instruments} from '../../october/comparison.ts'
import {dissolve,focus,back,line,metal,motes,outline,pen,rand,rule,screw,shine,track} from './stage.ts'
import type {Shot} from '../art.ts'
import {hit} from './timing.ts'

// October's two brass dials supply the original pair and enamel colours.
// The November additions dock under them, in the same slots on each visit.
export const tiles=[
  {...instruments[0],number:'18',symbol:'Ar',ink:'#99552b',mid:'#62331b'},
  {...instruments[1],number:'6',symbol:'C',ink:'#22707b',mid:'#1d4751'},
  {name:'Hydrogen',number:'1',symbol:'H',tone:'#ffe6a4',ink:'#5563b5',mid:'#233e73'},
  {name:'Neon',number:'10',symbol:'Ne',tone:'#ffcca7',ink:'#c34452',mid:'#7f223c'}
]
const center=(i:number):Point=>[i%2?112:-112,i<2?-112:112]
export function tilePose(t:number,i:number){
  const neon=i===3
  const land=neon?hit.neon:hit.hydrogen
  const [x,y]=center(i)
  const rest={x,y,lift:0,angle:0,tilt:1}
  if(i<2||t>=land+.26)return rest
  const u=1-ease(land-1.34,land,t)
  const z=1-ease(land-.81,land,t)**2
  const kick=Math.max(0,t-land)
  const lift=z*81+5*Math.abs(Math.sin(27*kick))*Math.exp(-18*kick)
  const angle=(neon?.128:-.122)*u
  return {x:x+u*(neon?349:-177),y:y+u*(neon?242:137),lift,angle,tilt:1-.291*z}
}

export function rackView(w:number,h:number,t:number){
  const f=focus(w,h)
  const enter=ease(59.84,61.66,t)
  const push=ease(93.76,95.28,t)
  const q=t<80?track(t,[[59.58,1.24],[61.71,.936,-.017],[62.42,.959,.043],[63.65,1.29]]):
    track(t,[[90.05,1.144],[91.89,.929,-.013],[93.8,.993,.12],[95.28,2.46,.62]])
  const k=f.span*q/500
  const tilt=t<80?.907+.066*enter:mix(.968,.893,push)
  const angle=t<80?mix(-.134,.023,enter):mix(.023,-.097,push)
  const x=f.x+k*91*(1-enter),y=f.y-k*62*(1-enter)
  return {x,y,k,tilt,angle,push}
}
export function rackTransform(c:C,g:ReturnType<typeof rackView>){
  c.translate(g.x,g.y)
  c.scale(g.k,g.k*g.tilt)
  c.rotate(g.angle)
  c.translate(-112*g.push,-112*g.push)
}

function cut(c:C,r:number,corner:number,ink:Ink|null,stroke=0,edge:Ink=outline){
  const d=r-corner
  return pen(c,[[-r,-d],[-d,-r],[d,-r],[r,-d],[r,d],[d,r],[-d,r],[-r,d]],ink,stroke,edge)
}

// The instrument hangs from the same observatory. Graduations move past
// the fixed mounting points when the indexing wheel advances one detent.
function instrument(c:C,t:number){
  const index=ease(-.14,.54,t-(t<80?hit.hydrogen:hit.neon))
  const metalFace=tint(c,-172,-304,243,267,...metal)
  for(const [r,weight] of [[372,5],[357,6],[343,19],[314,4],[302,33]]){
    oval(c,0,0,r,r,'#0b20304f',0,weight+5,outline)
    oval(c,0,0,r,r,'transparent',0,weight,metalFace)
    oval(c,0,0,r+weight*.46,r+weight*.46,'transparent',0,1.37,'#ffefa67d')
  }
  c.save()
  c.rotate(t*.025+index*TAU/24)
  for(let j=0;j<144;j++){
    c.rotate(TAU/144)
    if(j%12===0){
      screw(c,0,-343,7)
      pen(c,[[-7,-362],[0,-382],[7,-362],[0,-356]],'#db9c50',1.76)
    }else line(c,[0,-350],[0,j%3?-344:-337],j%3?1.45:2.52,'#422819')
  }
  c.restore()
  for(let i=0;i<4;i++){
    c.rotate(Math.PI/2)
    paint(c,'M-19 -241L-11 -302H11L19 -241Z',metalFace,2.6)
    line(c,[0,-295],[0,-254],4,'#55351e')
  }
  c.save()
  c.translate(2,12)
  cut(c,252,31,'#261614',4)
  c.restore()
  cut(c,252,31,metalFace,3.1)
  cut(c,247,27,null,1.8,'#ffdb8e')
  cut(c,242,24,tint(c,-205,-248,212,233,'#1b292e','#1e3543','#0d1c28','#152132'),2.61)
  for(const d of [-1,1])for(const s of [-1,1]){
    screw(c,d*227,s*227,6.91)
    line(c,[d*21,s*3],[d*230,s*3],1.87,s===1?'#f5c97e':'#835127')
    line(c,[s*3,d*21],[s*3,d*230],1.87,s===1?'#f5c97e':'#835127')
  }
  screw(c,0,0,12.5)
}

function mount(c:C,i:number){
  c.save()
  c.translate(...center(i))
  cut(c,107,14,'#6c593e',2.1)
  cut(c,104,12,tint(c,-83,-69,64,84,'#070e16','#0d1b25','#1e3139','#13202a'),2.93)
  // Paired rails and an unlit socket keep the missing fourth tile readable.
  for(const d of [-1,1]){
    const x=64*d
    rule(c,x-6,-101,12,201,2,'#050d16',2,'#4d4d43')
    rule(c,x-1.7,-101,3.4,201,1,'#78562f')
    for(const j of [-1,1])screw(c,x,84*j,4.1)
  }
  oval(c,0,0,41,41,'#07111c',0,1.74,'#524832')
  oval(c,0,0,31,31,'#141e29',0,4.5,'#273e48')
  oval(c,0,0,15,15,'#0a111b',0,2,'#473e31')
  c.restore()
}

function enamel(c:C,i:number,t:number){
  const {tone,ink,mid,symbol,name,number}=tiles[i]
  c.save();c.translate(0,8)
  cut(c,101,14,'#4a2c21',2)
  c.restore()
  cut(c,101,14,tint(c,-70,-90,87,91,...metal),2.53)
  cut(c,97,12,null,1.82,'#ffe8a3')
  const glaze=cut(c,92,9,tint(c,-62,-116,38,108,ink,mid,'#091929',mid),2.4)
  c.save()
  c.clip(glaze)
  spot(c,-42,-44,138,104,tone+'46',tone+'00')
  for(let j=1;j<94;j++){
    const r=rand(j*3)*1.43+.21
    oval(c,103-220*rand(j*71),99-205*rand(31*j),r,r*.56,j%2?'#f7f3ba2e':'#08111d2a',.13)
  }
  // Reflections move across the four pieces at one world-space speed.
  const u=151*((t+4.21*i)%5.39)-298
  c.fillStyle=tint(c,u-90,-78,u+21,-25,'#ffffff00','#fff3b226','#ffffff00')
  c.fillRect(-100,-100,200,200)
  paint(c,'M-95 -88H84Q-50 -82 -87 52L-105 61Z','#fff0c619')
  c.restore()
  cut(c,87,7,null,1.43,tone+'82')
  // A small inlaid dial echoes the pair from the Carbon comparison.
  oval(c,0,-13,58,58,'#08182a5a',0,1.35,tone+'68')
  for(let j=0;j<60;j++){
    const a=TAU*j/60,x=Math.cos(a),y=Math.sin(a)
    const r=j%5?59:56
    line(c,[x*r,y*r-13],[x*62,y*62-13],j%5?.91:1.7,tone+'83')
  }
  text(c,number,-78,-56,22,tone,'600 Jet')
  for(const shadow of [true,false]){
    const offset=shadow?2.8:0
    text(c,symbol,0,14+offset,78,shadow?outline:'#fff9df','900 Gotham','center',114)
    text(c,name,0,78+offset,29,shadow?outline:tone,'700 Gotham','center',163)
  }
}

function tile(c:C,i:number,t:number){
  const {x,y,tilt,angle,lift}=tilePose(t,i)
  const open=i===3?ease(94.18,94.99,t):0
  if(open>=1)return
  c.save()
  c.translate(x,y)
  if(lift>0){
    spot(c,lift*.33,lift*.35,161,135,'#030910fa','#03091086','#00102000')
    c.translate(0,-lift)
    c.rotate(angle)
    c.scale(1+lift*.002,tilt)
  }
  if(open){
    c.translate(0,-104)
    c.scale(1,Math.cos(Math.PI*.5*open))
    c.translate(0,104)
  }
  enamel(c,i,t)
  if(i>1){
    const touch=i===2?hit.hydrogen:hit.neon
    shine(c,91,-84,77,pulse(t,touch+.015,.18))
  }
  c.restore()
}

// At 94 seconds the Neon lid tips away from the viewer, revealing June's
// original package. Pass the same die to the next shot without rescaling.
export const elements:Shot=(c,w,h,t,a)=>{
  const f=focus(w,h),g=rackView(w,h,t)
  const neon=t>80
  const local=t-(neon?91:60)
  back(c,a.vault,w,h,.52+.04*Math.sin(local),.45,1.13+.023*local)
  spot(c,f.x,f.y,f.span*1.24,f.span*.97,'#3774936f','#0d233038','#0b152000')
  c.save()
  rackTransform(c,g)
  instrument(c,t)
  for(let i=0;i<4;i++)mount(c,i)
  if(neon&&t>=94.17){
    c.save()
    c.translate(...center(3))
    c.drawImage(a.chip,-101,-101,202,202)
    c.restore()
  }
  for(let i=0;i<(neon?4:3);i++)tile(c,i,t)
  c.restore()
  motes(c,w,h,t,[f.x,f.y],f.span)
  if(!neon){
    const u=ease(59.97,60.8,t)
    const [x,y]=[w*(f.p?.5:.685),h*(f.p?.61:.48)]
    shine(c,mix(x,g.x,u),mix(y,g.y,u),f.span*.124,1-u)
  }
}
