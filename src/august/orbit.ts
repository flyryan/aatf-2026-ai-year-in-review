import {type C,type Point,oval,mix,ease,spot,type,pulse,windowed,TAU,tint} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {Glider,drawGlider} from '../january/glider.ts'
import {rand} from '../stage/math.ts'
import {carriageWindow} from '../july/passenger.ts'
import {cues} from './timing.ts'
import {type Shot,alpha,amber,at,box,cream,cubic,filament,flare,lens,plate,portrait,view,zoom} from './stage.ts'

function camera(w:number,h:number,t:number){
  const rise=ease(5.04,7.7,t),dive=ease(10.92,12.88,t)
  const f=view(w,h,625,274,962,555,.615,.493,.589)
  return zoom(f,630,266,1+.41*(1-rise)+.043*ease(7.8,11.13,t)+1.9*dive,0,(rise-1)*h*.25)
}
export const eye=(w:number,h:number,t:number)=>at(camera(w,h,t),630,266)
let plane:Glider|undefined
export function prepareOrbit(){
  plane??=new Glider(0,[
    [.69,1030,205,934],[1.33,827,121,635],[1.94,706,117,639],
    [2.57,580,148,1050],[3.2,450,119,1110],[3.88,268,58,915],[4.46,-67,13,712]
  ],62)
}

// All the wind traces follow the same tilted elliptical cloud deck.
// Inner parcels sweep around the eye more quickly than the outer bands.
const passedDays=(t:number)=>t>=cues.days[2]?2:t>=cues.days[1]?1:0
function storm(c:C,t:number,cloud:HTMLImageElement,low:boolean){
  c.save();c.translate(630,266);c.rotate(-.204);c.scale(1,.467)
  spot(c,2,37,286,246,'#081e39ac','#0a2a4863','#10263500')
  c.save();c.rotate(.46-.123*t)
  c.drawImage(source(cloud),-280,-280,560,560)
  c.restore()
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<=136;i++){
    const r=28+rand(i*711)*197
    const a=rand(i)*TAU-t*(.19+63/r)
    const width=.08+.32*rand(i*94)
    c.lineWidth=.7+rand(i*109)*1.16
    c.globalAlpha=.09+.19*rand(i*142)
    c.strokeStyle=i%3?'#fcfaf4':'#ffebc4'
    c.beginPath()
    for(let j=0;j<=9;j++){
      const v=a+j/9*width,d=r+width*j*2.4
      c.lineTo(d*Math.cos(v),d*Math.sin(v))
    }
    c.stroke()
  }
  c.restore();c.restore()
  const mark=(u:number)=>cubic([444,402],[506,340],[529,297],[630,266],u)
  const p=low?1:Math.min(1,Math.max(0,(t-(cues.days[0]-1.14))/3.42))
  if(!p)return
  c.save();c.lineCap='round'
  c.beginPath()
  for(let i=0;i<=47;i++)c.lineTo(...mark(p*i/47))
  c.lineWidth=5;c.strokeStyle='#0a283cb5';c.stroke()
  c.lineWidth=2.65;c.strokeStyle=amber;c.stroke()
  for(let i=0;i<3;i++){
    const k=cues.days[i]
    if(!low&&t<k-.014)continue
    const [x,y]=mark((i+1)/3)
    oval(c,x,y,6,6,amber,0,2,'#122636')
    if(!low)flare(c,x,y,49,amber,pulse(t,k+.04,.177))
  }
  const [tx,ty]=mark(p)
  flare(c,tx,ty,26,cream,.93)
  alpha(c,low?1:windowed(t,7.47,7.88,10.99,11.68),()=>{
    const v=low?3:1+passedDays(t)
    const text='Day '+v
    const x=tx-34,y=ty-57
    box(c,x-43,y,86,35,6,'#061727eb',1.2,'#ffdb9eea')
    type(c,text,x,y+24,18.8,cream,'700 Gotham','center')
  })
  c.restore()
}

export const orbit:Shot=(c,w,h,t,a,low)=>{
  const f=camera(w,h,t)
  c.save();lens(c,f);plate(c,f,a.earth)
  const sun=.47+.22*Math.cos(t*.88)
  alpha(c,sun,()=>{
    c.globalCompositeOperation='screen'
    spot(c,470,182,139,101,'#fff5ceab','#ffae633c','#ffce5b00')
    spot(c,470,182,204,4,'#fff9e336','#e68f1e00')
  })
  storm(c,t,a.cyclone,low)
  if(!low){
    prepareOrbit()
    const p=plane!.pose(t-5.25)
    if(p)drawGlider(c,p)
  }
  c.restore()
}

// Rising through the clouds masks the change of altitude while the
// passenger and the window remain continuous on the near plane.
export function mist(c:C,w:number,h:number,t:number){
  if(t<.04||t>1.79)return
  c.save()
  const amount=windowed(t,.02,.77,1.02,1.79)
  c.globalAlpha*=amount
  for(let i=0;i<12;i++){
    const x=(i%6+.25)*w/5.45
    const y=h*((i<6?-.45:.015)+.89*t+rand(i*21)*.26)
    spot(c,x,y,.24*w,.39*h,'#ffeed9c1','#f6e7d582','#ccdfee00')
  }
  c.restore()
}
export function rider(c:C,w:number,h:number,t:number,a:HTMLImageElement,low:boolean){
  const f=1-ease(10.56,11.96,t)
  if(!f)return
  c.save()
  const s=portrait(w,h)?1-.26*ease(.02,2.52,t):1
  c.translate(w*(1-s),h*(1-s));c.scale(s,s)
  carriageWindow(c,w,h,80+t,low,a,f,s)
  c.restore()
}
