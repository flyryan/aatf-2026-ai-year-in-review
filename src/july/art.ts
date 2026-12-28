import {loadCels} from '../overture/stream.ts'
import type {JuneArt} from '../june/art.ts'
export const names=['waterfront','marquee','stadium','passenger','locker','strongroom','door-front','door-back','console','rotunda','rotunda-crown','armillary','rooftops','foundry'] as const
// The marble at the end already holds August's first landscape.
export const next=['causeway'] as const

export type JulyArt=JuneArt & Record<(typeof names)[number],HTMLImageElement> & Record<'game'|(typeof next)[number],HTMLImageElement>
export async function julyArt(){
  const [art,august]=await Promise.all([loadCels('july',names),loadCels('august',next)])
  return {...art,...august}
}
