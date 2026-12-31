import {script,unseen} from '../previously/ahead.ts'
import {player} from '../previously/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {peek,small} from '../overture/peek.ts'
import {emptied} from '../overture/kept.ts'
import {later} from '../overture/later.ts'
import {lettered,streaming} from '../overture/stream.ts'
import {again} from '../overture/again.ts'
import {wear} from '../overture/wear.ts'
import line from '../overture/again.css?inline'
import {rewind} from '../previously/timeline.ts'
import times from '../previously/times.json' with {type:'json'}
import {paperTown} from '../breakdown/enter.ts'
import {deciding,extra,listen,part,pieces,sound} from '../ending/join.ts'
import {at,length,start} from './timing.ts'

type Months=typeof import('./months.ts')
// The site has them in a script of their own. Everywhere else they are part of this one.
async function months(){
  if(!import.meta.env.VITE_ENDING_APART)return import('./months.ts')
  await unseen()
  return import(/* @vite-ignore */ script!) as Promise<Months>
}

// So are the controls beside Play and the scrubber.
const apart=document.querySelector<HTMLMetaElement>('meta[name="film-controls"]')?.content
const fetchControls=(before:number)=>import.meta.env.VITE_TOWN_APART
  ?import(/* @vite-ignore */ new URL(apart!,location.href).href+(before?'?retry='+before:'')) as Promise<typeof import('./controls.ts')>
  :import('./controls.ts')

function open(){
  const review=!!document.getElementById('chapters')
  // Where the film ends with December, nothing leads to what comes after it.
  if(!extra)for(const el of document.querySelectorAll('[data-ending]'))el.remove()
  const notes=chapterNotes()
  const more=later(async before=>{
    const {open}=await fetchControls(before)
    return ()=>open([rewind?times.lead:0,extra,pieces,{astra:start+at.astra,opus:start+at.opus}],{small,emptied})
  })
  peek(more.at)
  again(()=>wear(line))
  paperTown()
  // October's notebook is written in these two, in one step while the film runs. Coming from the
  // browser's store only then, they held a picture up for 0.1 seconds. October still asks for them
  // itself, and again if they were lost.
  if(streaming)lettered(['700 40px Caveat','500 40px Newsreader']).catch(()=>{})
  player({
    length:length+extra,cues:[],score:sound,playLabel:review?'Play film':'Play December',startAt:review?0:start,
    async load(canvas){return (await months()).months(canvas)},
    ...notes,part,controls:more.join,
    ready(jump,describe){listen(describe);notes.ready(jump);more.ready(jump)}
  })
}
// Only a browser that has no graphics at this moment lets the player wait.
if(deciding)deciding.then(open)
else open()
