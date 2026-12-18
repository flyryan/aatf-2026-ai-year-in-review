import {source} from '../overture/plates.ts'
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,type,windowed} from '../overture/paint.ts'
import {mod} from '../stage/math.ts'
import {dolly,shot} from '../march/camera.ts'
import {room,glass} from '../may/winter.ts'
import {typeCommand} from '../may/paws.ts'
import {watch} from '../may/typingFace.ts'
import {headTime,gestureTime,typed,typing,wordCount} from './typing.ts'
import type {JuneArt} from './art.ts'
import {events} from './timing.ts'
import {bevel} from './train.ts'

const dark='#071627',gold='#ffd372',ice='#74f3ea'
const intensity=(t:number)=>events.keys.reduce((p,k)=>p+pulse(t,k+.016,.046),0)
export const traceAt=(x:number,t:number,i:number)=>{
  const s=TAU*(x*.013-t*.978)
  const amp=.59+.31*Math.cos(12.6*t-.29*x)+.27*Math.sin(.52*x+17*t)
  const wave=amp*(7.3*Math.sin(s+i*2.45)+3.7*Math.cos(s*1.93-i)+4*Math.sin(s*2.14+.77*i))
  let peaks=0
  for(const k of events.keys){
    const age=t-k
    if(age<-.14||age>1.24)continue
    const u=age-(243-x)/265
    peaks+=22*pulse(u,.001,.031)-12*pulse(u,-.047,.016)-9*pulse(u,.036,.02)
  }
  return 83+(i?19:-19)+wave+(i?-.85:1)*peaks
}

function readout(c:C,t:number){
  c.save();c.clip(glass)
  c.fillStyle=dark;c.fillRect(260,96,280,254)
  c.transform(1,-.126,.045,1,274,141)
  const tally=ease(119.23,119.81,t),amount=wordCount(t)
  spot(c,115,79,178,143,'#194858','#0f2c41','#061322')
  c.save();c.globalAlpha=1-.83*tally
  for(let x=3;x<246;x+=12){
    paint(c,'M'+x+' -20V208',null,.5,'#7cbce436')
  }
  for(let y=1;y<184;y+=12)paint(c,'M-7 '+y+'H249',null,.52,'#93d4ee3e')
  c.restore()
  c.save();c.globalCompositeOperation='screen'
  for(const i of [0,1]){
    const p=new Path2D(),color=i?gold:ice
    for(let x=-4;x<257;x+=1.15){
      const y=traceAt(x,t,i)
      p.lineTo(x,mix(y,153+7*i+.222*(y-83),tally))
    }
    c.globalAlpha=1-.52*tally
    paint(c,p,null,6.4,color+'17')
    paint(c,p,null,3.9,color+'37')
    paint(c,p,null,1.47,color)
  }
  c.restore()
  if(tally>0){
    c.save();c.globalAlpha=tally
    for(let i=0;i<100;i++){
      const x=36+19.5*(i%10),y=13+11.38*Math.floor(i/10)
      const live=i<amount
      c.fillStyle=live?i%10===0?'#fff0c1':'#8bfff2':'#243e50'
      c.beginPath();c.roundRect(x-6,y-3.57,12,7.14,1.6)
      c.fill()
      if(live){
        const u=pulse(t,events.word(i)+.046,.108)
        spot(c,x,y,13+u*10,9+u*8,'#f5fbbc86','#43f8e900')
      }
    }
    c.restore()
  }
  const input=typed(t)
  c.fillStyle='#040c15cc';c.fillRect(-4,167,260,36)
  paint(c,'M0 167H250',null,.82,'#c6edd97d')
  type(c,input,15,186,18.2,'#fff2c1','600 Jet','left',218)
  if(t<119.31){
    c.save();c.globalAlpha=.67+.33*Math.sin(t*9.3)
    c.fillStyle=gold;c.fillRect(16+10.922*input.length,171,1.88,17)
    c.restore()
  }
  c.fillStyle=tint(c,0,0,251,0,'#00162bb4','#0419340c','#041d3100','#071c3043','#01183287')
  c.fillRect(-6,-32,273,246)
  paint(c,'M14 -1L49 -1L37 41L9 42Z M9 48H33L27 68L6 72Z',tint(c,11,-1,27,72,'#ffffd984','#fff9ea08'))
  c.restore();paint(c,glass,null,1.58,'#10141a')
  const blink=intensity(t)
  spot(c,467.5,351,12+9*blink,13+9*blink,'#7dfad688','#aeec9300')
  oval(c,467.5,351,2.5+blink,2.7+blink,'#acffac')
}

export function signalView(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const width=small?Math.max(798,1098*a):Math.max(1404,873*a)
  const full=shot(w,h,630,252,width,small?.5:1-370/width,small?.648:.566)
  // The same two traces start full screen. Move back until the whole
  // instrument and keyboard are visible before the first keystroke.
  const monitor=shot(w,h,397,207,Math.min(178,84*a),.5,.5)
  const f=dolly(monitor,full,399,194,ease(112.898,114.998,t))
  return {k:w/f.width,left:f.left,top:f.top,bottom:f.top+f.width/a}
}

// The tapered rim is in front of the ears. Light under the rim reflects
// off the forelock. The head, keyboard and instrument are independent.
const rim='M120 384Q123 371 164 362Q171 359 178 340Q182 332 195 332Q230 328 262 331Q272 332 277 343L284 358Q310 363 329 385'
function mount(c:C){
  c.translate(738,199);c.scale(1.476,1.476);c.translate(-225,-410)
}
function rear(c:C,im:HTMLImageElement){
  c.save();mount(c)
  c.drawImage(source(im),0,0,450,450)
  c.restore()
}
function sensor(c:C,t:number,a:JuneArt){
  const activity=intensity(t)
  c.save();mount(c)
  const runner=tint(c,178,0,267,0,'#131d27','#40525b','#182634','#2c3c44','#10171f')
  paint(c,'M199 56V-900H252V56Z',runner,2)
  for(const x of [205,246])paint(c,'M'+x+' 45V-900',null,2,'#c8bb926a')
  for(const y of [-31,-174]){
    paint(c,'M188 '+y+'h76v16h-76Z',tint(c,188,y,260,y,...bevel),2)
  }
  const trace=windowed(t,113.49,114.38,122.2,123.8)
  c.save();c.clip(new Path2D(rim+'L370 446H450V0H0V444L108 431Z'))
  c.drawImage(source(a.sensor),0,0,450,450)
  c.restore()
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha=.32+.56*trace+.12*activity
  const under=rim
  paint(c,under,null,8.1,'#0b8ec35e')
  paint(c,under,null,2.15,'#40ecc5dc')
  spot(c,225,344,143,75,'#51e6d831','#3cd9d900')
  c.restore()
  c.save()
  const band='M119 307Q215 266 336 302L337 318Q218 281 119 323Z'
  paint(c,band,'#13232e',1.54,'#373028')
  c.clip(new Path2D(band))
  for(let i=0;i<34;i++){
    const x=227+(i-16.5)*6.26,y=288.38+.00153*(x-234)**2
    const u=mod(i+t*11.5,34),v=mod(i-t*6.3,34)
    const level=.35+trace*(.61*pulse(u,18,5.6)+.41*pulse(v,18,5))
    c.globalAlpha=Math.min(1,.14+level+.22*activity)
    c.fillStyle=i%4===0?gold:ice
    c.fillRect(x-2.17,y,4.34,10.12)
  }
  c.restore();c.restore()
}

function signalsAcross(c:C,t:number){
  const run=windowed(t,114.41,115.21,119.45,120.9)
  if(run===0)return
  c.save()
  c.globalCompositeOperation='screen'
  for(const i of [0,1]){
    const color=i?gold:ice
    const wave=(u:number):Point=>{
      const turn=t-114.8
      const theta=TAU*(2.41*u-turn*1.08)+i*Math.PI
      const z=Math.sin(Math.PI*u)
      const x=577-73*u-42*z
      const y=mix(45,113+traceAt(225,t,i),u)+6*z+z*(11*Math.sin(theta)+4*Math.sin(2.81*theta))
      return [x,y]
    }
    const p=new Path2D()
    for(let k=0;k<=135;k++)p.lineTo(...wave(k/135))
    c.globalAlpha=.73*run
    paint(c,p,null,8.4,color+'29');paint(c,p,null,1.7,color)
    for(const [j,at] of events.keys.entries()){
      if(j%2!==i)continue
      const f=(t-at)/.286
      if(f<0||f>=1)continue
      const [x,y]=wave(f)
      c.globalAlpha=run*windowed(f,0,.07,.84,1)
      spot(c,x,y,27,27,color+'ca',color+'00')
      oval(c,x,y,3,3,'#fff6df')
    }
  }
  c.restore()
}

export function signals(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<119.5?117.16:122.42
  const f=signalView(w,h,t)
  c.save()
  room(c,w,h,a['typing-room'],0,f)
  readout(c,t)
  typeCommand(c,gestureTime(t),a['empty-keys'],a['typing-room'],typing)
  watch(c,headTime(t),a['typing-room'],a['empty-keys'],ease(119.03,121.76,t),layer=>rear(layer,a.sensor))
  sensor(c,t,a)
  signalsAcross(c,t)
  const bloom=pulse(t,122.011,.278)
  if(bloom>.003){
    c.globalCompositeOperation='screen';c.globalAlpha=bloom*.47
    spot(c,434,210,248,181,'#fff99a66','#6de9ff19','#3bb5e500')
    c.drawImage(a.specimen.flare,251,163,98,98)
  }
  c.restore()
}
