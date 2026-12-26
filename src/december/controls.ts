// The controls beside Play and the scrubber, with the parts of this film. For the site this is a
// script of its own, so it takes nothing from the film's script but what it is handed.
import {controls,type Own} from '../overture/controls.ts'
import {parts} from './parts.ts'

export const open=(film:Parameters<typeof parts>,own:Own)=>controls(parts(...film),own)
