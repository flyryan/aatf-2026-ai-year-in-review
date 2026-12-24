import {type C,ease,mix,tint,paint,spot,pulse} from '../overture/paint.ts'
import {alpha,star,flecks} from '../september/stage.ts'
import {desk,delay,departure,leaf} from './leaf.ts'
import {caseShadow,change,drawCase,drawLid,drawPaper,gilding,lid,papers} from './folder.ts'
import {lift} from './postcard.ts'
import {enter} from './studio.ts'
import {archive,binding,hall} from './archive.ts'
import {leave,axis,target,thickness,height as bookHeight,top} from './bindings.ts'
import {silk,center,rise} from './ribbons.ts'
import {marked} from './cases.ts'
import {atDesk} from './reader.ts'
import type {Shot} from './art.ts'

function front(c:C){
  paint(c,'M0 -2H180V236H0Z','#902e20',3,'#39150c')
  c.save();c.translate(0,-8)
  const book=tint(c,-12,14,174,228,'#642216','#a0361b','#6a1f14','#501825')
  paint(c,'M0 0H180V230H0Z',book,2.41,'#311518')
  gilding(c,(x,y)=>[x,y],1)
  c.restore()
}

// Start on the actual red volume three tiers above ETH. The camera passes
// its gold rosette as it turns from spine to cover. The next set is
// already behind it when all four corners clear the viewport.
export {change}
export function folioPose(w:number,h:number,t:number){
  const flight=ease(leave,change,t),f=desk(w,h,t)
  const [sx,sy]=binding(w,h,t),bookScale=w/hall(w,h,t).width
  const big=Math.max(w/158,h/204)*1.18
  const ratio=mix(.0015,1,ease(182.74,183.2,t)),fit=bookHeight/230
  const x=mix(sx+(thickness/2+90*ratio*fit)*bookScale,w/2,flight)
  const y=mix(sy+(top-target+112*fit)*bookScale,h/2,flight)
  return {f,x,y,unit:mix(fit*bookScale,big,flight**3),big,ratio,flight}
}
export const eth:Shot=(c,w,h,t,a,low)=>{
  if(t<change)archive(c,w,h,t,a,low)
  if(t<leave)return
  const {f,x,y,unit,big,ratio,flight}=folioPose(w,h,t)
  if(t<change){
    // Off the shelf it still shows its spine, with the thread that led to it.
    c.save()
    c.translate(x,y);c.scale(unit,unit);c.translate(-90*ratio,-112)
    if(flight<.94){
      const spine=-thickness*230/bookHeight*(1-flight)
      c.drawImage(marked(a.shelf),spine,0,-spine,230)
      c.save()
      c.translate(spine*.5,0);c.scale((1-flight)*230/bookHeight,230/bookHeight)
      silk(c,center,t,(x,y)=>[x-axis,y-top+rise],1)
      c.restore()
    }
    c.scale(ratio,1)
    front(c)
    c.restore()
    return
  }
  enter(c,f,a.desk)
  atDesk(c,a,14.81+t-184.8,true)
  flecks(c,t,508,467,626,604,60)
  c.restore()
  const flying=t-delay-departure,open=lid(t)>1.35
  const glow=mix(.4*ease(183.98,184.2,t),1,ease(papers[2].from,papers[2].from+.3,t))*(1-ease(185.31,185.9,t))
  const shine=()=>{
    if(glow<=0)return
    const p=leaf(w,h,t-delay).at(.5,.42),r=w/f.width*(.8+.21*pulse(t,184.27,.27))
    alpha(c,glow,()=>{
      c.globalCompositeOperation='screen'
      spot(c,p.x,p.y,185*r,96*r,'#ffdc8dcf','#ffba5000')
      star(c,p.x,p.y,22*r)
    })
  }
  caseShadow(c,f,big,t)
  if(open)drawLid(c,f,big,t,glow)
  drawCase(c,f,big,t)
  // The golden page is the last one, under the three papers.
  if(flying<0&&lid(t)>0)lift(c,w,h,t-delay)
  if(lid(t)>0)for(let i=papers.length-1;i>=0;i--)if(t<papers[i].from)drawPaper(c,f,big,i,t)
  if(!open)drawLid(c,f,big,t,glow)
  // Papers in the air pass in front of the light. Later it goes up with the page.
  if(flying<0)shine()
  for(let i=0;i<papers.length;i++)if(t>=papers[i].from)drawPaper(c,f,big,i,t)
  if(flying>=0){lift(c,w,h,t-delay);shine()}
}
