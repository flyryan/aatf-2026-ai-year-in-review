import {resource} from '../overture/film.ts'
import type {Art} from '../may/art.ts'
export const cels=['engine','canopy','coach','river','concourse','watch','cylinders','workroom','machine','floor','chip','bench','panel','sensor'] as const
export type JuneArt=Art & Record<(typeof cels)[number],HTMLImageElement>
export async function juneArt(){
  const set={} as Pick<JuneArt,(typeof cels)[number]>
  await Promise.all(cels.map(async name=>{
    const image=new Image()
    image.src=resource('june/'+name+'.webp')
    await image.decode()
    set[name]=image
  }))
  return set
}
