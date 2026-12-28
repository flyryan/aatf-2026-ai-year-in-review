import {RedFormat,type Texture,type WebGLRenderer} from 'three'
import type {Step} from './shaders.ts'
import {decoded} from '../glass/cut.ts'

type Known={__version?:number,__webglTexture?:WebGLTexture}
// Points in one step: two to four milliseconds in Safari.
const most=1<<20

// A bitmap or a canvas that goes to the graphics card has to come back from Safari's drawing
// process first, and the page waits for it: 10 to 26 milliseconds for 2048 x 2048 points, longer
// while that process is busy. Read from a small canvas in the page's own memory the same points
// cost a tenth of that. They are the same to the byte, as long as the picture is opaque.
// Until the last strip has arrived Three.js takes the texture for one that is still to be sent, so
// whoever draws it earlier gets all of it from the picture itself.
export function* inBytes(r:WebGLRenderer,t:Texture):Generator<Step>{
  const from=t.image as HTMLImageElement|HTMLCanvasElement,file=from instanceof HTMLImageElement
  if(file)yield* decoded(from)
  const w=file?from.naturalWidth:from.width,h=file?from.naturalHeight:from.height
  const g=r.getContext() as WebGL2RenderingContext,rows=Math.max(1,Math.floor(most/w)),red=t.format===RedFormat
  const known=()=>r.properties.get(t) as Known
  t.source.dataReady=false;r.initTexture(t);t.source.dataReady=true;t.needsUpdate=true
  const room=known().__webglTexture;yield 'work'
  const pad=file?document.createElement('canvas'):undefined
  if(pad){pad.width=w;pad.height=Math.min(rows,h)}
  const c=(pad??from as HTMLCanvasElement).getContext('2d',pad&&{willReadFrequently:true}) as CanvasRenderingContext2D
  try{
    for(let y=0;y<h;y+=rows){
      // The card was lost, or somebody drew it and sent all of it.
      if(known().__webglTexture!==room||known().__version===t.version)return
      const n=Math.min(rows,h-y)
      if(pad){c.globalCompositeOperation='copy';c.drawImage(from,0,y,w,n,0,0,w,n)}
      const points=c.getImageData(0,pad?0:y,w,n).data,bytes=packed(points,w,n,red,t.flipY)
      r.state.bindTexture(g.TEXTURE_2D,room!)
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
      g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
      g.texSubImage2D(g.TEXTURE_2D,0,0,t.flipY?h-y-n:y,w,n,red?g.RED:g.RGBA,g.UNSIGNED_BYTE,bytes)
      if(y+n===h){
        if(t.generateMipmaps)g.generateMipmap(g.TEXTURE_2D)
        known().__version=t.version;(r.properties.get(t.source) as Known).__version=t.source.version
      }
      yield 'work'
    }
  }finally{if(pad)pad.width=pad.height=0}
}
// All four colours or only the red, the last row first if it is to be turned over.
export function packed(points:Uint8ClampedArray,w:number,n:number,red:boolean,turn:boolean){
  const row=(r:number)=>(turn?n-1-r:r)*w
  if(red){
    const out=new Uint8Array(w*n)
    for(let r=0;r<n;r++)for(let i=r*w*4,o=row(r),end=o+w;o<end;o++,i+=4)out[o]=points[i]
    return out
  }
  const out=new Uint8Array(w*n*4)
  for(let r=0;r<n;r++)out.set(points.subarray(r*w*4,(r+1)*w*4),row(r)*4)
  return out
}
