// Offline comparison only. No imports from the public film entry points.
import {Film,length,loadArt} from '../overture/film.ts'
import {cues} from '../overture/captions.ts'
import {player} from '../overture/player.ts'
import {windowsOnly} from './window-study.ts'

player({
  length,cues,playLabel:'Play opening',score:'overture/score.m4a',
  load:async el=>new Film(el,await loadArt(),windowsOnly)
})
