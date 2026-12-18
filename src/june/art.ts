import {loadCels} from '../overture/stream.ts'
import type {Art} from '../may/art.ts'
export const cels=['engine','canopy','coach','river','concourse','watch','cylinders','workroom','machine','floor','chip','bench','panel','sensor','listening'] as const
export type JuneArt=Art & Record<Exclude<(typeof cels)[number],'chip'>,HTMLImageElement> & {chip:HTMLImageElement|ImageBitmap}
export const juneArt=()=>loadCels('june',cels)
