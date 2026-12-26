import type {Point} from '../overture/paint.ts'
import {TAU} from '../stage/math.ts'

// 385 dots, placed twice. One inch is the unit. Every pair listed here is
// exactly one inch apart, and none is missing.
export const dots=385
export type Pattern={at:Point[],hidden:Point[],pairs:[number,number][][],spokes:Point[]}

// Sort the one-inch steps into directions, half a turn of them. A pair and
// its reverse are the same pair.
function* connect(keys:number[][],steps:{key:number[],by:Point}[]){
  const found=new Map(keys.map((k,i)=>[k.join(),i]))
  const half=steps.map(s=>({...s,angle:(Math.atan2(s.by[1],s.by[0])+TAU)%TAU}))
    .filter(s=>s.angle<TAU/2-1e-9).sort((a,b)=>a.angle-b.angle)
  const pairs:Pattern['pairs']=[]
  for(const {key} of half){
    if(pairs.length%4===0)yield
    pairs.push(keys.flatMap((k,i):[number,number][]=>{
      const j=found.get(k.map((v,n)=>v+key[n]).join())
      return j===undefined?[]:[[i,j]]
    }))
  }
  return pairs
}

// Erdős's choice: a square grid, scaled until many whole-number diagonals
// measure one inch. For 385 dots the best spacing is 1/√65 of an inch.
export function* squareGrid():Generator<void,Pattern>{
  const all:[number,number][]=[]
  for(let x=-12;x<=12;x++)for(let y=-12;y<=12;y++)all.push([x,y])
  const keys=all.sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2).slice(0,dots)
  const unit=Math.sqrt(65),to=([x,y]:number[]):Point=>[x/unit,y/unit]
  const steps=[]
  for(let x=-8;x<=8;x++)for(let y=-8;y<=8;y++)if(x*x+y*y===65)steps.push({key:[x,y],by:to([x,y])})
  return {at:keys.map(to),hidden:keys.map(()=>[0,0]),pairs:yield* connect(keys,steps),spokes:steps.map(s=>s.by)}
}

// The first step of the proof's own idea. Erdős's grid is the whole numbers
// with i added. Add √3 as well and the grid becomes four-dimensional: the
// integers of Q(i,√3), sums of twelfth roots of unity. Each has a shadow in
// two planes. We look at one, `hidden` is the other. A step whose shadows
// measure √(4+√3) and √(4-√3) is one inch long in both after scaling.
// The proof climbs on through fields of ever higher degree.
export function* projected():Generator<void,Pattern>{
  const scale=[Math.sqrt(4+Math.sqrt(3)),Math.sqrt(4-Math.sqrt(3))]
  const shadow=(key:number[],plane:number):Point=>{
    let x=0,y=0
    for(const [j,n] of key.entries()){
      const a=j*(plane?5:1)*TAU/12
      x+=n*Math.cos(a);y+=n*Math.sin(a)
    }
    return [x/scale[plane],y/scale[plane]]
  }
  const all=[]
  const range=[-5,-4,-3,-2,-1,0,1,2,3,4,5]
  for(const a of range){yield;for(const b of range)for(const c of range)for(const d of range){
    const key=[a,b,c,d],at=shadow(key,0),hidden=shadow(key,1)
    const near=at[0]**2+at[1]**2,far=hidden[0]**2+hidden[1]**2
    if(near+far<4.5)all.push({key,at,hidden,size:near+far,near,far})
  }}
  all.sort((p,q)=>Math.abs(p.size-q.size)>1e-9?p.size-q.size:p.near-q.near)
  const steps=all.filter(p=>Math.abs(p.near-1)<1e-9&&Math.abs(p.far-1)<1e-9).map(p=>({key:p.key,by:p.at}))
  const kept=all.slice(0,dots)
  return {at:kept.map(p=>p.at),hidden:kept.map(p=>p.hidden),pairs:yield* connect(kept.map(p=>p.key),steps),spokes:steps.map(s=>s.by)}
}
export const count=(p:Pattern)=>p.pairs.reduce((n,d)=>n+d.length,0)
