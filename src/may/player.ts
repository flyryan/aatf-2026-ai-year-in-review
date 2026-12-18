import {player} from '../overture/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {length as start} from '../april/reel.ts'
import {May,length} from './reel.ts'
import {cues} from './captions.ts'

// The public cover leads with the whole film and offers each month.
const review=document.getElementById('chapters')!==null
player({
  length,cues,score:'may/score.m4a',playLabel:review?'Play film':'Play May',startAt:review?0:start,
  async load(canvas){
    const film=await May.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
