import type {Texture,WebGLRenderer} from 'three'
import type {Step} from './shaders.ts'
import {safari} from './paint.ts'
import {upload} from './shaders.ts'
import {inBytes} from './bytes.ts'
import {decoded,strips} from '../glass/cut.ts'

// About one and a half milliseconds' worth of pixels for Safari.
const most=200000
type Known={__version?:number,__webglTexture?:WebGLTexture}

// Safari unpacks a picture file on the page's own thread when it goes to the graphics card, 20 to
// 35 milliseconds for a large one. So it is unpacked beforehand and goes there in strips, one a
// step: as plain bytes if it is opaque (bytes.ts). Until the last has arrived Three.js takes the
// texture for one that is still to be sent: whoever draws it earlier, or leaves in the middle,
// gets all of it from the file.
// They take about three seconds longer that way. With less than this many seconds left after a
// jump the pictures go whole: a few short stops then, and no long one when the scene begins.
const enough=10
export function* inStrips(r:WebGLRenderer,textures:Iterable<Texture>,left=Infinity,apple=safari):Generator<Step>{
  for(const t of textures){
    const file=t.image as HTMLImageElement
    if(!apple||left<enough||!(file instanceof HTMLImageElement)||t.flipY){yield* upload(r,[t]);continue}
    if(!t.premultiplyAlpha&&(yield* inBytes(r,t,1<<19)))continue
    const now:{whole?:ImageBitmap,strips?:ReturnType<typeof strips>}={};let over=false,failed=false
    try{
      yield* decoded(file)
      // Strips of a bitmap would have their colours multiplied twice (glass/cut.ts), so those that
      // are to be multiplied are cut from the file. For all others Safari would unpack it every time.
      const multiplied=t.premultiplyAlpha,premultiplyAlpha=multiplied?'default':'none'
      if(!multiplied){
        createImageBitmap(file,{premultiplyAlpha}).then(b=>{if(over)b.close();else now.whole=b},()=>{failed=true})
        while(!now.whole&&!failed)yield 'wait'
      }
      if(failed){yield* upload(r,[t]);continue}
      const g=r.getContext() as WebGL2RenderingContext,w=file.naturalWidth,h=file.naturalHeight,rows=Math.max(8,Math.floor(most/w))
      const known=()=>r.properties.get(t) as Known
      t.source.dataReady=false;r.initTexture(t);t.source.dataReady=true;t.needsUpdate=true
      const room=known().__webglTexture;yield 'work'
      const from=now.whole??file
      now.strips=strips(h,rows,(y,n)=>createImageBitmap(from,0,y,w,n,{premultiplyAlpha}))
      const bind=()=>r.state.bindTexture(g.TEXTURE_2D,room!)
      for(let y=0;y<h;y+=rows){
        const strip=yield* now.strips.take()
        // The card was lost, or somebody drew it and sent all of it.
        if(known().__webglTexture!==room||known().__version===t.version){strip.close();break}
        bind()
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
        g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
        g.texSubImage2D(g.TEXTURE_2D,0,0,y,w,Math.min(rows,h-y),g.RGBA,g.UNSIGNED_BYTE,strip);strip.close()
        yield 'work'
        if(y+rows<h)continue
        if(known().__webglTexture!==room||known().__version===t.version)break
        if(t.generateMipmaps){bind();g.generateMipmap(g.TEXTURE_2D)}
        known().__version=t.version;(r.properties.get(t.source) as Known).__version=t.source.version
        yield 'work'
      }
    }finally{over=true;now.strips?.close();now.whole?.close()}
  }
}
