import {player} from '../overture/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {length as aprilStart} from '../march/reel.ts'
import {prepareGame} from '../march/play.ts'
import {April,length} from './reel.ts'
import {cues} from './captions.ts'

player({
  length,cues,score:'april/score.m4a',playLabel:'Play April',startAt:aprilStart,
  async load(canvas){
    const film=await April.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
