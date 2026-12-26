import {script,unseen} from '../previously/ahead.ts'
import {player} from '../previously/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {peek} from '../overture/peek.ts'
import {controls} from '../overture/controls.ts'
import {rewind} from '../previously/timeline.ts'
import times from '../previously/times.json' with {type:'json'}
import {parts} from './parts.ts'
import {paperTown} from '../breakdown/enter.ts'
import {deciding,extra,listen,part,pieces,sound} from '../ending/join.ts'
import {length,start} from './timing.ts'

type Months=typeof import('./months.ts')
// The site has them in a script of their own. Everywhere else they are part of this one.
async function months(){
  if(!import.meta.env.VITE_ENDING_APART)return import('./months.ts')
  await unseen()
  return import(/* @vite-ignore */ script!) as Promise<Months>
}

function open(){
  const review=!!document.getElementById('chapters')
  // Where the film ends with December, nothing leads to what comes after it.
  if(!extra)for(const el of document.querySelectorAll('[data-ending]'))el.remove()
  const notes=chapterNotes()
  const more=controls(parts(rewind?times.lead:0,extra,pieces))
  peek(more.at)
  paperTown()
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
