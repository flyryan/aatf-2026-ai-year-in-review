import {hits,pitches} from '../../astra/cues.ts'
import {melody} from '../../astra/score/program.ts'
import solos from '../../../art/astra/solos.json' with {type:'json'}
import type {Step} from '../../overture/shaders.ts'
import {cues as train} from '../music/place.ts'
import {at} from '../timing.ts'

// Everything here is in seconds since the station began, on the film's beat of
// 0.4 s. Astra's film is cut on its own bar lines and always runs at its own
// speed, so the picture, the notes and the sound are the same moment.
export const lasts=28.8
export const cuts=[
  // until, and where Astra's film is at that station's zero.
  {id:'glass',from:0,until:5.6,shift:0},
  {id:'bells',from:5.6,until:8,shift:4.8},
  {id:'train',from:8,until:9.6,shift:8},
  {id:'harp',from:9.6,until:11.2,shift:19.2},
  {id:'song',from:11.2,until:16,shift:33.6}
] as const
export type Voice='desk'|'solo'|typeof cuts[number]['id']
// The second of Astra's film that its pane shows.
export const heard=(t:number)=>Math.min(51,Math.max(0,t+(cuts.findLast(c=>t>=c.from)??cuts[0]).shift))

export interface Note{at:number,pitch:number,long:number,voice:Voice}
const all:Note[]=[]
for(const {id,from,until,shift} of cuts){
  const inside=(t:number)=>t-shift>=from-.001&&t-shift<until-.001
  hits[id].forEach((t,i)=>{
    if(!inside(t))return
    const row=id==='glass'?pitches.reply:pitches[id]
    all.push({at:t-shift,pitch:row[i],long:Math.min(id==='song'?1.5:.7,(hits[id][i+1]??t+.7)-t),voice:id})
  })
  // The tune of the orchestra over it. A note held across a cut ends there.
  for(const [t,pitch,long] of melody(solos as [number,number,number][]))
    if(pitch!==null&&inside(t))all.push({at:t-shift,pitch,long:Math.min(long,until-(t-shift)),voice:'solo'})
}
for(const t of hits.desk)all.push({at:t,pitch:0,long:.1,voice:'desk'})
export const notes=all.sort((a,b)=>a.at-b.at)
export const taps=notes.filter(n=>n.voice==='glass')

// The whale leaves its picture, crosses the hall and goes under on its fifth note.
export const whale={from:11.2,out:12.2,dive:15.2,gone:16.3}
// The ring of that dive gets to the sheet of paper.
export const reached=15.6

// Claude's half. `folds` opens the sheet, `write` puts the first words down.
export const town={
  folds:[14.4,16],write:[16,17.2],hill:16.4,house:17.6,
  road:[18.4,19.8],school:18.8,shop:19.2,row:[19.6,19.8,20,20.2,20.3,20.4],tree:[20.4,21.6],moon:[20.8,21.8],
  street:22,inside:[22.9,24.8],lines:[23,23.5],window:24.9,snow:25.2,rise:27.2
} as const

// One piece of the preparation takes the time of two frames. While the film is
// running it waits for a calm moment of the station before: the train is drawn
// and has settled, and the next change is still to come. A clock that stands
// still belongs to a jump or a render job. Nothing waits there. `now` is the
// clock of the hall, 100 s ahead of the credits.
export function *calm(now:{readonly value:number},real=()=>performance.now()):Generator<Step>{
  let seen=NaN,since=0
  for(;;){
    const t=now.value-100-at.music
    if(!(t>train.second-2&&t<train.drawn+.6||t>train.third-.4&&t<train.third+1.4))return
    if(t!==seen){seen=t;since=real()}
    else if(real()-since>250)return
    yield 'wait'
  }
}
