import {unpack} from '../../overture/plates.ts'
import type {Step} from '../../overture/shaders.ts'

// While the landing gets ready, December is still playing. Long sums rest every
// few milliseconds and leave the frame to the film. What they give is the same
// however often they rest.
let began=0
export function *rest():Generator<Step>{
  if(performance.now()-began<2.6)return
  yield 'work'
  began=performance.now()
}
// For whoever can't wait: all of it at once.
export function now<T>(steps:Generator<Step,T>):T{
  let s=steps.next()
  while(!s.done)s=steps.next()
  return s.value
}
// A sheet whose pixels are read back. It never goes to the graphics card.
export function flat(w:number,h:number){
  const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h)
  return c.getContext('2d',{willReadFrequently:true})!
}
// A file unpacked once, away from the page, to cut strips from. Chrome would
// unpack the <img> again for each strip, 30 to 60 milliseconds every time.
export function *whole(image:HTMLImageElement):Generator<Step,ImageBitmap>{
  const now:{all?:ImageBitmap,failed?:unknown,gone?:boolean}={}
  image.decode().catch(()=>{}).then(()=>unpack(image)).then(b=>{if(now.gone)b.close();else now.all=b},e=>{now.failed=e??Error('picture')})
  try{
    while(!now.all){if(now.failed)throw now.failed;yield 'wait'}
    return now.all
  }finally{now.gone=!now.all}
}
// Rows y to y+n of it.
export function *cut(from:ImageBitmap,y:number,w:number,n:number):Generator<Step,ImageBitmap>{
  const now:{strip?:ImageBitmap,failed?:unknown,gone?:boolean}={}
  createImageBitmap(from,0,y,w,n).then(b=>{if(now.gone)b.close();else now.strip=b},e=>{now.failed=e??Error('strip')})
  try{
    while(!now.strip){if(now.failed)throw now.failed;yield 'wait'}
    return now.strip
  }finally{now.gone=!now.strip}
}
