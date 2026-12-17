import {type C,type Point,ease,spot,oval,TAU,mix,tint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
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
  const {dot,flare}=a.specimen
  const draw=ease(0,1,t)
  c.rotate(-.18*(1-flight)+.07*ease(4.4,7,t))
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
    for(const [i,j] of ring){
      const lit=ease(0,.112,f-(Math.atan2(j,i)/TAU+.5)*.91)
      if(lit<=0)continue
      c.globalAlpha=alpha*lit
      c.beginPath();c.moveTo(0,0);c.lineTo(i*size,j*size)
      c.strokeStyle='#ffcc879c';c.lineWidth=k*.068;c.stroke()
      const g=k*(.951+.236*Math.cos(3*t+Math.atan2(j,i)))
      c.drawImage(flare,i*size-g,j*size-g,2*g,2*g)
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
  c.drawImage(flare,-src,-src,src*2,src*2)
  oval(c,0,0,k*.111,k*.111,'#ffe497')
  c.restore()
}
