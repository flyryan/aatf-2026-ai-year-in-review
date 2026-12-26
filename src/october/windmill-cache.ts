import type {Art} from './art.ts'
import type {Postcard} from '../may/weather.ts'
import {type PaintBreak,spread} from '../overture/stream.ts'
import {sheet} from '../overture/paint.ts'
import {lay} from '../overture/near.ts'
import {finish} from '../overture/steps.ts'
import {emptied} from '../overture/kept.ts'

// Chrome goes on drawing a plate from the largest copy it has had to make. The village is shown
// from the whole plates, so each is drawn once in full size before.
function whole(image:HTMLImageElement){sheet(4,4).drawImage(image,0,0)}

// The village is painted once, before the page turns to it: its plates are unpacked
// first, then it is laid out a piece at a time. The first frame of a direct seek
// gets its postcard at once.
export function postcard(build:(a:Art)=>Generator<unknown,Postcard>){
  let ready:Postcard|undefined,meadow:HTMLImageElement|undefined,pending:{a:Art,done?:Promise<void>}|undefined
  emptied(()=>{ready=meadow=pending=undefined})
  function read(a:Art){
    if(!ready||meadow!==a.meadow){
      pending=undefined
      ready=finish(build(a))
      meadow=a.meadow
    }
    return ready
  }
  async function prepare(a:Art,pause?:PaintBreak):Promise<void>{
    const plates=[a.meadow,a.coast,a.plaster]
    if(meadow===a.meadow)return
    if(!pause){for(const image of plates)whole(image);read(a);return}
    if(pending?.a===a)return pending.done
    const mine:{a:Art,done?:Promise<void>}=pending={a}
    return mine.done=ahead(mine,plates,pause)
  }
  // Ends at its next step once somebody has jumped to the village, or needs another one.
  async function ahead(mine:{a:Art},plates:HTMLImageElement[],pause:PaintBreak){
    const done=await lay(plates)
    try{
      await spread(function*(){
        for(const image of plates){if(pending!==mine)return;whole(image);yield}
        const steps=build(mine.a)
        for(;;){
          if(pending!==mine)return
          const step=steps.next()
          if(step.done){ready=step.value;meadow=mine.a.meadow;return}
          yield
        }
      }(),pause)
    }finally{done();if(pending===mine)pending=undefined}
  }
  return {read,prepare}
}
