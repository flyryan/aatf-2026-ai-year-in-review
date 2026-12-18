import {player} from '../overture/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {june,length} from './timing.ts'
import {June} from './reel.ts'
import {descriptions} from './captions.ts'

// Keep the standalone proof at June, and the public cover at the opening.
const review=document.getElementById('chapters')!==null
player({
  length,cues:descriptions,score:'june/score.m4a',playLabel:review?'Play film':'Play June',startAt:review?0:june.start,
  async load(canvas){
    const film=await June.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
