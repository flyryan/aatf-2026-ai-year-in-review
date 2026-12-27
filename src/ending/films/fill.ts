import {RedFormat,type Texture,type WebGLRenderer} from 'three'
import type {Step} from '../../overture/shaders.ts'
import {unpack} from '../../overture/plates.ts'
import {ahead,strips} from '../../glass/cut.ts'
import {strip as cutFrom} from '../world/send.ts'

const most=200000
// Turned over while it is cut, a strip counts from the top in Chrome and from the
// bottom in WebKit. Asked once, with a picture of two pixels.
let bottom:boolean|undefined
function* fromBottom():Generator<Step>{
  if(bottom!==undefined)return
  const c=document.createElement('canvas');c.width=1;c.height=2
  const g=c.getContext('2d',{willReadFrequently:true})!;g.fillStyle='#fff';g.fillRect(0,0,1,1)
  let strip:ImageBitmap|undefined,failed:unknown
  createImageBitmap(c,0,0,1,1,{imageOrientation:'flipY'}).then(b=>{strip=b},e=>{failed=e??Error('strip')})
  while(!strip){if(failed)throw failed;yield 'wait'}
  g.clearRect(0,0,1,2);g.drawImage(strip,0,0);strip.close()
  bottom=g.getImageData(0,0,1,1).data[0]<128
}
// A texture that one of the films has made for itself goes to the card a strip
// at a time, with every setting it has. Sent whole, the large ones would hold up
// the picture that is playing.
export function* fill(r:WebGLRenderer,t:Texture):Generator<Step>{
  const image=t.image as HTMLImageElement|HTMLCanvasElement
  const w='naturalWidth' in image?image.naturalWidth:image.width,h='naturalHeight' in image?image.naturalHeight:image.height
  // Three.js makes the room for it and believes that it is there.
  t.source.dataReady=false;t.needsUpdate=true;r.initTexture(t);t.source.dataReady=true;yield 'work'
  const g=r.getContext() as WebGL2RenderingContext,rows=Math.max(8,Math.floor(most/w)),format=t.format===RedFormat?g.RED:g.RGBA
  const bind=()=>r.state.bindTexture(g.TEXTURE_2D,(r.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture)
  // Not for a file with `premultiplyAlpha`: Safari 27.0 would multiply it twice (glass/cut.ts). None comes this way today.
  const file='naturalWidth' in image,premultiplyAlpha=t.premultiplyAlpha?'premultiply':'none'
  if(t.flipY&&!file)yield* fromBottom()
  // Whatever is cut and not yet sent, should somebody jump on in the meantime.
  const cut:{strips?:ReturnType<typeof strips>,whole?:ImageBitmap}={};let over=false
  try{
  // A file is unpacked once, away from the page. Cut from the <img>, Chrome on a
  // Mac unpacks all of it again for each strip, 20 to 60 milliseconds every time.
  if(file){
    let failed=false
    image.decode().catch(()=>{}).then(()=>unpack(image,{premultiplyAlpha:'none'})).then(b=>{if(over)b.close();else cut.whole=b},()=>{failed=true})
    while(!cut.whole&&!failed)yield 'wait'
  }
  cut.strips=strips(h,rows,(y,n)=>file?cutFrom(cut.whole??image,y,w,n,t.flipY,premultiplyAlpha):createImageBitmap(image,0,t.flipY&&bottom?h-y-n:y,w,n,{imageOrientation:t.flipY?'flipY':'from-image',premultiplyAlpha}),file&&!cut.whole?1:ahead)
  for(let y=0;y<h;y+=rows){
    const n=Math.min(rows,h-y),strip=yield* cut.strips.take()
    bind()
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
    g.texSubImage2D(g.TEXTURE_2D,0,0,t.flipY?h-y-n:y,w,n,format,g.UNSIGNED_BYTE,strip);strip.close()
    yield 'work'
  }}finally{over=true;cut.strips?.close();cut.whole?.close()}
  if(t.generateMipmaps){bind();g.generateMipmap(g.TEXTURE_2D);yield 'work'}
}
