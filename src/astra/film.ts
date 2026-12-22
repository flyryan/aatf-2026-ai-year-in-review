import {player} from '../overture/player.ts'
import {Astra} from './feature.ts'
import {duration,cues} from './cues.ts'

player({length:duration,cues,score:'astra/score.m4a',playLabel:'Play film',load:Astra.load})
