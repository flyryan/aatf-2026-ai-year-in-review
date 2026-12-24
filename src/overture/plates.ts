// Browsers are free to discard a WebP decode long before its scene.
// Decode only the next set, one plate at a time, outside the draw call.
// Unprepared frames, seeks and offline exports always have the original.
const prepared=new WeakMap<HTMLImageElement,ImageBitmap>()
export const source=(image:HTMLImageElement)=>prepared.get(image)??image

type Span=readonly [start:number,end:number,...images:HTMLImageElement[]]
async function decode(image:HTMLImageElement){
  // Reuse the browser's image request, including its decoded pixels.
  await image.decode()
  return createImageBitmap(image)
}

export function ahead(spans:readonly Span[],load=decode){
  const jobs=spans.flatMap(([start,end,...images])=>images.map((image,i)=>{
    const begin=start-3+i*.31
    let pending:Promise<ImageBitmap>|undefined
    return (t:number)=>{
      if(t<begin||t>=end){
        if(pending){
          pending=undefined
          prepared.get(image)?.close()
          prepared.delete(image)
        }
      }else if(!pending&&image.src!==''&&t<start-.45){
        const job=pending=load(image)
        job.then(bitmap=>{
          if(pending!==job){bitmap.close();return}
          // The shot before may still be showing a copy of its own.
          prepared.get(image)?.close()
          prepared.set(image,bitmap)
        },()=>{/* Fall back to the loaded image until the next visit. */})
      }
    }
  }))
  return (t:number)=>{for(const update of jobs)update(t)}
}
