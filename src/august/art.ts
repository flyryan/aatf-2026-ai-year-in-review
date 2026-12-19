import {loadCels} from '../overture/stream.ts'
export const names=["earth","calendar","ring","cloudport","skylight","arcade","track","chronograph","isolation","clinic","thames","cyclone","handset","causeway","editor","tray","interpreter","wave","lookout"] as const
export type AugustArt=Record<(typeof names)[number],HTMLImageElement> & {passenger:HTMLImageElement,board:HTMLImageElement,plaster:HTMLImageElement}
export const augustArt=()=>loadCels('august',names)
