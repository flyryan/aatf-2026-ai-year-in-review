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
