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
