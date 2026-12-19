import {player} from '../overture/player.ts'
import {Feature} from './feature.ts'
import {length,cues} from './story.ts'

player({length,cues,score:'september/score.m4a',playLabel:'Play Navier–Stokes',load:Feature.load})
