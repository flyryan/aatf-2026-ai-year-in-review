import {type C,oval,tint,spot} from '../overture/paint.ts'
import {mix,smooth} from '../stage/math.ts'
import {project,post,type Ascent,reach} from './ascent.ts'
import {star} from './entrance.ts'
import {grips} from './turn.ts'
import {witness,type WitnessArt} from './witness.ts'
import {rig} from './pose.ts'

type Point=ReturnType<typeof project>
type Rail={top:Point,foot:Point,width:number,front:boolean}

function rail(eye:Ascent,a:number):Rail{
  const {q}=eye
  const b=post(a,q.railHeight/q.S)
  const top=project(eye,b.x,b.y,b.z),foot=project(eye,b.x,0,b.z)
  const width=Math.min(2.36*q.S,.055*q.railHeight)*top.k*b.y/q.railHeight
  return {top,foot,width,front:a<Math.PI}
}
function pillar(c:C,p:Rail){
  const {top:a,foot:b,front}=p
  if(a.d<.035||b.d<.035)return
  const vx=b.x-a.x,vy=b.y-a.y,h=Math.hypot(vx,vy)
  const r=(front?1:.77)*p.width
  if(!h||Math.min(a.x,b.x)>c.canvas.width+2*r||Math.max(a.x,b.x)<-2*r)return
  c.save()
  c.translate(a.x,a.y);c.rotate(Math.atan2(-vx,vy))
  const brass=tint(c,-r,0,r,0,'#110f12','#b58347','#f4c26d','#734327','#2d1e1a')
  c.fillStyle=brass;c.fillRect(-r,0,2*r,h)
  c.strokeStyle='#1d1413';c.lineWidth=.18*r;c.strokeRect(-r,0,2*r,h)
  oval(c,0,h-r*.5,r*1.6,r*.78,brass,0,.2*r,'#21191b')
  oval(c,0,r,r*1.21,r*1.66,brass,0,.12*r,'#281d16')
  if(!front){c.fillStyle='rgba(6,14,20,.53)';c.fillRect(-r,0,2*r,h)}
  c.restore()
}

function banister(c:C,eye:Ascent,front:boolean){
  const start=front?0:Math.PI
  for(let i=0;i<14;i++)pillar(c,rail(eye,start+(i+.5)*Math.PI/14))
  const line:Rail[]=[]
  const {X,Y,railX}=eye.q
  const bar=tint(c,X-railX,Y,X+railX,Y,'#4c3424','#a4804d','#734522','#ab7934','#573921','#c29453','#644b2b')
  function ribbon(dy:number,r:number,fill:string|CanvasGradient){
    const path=new Path2D()
    for(const sign of [-1,1]){
      for(let j=0;j<line.length;j++){
        const i=sign<0?j:line.length-1-j
        const a=line[Math.max(0,i-1)].top,b=line[Math.min(line.length-1,i+1)].top
        const {top:p,width}=line[i]
        const dx=b.x-a.x,dyScreen=b.y-a.y,d=Math.hypot(dx,dyScreen)||1
        const off=sign*width*r/d
        path.lineTo(p.x-off*dyScreen,p.y+off*dx+dy*width)
      }
    }
    path.closePath()
    c.fillStyle=fill;c.fill(path)
  }
  function flush(){
    if(line.length>1){
      ribbon(0,1.64,'#171215')
      ribbon(.06,1.305,'#654327')
      ribbon(-.37,.745,bar)
      ribbon(-.72,.265,'#f2cc8b')
      if(!front)ribbon(0,1.68,'rgba(5,13,20,.43)')
    }
    line.length=0
  }
  for(let i=0;i<=196;i++){
    const a=start+Math.PI*i/196
    const p=rail(eye,a)
    if(p.top.d<.035){flush();continue}
    line.push(p)
  }
  flush()
}

export const ashore=30.12
export function poolside(c:C,t:number,eye:Ascent,art:WitnessArt){
  if(t<ashore)return
  c.save()
  c.globalAlpha*=smooth(30.15,30.65,t)
  banister(c,eye,false)
  if(t>32.15){
    const {q}=eye
    const center=project(eye,0,0,1/reach)
    c.save()
    c.globalCompositeOperation='lighter'
    c.globalAlpha=smooth(32.15,33.7,t)
    const r=q.S
    spot(c,center.x,center.y,112*r,14*r,'#ffefabbf','#ff842b44','#dc6d0500')
    star(c,center.x,center.y,(4+10*Math.exp(-(((t-33.675)/.3)**2)))*r,t*.317)
    c.restore()
  }
  const inside=eye.orbit<.541
  const r=rig(eye)
  if(r.origin.d>=.03&&inside){
    c.save()
    c.translate(r.origin.x,r.origin.y)
    c.scale(r.size,r.size)
    witness(c,t,art,0,r)
    c.restore()
  }
  banister(c,eye,true)
  if(r.origin.d>=.03){
    c.translate(r.origin.x,r.origin.y)
    c.scale(r.size,r.size)
    if(inside)grips(c,r,art.paw)
    else witness(c,t,art,0,r)
  }
  c.restore()
}
