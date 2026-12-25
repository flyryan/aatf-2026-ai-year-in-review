import {type C,sheet} from '../../overture/paint.ts'
import type {Step} from '../../overture/shaders.ts'
import {soften} from './relief.ts'
import {pixels,rest} from './slice.ts'

// A white shape on a clear sheet becomes a soft shadow of one colour. Blurred
// once here, because a canvas shadow is blurred anew in every frame and ends
// in a hairline on some graphics cards.
export function *shadow(shape:C,blur:number,color:string,strength:number):Generator<Step,HTMLCanvasElement>{
  const {width:w,height:h}=shape.canvas,from=yield* pixels(shape),v=new Float32Array(w*h)
  for(let i=0;i<v.length;i++){
    if((i&8191)===0)yield* rest()
    v[i]=from[i*4+3]/255
  }
  const soft=blur>0?(yield* soften({w,h,v},blur)).v:v,out=sheet(w,h),d=out.createImageData(w,h)
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
  for(let i=0;i<v.length;i++){
    if(i%(w*16)===0)yield* rest()
    // The last pixels are clear, whatever the blur left there.
    const x=i%w,y=Math.floor(i/w),rim=Math.min(1,x/4,y/4,(w-1-x)/4,(h-1-y)/4)
    d.data[i*4]=rgb[0];d.data[i*4+1]=rgb[1];d.data[i*4+2]=rgb[2];d.data[i*4+3]=255*soft[i]*strength*rim
  }
  out.putImageData(d,0,0)
  return out.canvas
}
