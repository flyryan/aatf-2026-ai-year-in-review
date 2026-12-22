import {source} from '../overture/plates.ts'
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,type,windowed} from '../overture/paint.ts'
import {mod} from '../stage/math.ts'
import {dolly,shot} from '../march/camera.ts'
import {room,glass,postcard} from '../may/winter.ts'
import {watch} from '../may/typingFace.ts'
import {decoded,recording,windmillTime,sentenceLayout} from './recording.ts'
import type {JuneArt} from './art.ts'
import {events} from './timing.ts'
import {bevel} from './train.ts'

const dark='#071627',gold='#ffd372',ice='#74f3ea'
const strength=(t:number,sending=false)=>recording.reduce((v,p)=>v+pulse(t,sending?p.start:p.at,.122),0)
export const traceAt=(x:number,t:number,i:number)=>{
  const s=TAU*(x*.013-t*.978)
  const amp=.59+.31*Math.cos(12.6*t-.29*x)+.27*Math.sin(.52*x+17*t)
  const wave=amp*(7.3*Math.sin(s+i*2.45)+3.7*Math.cos(s*1.93-i)+4*Math.sin(s*2.14+.77*i))
  let peaks=0
  for(const {at} of recording){
    const age=t-at
    if(age<-.14||age>1.24)continue
    const u=age-(236-x)/402
    peaks+=22*pulse(u,.001,.031)-12*pulse(u,-.047,.016)-9*pulse(u,.036,.02)
  }
  return 83+(i?19:-19)+wave+(i?-.85:1)*peaks
}

function readout(c:C,t:number,a:JuneArt){
  const hit=strength(t),input=decoded(t)
  const close=ease(114.61,115.54,t),picture=ease(119.48,119.97,t)
  const {em,x,y,x2,y2}=sentenceLayout(t)
  c.save();c.clip(glass)
  c.fillStyle=dark;c.fillRect(260,96,280,254)
  c.transform(1,-.126,.045,1,274,141)
  spot(c,115,79,178,143,'#194858','#0f2c41','#061322')
  c.save();c.globalAlpha=(1-.63*close)*(1-picture)
  for(let x=3;x<246;x+=12)paint(c,'M'+x+' -20V208',null,.5,'#7cbce436')
  for(let y=1;y<184;y+=12)paint(c,'M-7 '+y+'H249',null,.52,'#93d4ee3e')
  c.restore()
  // Preserve the chip handoff exactly. Once the camera settles the
  // incoming pulses run right to left, above the reconstructed sentence.
  c.save();c.globalCompositeOperation='screen'
  for(const i of [0,1]){
    const p=new Path2D(),color=i?gold:ice
    for(let x=-4;x<257;x+=1.15){
      const y=traceAt(x,t,i)
      p.lineTo(x,mix(y,39+15*i+.64*(y-83),close))
    }
    c.globalAlpha=1-picture
    paint(c,p,null,6.4,color+'17')
    paint(c,p,null,3.9,color+'37')
    paint(c,p,null,1.47,color)
  }
  c.restore()
  if(picture>0){
    c.save();c.globalAlpha=picture
    c.drawImage(postcard(a).frame(windmillTime(t)),-5,-5,253,172)
    const baseline=y-em
    c.fillStyle=tint(c,0,baseline-17,0,baseline,'#05121d00','#05121de3')
    c.fillRect(-5,baseline-17,265,242-baseline)
    paint(c,'M0 166H250',null,.83,'#b6cfc5')
    c.restore()
  }
  c.fillStyle=tint(c,0,0,251,0,'#00162ba4','#0419340c','#041d3100','#071c3043','#01183287')
  c.fillRect(-6,-32,273,246)
  paint(c,'M14 -1L49 -1L37 41L9 42Z M9 48H33L27 68L6 72Z',tint(c,11,-1,27,72,'#ffffd969','#fff9ea08'))
  // Keep the words anchored as each arrives. The two lines join in
  // the caption strip only once the entire sentence has been decoded.
  if(input){
    const first=input.split(' ').slice(0,2).join(' '),second=input.slice(8)
    type(c,first,x,y,em,'#fff6dd','600 Jet','left')
    if(second)type(c,second,x2,y2,em,'#fff6dd','600 Jet','left')
    if(hit>.002)spot(c,205,51,57,50,'rgba(117,250,234,'+.22*hit+')','#7ef3ff00')
  }
  c.restore();paint(c,glass,null,1.58,'#10141a')
  spot(c,467.5,351,12+9*hit,13+9*hit,'#7dfad688','#aeec9300')
  oval(c,467.5,351,2.5+hit,2.7+hit,'#acffac')
}

export function signalView(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const width=small?Math.max(790,1112*a):Math.max(1404,902*a)
  const full=shot(w,h,Math.min(1000,594+width/2),307,width,1,small?.637:.506)
  // Begin on the very same signal as the chip's departing traces.
  // Leave room below the desk for both resting paws.
  const monitor=shot(w,h,397,207,Math.min(178,84*a),.5,.5)
  const f=dolly(monitor,full,399,194,ease(112.898,114.998,t))
  return {k:w/f.width,left:f.left,top:f.top,bottom:f.top+f.width/a}
}

// The tapered rim is in front of the ears. Light under the rim reflects
// off the forelock. The scanner stays fixed through the blink.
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
  const activity=strength(t,true)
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

// Cubic guide from the receiving coil above Skunky's brow to the
// upper-right edge of the monitor. The wave oscillates perpendicular
// to this arc. Its ends stay pinned, even on an arbitrary seek.
function signalPoint(u:number,t:number,lane:number):Point{
  const v=1-u
  const x=590*v**3+3*530*v*v*u+3*431*v*u*u+507*u**3
  const y=44*v**3-3*22*v*v*u+3*58*v*u*u+164*u**3
  const theta=TAU*(2.55*u-(t-114.88)/events.travel)+lane*Math.PI
  const amp=Math.sin(Math.PI*u)*(10*Math.sin(theta)+3*Math.cos(2.78*theta)+4*(lane?1:-1))
  return [x+amp*Math.sin(u*Math.PI*.75),y+amp*Math.cos(u*Math.PI*.75)]
}

function signalsAcross(c:C,t:number){
  const run=windowed(t,114.36,114.87,118.82,119.55)
  if(run===0)return
  c.save();c.globalCompositeOperation='screen'
  for(const i of [0,1]){
    const color=i?gold:ice
    const line=new Path2D()
    for(let k=0;k<=112;k++)line.lineTo(...signalPoint(k/112,t,i))
    c.globalAlpha=.65*run
    paint(c,line,null,8.4,color+'29');paint(c,line,null,1.66,color)
  }
  for(const [i,{start}] of recording.entries()){
    const u=(t-start)/events.travel
    if(u<0||u>1.22)continue
    const color=i%2?gold:ice
    const [x,y]=signalPoint(Math.min(1,u),t,i%2)
    c.globalAlpha=run*windowed(u,0,.058,.995,1.22)
    spot(c,x,y,35,35,color+'df',color+'00')
    for(let j=11;j>=0;j--){
      const v=Math.max(0,Math.min(1,u-j*.012))
      const [px,py]=signalPoint(v,t,i%2)
      const radius=4.34-.335*j
      oval(c,px,py,radius,radius,j<3?'#fff9e5':color)
    }
  }
  c.restore()
}

export function signals(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=t<events.snow?119.08:122.42
  const f=signalView(w,h,t)
  c.save()
  room(c,w,h,a.listening,0,f)
  readout(c,t,a)
  // Restrict the face underlay to the silhouette above the scarf.
  // The original May room includes a keyboard just below his chin.
  c.save()
  c.clip(new Path2D('M538 15H919V389H697L637 339V321L538 278Z'))
  // His face runs on the May clock. He blinks at the first flakes, then leans
  // in and nods along with the windmill.
  const face=(t:number)=>5.68+(t-113)*.62
  const perk=low?0:windowed(t,events.snow+.2,events.snow+.95,123.3,124.4)*(.72+.28*Math.sin(3.1*(t-events.snow)))
  watch(c,face(t),a.listening,a['empty-keys'],ease(events.snow,121.76,t),layer=>rear(layer,a.sensor),0,
    perk,[face(events.snow+.12),face(events.snow+2.5)])
  c.restore()
  sensor(c,t,a)
  signalsAcross(c,t)
  const bloom=pulse(t,122.011,.278)
  if(bloom>.003){
    c.globalCompositeOperation='screen';c.globalAlpha=bloom*.32
    spot(c,434,210,248,181,'#fff99a66','#6de9ff19','#3bb5e500')
    c.drawImage(a.specimen.flare,251,163,98,98)
  }
  c.restore()
}
