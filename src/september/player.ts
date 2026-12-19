import {player} from '../previously/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {length,start} from './timing.ts'
import {September} from './reel.ts'
import {descriptions} from './copy.ts'

const review=!!document.getElementById('chapters')
player({
  length,cues:descriptions,score:'september/review.m4a',playLabel:review?'Play film':'Play September',startAt:review?0:start,
  async load(canvas){
    const film=await September.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
