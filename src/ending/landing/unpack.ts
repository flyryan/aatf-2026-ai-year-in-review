import {ahead} from '../../overture/plates.ts'
import type {Step} from '../../overture/shaders.ts'
import {sheet} from '../../overture/paint.ts'

// Large paintings, unpacked in strips before a frame needs them, and kept as
// long as somebody watches. Without this the first frame of a scene waits for
// the picture, and Chrome picks a copy by what it happened to draw before.
export class Unpacked{
  private held=new Map<HTMLImageElement,(t:number)=>void>()
  get empty(){return !this.held.size}
  // From here on whoever draws them takes the files again.
  close(){for(const update of this.held.values())update(-1e9);this.held.clear()}
  *open(images:readonly HTMLImageElement[]):Generator<Step>{
    for(const image of images)if(!this.held.has(image)){
      const w=image.naturalWidth,h=image.naturalHeight,rows=Math.max(8,Math.floor(180000/w)),c=sheet(w,h);let kept=false
      try{
        // The browser unpacks the file away from the page, or else the first strip does it.
        let ready=false;image.decode().then(()=>{ready=true},()=>{ready=true})
        while(!ready)yield 'wait'
        for(let y=0;y<h;y+=rows){
          const n=Math.min(rows,h-y),now:{strip?:ImageBitmap,failed?:unknown}={}
          createImageBitmap(image,0,y,w,n).then(b=>{now.strip=b},e=>{now.failed=e??Error('strip')})
          while(!now.strip){if(now.failed)throw now.failed;yield 'wait'}
          c.drawImage(now.strip,0,y);now.strip.close()
          yield 'work'
        }
        // The film's own store of unpacked pictures: its code finds them there.
        const whole=Object.assign(c.canvas,{close(){c.canvas.width=c.canvas.height=1}}) as unknown as ImageBitmap
        const update=ahead([[0,1e9,image]],async()=>whole)
        update(-1);this.held.set(image,update);kept=true
        yield 'wait'
      }finally{if(!kept)c.canvas.width=c.canvas.height=1}
    }
  }
}
