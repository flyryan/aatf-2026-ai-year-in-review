import {duration,hits,pitches,step} from '../cues.ts'

// Start just before a pickup so a listener jumping to a passage can
// hear the attack. The wheel and strings both lead the downbeat.
const movements=[
  [0,'Pencil and glass','Skunky taps five rising notes. The water plays them back.'],
  [9.6,'The bell towers','The bells play the same five notes an octave lower.'],
  [15.6,'Night express','Each wheel turns four times in three beats. Listen for the puffs of steam.'],
  [23.9,'The harp bridge','The last sixteen strings ring out in a second and a half.'],
  [31.8,'Below the surface','The splash interrupts the tune. A low call rises through the water.'],
  [42,'The whale’s song','Five chimes. Then the whale sings the tune at half speed while the violins play it backwards.'],
  [51.1,'One last drop','The first rhythm comes back. One tap starts the projector.']
] as const

export const program=movements.map(([start,name,note],i)=>({
  start,name,note,stop:movements[i+1]?.[0]??duration
}))
export const movement=(time:number)=>Math.max(0,program.findLastIndex(m=>time>=m.start))
export const timecode=(time:number)=>'0:'+String(Math.floor(time)).padStart(2,'0')
export type Note=[start:number,pitch:number|null,span:number]
export const beat=4*step
export const bar=4*beat

export function melody(tune:[number,number,number][]):Note[]{
  return tune.filter(([q])=>q*beat<duration).map(([q,pitch,length])=>
    [q*beat,pitch,Math.min(length*beat,duration-q*beat)])
}

// The small crosses are unpitched events. The whale sings one octave
// below the bells and two octaves below the glass.
export const contacts:Note[]=[]
for(const name of Object.keys(hits) as (keyof typeof hits)[]){
  const line=name==='glass'?pitches.reply:pitches[name as keyof typeof pitches]
  for(const [i,t] of hits[name].entries()){
    const pitch=line?line[i]-(name==='song'?12:0):null
    contacts.push([t,pitch,Math.min(.42,(hits[name][i+1]??t+.4)-t)*.82])
  }
}
