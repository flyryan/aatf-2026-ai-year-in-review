import {guard} from './kept.ts'
import {safari} from './paint.ts'
// Browsers are free to discard a WebP decode long before its scene.
// Decode only the next set, one plate at a time, outside the draw call.
// Unprepared frames, seeks and offline exports always have the original.
let prepared=new WeakMap<HTMLImageElement,ImageBitmap>()
export function source(image:HTMLImageElement){
  if(lists.has(image))asked.add(image)
  return prepared.get(image)??image
}
export const held=(image:HTMLImageElement)=>prepared.has(image)

type Span=readonly [start:number,end:number,...images:HTMLImageElement[]]
// Chrome 159 can lose what is in a bitmap made from an <img>, mostly after some
// jumping about in the film. It then draws nothing, or the whole page crashes.
// One made from the file is safe. The file comes out of the browser's own store,
// it is not downloaded again. Only Chrome and its relatives go this way.
export const google=typeof navigator!=='undefined'&&!!navigator.vendor?.startsWith('Google')
async function fromFile(image:HTMLImageElement,options?:ImageBitmapOptions){
  try{
    const reply=await fetch(image.currentSrc||image.src)
    if(reply.ok)return await createImageBitmap(await reply.blob(),options)
  }catch{/* No file to be had: from the element, as everywhere else. */}
  return createImageBitmap(image,options)
}
export const unpack=(...from:[image:HTMLImageElement,options?:ImageBitmapOptions])=>google?fromFile(...from):createImageBitmap(...from)

export async function decode(image:HTMLImageElement){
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

// Where two shots share a picture, the end of the first also closes the bitmap of the second,
// which then draws from the file. That is how these shots look: a small moving part has a
// smoother rim that way. A large background looks the same from both, and there Safari takes 30 to
// 60 milliseconds to unpack the file again in the middle of the move. It is written keep(image).
const kept=new WeakSet<HTMLImageElement>()
export function keep(image:HTMLImageElement){kept.add(image);return image}

// A lost graphics process empties every bitmap at once. The scenes go on from
// their files, and nothing new is prepared before the next process is there.
let heard=false,away=false,losses=0
function listen(){
  if(heard)return
  heard=true
  guard(()=>{prepared=new WeakMap();away=true;losses++},()=>{away=false})
}

// In Chrome the art of every scene is prepared before it (near.ts), and the lists of the months
// only say what is a bitmap of its own there: from a scene that was played up to, not after a
// jump into it. Only what is drawn through source() is meant: a scene that draws the file itself
// passes the list by. `asked` is for one picture of the film. A list that says how to load is for
// something else, and loads.
const lists=new Map<HTMLImageElement,object>()
export const asked=new Set<HTMLImageElement>()
export const listed=(image:HTMLImageElement)=>lists.get(image)
function covers(spans:readonly Span[]){
  const shots=spans.flatMap(([start,end,...images])=>images.map((image,i)=>({image,start,end,begin:start-3+i*.31,mine:undefined as object|undefined})))
  return (t:number)=>{
    for(const shot of shots){
      const {image,mine}=shot,on=t>=shot.begin&&t<shot.end&&(!!mine||t<shot.start-.45)
      if(on===!!mine)continue
      if(on)lists.set(image,shot.mine={})
      else{
        // The end of a shot also ends what the one after it had ready. It goes on from the file,
        // as the bitmaps of the lists do below.
        lists.delete(image)
        shot.mine=undefined
      }
    }
  }
}
export function ahead(spans:readonly Span[],load?:typeof decode){
  if(google&&!load)return covers(spans)
  listen()
  const jobs=spans.flatMap(([start,end,...images])=>images.map((image,i)=>{
    const begin=start-3+i*.31,late=safari&&strips.has(image)
    let pending:Promise<ImageBitmap>|undefined,own:ImageBitmap|undefined,seen=losses
    return (t:number)=>{
      if(t<begin||t>=end||seen!==losses){
        seen=losses
        if(pending){
          // After a loss its bitmap is no longer on the list.
          pending.then(b=>b.close(),()=>{})
          pending=undefined
          if(!kept.has(image)||prepared.get(image)===own){prepared.get(image)?.close();prepared.delete(image)}
          own=undefined
        }
      }else if(!pending&&!away&&image.src!==''&&(late||t<start-.45)){
        const job=pending=(load??decode)(image)
        job.then(bitmap=>{
          if(pending!==job||seen!==losses){bitmap.close();return}
          // The shot before may still be showing a copy of its own.
          prepared.get(image)?.close()
          prepared.set(image,own=bitmap)
        },()=>{/* Fall back to the loaded image until the next visit. */})
      }
    }
  }))
  return (t:number)=>{for(const update of jobs)update(t)}
}
