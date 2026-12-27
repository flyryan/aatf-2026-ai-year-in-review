import {unpack} from '../overture/plates.ts'
import type {Step} from '../overture/shaders.ts'

// Whoever stops waiting closes what has come and what still comes.
// A file unpacked once, away from the page, to cut strips from. Chrome would
// unpack the <img> again for each strip, 30 to 60 milliseconds every time.
export function *whole(image:HTMLImageElement):Generator<Step,ImageBitmap>{
  const now:{all?:ImageBitmap,failed?:unknown,gone?:boolean}={}
  let given=false
  image.decode().catch(()=>{}).then(()=>unpack(image)).then(b=>{if(now.gone)b.close();else now.all=b},e=>{now.failed=e??Error('picture')})
  try{
    while(!now.all){if(now.failed)throw now.failed;yield 'wait'}
    given=true;return now.all
  }finally{if(!given){now.gone=true;now.all?.close()}}
}
// The same for Safari, which cuts from the file itself: it unpacks that once and keeps it while
// strips are cut. A strip cut from a bitmap would be spoilt on its way to the card. Safari 27.0
// multiplies its colours by their opacity a second time there, and every soft edge gets a grey line.
// (Drawn on a 2D canvas such a strip is right.)
export function *decoded(image:HTMLImageElement):Generator<Step,HTMLImageElement>{
  let there=false
  image.decode().catch(()=>{}).then(()=>{there=true})
  while(!there)yield 'wait'
  return image
}
// Rows y to y+n of it.
export function *cut(from:ImageBitmap,y:number,w:number,n:number):Generator<Step,ImageBitmap>{
  const now:{strip?:ImageBitmap,failed?:unknown,gone?:boolean}={}
  let given=false
  createImageBitmap(from,0,y,w,n).then(b=>{if(now.gone)b.close();else now.strip=b},e=>{now.failed=e??Error('strip')})
  try{
    while(!now.strip){if(now.failed)throw now.failed;yield 'wait'}
    given=true;return now.strip
  }finally{if(!given){now.gone=true;now.strip?.close()}}
}
// The strips of a picture of `h` rows, one after the other. A few are cut ahead: most of the
// time used to go into waiting for each by itself. One a step, because some browsers cut at
// once, on the page's own time.
// Out of a file that could not be unpacked beforehand, each cut may unpack all of it: `few` is 1 then.
export const ahead=4
export function strips(h:number,rows:number,cut:(y:number,n:number)=>Promise<ImageBitmap>,few=ahead){
  const cuts:{strip?:ImageBitmap,failed?:unknown}[]=[];let next=0,gone=false
  return {
    // Whoever takes one closes it.
    *take():Generator<Step,ImageBitmap>{
      for(;next<h&&cuts.length<few;next+=rows){
        const c:typeof cuts[number]={};cuts.push(c)
        cut(next,Math.min(rows,h-next)).then(b=>{if(gone)b.close();else c.strip=b},e=>{c.failed=e??Error('strip')})
        yield 'work'
      }
      const [first]=cuts
      while(!first.strip){if(first.failed)throw first.failed;yield 'wait'}
      cuts.shift();return first.strip
    },
    close(){gone=true;for(const c of cuts)c.strip?.close()}
  }
}
