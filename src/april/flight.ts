import {type C,ease,spot,pulse} from '../overture/paint.ts'
import {type View,flightTime,flightView,formation} from './formation.ts'
import {scouts,flyPast} from './flypast.ts'
import {glider,wake} from './flightPaper.ts'

// One unbroken view of the skyline. Keep the sun and the tower together
// on phones while the camera follows the lead plane's climb and dive.
function skyline(c:C,v:View,t:number,sky:HTMLImageElement){
  const {w,h,mobile}=v
  const lift=ease(.24,4.31,t),dive=ease(4.31,7.56,t)
  const speed=ease(6.69,7.58,t)
  const push=1.041+.052*lift+.084*dive+.054*speed
  const k=Math.max(w/1000,h/562.5)*push
  const ox=(w-1000*k)*(mobile?.813+.034*lift-.067*dive:.604+.199*lift-.19*dive)
  const oy=(h-562.5*k)*(.588-.348*lift+.432*dive)
  c.save()
  c.translate(w*.5,h*.5)
  c.rotate(.009-.023*lift+.027*dive-.018*speed)
  c.translate(ox-w*.5,oy-h*.5);c.scale(k,k)
  c.drawImage(sky,0,0,1000,562.5)
  const flare=.19+.63*pulse(t,3.21,.693)+.23*pulse(t,7.48,.146)
  c.globalAlpha*=flare
  spot(c,836,194,183,161,'#fffde197','#ffe28259','#ffc44700')
  spot(c,836,194,45,44,'#fffddeec','#ffffcead','#fff8b800')
  const centre=c.getTransform()
  c.restore()
  return centre
}

export function drawFlight(c:C,w:number,h:number,t:number,low:boolean,sky:HTMLImageElement){
  const v=flightView(w,h)
  const age=flightTime(t,low)
  const planes=formation(v,t,low)
  const close=low?[]:scouts.filter(s=>t>=9+s.start).map(s=>s.id)
  const sun=skyline(c,v,age,sky)
  // The large foreground scout is closer than the crossing flights.
  planes.sort((a,b)=>Number(a.id===0)-Number(b.id===0)||b.z-a.z)
  c.save()
  for(const p of planes){
    if((p.id===0&&age>7.755)||close.includes(p.id))continue
    const craft=p.id===0
    if(craft||(!p.group&&p.span>v.scale*.039&&p.id%2===0)){
      const cloud=(1-ease(.29,.68,p.x/w))*ease(.36,.69,p.y/h)
      if(cloud>0){
        c.save();c.globalAlpha*=cloud*(craft?.31:.163)
        spot(c,p.x-p.span*.205,p.y+p.span*.413,p.span*.56,p.span*.171,'#472338','#381c2a00')
        c.restore()
      }
    }
    wake(c,v,p,age)
  }
  for(const p of planes)if(p.x<w*2.75&&!close.includes(p.id))glider(c,v,p)
  // Sunlit paper briefly transmits warm light at the top of the climb.
  if(age>1.5&&age<4.85){
    c.setTransform(sun)
    c.globalAlpha*=pulse(age,3.16,.504)
    spot(c,836,194,146,126,'#fff5b196','#ffbe5e33','#ffbd2900')
    spot(c,836,194,153,6,'#fff9d652','#fff3af28','#ffea9700')
  }
  c.restore()
}

export function passLens(c:C,w:number,h:number,t:number){
  const v=flightView(w,h)
  const close=scouts.flatMap(s=>t>=s.start&&t<s.peak+.41?[flyPast(s,t,v)]:[])
  close.sort((a,b)=>a.plane.span-b.plane.span)
  for(const {view,plane} of close)glider(c,view,plane)
}
