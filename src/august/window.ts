import {type C, type Point,ease,mix,oval,paint,spot,tint,type} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {cues,words} from './timing.ts'
import {type Shot,alpha,at,box,cream,dark,edge,lens,mint,plate,portrait,shot,zoom} from './stage.ts'
import {signer} from './signing.ts'
import {greet} from './greeting.ts'
import {cabinCamera,interior,intoCabin,town} from './passage.ts'

const device=[570,302] as Point
function phoneCam(w:number,h:number,t:number){
  const narrow=portrait(w,h)
  const span=narrow?Math.max(358,678*w/h):Math.max(661,457*w/h)
  const f=shot(w,h,570,312,span,narrow?.311:.532,narrow?.623-.04*(1-ease(.46,.718,w/h)):.506)
  const focus=ease(31.14,32.61,t)
  const push=ease(36.87,38.78,t)**1.42
  const [u,v]=at(f,570,428)
  return zoom(f,570,428,.94+.088*focus+.014*ease(32.5,37,t)+push*1.46,(w*.5-u)*push,(h*.5-v)*push)
}

function translation(c:C,t:number,low:boolean,portrait:HTMLImageElement){
  c.save();c.translate(...device)
  const pane=new Path2D()
  pane.roundRect(-71,-173,142,316,13)
  c.clip(pane)
  paint(c,pane,tint(c,-61,-152,30,148,'#080f18','#102c3c','#0a1423'))
  oval(c,0,-163,4.4,4.4,'#040710',0,.4,'#577d89')
  oval(c,-.7,-163.8,1.9,1.9,'#67a5bd')
  oval(c,55,-158,2,2,mint)
  // Keep the wrists in frame from first contact to the end of the point.
  c.save()
  c.beginPath();c.rect(-72,-149,144,182);c.clip()
  const k=182/422
  c.translate(-192*k,-149-24*k);c.scale(k,k)
  signer(c,t,portrait)
  c.restore()
  type(c,'ASL',-58,54,11.92,mint,'700 Gotham')
  edge(c,[-26,50],[-11,50],.93,mint)
  paint(c,'M-15 47L-11 50L-15 53',null,1.15,mint)
  type(c,'English',-3,54,11.92,cream,'700 Gotham')
  function written(text:string,x:number,y:number,at:number){
    const on=low?1:ease(at,at+.132,t)
    alpha(c,on,()=>type(c,text,x,y+1.2*(1-on),21.45,cream,'700 Gotham'))
  }
  written('Nice',-58,83,words[0])
  written('to',-3,83,words[1])
  written('meet',-58,108,words[1])
  written('you.',6,108,words[2])
  if(low||t<=37.07)box(c,-21,134,42,2,1,'#efddbe')
  c.restore()
}

// Trace the opening on the room painting, inside its brass lip.
const glass=new Path2D('M414 416C414 291 432 118 524 40Q563 3 608 15L842 74Q862 80 853 113C828 196 821 282 812 349Q807 372 786 377L446 441Q413 447 414 416Z')
export const phone:Shot=(c,w,h,t,a,low)=>{
  const far=cabinCamera(phoneCam(w,h,t),t)
  const f=interior(far,t),back=intoCabin(t)
  // Paint the whole interior with one transform. Reproject the city only
  // within the aperture, including the very first frame off the editor.
  c.save();lens(c,f);plate(c,f,a.cloudport)
  c.save();c.clip(glass)
  const k=f.width/far.width
  c.translate(f.left-k*far.left,f.top-k*far.top)
  c.scale(k,k)
  c.drawImage(source(a.skylight),...town)
  alpha(c,back,()=>{
    c.globalCompositeOperation='screen'
    spot(c,786,202,151,106,'#fffaca80','#ffbd3620','#ffbd3600')
  })
  c.restore()
  // Both rubber feet meet the same line. Cast the softer shadow
  // back underneath the stand, then darken the two points of contact.
  c.transform(1,-.077,0,1,0,570*.077)
  spot(c,545,488,153,19,'#0a0705ef','#2a0c049d','#1b080100')
  spot(c,570,494,113,7,'#121016f1','#200b05b9','#15100c00')
  for(const x of [496,645])spot(c,x,496.2,25,3.6,'#080506ff','#100703e3','#13040000')
  c.drawImage(source(a.handset),426,92,288,432)
  translation(c,t,low,a.interpreter)
  c.restore()
  // One continuous sill. Skunky stands in front of it for the whole
  // shot, watching the signer and then returning her greeting.
  const home=phoneCam(w,h,31)
  const narrow=portrait(w,h)
  const tall=1-ease(.475,.649,w/h)
  const x=narrow?619-44*tall:646
  const size=Math.min(h*home.width/w*(narrow?.724:.8),(home.left+home.width-(narrow?615:x))*(narrow?1.49:1.15))
  const floor=home.top+home.width*h/w
  c.save();lens(c,f)
  c.translate(x,floor-size*.983);c.scale(size/384,size/384)
  const aim=Math.atan2(floor-.65*size-206,x+size*.37-570)
  greet(c,a.wave,t,low,Math.min(.256,aim*.54-.192),.185*tall)
  c.restore()
}

const bars=[
  {label:'Less exposed to AI',change:10,color:'#9bcac9'},
  {label:'More exposed to AI',change:-11,color:'#e7a687'}
]
export function chartPos(w:number,h:number){
  const narrow=portrait(w,h)
  const scale=narrow?Math.min(w/477,h/804):Math.min(w/933,h/589)
  const x=w*(narrow?.5:.697)
  const y=h*(narrow?.621:.51)
  return {scale,x,y}
}
// The home indicator expands into the zero line. The caption and chart
// labels wait until the lettering on the phone has cleared.
export function toChart(c:C,layer:C,w:number,h:number,t:number){
  alpha(c,ease(37.37,38.19,t),()=>c.drawImage(layer.canvas,0,0))
  if(t<=37.07||t>=38.86)return
  const f=phoneCam(w,h,t)
  const [px,py]=at(f,570,437)
  const {x,y,scale}=chartPos(w,h)
  const u=ease(37.47,38.62,t),k=w/f.width
  const length=mix(21*k,140*scale,u),height=mix(2*k,2.5*scale,u)
  c.save()
  c.translate(mix(px,x,u),mix(py,y,u));c.rotate(-.077*(1-u))
  c.globalAlpha*=1-ease(38.62,38.86,t)
  box(c,-length,-height/2,2*length,height,height/2,'#efddbe')
  c.restore()
}

export const work:Shot=(c,w,h,t,_a,low)=>{
  const {x,y,scale}=chartPos(w,h)
  const leave=low?0:ease(45.13,46.93,t)
  c.save()
  c.fillStyle=dark;c.fillRect(0,0,w,h)
  const k=scale*(1+leave*.14)
  c.translate(x-w*.43*leave,y);c.scale(k,k)
  spot(c,0,4,478,449,'#213746','#12273a','#07162500')
  c.globalAlpha*=low?1:ease(38.15,38.84,t)
  const start=low?1:ease(cues.baseline[0],cues.baseline[1],t)
  for(let i=-4;i<=4;i++){
    edge(c,[i===0?-140:-222,i*35],[222,i*35],.87,i===0?'#bfd4dc':'#98acc01d')
  }
  type(c,'US payrolls, ages 22–25',0,-165,26,cream,'700 Gotham','center',432)
  const color='#dddfdf'
  type(c,'Nov 2022',-218,180,20.3,color,'600 Jet')
  type(c,'Jun 2026',218,180,20.3,color,'600 Jet','right')
  if(t>38.61)edge(c,[-140,0],[140,0],2.5,'#efddbe')
  oval(c,-140,0,5.6,5.6,cream)
  type(c,'0%',-160,6.3,18.2,color,'600 Jet','right')
  for(let i=0;i<2;i++){
    const {label,change,color}=bars[i]
    const pr=low?1:ease(cues.compare[i]+cues.lineRise[0],cues.compare[i]+cues.lineRise[1],t)
    const endpoint=change*(-11.3)
    const point=(u:number):Point=>[mix(-140,140,u),u*endpoint*pr]
    // A straight comparison of the two endpoints. No invented monthly
    // observations or changing sample sizes along either segment.
    const [tx,ty]=point(start)
    const path=new Path2D()
    path.moveTo(-140,0);path.lineTo(tx,0);path.lineTo(tx,ty)
    paint(c,path,tint(c,0,0,0,endpoint,color+'01',color+'14'))
    edge(c,[-140,0],[tx,ty],3.1,color)
    oval(c,tx,ty,6.35,6.35,color,0,1.85,dark)
    // The number counts with the line, so it is always the height it stands at.
    alpha(c,low?1:ease(.03,.3,pr),()=>{
      type(c,label,126,ty+(i===0?-6:13),20.3,color,'700 Gotham','right',236)
      type(c,(change>0?'+':'−')+Math.round(Math.abs(change)*pr)+'%',tx+14,ty+9,26.3,color,'900 Gotham','left',76)
    })
  }
  c.restore()
}
