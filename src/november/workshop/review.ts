import type {Shot} from '../art.ts'
import {type C,TAU,ease,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {cubic} from '../../august/stage.ts'
import {dolly} from '../../march/camera.ts'
import {fract,rand} from '../../stage/math.ts'
import {travel} from '../../september/camera.ts'
import {camera,room,label,gold,jade,alpha,edge,flare,ink,dust,phosphor,brass,ring} from './stage.ts'
import {centers,prototypesView,speakerRadius} from './prototypes.ts'
import {pending,hits} from './timing.ts'

export const center=[365,309] as const
export const dial=[580,214] as const,dialRadius=13.5
export function reviewView(w:number,h:number,t:number){
  const path=travel(t,[[7.59,0],[8.45,.64],[9.15,1],[10.54,.76],[12.2,.31],[13.06,.34]])
  const k=phosphor.start**(1-ease(7.59,8.53,t))
  const f=camera(w,h,center[0]+path*43,center[1]+path*24,
    (phosphor.width+128*path)*k,(phosphor.height+104*path)*k)
  if(t<=13.17)return f
  // Land the monitor knob directly under the receiver. Its centre is
  // off-axis so the three names can already fit on the first full frame.
  const target=prototypesView(w,h,14),scale=dialRadius/speakerRadius
  const left=dial[0]+(target.left-centers[0][0])*scale
  const top=dial[1]+(target.top-centers[0][1])*scale
  return dolly(f,{w,h,left,top,width:target.width*scale},...dial,ease(13.17,13.92,t))
}

function snow(c:C,t:number){
  c.save()
  c.clip(new Path2D('M411 0H541V130L411 133ZM584 0H801V258L741 270V307H670V152L584 137Z'))
  for(let i=1;i<=114;i++){
    const y=fract(rand(i*31)+t*(.119+.147*rand(i)))*310
    const x=420+382*rand(i*79)+.134*y+7*Math.sin(t*.92+i)
    const r=.33+rand(i*62)*1.2
    oval(c,x,y,r,r*1.44,'#c5effd95',-.37)
  }
  c.restore()
}

// Physical delivery of unfinished proposals. The counter can never cross
// 948 and the inbox stays open, including when seeking straight to the end.
export function falling(t:number,i:number){
  const start=hits.queue[0]-.19+i*.21
  const u=ease(start,start+.347,t)
  const [x,y]=cubic([104,-105],[54,-86],[55,-56],[67,30-i*2.15],u)
  return {u,x,y,show:t>=start}
}
function tray(c:C,t:number){
  paint(c,'M28 20L40 -2H95L107 20V40H28Z','#194c48',2.2,jade)
  for(let i=0;i<13;i++){
    const {x,y,show,u}=falling(t,i)
    if(!show)continue
    c.save();c.translate(x,y)
    c.rotate(-.325*(1-u)+.23*Math.sin(5.5*u)*(1-u))
    c.scale(1,1-.95*ease(.67,.979,u))
    paint(c,'M-26 -21H15L26 -10V21H-26Z','#abdccd',1.7,ink)
    paint(c,'M15 -20V-10H25','#588b78',1.4,ink)
    for(let j=0;j<3;j++)edge(c,[-18,-9+j*8],[10+9*(j%2),-9+j*8],2.1,'#174637')
    c.restore()
  }
  paint(c,'M27 20H54L58 28H77L81 20H108V42H27Z','#113a39',2.56,jade)
}

function screen(c:C,t:number){
  c.save()
  c.clip(new Path2D('M219 200Q223 184 354 183Q483 184 503 196C521 209 518 389 502 412Q492 427 360 432Q227 436 220 423Q199 312 219 200Z'))
  c.translate(...center)
  // Wait for the full type area to clear the bezel on both layouts.
  const power=windowed(t,8.262,8.445,13.045,13.307)
  c.fillStyle=tint(c,0,-122,0,123,'#091c22','#113530','#0a2025')
  c.fillRect(-184,-139,362,271)
  spot(c,-8,-15,163,146,'#569f7c3a','#0d293500')
  alpha(c,1-ease(7.45,8.45,t)+windowed(t,13.05,13.24,13.37,13.55),()=>{
    const x=146*ease(7.59,8.21,t)*(1-ease(13.24,13.53,t))
    edge(c,[-x,0],[x,0],1.82,jade)
    flare(c,x,0,phosphor.screen,'#ffe89b')
  })
  alpha(c,power,()=>{
    c.transform(1,-.014,0,1,0,1)
    const number=pending(t).toString()
    label(c,'Proposed fixes',-1,-78,22,jade,'700 Jet',245)
    edge(c,[-119,-55],[119,-55],1.4,'#6cf0bc90')
    const click=pulse(t,hits.queue[1],.103)
    spot(c,-56,-6,88,63,'#56fdba2e','#59e0a300')
    label(c,number,-54,3,65+click*4,'#ceffe4','700 Jet',128)
    c.save()
    c.clip(new Path2D('M26 -53H125V56H26Z'))
    tray(c,t)
    c.restore()
    edge(c,[-119,59],[119,59],1.4,'#6cf0bc90')
    label(c,'Awaiting human review',0,82,21.5,gold,'700 Gotham',244)
  })
  for(let j=-123;j<124;j+=2.6){
    c.fillStyle='#07171719';c.fillRect(-162,j,326,.58)
  }
  const scan=-144+291*fract(t*.316)
  spot(c,0,scan,215,24,'#c6f4ce15','#a3f4ca00')
  spot(c,103,-86,87,95,'#f7db9631','#fff5c200')
  c.restore()
}

function knob(c:C,t:number){
  c.save();c.translate(...dial)
  const gold=brass(c,-14,-7,13,9)
  oval(c,-2.4,1,15,15,'#2b2226',0,.83,ink)
  oval(c,0,0,dialRadius,dialRadius,gold,0,.56,ink)
  ring(c,0,0,12.1,.4,ink)
  oval(c,0,0,10.6,10.6,tint(c,-7,-9,10,8,'#f8a756','#ffefb2','#cf8046'),0,.4,ink)
  c.rotate(-.3+1.94*ease(13.35,13.93,t))
  for(let i=0;i<32;i++){
    const a=TAU*i/32
    edge(c,[11.3*Math.cos(a),11.3*Math.sin(a)],[13.2*Math.cos(a),13.2*Math.sin(a)],.33,'#58372e')
  }
  edge(c,[0,-10],[0,-3],1.85,'#5e3327')
  edge(c,[.77,-9.85],[.77,-3.24],.49,'#fffbe1')
  c.restore()
  flare(c,...dial,63*dialRadius/speakerRadius,'#fff4a3',pulse(t,14,.107))
}

export const review:Shot=(c,w,h,t,a)=>{
  const f=reviewView(w,h,t)
  room(c,f,a['relay-bench'])
  snow(c,t)
  screen(c,t)
  alpha(c,ease(7.62,8.5,t),()=>{
    for(const [i,[x,y]] of [[615,194],[560,253],[597,253],[592,387]].entries()){
      const p=windowed(t,7.91,8.28,10.92,11.12)
      flare(c,x,y,11,'#ff8a43',i===3?.21+.39*ease(10.65,11.16,t):p*(.47+.38*Math.sin(12.46*t+i*2.9)))
    }
  })
  dust(c,t,534,351,503,412,33)
  knob(c,t)
  c.restore()
}
