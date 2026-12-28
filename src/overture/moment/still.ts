// The paused picture as a file: the film draws the moment again, larger, on its own canvas, and
// goes back to the size of the window. Nobody sees more of it than a picture that is sharper for
// an instant.
import type {Remote} from '../player.ts'
import {fewer} from '../shape.ts'

// As large as 3840 by 2160 allows, in the shape of the window. A phone or a tablet has less memory
// and gets every dot of its own screen, which is more than the film uses while it plays.
export function size(w:number,h:number,dots:number,touch:boolean):[number,number]{
  const [long,short]=w>h?[w,h]:[h,w],k=Math.min(3840/long,2160/short)
  return fewer(w,h,touch?Math.min(k,Math.max(2,dots)):k)
}
// The canvas that shows the film now. The landing and the credits have their own.
export const shown=()=>[...document.querySelectorAll<HTMLCanvasElement>('#hall,#landing,#screen')].findLast(c=>!c.hidden)!

const frames=async(n:number)=>{while(n--)await new Promise(requestAnimationFrame)}
// A few dots of the whole picture, in the same turn in which it was drawn: a 3D canvas keeps it no longer.
function glimpse(){
  const el=document.createElement('canvas'),c=el.getContext('2d',{willReadFrequently:true})!
  el.width=32;el.height=18;c.imageSmoothingQuality='high'
  c.drawImage(shown(),0,0,32,18)
  return c.getImageData(0,0,32,18).data
}
const apart=(a:Uint8ClampedArray,b:Uint8ClampedArray)=>a.reduce((n,v,i)=>n+Math.abs(v-b[i]),0)/a.length
export interface Still{blob:Blob,width:number,height:number}
// Without `to` it has the size in which the film plays.
export async function still(film:Remote,to?:{width:number,height:number}):Promise<Still|undefined>{
  const draw=()=>to?film.again(to.width,to.height):film.again()
  // What the button says has to be on the screen before the page is busy.
  await frames(2)
  try{
    if(!film.again())return
    const before=glimpse()
    if(!draw())return
    // The first picture in a new size can lack a hair where the card ends what it paints together.
    // The next one has everything (player.ts).
    await frames(2)
    if(!draw())return
    // The browser can stop its graphics at any time. The canvas is dark then, and nobody keeps that.
    if(apart(before,glimpse())>12)return
    // At once, and not with toBlob: Chrome packs that in its spare time, and a page that has none
    // waits up to seven seconds.
    const canvas=shown(),{width,height}=canvas,text=canvas.toDataURL('image/jpeg',.95)
    film.again()
    const blob=new Blob([Uint8Array.from(atob(text.slice(text.indexOf(',')+1)),x=>x.charCodeAt(0))],{type:'image/jpeg'})
    return blob.size?{blob,width,height}:undefined
  }finally{film.again()}
}

// On an iPhone or iPad a picture belongs among the photos, and only the share sheet leads there.
export async function keep({blob}:Still,name:string,apple:boolean):Promise<'kept'|'left'|'ask'>{
  if(apple){
    const files=[new File([blob],name,{type:blob.type})]
    if(navigator.canShare?.({files})){
      try{await navigator.share({files});return 'kept'}catch(e){
        const {name:why}=e as DOMException
        if(why==='AbortError')return 'left'
        // The drawing took longer than a press counts. The next one opens the sheet at once.
        if(why==='NotAllowedError')return 'ask'
      }
    }
  }
  const link=document.createElement('a'),url=URL.createObjectURL(blob)
  link.href=url;link.download=name;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),60_000)
  return 'kept'
}
