import {loadCels} from '../overture/stream.ts'
import type {WindowView} from './vision.ts'

export const common=["earth","calendar","ring","cloudport","skylight","arcade","track","chronograph","isolation","clinic","cyclone","handset","causeway","editor","tray","interpreter","wave"] as const
export const closing=['thames','lookout'] as const
export const names=[...common,...closing] as const

type London=WindowView|Record<(typeof closing)[number],HTMLImageElement>
export type AugustArt=Record<(typeof common)[number],HTMLImageElement> & {
  passenger:HTMLImageElement,board:HTMLImageElement,plaster:HTMLImageElement,london:London
}

// The standalone cut ends at the earlier window painting. The extended
// film goes straight into the flight and never needs that pair of images.
export async function augustArt(beyond?:WindowView){
  const [art,london]=await Promise.all([loadCels('august',common),beyond??loadCels('august',closing)])
  return {...art,london}
}
