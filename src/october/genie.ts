import type {Art,Shot} from './art.ts'
import {type C,paint,spot,oval,tint,ease,pulse,windowed,type as label} from '../overture/paint.ts'
import {at,alpha,portrait,rand,rem,source} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {Postcard} from '../may/weather.ts'
import {sky} from '../august/stage.ts'

// One time base for May's camera, the sail, and the snow. The fox sits on
// the path in front of the mill. Keep its planted paw tied to that spot.
let scene:Postcard|undefined,meadow:HTMLImageElement|undefined
const weather=(t:number)=>4.5+(t-175.17)*1.86
function lens(w:number,h:number,t:number){
  const narrow=portrait(w,h)
  const k=travel(t,[[172.08,1.17],[174.4,1],[175.54,1.02],[177.12,1.14],[178.65,1.179],[181,1.04]])
  const speak=ease(175.31,177.49,t)
  const s=Math.min(w*(narrow?.96:.61)/704,h*(narrow?.51:.979)/688)*k
  const x=539-51*speak,y=365+49*speak
  const width=w/s
  const left=narrow?x-width*.5:x-width*.706
  const top=y-(narrow?.628:.49)*h/s
  return {w,h,left,top,width}
}
export const snow=(w:number,h:number,t:number)=>at(lens(w,h,t),508,417)
const tail='M487 469L517 591Q561 599 601 528L727 401 817 479V718H539L509 667 495 602Z'
const head='M58 34H470L428 306 402 344 361 341Q288 376 226 391Q166 389 165 361L59 339Z'
const leg='M78 610L177 545 238 568 257 624 228 724 76 739Z'
const body='M29 354L374 342 388 399 532 490 496 557 510 586 517 629 514 678 538 723 420 805 235 813 245 611 216 578 174 556 62 588Z'
const strokes=[176.67,177.32,178.01,178.62,179.31]
function fox(c:C,image:HTMLImageElement,t:number){
  const cold=ease(175.41,176.8,t)
  const opening=travel(t-177.1,[[.01,0],[.107,.73],[.18,.48],[.219,0],[.254,0],
    [.334,.65],[.41,1],[.469,.33],[.515,.54],[.607,.061],[.661,0],[.724,.73],[.782,.95],
    [.836,.11],[.899,.52],[.98,.4],[1.085,0]])
  const recoil=Math.max(...strokes.map(v=>pulse(t,v,.102)))
  const shiver=.87*cold*Math.sin((t-176)*27.6)
  const position=travel(t,[[172,0],[173.89,-.08],[174.62,.016],[175.22,-.138],[176.49,-.124],[176.97,.084],
    [177.24,-.05],[177.5,.038],[177.83,-.079],[178.12,.028],[178.62,.104],[179.5,-.071],[181,-.03]])
  const layer=(path:string)=>{
    c.save()
    c.clip(new Path2D(path))
    c.drawImage(source(image),0,0,820,820)
    c.restore()
  }
  c.save()
  c.translate(424,654)
  spot(c,9,1,162,29,'#21161caa','#19233252','#13203200')
  spot(c,-5,1,68,9,'#110e18cf','#14172400')
  c.scale(.481,.481)
  c.translate(-311,-756)
  c.save()
  c.translate(498,647)
  c.rotate(.043*Math.sin(3*t)-.087*cold+.012*shiver)
  c.translate(-498,-647)
  layer(tail)
  c.restore()
  // Lift and stamp the far paw without moving the seated legs.
  c.save()
  c.translate(202,555)
  c.rotate(.065*Math.sin(4*t)+cold*(.51-.48*recoil))
  c.translate(-202,-555+recoil*11)
  paint(c,'M175 536Q178 587 146 617L164 641 239 576 243 541Z','#9d5123')
  layer(leg)
  c.restore()
  paint(c,'M169 372Q246 401 356 320L359 356 229 419Z','#986e47')
  layer(body)
  c.translate(246+shiver,350+5*Math.cos(4.21*t)+recoil*5)
  c.rotate(position+.008*shiver)
  c.translate(-246,-350)
  layer(head)
  for(const [x,y,w] of [[173,255,14],[272,263,23]]){
    const u=Math.max(...[174.18,175.88,176.68,178.3,179.46].map(v=>1-ease(.025,.106,Math.abs(t-v))))
    if(!u)continue
    c.save()
    c.translate(x,y)
    c.scale(w/22,1)
    const v=-21+42*u
    c.clip(new Path2D('M-32 -26H32V'+v+'Q0 '+(v+2)+' -32 '+v+'Z'))
    paint(c,'M-29 -25H32V14Q4 22 -28 15Z',tint(c,0,-24,0,21,'#b35323','#d97935','#c66826'))
    paint(c,'M-25 '+(v-1)+'Q-5 '+(v-24+27*u)+' 30 '+(v-7),null,5.02,'#351617')
    c.restore()
  }
  if(opening>.002){
    const bottom=332+39*opening
    const jaw=new Path2D()
    jaw.moveTo(177,322)
    jaw.quadraticCurveTo(209,344,252,315)
    jaw.bezierCurveTo(237,320+34*opening,196,bottom+6,177,322)
    paint(c,jaw,'#451e24',3.8,'#2e181a')
    c.save();c.clip(jaw)
    oval(c,206,331+14*opening,23,10*opening,'#f28371',-.26)
    c.restore()
  }
  for(const [start,h] of [[176.84,.48],[177.43,.75],[177.94,.83],[178.74,.56],[179.39,.58]]){
    for(let i=0;i<7;i++){
      const age=t-start-.025*i
      if(age<0||age>.72)continue
      const reach=h*219*age
      const r=10+54*age
      alpha(c,.22*Math.sin(age*4.36),()=>spot(c,190-reach,333-141*age*age+14*rand(i),
        r*1.23,r,'#ffffff','#def4ff00'))
    }
  }
  c.restore()
}

function dialog(c:C,w:number,h:number,t:number){
  const response=t>176.82
  const u=response?windowed(t,177.11,177.31,179.36,179.77):windowed(t,173.37,173.82,175.17,175.65)
  alpha(c,u,()=>{
    const narrow=portrait(w,h)
    const fs=Math.min((narrow?.05:.026)*w,h*.046)
    const x=(narrow?.5:.706)*w,y=narrow?.393*h:.132*h
    const line=response?'“My paws are freezing!”':'“Make it snow.”'
    const q=response?6.65:4.72
    spot(c,x,y,fs*(q+1.63),1.88*fs,'#031327f9','#051d2ef2','#0a173900')
    c.save()
    c.shadowColor='#0f0a1a';c.shadowBlur=2*fs*.091;c.shadowOffsetY=fs*.048
    label(c,line,x,y+fs*.33,fs,response?'#fff6df':'#ffecaa','700 Gotham','center')
    c.restore()
  })
}

export function prepareWeather(a:Art){
  if(!scene||meadow!==a.meadow){
    meadow=a.meadow
    scene=new Postcard({coast:a.coast,plaster:a.plaster,meadow})
  }
  return scene
}
export const genie:Shot=(c,w,h,t,a)=>{
  const f=lens(w,h,t)
  const s=w/f.width
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.save();c.scale(s,s);c.translate(-f.left,-f.top)
  const frame=prepareWeather(a).frame(weather(t))
  c.drawImage(frame,0,0,1000,700)
  fox(c,a.fox,t)
  const frost=ease(175.51,176.7,t)
  alpha(c,frost,()=>{
    for(let i=0;i<72;i++){
      const dt=t-175.09
      const y=rem(rand(31*i)+dt*(.31+.42*rand(37*i)))*754-22
      const x=rem(rand(i*42)-dt*.12)*1010+12*Math.sin(4*dt+i)
      const r=.7+rand(13*i)*2
      oval(c,x,y,r,r,'#e4faff9c')
    }
  })
  c.fillStyle=tint(c,0,0,173,0,sky,sky+'70',sky+'00')
  c.fillRect(-20,-55,194,826)
  if(f.left+f.width>875){
    c.fillStyle=tint(c,876,0,999,0,sky+'00',sky+'46',sky)
    c.fillRect(875,-26,162,756)
  }
  if(f.top<84){
    c.fillStyle=tint(c,0,0,0,83,sky,sky+'00')
    c.fillRect(0,-33,1014,119)
  }
  if(f.top+h/s>654){
    c.fillStyle=tint(c,0,655,0,700,sky+'00',sky)
    c.fillRect(0,654,1014,120)
  }
  c.restore()
  dialog(c,w,h,t)
}
