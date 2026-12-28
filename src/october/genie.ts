import {postcardFrame as lens} from './leaf.ts'
import {postcard} from './windmill-cache.ts'
import {eyelids,type Eye} from '../stage/eyelid.ts'
import type {Shot} from './art.ts'
import {type C,paint,spot,oval,tint,ease,pulse,windowed,type as label} from '../overture/paint.ts'
import {at,alpha,portrait,rand,rem,source} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {Postcard,still} from '../may/weather.ts'
import {sky} from '../august/stage.ts'

// One time base for May's camera, the sail, and the snow. The fox sits on
// the path in front of the mill. Keep its planted paw tied to that spot.
const village=postcard(function*({coast,plaster,meadow}){
  const art={coast,plaster,meadow}
  return new Postcard(art,yield* still(art))
})
export const prepareWeather=village.prepare
const weather=(t:number)=>4.5+(t-175.17)*1.86
export const snow=(w:number,h:number,t:number)=>at(lens(w,h,t),508,417)
const tail='M487 469L517 591Q561 599 601 528L727 401 817 479V718H539L509 667 495 602Z'
const head='M58 34H470L428 306 402 344 361 341Q288 376 226 391Q166 389 165 361L59 339Z'
const leg='M78 610L177 545 238 568 257 624 228 724 76 739Z'
const body='M29 354L374 342 388 399 532 490 496 557 510 586 517 629 514 678 538 723 420 805 235 813 245 611 216 578 174 556 62 588Z'
const eyes:Eye[]=[
  {eye:'M154.3 255C158 243 165 236.3 174 236.3C185 236.8 190 247 190.3 262C190 268.5 187.5 272 183.5 273C176 274.3 167 271 161.5 264.5C158.5 260 156.5 257.5 154.3 255Z',
    open:[189,262,189,247,183,237.8,174,237.8,167,237.8,161.5,243,159.5,248,158,252,154.8,255.4,158,257,160.8,259,161,251,167,243.3,174,243,182,243,184.5,252],
    shut:[189,262.5,187.5,267,184,269.3,178,269,171,268.6,165,263.5,160.5,258.5,158.5,256.2,154.5,254.8,157,258.5,160,261.5,165,268,171,273,178,273.2,184.5,273.5,188.5,269],
    fur:[237,273,'#a94f27','#b95d2f','#d2723b'],ink:'#140a08'},
  {eye:'M243 278C246 264 252 251 260 246.5C268 242 280 242.5 288 248.5C294 253.5 298 262 303.5 266.5C299 271 292 276 286 278.5C272 281 256 280 243 278Z',
    open:[245,277,248,263,258,244.7,271,244.7,283,244.7,292,252,296,261,298,264.5,302.5,267,298,268.5,293,268,290,258,283,250.5,272,250.5,262,250.5,252,262],
    shut:[244.5,275.5,251,276,260,277.3,270,277,280,276.5,288,273,295,268,298.5,265.8,303.5,264.5,300.5,269,296,272,289,277.5,281,281.2,270,281.5,260,281.8,250,280],
    fur:[244,281,'#ad5028','#bb5d2e','#d57639'],ink:'#140a08'}
]
const strokes=[176.67,177.32,178.01,178.62,179.31]
export function fox(c:C,image:HTMLImageElement,t:number){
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
  eyelids(c,eyes,Math.max(...[174.18,175.88,176.68,178.3,179.46].map(v=>1-ease(.025,.106,Math.abs(t-v)))))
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

export const genie:Shot=(c,w,h,t,a)=>{
  const f=lens(w,h,t)
  const s=w/f.width
  c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.save();c.scale(s,s);c.translate(-f.left,-f.top)
  const frame=village.read(a).frame(weather(t))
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
