import {player} from '../overture/player.ts'
import {chapterNotes} from '../overture/chapters.ts'
import {prepareGame} from '../march/play.ts'
import {length as start} from '../april/reel.ts'
import {May,length} from './reel.ts'
import {cues} from './captions.ts'

player({
  length,cues,score:'may/score.m4a',playLabel:'Play May',startAt:start,
  async load(canvas){
    const film=await May.load(canvas)
    prepareGame(film.playset)
    return film
  },
  ...chapterNotes()
})
