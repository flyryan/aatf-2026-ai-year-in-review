import {Film,length,loadArt} from './film.ts'
import {cues} from './captions.ts'
import {player} from './player.ts'

player({
  length,cues,playLabel:'Play opening',score:'overture/score.m4a',
  load:async el=>new Film(el,await loadArt())
})
