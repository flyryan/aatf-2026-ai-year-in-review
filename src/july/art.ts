import {loadCels} from '../overture/stream.ts'
import type {JuneArt} from '../june/art.ts'
export const names=['waterfront','marquee','stadium','passenger','locker','strongroom','door-front','door-back','console','rotunda','armillary','rooftops','foundry','highlands'] as const

export type JulyArt=JuneArt & Record<(typeof names)[number],HTMLImageElement> & {game:HTMLImageElement}
export const julyArt=()=>loadCels('july',names)
