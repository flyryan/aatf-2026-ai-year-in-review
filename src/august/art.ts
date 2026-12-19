import {loadCels} from '../overture/stream.ts'
export const names=["earth","calendar","ring","cloudport","arcade","track","chronograph","isolation","clinic","thames","cyclone","handset","viaduct","editor","tray"] as const
export type AugustArt=Record<(typeof names)[number],HTMLImageElement> & {passenger:HTMLImageElement}
export const augustArt=()=>loadCels('august',names)
