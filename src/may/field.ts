import {type C,type Point,ease,pulse,spot,oval,TAU,mix,tint,type} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {drawFlare} from '../april/specimen.ts'
import type {Art} from './art.ts'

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

export function field(c:C,w:number,h:number,t:number,alpha:number,a:Art){
  const tall=w/h<1.12,x=w*(tall?.5:.685),y=h*(tall?.603:.51)
  const r=tall?Math.min(.378*w,h*.267):Math.min(.224*w,h*.358)
  const flight=ease(.51,4.03,t),k=r/Math.sqrt(65)
  const size=k*(1+3.42*(1-flight))
  const wall=Math.hypot(w,h)
  c.save()
  c.globalAlpha*=alpha
  c.fillStyle=tint(c,0,0,w,h,'#081929','#122941','#071827','#261f25')
  c.fillRect(0,0,w,h)
  spot(c,x,y,2*r,2*r,'#32667e9a','#20375799','#132c4600')
  c.translate(x,y)
  const {dot}=a.specimen
  const draw=ease(0,1,t)
  c.rotate(-.18*(1-flight)+heading(t))
  c.globalCompositeOperation='screen'
  c.save()
  c.lineWidth=Math.max(.66,k*.028)
  c.strokeStyle='#8bcde3'
  c.globalAlpha*=.225*draw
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
    c.globalAlpha=alpha*(.84-.47*ease(5,20,q))*glimmer
    const rad=k*(.22+.16*rand(i*3223+j))
    c.drawImage(dot,dx-rad,dy-rad,rad*2,rad*2)
  }
  c.globalAlpha=alpha
  const f=ease(2.68,4.86,t)
  if(f){
    const span=size*Math.sqrt(65)
    c.save()
    c.strokeStyle='#ffd675';c.lineWidth=k*.062
    c.beginPath();c.arc(0,0,span,-Math.PI,-Math.PI+TAU*f);c.stroke()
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
      const p=ease(4.7+.31*n,5.71+.31*n,t)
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
  const src=k*mix(1.46,4,ease(6,7.25,t))
  drawFlare(c,0,0,src)
  oval(c,0,0,k*.111,k*.111,'#ffe497')
  c.restore()
  // Name the picture explicitly. It illustrates Erdős’s original grid,
  // not one of the much larger arrangements from the new proof.
  c.save()
  const focus=alpha*ease(.58,1.41,t)*(1-ease(8.65,10.27,t))
  const fs=tall?Math.min(.041*w,.024*h):Math.min(.0203*w,.036*h)
  const top=y-r-fs*1.73
  c.globalAlpha=focus
  spot(c,x,top-.3*fs,fs*10,fs*1.9,'#081928ff','#081928ea','#07162500')
  type(c,'Erdős’s square grid',x,top,fs,'#fff5d4','700 Gotham','center')
  // The pin board and this drawing use the same unit. Keep the ruler
  // attached to one actual radius throughout the camera move.
  if(t>4.45&&focus>.001){
    c.globalAlpha*=ease(4.45,5.15,t)
    const angle=Math.atan2(-1,8)+heading(t)
    c.translate(x,y);c.rotate(angle)
    c.beginPath();c.moveTo(0,0);c.lineTo(r,0);c.lineWidth=k*.076;c.strokeStyle='#ffe49a';c.stroke()
    c.translate(.612*r,0)
    spot(c,0,0,fs*2.46,fs*1.64,'#081929','#081929','#12294200')
    type(c,'1 inch',0,.29*fs,.89*fs,'#ffdb8d','700 Gotham','center')
  }
  c.restore()
}
