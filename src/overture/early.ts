import {type Part,emptied} from './kept.ts'
import {finish} from './steps.ts'

// Whether paintings can be drawn already. One that is still on its way draws nothing, without a word.
export const there=(...all:CanvasImageSource[])=>all.every(p=>!('complete' in p)||p.complete&&p.naturalWidth>0)

// Something that a scene paints once, in its first picture, and that takes longer than a picture has.
// In the pictures before that the film calls `step`, and `make` goes on to its next yield. Whoever
// comes by a jump gets what is still missing at once. The key says what it was made for, usually the
// size of the picture: for another one it is made anew. `make` is given whatever else came with it.
// Whoever names parts of the film is only seen there (kept.ts).
export function early<T,A extends unknown[]=[]>(make:(...about:A)=>Generator<unknown,T>,drop=(_:T)=>{},...only:Part[]){
  let made:{value:T}|undefined,going:Generator<unknown,T>|undefined,its=''
  const clear=()=>{if(made)drop(made.value);made=going=undefined}
  const start=(key:string,about:A)=>{
    if(key!==its){clear();its=key}
    return going??=make(...about)
  }
  emptied(clear,...only)
  return {
    clear,
    step(key:string,...about:A){
      if(made&&its===key)return
      const now=start(key,about).next()
      if(now.done){made={value:now.value};going=undefined}
    },
    get(key:string,...about:A){
      if(!made||its!==key){made={value:finish(start(key,about))};going=undefined}
      return made.value
    }
  }
}
