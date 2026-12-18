import {type Point,ease} from '../overture/paint.ts'
import {kicks} from './timing.ts'
import {sat,rand} from '../stage/math.ts'

// Coordinates are fractions across the pitch and down its length.
// The third coordinate is height in metres above the painted grass.
// Project via the four surveyed corners of the white sidelines, keeping
// the ball's shadow on the grass even on the diagonal pass.
export function field(u:number,v:number,z=0):Point{
  const w=1-.232*u+.399*v
  return [(399-.408*u+370.45*v)/w,(280-21.18*u+30.58*v-z*3.44)/w]
}
export const XI:Point[]=[
  [.46,.07],[.22,.26],[.67,.40],[.25,.57],[.71,.72],[.46,.914],
  [.78,.16],[.58,.203],[.23,.41],[.48,.584],[.849,.57],
  [.446,.969],[.28,.816],[.83,.801],[.48,.751],[.59,.578],[.683,.628],
  [.366,.68],[.894,.42],[.42,.364],[.33,.186],[.113,.484]
]
export function runner(id:number,t:number):Point{
  const [x,y]=XI[id]
  const at=kicks[Math.min(4,id)]??0
  const a=(id===0||id===11)?.009:.034
  const m=id<6?Math.min(t-at-.09,.85):t-17.1
  return [x+a*Math.sin(1.21*m+id),y+a*Math.sin(.79*m+rand(id*11)*6)]
}

export function pass(index:number,u:number){
  const start=kicks[index],end=kicks[index+1]??kicks[4]+.78
  const a=runner(index,start),b=index===4?[.485,1.021]:runner(index+1,end)
  const curve=Math.sin(Math.PI*u)
  const x=a[0]+(b[0]-a[0])*u+.036*curve*(index%2?1:-1)
  const y=a[1]+(b[1]-a[1])*u
  const z=.107+curve*(index===2?4.97:index===4?2.36:.97)
  return {x,y,z,spot:field(x,y,z),grass:field(x,y)}
}
export function game(t:number){
  const i=Math.max(0,kicks.findLastIndex(s=>s<=t))
  const pct=sat((t-kicks[i])/((kicks[i+1]??kicks[4]+.78)-kicks[i]))
  return {i,pct,fade:1-ease(20.34,22.03,t),...pass(i,pct)}
}
