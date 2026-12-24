import {player} from '../previously/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {listeningRoom} from '../astra/score/credits.ts'
import {peek} from '../overture/peek.ts'
import {paperTown} from '../breakdown/enter.ts'
import {length,start} from './timing.ts'
import {excerpt} from '../november/feature.ts'
import {December} from './reel.ts'
import {descriptions} from './copy.ts'

const review=!!document.getElementById('chapters')
listeningRoom()
peek()
paperTown()
player({
  length,excerpt,cues:descriptions,score:'december/review.m4a',playLabel:review?'Play film':'Play December',startAt:review?0:start,
  async load(canvas){
    const film=await December.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
