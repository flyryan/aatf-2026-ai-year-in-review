import {assets,safari} from '../overture/paint.ts'
import {lettered,loadCels} from '../overture/stream.ts'
import {plates} from './plates.ts'

export type Art=Record<string,HTMLImageElement>
// Skunky comes from the opening's own cels, with the resting paw from May.
export async function load():Promise<Art>{
  const [desk,paw,own]=await Promise.all([loadCels('overture',assets),loadCels('may',['cheek']),loadCels('opus',plates)])
  await lettered(['700 40px Caveat','500 40px Newsreader','600 40px Work'])
  return {...desk,...paw,...own} as Art
}
// An image element is decoded on the page's own thread, which would hold up
// the scene before. The same file, fetched again from the cache, is not. In
// Safari it is the other way round: a file holds up the page for as long as it
// takes, 27 ms for a large scan on an iPad, and an element that has been
// decoded beforehand for 2. Both give the same bytes there.
export const bitmap=async(image:HTMLImageElement,options?:ImageBitmapOptions)=>{
  if(safari)try{await image.decode();return await createImageBitmap(image,options)}catch{/* From the file, then. */}
  return fetch(image.src).then(r=>r.blob()).then(b=>createImageBitmap(b,options)).catch(()=>createImageBitmap(image,options))
}
