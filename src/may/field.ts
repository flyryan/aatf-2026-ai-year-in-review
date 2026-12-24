import {type C,type Point,ease,pulse,spot,oval,TAU,mix,tint,type} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {drawFlare} from '../april/specimen.ts'
import type {Art} from './art.ts'
import {beats,labels,partners,plan} from './pairing.ts'
import {byHand,light} from './rosette.ts'

// A genuine square lattice. With the grid spacing set to 1/sqrt(65),
// the offsets (1,8), (4,7), their transposes and reflections are all
// one unit from the origin. This illustrates the construction Erdős
// compared against. The general proof appears in Sources.
export const ring:Point[]=[]
for(let y=-8;y<=8;y++)for(let x=-8;x<=8;x++){
  if(x*x+y*y===65)ring.push([x,y])
}
ring.sort(([x,y],[u,v])=>Math.atan2(y,x)-Math.atan2(v,u))

// The drawing never quite stops. The ruler turns with it.
const heading=(t:number)=>.07*ease(4.4,7,t)+.011*Math.max(0,t-5.7)*ease(5.7,8,t)
// Once the four neighbouring circles are drawn, light runs the length of each
// spoke from the centre: one inch, sixteen times over. A star flares as it lands.
const beat=2.1,crossing=.62
const runner=(t:number,j:number)=>{
  const u=t-5.1-.9*j/ring.length
  return u<0?-1:u%beat
}
// From here on the scene is the one that hands its grid to the star chart.
export const home=10
const stage=(w:number,h:number)=>{
  const tall=w/h<1.12
  return {tall,x:w*(tall?.5:.685),y:h*(tall?.603:.51),r:tall?Math.min(.378*w,h*.267):Math.min(.224*w,h*.358)}
}
// How far all 385 dots reach on screen while they are counted.
const whole=(w:number,h:number)=>Math.min(w/h<1.12?.455*w:.297*w,.338*h)
// The camera backs away from the pin board until all 385 dots fit, waits for
// the count, then flies into the new pattern and settles on the centre dot.
function closeness(w:number,h:number,t:number){
  if(t>=home)return 1
  const {r,tall}=stage(w,h),{reach}=plan()
  const all=whole(w,h)/(reach*r)
  const near=Math.max(1.12,1.1*Math.min(.62*w,.62*h)/(reach*r))
  const back=ease(.3,2.2,t),into=ease(6.2,8.4,t),settle=ease(8.8,home-.1,t)
  return Math.exp(mix(mix(mix(Math.log(4.42),Math.log(all),back),Math.log(near),into),0,settle))
}

export function field(c:C,w:number,h:number,t:number,alpha:number,a:Art){
  const {x,y,r}=stage(w,h)
  const k=r/Math.sqrt(65),zoom=closeness(w,h,t),size=k*zoom
  // Pens and dots keep their size up close and shrink a little far away.
  const pen=k*Math.min(1,zoom)**.6
  const wall=Math.hypot(w,h)
  c.save()
  c.globalAlpha*=alpha
  c.fillStyle=tint(c,0,0,w,h,'#081929','#122941','#071827','#261f25')
  c.fillRect(0,0,w,h)
  spot(c,x,y,2*r,2*r,'#32667e9a','#20375799','#132c4600')
  // Night behind the window, so that gold stays gold.
  const night=ease(1,2,t)*(1-ease(beats.inward+.3,home-.1,t))
  if(night){
    const wide=plan().reach*r*zoom*1.5
    c.save();c.globalAlpha*=night
    spot(c,x,y,wide,wide,'#040b17f2','#040b17ee','#050e1cc0','#07152600')
    c.restore()
  }
  const angle=-.18*(1-ease(.51,4.03,t))+heading(t),span=size*Math.sqrt(65)
  // Erdős's grid stays where it is while its dots are away.
  const rest=1-.8*ease(beats.release,beats.lock,t)*(1-ease(beats.clear-1.1,home-.1,t))
  const draw=ease(0,1,t),wire=Math.max(.66,k*.028),{dot}=a.specimen
  // How much the picture grows within one of sixty pictures a second.
  const rush=Math.log(closeness(w,h,t+1/120)/closeness(w,h,t-1/120))
  const drawn=t<home&&light(c,w,h,t,{x,y,angle,cell:size,pen,inch:span,rest:rest*draw,wire,zoom,rush})
  c.translate(x,y)
  c.rotate(angle)
  c.globalCompositeOperation='screen'
  if(!drawn){
    c.save()
    c.lineWidth=wire
    c.strokeStyle='#8bcde3'
    c.globalAlpha*=.225*draw*rest
    c.beginPath()
    const limit=Math.min(46,Math.ceil(wall/size))
    for(let i=-limit;i<=limit;i++){
      c.moveTo(i*size,-wall);c.lineTo(i*size,wall)
      c.moveTo(-wall,i*size);c.lineTo(wall,i*size)
    }
    c.stroke()
    c.restore()
    for(let i=-limit;i<=limit;i++)for(let j=-limit;j<=limit;j++){
      const dx=i*size,dy=j*size
      if(dx< -x-.16*h||dx>w-x+.16*h||dy< -y-.15*w||dy>h-y+.15*w)continue
      const q=Math.hypot(i,j)
      const glimmer=.8+.2*Math.cos(t*2+.75*j+i)
      c.globalAlpha=alpha*(.84-.47*ease(5,20,q))*glimmer*rest
      const rad=pen*(.22+.16*rand(i*3223+j))
      c.drawImage(dot,dx-rad,dy-rad,rad*2,rad*2)
    }
    c.globalAlpha=alpha
    if(t<home)byHand(c,t,span,pen,dot)
  }
  c.globalAlpha=alpha
  if(t<beats.clear)partners(c,t,span,pen)
  const circle=ease(.9,1.9,t)
  if(circle&&t<beats.clear){
    c.strokeStyle='#ffd675';c.lineWidth=pen*.062
    c.beginPath();c.arc(0,0,span,-Math.PI,-Math.PI+TAU*circle);c.stroke()
  }
  const f=ease(8.75,9.95,t)
  if(f){
    c.save()
    c.strokeStyle='#ffd675';c.lineWidth=k*.062
    if(t>=beats.clear){c.beginPath();c.arc(0,0,span,-Math.PI,-Math.PI+TAU*f);c.stroke()}
    for(const [n,[i,j]] of ring.entries()){
      const lit=ease(0,.112,f-(Math.atan2(j,i)/TAU+.5)*.91)
      if(lit<=0)continue
      c.globalAlpha=alpha*lit
      c.beginPath();c.moveTo(0,0);c.lineTo(i*size,j*size)
      c.strokeStyle='#ffcc879c';c.lineWidth=k*.068;c.stroke()
      const run=runner(t,n)
      const g=k*(.951+.236*Math.cos(3*t+Math.atan2(j,i))+.85*pulse(run,crossing,.3))
      drawFlare(c,i*size,j*size,g)
      if(run<0||run>crossing+.16)continue
      const tip=Math.min(1,run/crossing),tail=Math.max(0,run/crossing-.26)
      const streak=c.createLinearGradient(i*size*tail,j*size*tail,i*size*tip,j*size*tip)
      streak.addColorStop(0,'#ffe9b000');streak.addColorStop(1,'#fffbe6')
      c.beginPath();c.moveTo(i*size*tail,j*size*tail);c.lineTo(i*size*tip,j*size*tip)
      c.strokeStyle=streak;c.lineWidth=k*.15;c.lineCap='round';c.stroke()
      if(tip<1)c.drawImage(dot,i*size*tip-.6*k,j*size*tip-.6*k,1.2*k,1.2*k)
    }
    c.restore()
    // Expand from one socket to a second centre on the same lattice.
    for(const [n,[i,j]] of [[2,-2],[-2,2],[-4,-4],[4,4]].entries()){
      const p=ease(8.92+.12*n,9.6+.12*n,t)
      if(!p)continue
      c.save();c.translate(i*size,j*size)
      c.strokeStyle='#95e8ff78';c.lineWidth=.051*k
      c.beginPath();c.arc(0,0,span,0,TAU*p);c.stroke()
      for(const [m,[u,v]] of ring.entries()){
        if(p<(m+.9)/ring.length)continue
        c.drawImage(dot,u*size-.41*k,v*size-.41*k,.82*k,.82*k)
      }
      c.restore()
    }
  }
  // All that light ends up in the centre star.
  const src=k*mix(1.46*Math.min(1,zoom)**.6,4,ease(beats.inward+.25,home-.1,t))
  drawFlare(c,0,0,src)
  oval(c,0,0,k*.111,k*.111,'#ffe497')
  c.restore()
  const fs=lettering(w,h)
  // The pin board and this drawing use the same unit. Keep the ruler
  // attached to one actual radius throughout the camera move.
  const inch=alpha*ease(1.4,1.8,t)*(1-ease(beats.release-.35,beats.release+.1,t))
  if(inch>.001){
    c.save()
    c.globalAlpha=inch
    c.translate(x,y);c.rotate(Math.atan2(-1,8)-.18*(1-ease(.51,4.03,t))+heading(t))
    c.beginPath();c.moveTo(0,0);c.lineTo(span,0);c.lineWidth=pen*.09;c.strokeStyle='#ffe49a';c.stroke()
    c.translate(.6*span,0)
    c.fillStyle='#07162af0'
    c.beginPath();c.roundRect(-1.62*fs,-.62*fs,3.24*fs,1.24*fs,.36*fs);c.fill()
    type(c,'1 inch',0,.27*fs,.8*fs,'#ffdb8d','700 Gotham','center')
    c.restore()
  }
}
const lettering=(w:number,h:number)=>w/h<1.12?Math.min(.041*w,.024*h):Math.min(.0203*w,.036*h)
// The name of the pattern and its count. They stand over the caption's shade.
export function counts(c:C,w:number,h:number,t:number,alpha:number){
  if(t>beats.inward+.2)return
  const {tall,x,y}=stage(w,h),fs=lettering(w,h),all=whole(w,h)
  labels(c,x,y-all-fs*(tall?.8:1),y+all+fs*(tall?2.1:1.36),fs,t,alpha)
}
