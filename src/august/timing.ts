import {length as start} from '../july/timing.ts'
import {ease, mix} from '../overture/paint.ts'
import cues from '../../art/august/cues.json' with {type:'json'}

export {cues}
export const august={start,astra:0,storm:6,codex:12,line:20,editor:26,sign:32,work:38,
  watermark:46,hold:52,arc:58,race:64,chip:70,network:76,sight:84,patient:88.75,end:92} as const
export const length=start+august.end
export const signTime=(t:number)=>(t-cues.greeting.start)*cues.greeting.speed
export const signs=cues.greeting.strokes.map(s=>cues.greeting.start+s/cues.greeting.speed)
// The camera sees each gesture first. Recognition and its accompanying
// notes follow a little later, in the order the signs were made.
export const words=signs.map(t=>t+cues.greeting.recognition)
export const beat=60/cues.tempo
export const marks=[august.astra,august.storm,august.codex,august.line,august.editor,august.sign,august.work,
  august.watermark,august.hold,august.arc,august.race,august.chip,august.network,august.sight,august.patient,august.end] as const
export const display=(at:number,next:number)=>{
  // The phone passes behind the caption area on its way into frame.
  // Wait until the signer's face clears that area before setting type.
  const from=at===0?.64:at===august.sign?at+.25:at+.02, last=next===august.end
  // Clear the headline before there is nothing but sky in the frame.
  if(at===august.editor)return {from,full:from+.36,until:30.65,hidden:31.22}
  return {from,full:from+.36,until:last?next:next-.39,hidden:last?next+.5:next-.02}
}

export const leaves=Array.from({length:cues.sheets},(_,i)=>mix(cues.flip,cues.stop,i/(cues.sheets-1)))
export const spokenBound=(t:number)=>mix(41.6,67.2,ease(cues.starlight[0],cues.starlight[1],t))
export const gameCount=(t:number)=>Math.round(183*ease(58.47,cues.board,t))
export const raceTimes={old:394.40,now:141.64}
export const feet=(t:number)=>(t-cues.foot)/(beat*.5)
export const clockText=(t:number)=>{
  const hundredths=Math.round(t*100)
  return Math.floor(hundredths/6000)+':'+String(Math.floor(hundredths/100)%60).padStart(2,'0')+'.'+String(hundredths%100).padStart(2,'0')
}
const {first,next,rate,start:go,again}=cues.chip
// One compressed time scale on both machines, with a real hold on each result.
export function watch(t:number){
  const second=t>=again
  const end=second?next:first,begin=second?again:go
  const rewind=second?0:ease(again-.69,again-.056,t)
  const elapsed=Math.max(0,Math.min(end,(t-begin)*rate))*(1-rewind)
  return {second,elapsed,progress:elapsed/first,rewind,done:t>=begin+end/rate&&rewind===0}
}
