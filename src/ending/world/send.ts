import {DataTexture,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace,type ColorSpace,type Texture,type WebGLRenderer} from 'three'
import type {Step} from '../../overture/shaders.ts'

// A picture or a painted canvas goes to the graphics card in strips. All of it
// at once would hold up the film that is playing: Safari needs 6 to 10
// milliseconds for a million pixels.
export interface SendOptions{color?:ColorSpace,mipmaps?:boolean,aniso?:number}
const most=200000
export function* send(r:WebGLRenderer,image:HTMLImageElement|HTMLCanvasElement,{color=SRGBColorSpace,mipmaps=true,aniso=8}:SendOptions={}):Generator<Step,Texture>{
  const w='naturalWidth' in image?image.naturalWidth:image.width,h='naturalHeight' in image?image.naturalHeight:image.height
  const t=new DataTexture(null,w,h)
  t.colorSpace=color;t.generateMipmaps=mipmaps;t.magFilter=LinearFilter;t.minFilter=mipmaps?LinearMipmapLinearFilter:LinearFilter;t.anisotropy=aniso
  // Whoever stops in the middle gets everything back.
  let sent=false,gone=false
  const now:{strip?:ImageBitmap}={}
  try{
    // Three.js only makes the room for it.
    t.source.dataReady=false;t.needsUpdate=true;r.initTexture(t);yield 'work'
    const g=r.getContext() as WebGL2RenderingContext,rows=Math.max(8,Math.floor(most/w))
    const bind=()=>r.state.bindTexture(g.TEXTURE_2D,(r.properties.get(t) as {__webglTexture:WebGLTexture}).__webglTexture)
    for(let y=0;y<h;y+=rows){
      const n=Math.min(rows,h-y);let failed:unknown
      createImageBitmap(image,0,y,w,n,{imageOrientation:'flipY',premultiplyAlpha:'none'}).then(b=>{if(gone)b.close();else now.strip=b},e=>{failed=e??Error('strip')})
      while(!now.strip){if(failed)throw failed;yield 'wait'}
      bind()
      g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
      g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE)
      g.texSubImage2D(g.TEXTURE_2D,0,0,h-y-n,w,n,g.RGBA,g.UNSIGNED_BYTE,now.strip);now.strip.close();now.strip=undefined
      yield 'work'
    }
    if(mipmaps){bind();g.generateMipmap(g.TEXTURE_2D);yield 'work'}
    sent=true
    return t
  }finally{gone=true;if(!sent){now.strip?.close();t.dispose()}}
}
