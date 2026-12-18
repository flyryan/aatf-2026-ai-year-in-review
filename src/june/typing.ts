import {type Point,keys,mix,windowed} from '../overture/paint.ts'
import {type Key,type Performance,keyboard,keysInUse} from '../may/keyboard.ts'
import {strikes} from '../may/timing.ts'
import {events} from './timing.ts'

// AATF's illustrative input, echoing the May edit. The experiment did
// not publish a specific decoded line corresponding to Skunky's keys.
export const example='Make it snow again.'
export const gestureTime=(t:number)=>t-events.keys[0]+strikes[0]
const g:Key={x:489,y:451,hand:'left',finger:'index',width:16.6,at:0}
const sequence=[...keyboard.slice(0,12),keyboard[7],keyboard[1],g,keyboard[1],
  keyboard[5],keyboard[9],keyboard[12],keyboard[13]]
export const studyKeys=sequence.map((key,i)=>({...key,at:gestureTime(events.keys[i])}))
export const typed=(t:number)=>example.slice(0,events.keys.filter(at=>at<=t+.000001).length)
const left:Point[]=[[0,0],[.78,0],[1.39,-48],[1.78,-54],[2.18,-44],[2.46,-31],[3.01,-35],
  [3.4,-42],[3.96,-53],[4.29,-55],[4.7,-45],[4.96,-23],[5.19,-49],[5.52,-47],[6.21,-5],[6.58,0]]
const right:Point[]=[[0,0],[.96,0],[1.56,-33],[1.91,-46],[2.68,-55],[3.19,-30],[3.69,-47],
  [3.92,-49],[4.46,-29],[4.83,-32],[5.24,-59],[5.51,-48],[5.64,-35],[5.91,-10],[6.51,0]]
const near:Point[]=[[0,0],[.77,0],[1.22,-22],[1.57,-6],[2.14,-10],[2.59,-6],[3.06,-11],
  [3.51,-7],[4.17,-10],[4.59,-9],[4.97,-7],[5.18,-2],[5.88,-19],[6.48,0]]
const far:Point[]=[[0,0],[.91,0],[1.27,-17],[1.59,4],[1.93,-4],[2.69,-8],[3.22,-3],[3.66,6],[3.86,-6],
  [4.48,5],[4.99,-8],[5.24,-9],[5.51,7],[5.82,-1],[5.92,-2],[6.32,-15],[6.61,0]]
export const typing:Performance={
  contacts:[keysInUse[0],...studyKeys],
  path:(t,l)=>({dx:keys(t,l?left:right),dy:keys(t,l?near:far),
    playing:windowed(t,.71,1.54,l?5.24:5.94,6.52)})
}
// Follow the longer rhythm of this sentence with the eyes,
// keeping the face clear of the stationary scanner as he looks up.
export function headTime(t:number){
  const n=gestureTime(t)
  if(n<1.59)return Math.max(0,n)
  if(n<5.91)return mix(1.59,4.29,(n-1.59)/4.32)
  return 4.29+n-5.91
}
export const wordCount=(t:number)=>Math.floor(Math.max(0,Math.min(61,1+(t-events.word(0))*60/2.18+.000001)))
