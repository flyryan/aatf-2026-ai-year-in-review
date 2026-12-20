import {type C,type Point,TAU,ease,paint,tint} from '../overture/paint.ts'
import {alpha,rand} from '../september/stage.ts'
import {polygon} from './studio.ts'

// Registration marks on the top edges of individual volumes, by shelf.
// Keep the angled spines and the spaces between them clear.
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
export const origins=[...near,...middle,...front]
export const center=near.length+middle.findIndex(([x])=>x===524)
const order=[...origins.keys()].sort((a,b)=>{
  const d=(i:number)=>Math.hypot(origins[i][0]-524,origins[i][1]-424)+57*rand(i*33)
  return d(a)-d(b)
})
export function timeFor(i:number){
  const position=order.indexOf(i)
  return position===0?194.95:195.65+1.742*(position-1)/48
}

// A printed ribbon bends around the top of the spine, twists in a
// traveling wave and falls back against the leather. The root never moves.
export function pennant(i:number,t:number,u:number){
  const [x,y]=origins[i]
  const early=i===center
  const r=rand(i+37),side=x<518?-1:1
  const elapsed=Math.max(0,t-timeFor(i))
  const out=ease(0,early?.417:.335,elapsed)
  const wind=ease(195.38,195.86,t)*Math.exp(-Math.max(0,elapsed-.33)*1.63)
  const bend=(elapsed-u*.145)*4.14+r*TAU
  const k=out*u,d=96+44*r
  const drift=(Math.sin(bend)*.08+.13*Math.sin(t*1.84+4*r-3*u))*k
  const uncurl=1-ease(.21,.99,elapsed-.15*u)
  const furl=.24*Math.sin(4*u-3.5*r)*u*uncurl
  const free=wind*k
  const front=i>=near.length+middle.length
  const lean=({0:9,6:-14,10:24,11:25,18:-35,44:-12} as Record<number,number>)[i]??0
  const xx=x+lean*k*(1-wind)+d*(.21*drift+side*free*(.41+.17*Math.sin(bend))+.096*furl)
  const yy=y+d*(k*(front?.45:.95)-k*wind*(front?1.34:1.63)+free*(.2*Math.sin(3*u+bend)+furl))
  const twist=Math.cos(2.503*wind*Math.sin(bend+2*u)+.27*Math.sin(t*1.78+i+u))
  return {x:xx,y:yy,width:(6+1.7*r)*(.2+.8*Math.abs(twist)),twist,wind,out}
}
export function swarm(c:C,t:number){
  for(let i=0;i<origins.length;i++){
    const a=pennant(i,t,0)
    if(!a.out)continue
    const red=i===center?['#7e170a','#ffac58','#f34925','#ae271a']:['#6b0f0e','#fa5836','#cd241e','#85221a']
    const w=a.width
    const steps=a.wind>.061?15:7
    const left:Point[]=[],right:Point[]=[]
    for(let j=0;j<=steps;j++){
      const p=pennant(i,t,j/steps)
      const u=(j/steps)*a.out
      const v=3.6*a.wind*u*Math.sin(t*4.19+i+3*u)
      left.push([p.x-p.width,p.y+v]);right.push([p.x+p.width,p.y-v])
    }
    const tip=pennant(i,t,1)
    const half:Point=[tip.x,tip.y-(6.5-11*tip.wind)*a.out]
    const edge=[...left,half,...right.reverse()]
    alpha(c,a.out,()=>{
      c.save();c.translate(2+3*a.wind,2+4*a.wind)
      polygon(c,edge,'#150b10a5')
      c.restore()
      const g=tint(c,a.x-w,a.y,a.x+w+(tip.x-a.x)*.6,a.y+26,...red)
      polygon(c,edge,g,1.33,'#6f211f')
      const rim=new Path2D()
      for(const p of left)rim.lineTo(...p)
      paint(c,rim,null,1.37,'#ffbe71a5')
      const lip=new Path2D()
      lip.moveTo(a.x-w,a.y+2);lip.quadraticCurveTo(a.x,a.y-4,a.x+w,a.y+1)
      paint(c,lip,null,1.37,'#ffc677')
    })
  }
}
