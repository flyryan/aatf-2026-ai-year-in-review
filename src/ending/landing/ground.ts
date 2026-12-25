import {ease} from '../../overture/paint.ts'
import {stool} from './seat.ts'
import {cues} from './times.ts'

// The shadow of stool and body on the floor. floor.py lays the pictures from the measured
// room into tiles: five by night, five by lamp, each two metres round the stool.
export const tiles=[5,2] as const
type Key=readonly [at:number,tile:number]
const [there,round]=cues.scoot,[pulls]=cues.pulls
const night:readonly Key[]=[[round.start,0],[(round.start+round.end)/2,1],[round.end,2],[cues.back,2],[pulls+.12,3],[cues.keys,4]]
const lit:readonly Key[]=[[there.start,5],[(there.start+there.end)/2,6],[there.end,7],[cues.rise[0],8],[cues.reach[0],8],[cues.reach[1],9]]
// Which two tiles, and how much of the second.
export function between(t:number,by:'night'|'lamp'):[number,number,number]{
  const keys=by==='night'?night:lit,i=keys.findLastIndex(([at])=>t>=at)
  if(i<0)return [keys[0][1],keys[0][1],0]
  const [a,from]=keys[i],[b,to]=keys[i+1]??[a+1,from]
  return [from,to,ease(a,b,t)]
}
// Where the painted stool's seat is in the room's picture, and how many of its units are a
// metre there.
export function stands(t:number,w:number,h:number):[number,number,number]{const [x,y,metre]=stool(t,w,h);return [x,y,metre]}
