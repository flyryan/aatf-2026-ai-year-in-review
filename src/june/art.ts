import {resource} from '../overture/film.ts'
import type {Art} from '../may/art.ts'
export const cels=['engine','canopy','coach','river','concourse','watch','cylinders','workroom','machine','floor','chip','bench','panel','sensor','listening'] as const
export type JuneArt=Art & Record<Exclude<(typeof cels)[number],'chip'>,HTMLImageElement> & {chip:HTMLImageElement|ImageBitmap}
export async function juneArt(){
  const set={} as Pick<JuneArt,(typeof cels)[number]>
  await Promise.all(cels.map(async name=>{
    const image=new Image()
    image.src=resource('june/'+name+'.webp')
    await image.decode()
    // The chip also supplies a full-resolution contact mask at startup.
    // Reuse the same pixels under the lens on jumps and in the exports.
    if(name==='chip'&&typeof createImageBitmap==='function'){
      try{set.chip=await createImageBitmap(image);return}
      catch{/* Older WebKit can still draw the original WebP. */}
    }
    set[name]=image
  }))
  return set
}
