import {player} from '../overture/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {july,length} from './timing.ts'
import {July} from './reel.ts'
import {descriptions} from './captions.ts'

const review=document.getElementById('chapters')!==null
player({
  length,cues:descriptions,score:'july/score.m4a',playLabel:review?'Play film':'Play July',startAt:review?0:july.start,
  async load(canvas){
    const film=await July.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
