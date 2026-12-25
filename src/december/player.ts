import {player} from '../previously/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {listeningRoom} from '../astra/score/credits.ts'
import {peek} from '../overture/peek.ts'
import {paperTown} from '../breakdown/enter.ts'
import {deciding,extra,joined,listen,part,sound} from '../ending/join.ts'
import {length,start} from './timing.ts'
import {excerpt} from '../november/feature.ts'
import {December} from './reel.ts'
import {descriptions} from './copy.ts'

function open(){
  const review=!!document.getElementById('chapters')
  // Where the film ends with December, nothing leads to what comes after it.
  if(!extra)for(const el of document.querySelectorAll('[data-ending]'))el.remove()
  const notes=chapterNotes()
  listeningRoom()
  peek()
  paperTown()
  player({
    length:length+extra,excerpt,cues:descriptions,score:sound,playLabel:review?'Play film':'Play December',startAt:review?0:start,
    async load(canvas){
      const film=await December.load(canvas),whole=joined(canvas,film)
      prepareGame(film.playset)
      await whole.ready
      return whole.film
    },
    ...notes,part,
    ready(jump,describe){listen(describe);notes.ready(jump)}
  })
}
// Only a browser that has no graphics at this moment lets the player wait.
if(deciding)deciding.then(open)
else open()
