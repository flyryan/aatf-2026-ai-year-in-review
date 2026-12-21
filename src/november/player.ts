import {player} from '../previously/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {length,start} from './timing.ts'
import {excerpt} from './feature.ts'
import {November} from './reel.ts'
import {descriptions} from './copy.ts'

const review=!!document.getElementById('chapters')
player({
  length,excerpt,cues:descriptions,score:'november/review.m4a',playLabel:review?'Play film':'Play November',startAt:review?0:start,
  async load(canvas){
    const film=await November.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
