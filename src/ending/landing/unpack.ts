import {ahead} from '../../overture/plates.ts'
import type {Step} from '../../overture/shaders.ts'
import {sheet} from '../../overture/paint.ts'
import {cut,whole} from '../../glass/cut.ts'

// Large paintings, unpacked away from the page before a frame needs them, and
// kept as long as somebody watches. Without this the first frame of a scene waits
// for the picture.
export class Unpacked{
  private held=new Map<HTMLImageElement,(t:number)=>void>()
  holds(images:readonly HTMLImageElement[]){return images.every(im=>this.held.has(im))}
  // One of them is not needed any more.
  drop(image:HTMLImageElement){this.held.get(image)?.(-1e9);this.held.delete(image)}
  // From here on whoever draws them takes the files again.
  close(){for(const update of this.held.values())update(-1e9);this.held.clear()}
  // Chrome shrinks a picture by steps of two and keeps the step it needed first. For
  // the ones named in `steady`, close to such a step, a jump would show another copy
  // than playing does. They lie on a canvas of their own. Only small ones: large
  // canvases, opened and closed three times, bring Chrome down.
  *open(images:readonly HTMLImageElement[],steady:readonly HTMLImageElement[]=[]):Generator<Step>{
    for(const image of images)if(!this.held.has(image)){
      let bitmap=yield* whole(image),kept=false
      try{
        if(steady.includes(image)){
          const w=bitmap.width,h=bitmap.height,rows=Math.max(8,Math.floor(180000/w)),c=sheet(w,h),file=bitmap
          bitmap=Object.assign(c.canvas,{close(){c.canvas.width=c.canvas.height=1}}) as unknown as ImageBitmap
          try{
            for(let y=0;y<h;y+=rows){const strip=yield* cut(file,y,w,Math.min(rows,h-y));c.drawImage(strip,0,y);strip.close();yield 'work'}
          }finally{file.close()}
        }
        const ready=bitmap
        // The film's own store of unpacked pictures: its code finds them there.
        const update=ahead([[0,1e9,image]],async()=>ready)
        update(-1);this.held.set(image,update);kept=true
        yield 'wait'
      }finally{if(!kept)bitmap.close()}
    }
  }
}
