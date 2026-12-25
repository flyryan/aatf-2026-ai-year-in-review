import type {Art} from './art.ts'
import type {Postcard} from '../may/weather.ts'
import {sheet} from '../overture/paint.ts'
import {emptied} from '../overture/kept.ts'

// Decoding these plates doesn't guarantee the browser is ready to paint
// them. Touch one unscaled corner per frame before the page turns. The
// first frame of a direct seek still gets its postcard synchronously.
export function postcard(build:(a:Art)=>Postcard){
  let ready:Postcard|undefined,meadow:HTMLImageElement|undefined,pending:Art|undefined
  emptied(()=>{ready=meadow=pending=undefined})
  function read(a:Art){
    if(!ready||meadow!==a.meadow){
      pending=undefined
      ready=build(a)
      meadow=a.meadow
    }
    return ready
  }
  function prepare(a:Art){
    if(pending===a||meadow===a.meadow)return
    pending=a
    const c=sheet(4,4)
    const plates=[a.meadow,a.coast,a.plaster]
    function next(){
      if(pending!==a)return
      const image=plates.shift()
      if(!image){read(a);return}
      c.drawImage(image,0,0)
      requestAnimationFrame(next)
    }
    next()
  }
  return {read,prepare}
}
