import {ease} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

// 188 s to 193.60 s. This is the same cam curve as in april-score.py.
// One counter tooth per press contact, with a physical roll into each stop.
export function feed(t:number){
  if(t<1)return 0
  const u=sat((t-1)/5.6)
  return 1+270*(.12*u+.88*u*u)
}
export const fixCount=(t:number)=>Math.floor(feed(t)+1e-8)
export function roller(t:number){
  if(t<1)return ease(.88,1,t)
  const total=feed(t)
  const at=fixCount(t)
  return at+ease(.34,1,total-at)
}
export function wheel(t:number,unit:number){
  const k=roller(t)/unit,r=Math.floor(k)
  return r%10+Math.max(0,1-(1-k+r)*unit)
}
