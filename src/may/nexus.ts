import {TAU,type Point,ease,mix} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {proofs} from './timing.ts'

// Table 1, arXiv:2605.22763v1. Two questions each under 12 and
// 741. 26 is Tenenbaum's variant and 138 concerns differences.
// Chart positions are an illustration, not row indices in the public
// attempt log (which uses different names for several variants).
export const results=[
  {label:'12 (i)',x:524,y:174},
  {label:'12 (ii)',x:627,y:141},
  {label:'125',x:787,y:107},
  {label:'138',x:709,y:179},
  {label:'152',x:486,y:289},
  {label:'741 (i)',x:613,y:278},
  {label:'741 (ii)',x:758,y:249},
  {label:'846',x:868,y:284},
  {label:'26',x:593,y:355}
]
export const proofCount=(t:number)=>proofs.filter(at=>t+1e-7>=at).length
// Separate OEIS test. Align each mark with a chime on the score.
export const sequences=Array.from({length:44},(_,i)=>{
  const u=i/43
  return 3.01+5.48*(.49*u+.51*u*u)
})
export const sequenceCount=(t:number)=>sequences.filter(at=>t+1e-7>=at).length

export function orbit(s:number):Point{
  const a=-.34+.13*ease(1.84,10,s)
  return [Math.cos(a),Math.sin(a)]
}
// Equal-area sampling on a disc, with reserve space around each flag.
const seeds:Point[]=results.map(({x,y})=>[x,y])
const [ca,sa]=orbit(1)
for(let i=1;seeds.length<353&&i<6000;i++){
  const a=i*2.399963,r=Math.sqrt(rand(100+i))*276
  const u=Math.cos(a)*r,v=Math.sin(a)*r*.495
  const x=681+u*ca-v*sa,y=230+u*sa+v*ca
  if(results.some(p=>Math.hypot(p.x-x,p.y-y)<28))continue
  if(seeds.some(([px,py])=>(px-x)**2+(py-y)**2<61))continue
  seeds.push([x,y])
}
// Map the closest 353 points from the earlier lattice to the sky,
// keeping the polar ordering to avoid crisscrossing the whole disc.
const grid:Point[]=[]
for(let i=-11;i<=11;i++)for(let j=-11;j<=11;j++)grid.push([i,j])
grid.sort(([x,y],[u,v])=>(x*x+y*y)-(u*u+v*v))
grid.length=seeds.length
export const stars=seeds.map(([x,y],i)=>{
  const dx=x-681,dy=y-230
  let n=0,d=Infinity
  for(let j=0;j<grid.length;j++){
    const [gx,gy]=grid[j],dist=(gx-dx/27)**2+(gy-dy/19)**2
    if(dist<d){n=j;d=dist}
  }
  const [gx,gy]=grid.splice(n,1)[0]
  return {u:dx*ca+dy*sa,v:dy*ca-dx*sa,gx,gy,d:rand(625+i),r:rand(771+i)}
})

export function starPath(i:number,t:number,origin:Point,pitch:number):Point{
  const {u,v,gx,gy,d}=stars[i]
  const [x,y]=origin,[ca,sa]=orbit(t)
  const f=ease(.04+d*.48,1.85+d*.62,t)
  const dx=pitch*(gx*.997551-gy*.069943),dy=pitch*(gx*.069943+gy*.997551)
  const arc=Math.sin(f*Math.PI)
  const a=t*.24+TAU*d
  const drift=i<results.length?0:4.72
  return [mix(x+dx,681+u*ca-v*sa+drift*Math.sin(a),f)-arc*dy*.249,
    mix(y+dy,230+v*ca+u*sa+.76*drift*Math.cos(a),f)+arc*(dx*.22-44)]
}
