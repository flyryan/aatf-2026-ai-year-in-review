import type {Options,Town} from './api.ts'

// The desk without a live town. The picture of it is an <img> underneath, so
// all this does is keep time while the poem is read out.
export function still({frame}:Pick<Options,'frame'>):Town{
  let next=0
  const nothing=()=>{}
  function stop(){cancelAnimationFrame(next);next=0}
  return {
    flat:true,
    play(beat){
      stop()
      const tick=()=>{next=requestAnimationFrame(tick);frame(beat())}
      next=requestAnimationFrame(tick)
    },
    stop,dispose:stop,
    typed:()=>[],pick:()=>undefined,
    print:()=>Promise.reject(Error('Nothing to print without the town')),
    resize:nothing,tool:nothing,toggle:nothing,orbit:nothing,zoom:nothing,lens:nothing,
    fold:nothing,seek:nothing,reset:nothing,still:nothing,awake:nothing
  }
}
