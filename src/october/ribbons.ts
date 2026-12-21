import {type C,type Point,TAU,ease,paint,tint} from '../overture/paint.ts'
import {alpha,rand} from '../september/stage.ts'
import {polygon} from './studio.ts'

// Registration marks on the top edges of individual volumes, by shelf.
// The coordinates are measured along the curved bookcase.
const near:Point[]=[
  [130,227],[171,222],[215,194],[254,218],[289,212],[327,184],[392,212],
  [423,191],[455,214],[486,194],[519,219],[549,225],[610,185],[653,202],
  [689,222],[739,186],[786,204],[830,191],[910,221]
]
const middle:Point[]=[
  [92,422],[133,445],[173,451],[221,422],[256,441],[292,425],[327,443],[357,461],
  [391,438],[428,453],[457,446],[488,438],[524,424],[565,435],[609,424],
  [646,453],[680,434],[716,442],[749,425],[793,425],[836,438],[878,457],[911,458]
]
const front:Point[]=[[211,674],[296,686],[434,666],[521,672],[589,674],[658,686],[758,673],[839,688]]
// Three tiers above the original ETH volume. Both sets are in the room
// from the first frame so the camera can follow the wave up the shelves.
export const rise=3*230
export const origins=[...near,...middle,...front].map(([x,y]):Point=>[x,y-rise])
export const center=near.length+middle.findIndex(([x])=>x===524)
// The first discovery sends a smaller wave through the stacks. Every
// other bookmark lifts a fraction of a beat after it reaches the spine.
export const answer=177.8,pace=269
export function timeFor(i:number){
  if(i===center)return answer-.45
  const [x,y]=origins[i],[x0,y0]=origins[center]
  return answer+Math.hypot(x-x0,y-y0)/pace+.05+.122*rand(i*17)
}

// A printed ribbon bends around the top of the spine, twists in a
// traveling wave and falls back against the leather. The root never moves.
export function pennant(i:number,t:number,u:number){
  const [x,y]=origins[i]
  const early=i===center
  const r=rand(i+37),side=x<518?-1:1
  const elapsed=Math.max(0,t-timeFor(i))
  const out=ease(0,early?.417:.335,elapsed)
  const wind=ease(answer-.02,answer+.46,t)*Math.exp(-Math.max(0,elapsed-.33)*1.63)
  const bend=(elapsed-u*.145)*4.14+r*TAU
  const k=out*u,d=96+44*r
  const drift=(Math.sin(bend)*.08+.13*Math.sin(t*1.84+4*r-3*u))*k
  const uncurl=1-ease(.21,.99,elapsed-.15*u)
  const furl=.24*Math.sin(4*u-3.5*r)*u*uncurl
  const free=wind*k
  const front=i>=near.length+middle.length
  const xx=x+d*(.21*drift+side*free*(.41+.17*Math.sin(bend))+.096*furl)
  const yy=y+d*(k*(front?.417:.95)-k*wind*(front?1.34:1.63)+free*(.2*Math.sin(3*u+bend)+furl))
  const twist=Math.cos(2.503*wind*Math.sin(bend+2*u)+.27*Math.sin(t*1.78+i+u))
  return {x:xx,y:yy,width:(6+1.7*r)*(.2+.8*Math.abs(twist)),twist,wind,out}
}
type Project=(x:number,y:number,u:number)=>Point
export function silk(c:C,i:number,t:number,project:Project,k:number){
  const a=pennant(i,t,0)
  if(!a.out)return
  const red=i===center?['#7e170a','#ffac58','#f34925','#ae271a']:['#6b0f0e','#fa5836','#cd241e','#85221a']
  const start=project(a.x,a.y,0)
  const steps=a.wind>.061?15:7
  const left:Point[]=[],right:Point[]=[]
  for(let j=0;j<=steps;j++){
    const p=pennant(i,t,j/steps)
    const u=(j/steps)*a.out
    const v=3.6*a.wind*u*Math.sin(t*4.19+i+3*u)
    left.push(project(p.x-p.width,p.y+v,u));right.push(project(p.x+p.width,p.y-v,u))
  }
  const tip=pennant(i,t,1)
  const half=project(tip.x,tip.y-(6.5-11*tip.wind)*a.out,a.out)
  const edge=[...left,half,...right.reverse()]
  alpha(c,a.out,()=>{
    c.save();c.translate((2+3*a.wind)*k,(2+4*a.wind)*k)
    polygon(c,edge,'#150b10a5')
    c.restore()
    const g=tint(c,...left[0],...project(a.x+a.width+(tip.x-a.x)*.39,a.y+17,.38),...red)
    polygon(c,edge,g,1.33*k,'#6f211f')
    const rim=new Path2D()
    for(const p of left)rim.lineTo(...p)
    paint(c,rim,null,1.37*k,'#ffbe71a5')
    const lip=new Path2D()
    lip.moveTo(...left[0]);lip.quadraticCurveTo(start[0],start[1]-4*k,...edge.at(-1)!)
    paint(c,lip,null,1.37*k,'#ffc677')
  })
}
