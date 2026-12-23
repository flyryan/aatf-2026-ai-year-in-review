import {assets} from '../overture/paint.ts'
import {loadCels} from '../overture/stream.ts'
import {plates} from './plates.ts'

export type Art=Record<string,HTMLImageElement>
// Skunky comes from the opening's own cels, with the resting paw from May.
export async function load():Promise<Art>{
  const [desk,paw,own]=await Promise.all([loadCels('overture',assets),loadCels('may',['cheek']),loadCels('opus',plates)])
  await Promise.all(['700 40px Caveat','500 40px Newsreader','600 40px Work'].map(f=>document.fonts.load(f)))
  return {...desk,...paw,...own} as Art
}
// An image element is decoded on the page's own thread, which would hold up
// the scene before. The same file, fetched again from the cache, is not.
export const bitmap=(image:HTMLImageElement,options?:ImageBitmapOptions)=>
  fetch(image.src).then(r=>r.blob()).then(b=>createImageBitmap(b,options)).catch(()=>createImageBitmap(image,options))
