import {type C,type Point,paint,oval,mix,ease,spot,tint,TAU,type,pulse,windowed} from '../overture/paint.ts'
import {rand,mod} from '../stage/math.ts'
import {source} from '../overture/plates.ts'
import {cues,feet,clockText,raceTimes} from './timing.ts'
import {drawRunner} from './runner.ts'
import {stepLength,stride} from './stride.ts'
import {type Shot,alpha,amber,box,cream,dark,edge,filament,flare,portrait,view,zoom} from './stage.ts'

const goal=feet(cues.finish)
function tracking(w:number,h:number,t:number,low=false){
  const narrow=portrait(w,h)
  const k=narrow?Math.min(w/480,h/638):Math.min(w/712,h/425)
  const floor=h*(narrow?.827:.866)
  const travel=ease(63.05,69.43,t)
  const x=w*((narrow?.408:.546)+travel*(narrow?.156:.147))
  return {x,k,floor}
}

function crowd(c:C,w:number,h:number,t:number,k:number,floor:number,im:HTMLImageElement){
  const u=ease(61.1,73.77,t)
  const field=source(im)
  const iw=Math.max(w*1.51,h*2.52)
  const r=iw/1000,ih=iw*field.height/field.width
  const horizon=floor-68*k
  const x=-(iw-w)*(.22+.6*u),y=horizon-ih*.802
  c.fillStyle=dark;c.fillRect(0,0,w,h)
  c.drawImage(field,x,y,iw,ih)
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<65;i++){
    const mark=rand(i+27)*6+63.53
    if(Math.abs(t-mark)>.27)continue
    const px=rand(i+622)*iw+x,py=y+ih*(.481+.231*rand(i*99+129))
    flare(c,px,py,9*r,'#ffffe9',pulse(t,mark,.066)*.7)
  }
  spot(c,x+.763*iw,y+.303*ih,.133*iw,.11*iw,'#fff2c385','#ffaf6a40','#ffc85a00')
  c.restore()
  const base=horizon-2
  c.fillStyle=tint(c,0,base,0,h,'#a75742','#b25940','#9b4333','#742f2c')
  c.fillRect(0,base,w,h-base)
  // The finish stripe and the marks on the ground have the same world
  // velocity as the supporting toe. The crowd has its own parallax.
  const {x:anchor}=tracking(w,h,t)
  c.save();c.translate(anchor,floor);c.scale(k,k)
  const step=feet(t),drag=stepLength*step
  const far=(h-floor)/k+2
  const dist=w/k+400
  for(const lane of [-67,-53,-34,-9,27,77,149,267,441]){
    edge(c,[-dist,lane],[dist,lane],lane<-50?1.22:2.5,'#f7e8c6d4')
    edge(c,[-dist,lane+1.9],[dist,lane+1.9],1.06,'#582e2357')
  }
  for(let i=0;i<140;i++){
    const y=mix(-64,far,rand(i+221))
    const px=mod(3258*rand(i)-drag*(1+y*.0014),3258)-1629
    const d=4+rand(i*3)*57
    edge(c,[px,y],[px+d,y],rand(i*16)*1.53,(i&1)?'#ffd7ab24':'#48212d27')
  }
  const targetX=(goal-step)*stepLength+49
  if(Math.abs(targetX)<dist){
    c.save();c.translate(targetX,0)
    c.transform(1,0,-.27+.00074*targetX,1,0,0)
    c.fillStyle='#fff0cc'
    c.fillRect(-5.9,-67,11.8,far+67)
    c.fillStyle='#712e2a'
    for(let i=-10;i<far/6;i++)c.fillRect((i%2===0?-5.6:.35),i*6,5.8,6)
    c.restore()
  }
  c.restore()
}
export function visor(w:number,h:number,t:number):Point{
  const {x,k,floor}=tracking(w,h,t)
  return [x+k*54,floor-k*(stride(t,0).high+118)]
}
export const race:Shot=(c,w,h,t,a,low)=>{
  const {x,k,floor}=tracking(w,h,t,low)
  c.save()
  crowd(c,w,h,t,k,floor,a.track)
  c.save();c.translate(x,floor);c.scale(k,k)
  if(!low){
    for(let i=0;i<16;i++){
      const y=-82-180*rand(i*371+3)
      const u=mod(t*3.54+rand(i+1),1)
      const tx=-u*327-34
      c.save();c.globalAlpha*=.25*Math.sin(Math.PI*u)
      edge(c,[tx,y],[tx+31,y-1.68],1.34,'#ffebce')
      c.restore()
    }
  }
  drawRunner(c,t)
  const v=feet(t)-Math.floor(feet(t))
  if(v<.62&&!low)for(let i=1;i<=13;i++){
    const d=1.15+rand(i)*.89
    const px=58-v*stepLength-rand(i+66)*51*v
    alpha(c,.59*(1-ease(.13,.58,v)),()=>oval(c,px,-45*v*(1.35-v)*rand(i+132),d+.62,d*.51,'#f4bb79'))
  }
  c.restore()
  // A single sharp reflection as the leading shoulder breaks the plane.
  if(!low)flare(c,x+45*k,floor-242*k,61*k,'#ffdf8a',.83*pulse(t,cues.finish,.084))
  c.restore()
}

export function record(c:C,w:number,h:number,t:number,low:boolean){
  const appear=low?Number(t>=64&&t<70):windowed(t,64.81,65.21,69.53,69.93)
  const narrow=portrait(w,h),x=w*.058
  const s=narrow?Math.min(.0565*w,.032*h):Math.min(.0288*w,.052*h)
  alpha(c,appear,()=>{
    const y=h*(narrow?.057:.1)+s*6.41
    type(c,'2025 winner',x,y,s*.661,cream,'700 Gotham','left',.236*w)
    type(c,clockText(raceTimes.old),x+s*4.74,y,s*.764,cream,'600 Jet','left',.275*w)
  })
}
