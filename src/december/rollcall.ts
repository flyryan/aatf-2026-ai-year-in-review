// The board on its own, without a canvas, so that a test can count it.
// 432 lamps, one for each member. 331 voted yes and light up. 101 didn't vote
// and stay dark. Nobody voted no: there is no red lamp in this scene to draw.
// Source: Clerk of the House, roll call 382, December 21, 2026.
// Which lamp belongs to whom isn't told and isn't meant: the dark ones are
// scattered by a dice.
import {rand} from '../stage/math.ts'

export const columns=27,rows=16,members=columns*rows
export const yeas=331,nays=0,absent=members-yeas
// In pixels of the painted chamber.
export const face={x:1060,y:276,w:833,h:546}
export const pitch={x:28.9,y:26.9}
export const socket=(i:number):[number,number]=>[
  face.x+face.w/2+(i%columns-(columns-1)/2)*pitch.x,
  face.y+34+Math.floor(i/columns)*pitch.y
]
// The thirteen galaxies of the scene before land in these, the big one first.
export const seeds=[202,94,42,232,147,262,111,174,281,51,357,335,316].map((i,n)=>({lamp:i,at:[.98,.8,.7,.86,.74,.9,.78,.94,.84,.64,.72,.68,.88][n]}))
// The last to go out. Its light goes on to the crate.
export const survivor=208
export const full=2.8,dark=3.45,last=4.05
// The chamber isn't seen any more, and the quay is seen for the first time.
export const hidden=last+.2,shown=last+.04

const never=1e9
function count(){
  const kept=new Set([survivor,...seeds.map(s=>s.lamp)])
  const rest=Array.from({length:members},(_,i)=>i).filter(i=>!kept.has(i)).sort((a,b)=>rand(a*7+3)-rand(b*7+3))
  const out=new Set(rest.slice(0,absent))
  // Each galaxy starts a run from lamp to lamp. No run is as quick as the next,
  // every one stops once to think, and a few members hesitate.
  const raw=Array.from({length:members},(_,i)=>{
    if(out.has(i))return never
    const own=seeds.find(s=>s.lamp===i)
    if(own)return own.at
    const near=Math.min(...seeds.map((s,n)=>{
      const far=Math.hypot(i%columns-s.lamp%columns,(Math.floor(i/columns)-Math.floor(s.lamp/columns))*1.1)
      return s.at+far*(.12+.16*rand(n*17+2))+(far>1.6+2.6*rand(n*29+7)?.16+.22*rand(n*13+3):0)
    }))
    return near+.55*rand(i*11+5)**2.6
  })
  // Six answer late, one by one, and the last of them on the beat.
  const slowest=[2.36,2.45,2.5,2.62,2.68,full]
  const order=raw.map((t,i)=>[t,i]).filter(([t,i])=>t<never&&!kept.has(i)).sort((a,b)=>a[0]-b[0]).map(([,i])=>i)
  const slow=order.slice(-6),end=raw[order[order.length-7]],first=.98
  return raw.map((t,i)=>slow.includes(i)?slowest[slow.indexOf(i)]:t>=never||t<=first?t:first+(t-first)*(2.24-first)/(end-first))
}
export const answers=count()
export const lit=(t:number)=>answers.reduce((n,at)=>n+(at<=t+1e-9?1:0),0)
// They go out from the edges towards the one that stays.
const reach=(i:number)=>Math.hypot(i%columns-survivor%columns,Math.floor(i/columns)-Math.floor(survivor/columns))
const widest=Math.max(...answers.map((_,i)=>reach(i)))
export const leaves=answers.map((_,i)=>i===survivor?last:dark+.36*(1-reach(i)/widest)+.05*rand(i*5+1))
// The lamp of the crate beats every other beat, and stays on for the next scene.
export const blinks=[4.4,5.2],stays=6
// For the sound: what happens when, and where in the picture from -1 to 1.
export function cues(){
  const at=(t:number,i:number)=>({t:+t.toFixed(3),x:+((i%columns-(columns-1)/2)/((columns-1)/2)*.7).toFixed(3)})
  const yes=answers.flatMap((t,i)=>t<=full?[i]:[]),landed=new Set(seeds.map(s=>s.lamp))
  const list=(of:number[],when:(i:number)=>number)=>of.map(i=>at(when(i),i)).sort((a,b)=>a.t-b.t)
  const votes=list(yes.filter(i=>!landed.has(i)),i=>answers[i])
  return {galaxies:list(seeds.map(s=>s.lamp),i=>answers[i]),votes:votes.slice(0,-6),late:votes.slice(-6),full,
    out:list(yes.filter(i=>i!==survivor),i=>leaves[i]),last:at(last,survivor),blinks,stays}
}
