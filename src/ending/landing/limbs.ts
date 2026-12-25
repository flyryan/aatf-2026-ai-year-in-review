import told from '../../../art/ending/landing/bodies.json' with {type:'json'}
import {ease,mix} from '../../overture/paint.ts'
import {first,type Spot} from './space.ts'
import {tapping} from './hand.ts'
import {cues} from './times.ts'

// His arms, his head and his chest as bodies in the room, for the shadow they throw.
// a, b: two points of it in metres, and how thick it is at each.
export type Limb={a:Spot,b:Spot,ra:number,rb:number}
// Before he moves only his paws and the pencil are over the desk. Read off his drawing, from the
// tip on, in the room's own units: where on the picture, how high above the desk, and how thick.
type Joint=readonly [x:number,y:number,high:number,thick:number]
const right:Joint[]=[[570,420,.045,.012],[610,425,.05,.018],[680,430,.05,.02]]
const left:Joint[]=[[490,470,.05,.02],[520,480,.045,.022],[570,500,.045,.02],[650,520,.04,.03]]
const pencil:Joint[]=[[475,540,.004,.0035],[550,372,.10,.0045]]
const S=Math.sin(first.heading),K=Math.cos(first.heading)
export function spot(x:number,y:number,high:number):Spot{
  const s=first.f*(first.at[2]-high)/(y-first.y),u=(x-first.x)/first.f;return [first.at[0]+s*(S+u*K),first.at[1]+s*(K-u*S),high]
}
// Then the movement itself gives them (bodies.py): of each joint the pictures at which its way
// turns, and where it is there, in tenths of a millimetre. In between it goes straight.
const [slides,pulls]=told
function along(way:readonly number[],n:number){
  let i=4
  while(i<way.length-4&&way[i]<n)i+=4
  const u=Math.max(0,Math.min(1,(n-way[i-4])/(way[i]-way[i-4])))
  return [1,2,3].map(k=>mix(way[i-4+k],way[i+k],u)/1e4) as unknown as Spot
}
const between=(a:Spot,b:Spot,u:number)=>a.map((v,i)=>mix(v,b[i],u)) as unknown as Spot
export function limbs(t:number,phone:boolean):readonly Limb[]{
  if(t>cues.lampOff+.5)return []
  const part=t<cues.paws.left[0]?slides:pulls,joints=(phone?part.tall:part.wide).map(way=>along(way,(t-part.from)*part.rate))
  const out:Limb[]=part.bodies.map(([a,b,ra,rb])=>({a:joints[a],b:joints[b],ra,rb})),moves=part===pulls?1:ease(slides.from,slides.from+.3,t)
  if(moves===1)return out
  // The paws glide from the one into the other. Elbows and shoulders come out of the wrists, head
  // and chest grow in as he leans over the desk.
  const up=.03*tapping(t),now=(j:Joint,lift=0):Limb=>{const p=spot(j[0],j[1]-lift*850,j[2]+lift);return {a:p,b:p,ra:j[3],rb:j[3]}}
  const paws=[right.map(j=>now(j)),left.map(j=>now(j,up))]
  const from=(arm:number,n:number)=>paws[arm][Math.min(n,paws[arm].length-1)]
  const all=out.map((l,i)=>{
    if(i>7)return {...l,ra:l.ra*moves,rb:l.rb*moves}
    // An arm: four bodies from the shoulder to the tip.
    const arm=i>>2,a=from(arm,4-i%4),b=from(arm,3-i%4)
    return {a:between(a.a,l.a,moves),b:between(b.a,l.b,moves),ra:mix(a.ra,l.ra,moves),rb:mix(b.ra,l.rb,moves)}
  }).filter(l=>l.ra+l.rb>1e-4)
  const [tip,end]=pencil.map(j=>now(j,up)),thin=1-ease(slides.from+.05,slides.from+.3,t)
  if(thin>0)all.push({a:tip.a,b:end.a,ra:tip.ra*thin,rb:end.ra*thin})
  return all
}
