import {hits,pitches} from '../../astra/cues.ts'
import {melody} from '../../astra/score/program.ts'
import solos from '../../../art/astra/solos.json' with {type:'json'}
import type {Step} from '../../overture/shaders.ts'
import {beats as pool} from '../pool/clock.ts'
import {at,lasts as long} from '../timing.ts'

// Everything here is in seconds since the station began, on the film's beat of
// 0.4 s. Astra's film is cut on its own bar lines and always runs at its own
// speed, so the picture, the notes and the sound are the same moment.
export const lasts=long.films
export const cuts=[
  // until, and where Astra's film is at that station's zero.
  {id:'glass',from:0,until:5.6,shift:0},
  {id:'bells',from:5.6,until:8,shift:4.8},
  {id:'train',from:8,until:11.2,shift:8},
  {id:'harp',from:11.2,until:12.8,shift:17.6},
  {id:'song',from:12.8,until:17.6,shift:32}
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
export const whale={from:12.8,out:13.8,dive:16.8,gone:17.9}
// The ring of that dive gets to the sheet of paper.
export const reached=17.2

// The page that belongs to each film opens beside it, and works: Astra's out of
// the film's own pane, Claude's as a window that we see the town through.
export const windows=[4.8,17.6] as const

// Claude's half. `folds` opens the sheet, `write` puts the first words down. Then
// one word of the poem a beat, each with what it makes.
export const town={
  folds:[16,17.6],write:[17.6,18.6],hill:18,house:18.4,light:18.8,
  road:[19.2,20.4],bridge:19.6,school:20,shop:20.4,row:[20.6,20.7,20.8,20.9,21.1,21.2],tree:[20.8,21.8],moon:[21.2,22],
  street:31.6,inside:[32.5,34.4],lines:[32.35,32.75],window:34.5,snow:34.8,rise:36.8
} as const
// The house comes off its hill and unfolds to the flat sheet it was cut from. A
// hand pulls it together again, and it goes back.
export const fold={lift:22,flat:22.9,back:23.3,stands:24.6,down:25.2} as const
// The scene view: we go through the window, the lamp and the paper camera come
// down, it goes to three more marks and rests on each, and then its picture is ours.
export const scene={from:25.2,set:26.2,moves:[26.8,28,29.2],takes:.8,become:[30.4,31.6]} as const

// One piece of the preparation takes the time of two frames. While the film is
// running it waits for a calm moment of the station before: the note about the
// pool is being read, or its plan. A clock that stands still belongs to a jump or
// a render job. Nothing waits there. `now` is the clock of the hall, 100 s ahead
// of the credits.
const quiet=[[pool.plan+.4,pool.whole-.3]] as const
export function *calm(now:{readonly value:number},real=()=>performance.now()):Generator<Step>{
  let seen=NaN,since=0
  for(;;){
    const t=now.value-100-at.pool
    if(t<pool.under-1.6||t>quiet[0][1]||quiet.some(([a,b])=>t>=a&&t<=b))return
    if(t!==seen){seen=t;since=real()}
    else if(real()-since>250)return
    yield 'wait'
  }
}
