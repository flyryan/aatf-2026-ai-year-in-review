import {player} from '../overture/player.ts'
import {Riemann} from './feature.ts'
import {excerpt} from './interview.ts'
import {length,cues} from './story.ts'

player({length,cues,excerpt,score:'riemann/score.m4a',playLabel:'Play film',load:Riemann.load})
