import {player} from '../previously/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {august,length} from './timing.ts'
import {August} from './reel.ts'
import {descriptions} from './captions.ts'

const review=document.getElementById('chapters')!==null
player({
  length,cues:descriptions,score:'august/score.m4a',playLabel:review?'Play film':'Play August',startAt:review?0:august.start,
  async load(canvas){
    const film=await August.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
