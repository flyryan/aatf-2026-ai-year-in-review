import type {C} from '../../overture/paint.ts'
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
// The pixels of a sheet. What was just drawn on it is still under way, and who
// reads it at once stands still until it is there. One picture later it is.
export function *pixels(c:C):Generator<Step,Uint8ClampedArray>{
  yield 'wait'
  const {data}=c.getImageData(0,0,c.canvas.width,c.canvas.height)
  yield 'work'
  return data
}
// For whoever can't wait: all of it at once. What needs a turn of the browser never comes here,
// and would hold up the page for good.
export function now<T>(steps:Generator<Step,T>):T{
  let s=steps.next()
  for(let waits=0;!s.done;s=steps.next()){
    waits=s.value==='wait'?waits+1:0
    if(waits>99){steps.return(undefined as T);throw Error('Waits for the browser, all at once')}
  }
  return s.value
}
// A sheet whose pixels are read back. It never goes to the graphics card.
export function flat(w:number,h:number){
  const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h)
  return c.getContext('2d',{willReadFrequently:true})!
}
