import {player} from '../overture/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {length as aprilStart} from '../march/reel.ts'
import {prepareGame} from '../march/play.ts'
import {April,length} from './reel.ts'
import {cues} from './captions.ts'

// Only the hosted cover leads with the full film.
const review=document.getElementById('chapters')!==null
player({
  length,cues,score:'april/score.m4a',
  playLabel:review?'Play film':'Play April',startAt:review?0:aprilStart,
  async load(canvas){
    const film=await April.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
