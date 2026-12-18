import {type C,type Point,TAU,ease,paint,spot,tint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {xy} from './frame.ts'
import {entry} from './signals.ts'

// The same perimeter is the cutout in the pane and the outside edges of
// the loose pieces. All measurements are in the archive painting's space.
export const {impact}=entry
const count=13
const ray=(a:number,r:number):Point=>[r*Math.cos(a),r*Math.sin(a)]
const cuts=Array.from({length:count},(_,i)=>{
  const a=(i+.42*rand(i+7))*TAU/count
  const reach=32+rand(i+31)*58
  const rim=ray(a,14+rand(i)*11)
  const lip=ray(a+.12,9+rand(i+12)*12)
  const bend=ray(a-.07+rand(i+34)*.19,27+rand(i+56)*4)
  const end=ray(a+.28*rand(i+88)-.14,reach)
  return {a,rim,lip,bend,end}
})
const ring=cuts.flatMap(q=>[q.rim,q.lip])
const gravity=1120

function piece(vertices:Point[],i:number){
  const [x,y]=vertices.reduce<Point>(([x,y],[a,b])=>[x+a/vertices.length,y+b/vertices.length],[0,0])
  const shape=vertices.map<Point>(([a,b])=>[a-x,b-y])
  const vx=x*(6+9*rand(70+i))+22*rand(i+40)
  const vy=y*9-160*rand(i+90)
  const floor=348+37*rand(i+30)
  const turns=1+Math.floor(rand(i+139)*3)
  const spin=(rand(i+102)-.5)*15
  return {x,y,shape,vx,vy,floor,turns,spin}
}
// Break the centre into chips. The rest peels away in a mix of irregular
// slivers and broad trapezoids, all cut from those same radial lines.
const core=cuts.map(({rim},i)=>xy([0,0],rim,.18+.37*rand(213+i)))
const pieces=cuts.flatMap(({rim,lip},i)=>{
  const n=(i+1)%count
  const a=core[i],b=core[n],c=cuts[n].rim
  return [
    piece([[0,0],a,b],3*i),
    piece([a,rim,lip],3*i+1),
    piece([a,lip,c,b],3*i+2)
  ]
})

// An analytic fall and short rebound keep every facet in place on seek.
// Outward velocity dies away on contact. Pitch settles flat on the marble.
export function debris(origin:Point,seconds:number){
  return pieces.map(({x,y,shape,vx,vy,floor,turns,spin})=>{
    const distance=floor-y-origin[1]
    const speed=Math.sqrt(vy*vy+2*gravity*distance)
    const fall=(speed-vy)/gravity,bounce=.41*speed/gravity
    const flight=Math.min(seconds,fall),after=Math.min(bounce,Math.max(0,seconds-fall))
    const drop=distance-vy*flight-.5*gravity*flight*flight+.5*gravity*after*(bounce-after)
    const time=flight+.47*after
    const pitch=(turns*Math.PI+1.38)*time/(fall+.47*bounce)
    const roll=spin*time
    const u=Math.cos(roll),v=Math.sin(roll),w=Math.cos(pitch)
    const cx=origin[0]+x+vx*time,cy=floor-drop
    const vertices=shape.map<Point>(([a,b])=>[cx+u*a-v*b,cy+(v*a+u*b)*w])
    return {cx,cy,floor,vertices,w}
  })
}

function line(pts:Point[],close=false){
  const p=new Path2D()
  for(const point of pts)p.lineTo(...point)
  if(close)p.closePath()
  return p
}

export function hole(origin:Point){
  return line(ring.map(([x,y])=>[origin[0]+x,origin[1]+y]),true)
}

export function fracture(c:C,origin:Point,t:number){
  const age=t-impact
  if(age<0)return
  const heat=1-ease(.035,.47,age)
  const blast=1-ease(.005,.145,age)
  c.save()
  c.clip(new Path2D('M343 184L431 190V322L343 328Z'))
  c.translate(...origin)
  const opening=line(ring,true)
  paint(c,opening,'#03080f6e',2.25,'#0c222ad9')
  paint(c,opening,null,1,'#d9f7ff')
  for(const [i,{a,rim,lip,bend,end}] of cuts.entries()){
    const next=cuts[(i+1)%count]
    const tip=xy(bend,end,ease(0,.042+.085*rand(12+i),age))
    const kink=xy(bend,tip,.62)
    kink[0]+=rand(7+i)*4-2
    const branch=line([rim,bend,kink,tip])
    paint(c,branch,null,1.25,'#0a263897')
    paint(c,branch,null,.59,'#dbf9ffde')
    paint(c,line([rim,bend,lip],true),i%3?'#c4f3ff34':'#d5fcff6a')
    if(i%3!==0){
      const fork=xy(bend,next.bend,.6)
      fork[0]+=(rand(11+i)-.5)*9
      paint(c,line([bend,fork,next.bend]),null,.53,'#d8f7ffc6')
      paint(c,line([fork,xy(fork,ray(a+.91,48),ease(.03,.16,age))]),null,.4,'#d8f7ffae')
    }
  }
  if(heat){
    c.globalAlpha*=heat;c.globalCompositeOperation='screen'
    paint(c,opening,null,2.3,'#ff935d')
    spot(c,0,0,52,55,'#ffca78','#ff563821','#ff582500')
  }
  c.restore()

  c.save()
  for(const {cx,cy,floor,vertices,w} of debris(origin,age)){
    const h=Math.max(0,floor-cy)
    if(h<24){
      spot(c,cx,floor+1,10,2.1,'#020b16ad','#03172a00')
      c.save();c.translate(0,2*floor+1);c.scale(1,-1)
      c.globalAlpha*=.19*(1-h/24)
      paint(c,line(vertices,true),'#a5deff')
      c.restore()
    }
    const glint=Math.abs(w)
    const face=tint(c,cx-5,cy-4,cx+5,cy+4,
      heat>.4?'#ffccb5d2':'#e6fbffff',w<0?'#6e9daaab':'#4c7d96a6','#c4f4ffdf')
    paint(c,line(vertices,true),face,.42,'#102e41cf')
    paint(c,line(vertices.slice(0,2)),null,.37+.51*glint,heat>.5?'#fff2ce':'#ddfbff')
    if(glint>.91&&h>3)spot(c,cx,cy,6,6,'#ffffffca','#bdffff00')
  }
  if(blast){
    c.globalAlpha*=blast;c.globalCompositeOperation='screen'
    spot(c,...origin,29,25,'#fff9de','#ff9767ad','#fba47900')
  }
  c.restore()
}
