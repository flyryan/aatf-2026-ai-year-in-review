import {loadCels} from '../overture/stream.ts'
import type {Art} from '../may/art.ts'
export const cels=['engine','canopy','coach','river','concourse','watch','cylinders','workroom','machine','floor','hand-left','hand-left-shade','hand-right','hand-right-shade','chip','bench','panel','sensor','listening',
  'yard','yard-iron','yard-engine','yard-coach','yard-lamps','yard-mast','yard-bridge','yard-clear','yard-dawn','yard-noon','yard-dusk','yard-steam'] as const
export type JuneArt=Art & Record<Exclude<(typeof cels)[number],'chip'>,HTMLImageElement> & {chip:HTMLImageElement|ImageBitmap}
export const juneArt=()=>loadCels('june',cels)
