import {guard} from './kept.ts'
import {safari} from './paint.ts'
// Browsers are free to discard a WebP decode long before its scene.
// Decode only the next set, one plate at a time, outside the draw call.
// Unprepared frames, seeks and offline exports always have the original.
let prepared=new WeakMap<HTMLImageElement,ImageBitmap>()
export const source=(image:HTMLImageElement)=>prepared.get(image)??image
export const held=(image:HTMLImageElement)=>prepared.has(image)

type Span=readonly [start:number,end:number,...images:HTMLImageElement[]]
// Chrome 159 can lose what is in a bitmap made from an <img>, mostly after some
// jumping about in the film. It then draws nothing, or the whole page crashes.
// One made from the file is safe. The file comes out of the browser's own store,
// it is not downloaded again. Only Chrome and its relatives go this way.
const google=typeof navigator!=='undefined'&&!!navigator.vendor?.startsWith('Google')
async function fromFile(image:HTMLImageElement,options?:ImageBitmapOptions){
  try{
    const reply=await fetch(image.currentSrc||image.src)
    if(reply.ok)return await createImageBitmap(await reply.blob(),options)
  }catch{/* No file to be had: from the element, as everywhere else. */}
  return createImageBitmap(image,options)
}
export const unpack=(...from:[image:HTMLImageElement,options?:ImageBitmapOptions])=>google?fromFile(...from):createImageBitmap(...from)

async function decode(image:HTMLImageElement){
  // Reuse the browser's image request, including its decoded pixels.
  await image.decode()
  return unpack(image)
}

// Bent art is one painting, drawn as many upright strips. Safari takes 20 to 30 milliseconds for
// a hundred of them out of a picture file, in every picture of the film, and next to none out
// of a bitmap (measured in WebKit 26). After a jump into the middle of a scene there was no bitmap
// until its end. So a scene writes cut(image) in its list below, and in Safari the bitmap
// also comes late, a few pictures after the jump. Nothing changes in other browsers.
const strips=new WeakSet<HTMLImageElement>()
export function cut(image:HTMLImageElement){strips.add(image);return image}

// A lost graphics process empties every bitmap at once. The scenes go on from
// their files, and nothing new is prepared before the next process is there.
let heard=false,away=false,losses=0
function listen(){
  if(heard)return
  heard=true
  guard(()=>{prepared=new WeakMap();away=true;losses++},()=>{away=false})
}

export function ahead(spans:readonly Span[],load=decode){
  listen()
  const jobs=spans.flatMap(([start,end,...images])=>images.map((image,i)=>{
    const begin=start-3+i*.31,late=safari&&strips.has(image)
    let pending:Promise<ImageBitmap>|undefined,seen=losses
    return (t:number)=>{
      if(t<begin||t>=end||seen!==losses){
        seen=losses
        if(pending){
          // After a loss its bitmap is no longer on the list.
          pending.then(b=>b.close(),()=>{})
          pending=undefined
          prepared.get(image)?.close()
          prepared.delete(image)
        }
      }else if(!pending&&!away&&image.src!==''&&(late||t<start-.45)){
        const job=pending=load(image)
        job.then(bitmap=>{
          if(pending!==job||seen!==losses){bitmap.close();return}
          // The shot before may still be showing a copy of its own.
          prepared.get(image)?.close()
          prepared.set(image,bitmap)
        },()=>{/* Fall back to the loaded image until the next visit. */})
      }
    }
  }))
  return (t:number)=>{for(const update of jobs)update(t)}
}
