import type {Art,Shot} from './art.ts'
import {type C,ease,spot,tint,mix,pulse,oval,paint,windowed,type Point} from '../overture/paint.ts'
import {star,alpha,at,flecks,portrait,rand,rem} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {room,enter} from './studio.ts'
import {atDesk,reader} from './reader.ts'
import {folders,lift,leaf} from './folders.ts'
import {current,manuscript,papers} from './catalogue.ts'

export function deskCamera(w:number,h:number,t:number){
  const k=travel(t,[[11,.96],[12.4,1],[14.07,1.078],[15.37,1],[16.84,.849]])
  const dx=ease(14.59,16.45,t)
  return room(w,h,596-65*dx,434-120*dx,667,539,k,.69,.51,.633)
}
export const margin=(w:number,h:number,t:number)=>at(deskCamera(w,h,t),585,610)
function stacksCamera(w:number,h:number,t:number){
  const p=ease(15.46,18.71,t)
  const flight=ease(19.12,21.97,t)
  const zoom=travel(t,[[15.33,4.6],[15.84,3.91],[16.52,2.24],[17.53,1.25],[18.62,1],[19.3,1.003],[20.31,1.14],[21.26,1.82],[22.09,3.37]])
  return room(w,h,540+188*(1-p),mix(616,382,p)-286*flight,670,657,zoom,.692,.514,.633)
}
export const roof=(w:number,h:number,t:number)=>at(stacksCamera(w,h,t),548,81)

function stackLight(c:C,t:number){
  const power=ease(15.77,18.54,t)
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=0;i<3;i++){
    const y=474-i*115
    for(let j=-4;j<=4;j++){
      const lit=ease(16.09+.41*i+.073*Math.abs(j),17.04+.44*i+.079*Math.abs(j),t)
      const x=549+104*j
      const v=y+(.81-i)*j*j*1.84
      alpha(c,lit*.38,()=>spot(c,x,v,103,92,'#fcbc4bac','#fa9b3900'))
    }
  }
  alpha(c,.62*power,()=>{
    spot(c,547,344,311,462,'#ffc965a2','#fca22b34','#ffc34500')
    spot(c,524,642,191,53,'#f1d486','#f5860c15','#f3830800')
  })
  alpha(c,ease(18.19,20.98,t),()=>{
    spot(c,544,78,249,224,'#83f3ffad','#39dddc49','#44fafa00')
    star(c,546,63,12+33*pulse(t,21,.351))
  })
  c.restore()
}

// Small distant leaves use the same four corners as the larger curled
// manuscripts. Batch their highlights into a few paths on a phone.
function streamers(c:C,t:number){
  const v=Math.max(0,(t-19.04)/2.35)
  const u=Math.min(1.04,(t-14.91)/3.64)
  if(u<=v)return
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=-6;i<=6;i++){
    const thread=new Path2D()
    const start=v+(u-v)*rand(i+6)*.16
    const stop=u-(u-v)*rand(i+9)*.09
    for(let j=0;j<=88;j++){
      const p=mix(start,stop,j/88)
      const {x,y}=current(p,t,1+.05*i+.044*Math.sin(p*14-t*5+i),.051*i)
      thread.lineTo(x,y+i*3.31)
    }
    const wide=Math.abs(i)<2
    if(wide)paint(c,thread,null,32,'#ff990e28')
    paint(c,thread,null,wide?2.26:.87,wide?'#ffda8c94':'#ffc4607d')
    for(let j=0;j<17;j++){
      const k=rem(j/17+t*.29+rand(i*17))
      const p=mix(start,stop,k)
      const {x,y}=current(p,t,1+.051*i,.037*i)
      const r=rand(i*107+j)**4
      oval(c,x+Math.sin(j*2+t*3)*i,y+4.4*i+7*rand(j*6),.42+1.34*r,.51+1.81*r,'#fff19d')
    }
  }
  c.restore()
}
function torrent(c:C,t:number){
  streamers(c,t)
  const leaves=papers.map(p=>manuscript(p,t)).filter(p=>p.alpha>0).sort((a,b)=>a.z-b.z)
  const sparkles=new Path2D()
  for(const p of leaves){
    const {x,y,z,w,width,height,light,yaw,bend,alpha:k}=p
    if(p.intensity>.85&&z>0&&w>13){
      alpha(c,k,()=>leaf(c,x,y,width,height,yaw,bend*.54,light,z>59))
    }else{
      const a=Math.cos(yaw),b=Math.sin(yaw)
      const ux=width*a*.5,uy=width*b*.5,vx=height*b*.5,vy=height*a*.5
      c.globalAlpha=k*(z<0?.82:1)
      c.fillStyle=light>.73?'#fffdeb':light>.48?'#ffdd92':light>.18?'#eab665':'#a36639'
      c.beginPath()
      c.moveTo(x-ux+vx,y-uy-vy);c.lineTo(x+ux+vx,y+uy-vy)
      c.quadraticCurveTo(x+ux+bend,y+uy,x+ux-vx,y+uy+vy)
      c.lineTo(x-ux-vx,y-uy+vy)
      c.quadraticCurveTo(x-ux+bend,y-uy,x-ux+vx,y-uy-vy)
      c.fill()
      c.lineWidth=.74;c.strokeStyle='#7c4529ab';c.stroke()
      c.beginPath()
      c.moveTo(x-ux+vx,y-uy-vy);c.lineTo(x+ux+vx,y+uy-vy)
      c.strokeStyle=light>.35?'#fff8cf':'#ffdc87';c.stroke()
      if(w>12&&light>.16){
        c.beginPath()
        for(const step of [.29,.01,-.34]){
          c.moveTo(x-ux*.71+vx*step+bend*.36,y-uy*.71-vy*step)
          c.lineTo(x+ux*.71+vx*step+bend*.36,y+uy*.71-vy*step)
        }
        c.strokeStyle='#85523470';c.stroke()
      }
      if(light>.71&&k>.5){
        sparkles.moveTo(x+ux-vx,y+uy+vy)
        sparkles.arc(x+ux-vx,y+uy+vy,1.27,0,Math.PI*2)
      }
    }
  }
  c.globalAlpha=1
  c.save()
  c.globalCompositeOperation='screen'
  c.fillStyle='#fffcd5';c.fill(sparkles)
  for(let i=0;i<leaves.length;i+=9){
    const {x,y,alpha:k,intensity,light}=leaves[i]
    const r=25+44*intensity
    c.globalAlpha=.19*k*light
    spot(c,x,y,r,r,'#ffdfa9','#ffb82600')
  }
  c.restore()
  for(let i=0;i<20;i++){
    const index=Math.floor(rand(i*97)*papers.length),p=manuscript(papers[index],t)
    if(p.alpha>0)star(c,p.x,p.y,7*p.alpha*pulse(rem(t*.654+i/15),.5,.14))
  }
}

function gallery(c:C,w:number,h:number,t:number,a:Art){
  const f=stacksCamera(w,h,t)
  enter(c,f,a.stacks)
  c.save()
  c.clip(new Path2D('M717 570H852V689L758 650 717 661Z'))
  reader(c,a,801,671,.083,t,true,.69)
  c.restore()
  stackLight(c,t)
  flecks(c,t,531,342,832,637,132)
  torrent(c,t)
  c.restore()
}

export const library:Shot=(c,w,h,t,a)=>{
  const change=15.744
  if(t<change){
    const f=deskCamera(w,h,t)
    enter(c,f,a.desk)
    atDesk(c,a,t,true)
    folders(c,t)
    lift(c,t)
    flecks(c,t,510,375,613,414,67)
    c.restore()
  }else gallery(c,w,h,t,a)

  // A curved leaf flies past the lens as we clear the balcony. It must
  // cover every corner on the joining frame, at any aspect ratio.
  const phase=(t-change)/.472
  if(Math.abs(phase)<1){
    const near=1-phase*phase,r=Math.hypot(w,h)
    const x=w*(portrait(w,h)?.5:.55)-r*1.74*phase
    const y=h*.5-r*.75*phase
    leaf(c,x,y,1.237*r*near,1.52*r*near,.34+.31*phase,r*.42*phase,-1)
  }
}
