import type {Step} from '../../overture/shaders.ts'

// A small WebGL canvas of its own for the light of the landing: the raking
// light on the page, the window, the fireworks. One canvas, a few programs.
export type Uniform=number|readonly number[]|Texture|{floats:readonly number[]}
export type Texture={readonly texture:WebGLTexture}
type Program={program:WebGLProgram,at:Map<string,WebGLUniformLocation|null>}
const quad=`#version 300 es
in vec2 corner;out vec2 uv;
void main(){uv=corner*.5+.5;gl_Position=vec4(corner,0.,1.);}`

export class Glass{
  readonly canvas=document.createElement('canvas')
  readonly gl:WebGL2RenderingContext
  private programs=new Map<string,Program>()
  private corners:WebGLBuffer
  private square?:WebGLBuffer
  private filled=false
  private gone=false
  constructor(){
    this.canvas.width=this.canvas.height=2
    const gl=this.canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true})
    if(!gl)throw Error('WebGL2')
    this.gl=gl
    this.corners=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,this.corners)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
    gl.disable(gl.DEPTH_TEST)
  }
  // The browser compiles while the scene before plays. Ask for nothing yet.
  compile(name:string,fragment:string,vertex=quad){
    const gl=this.gl,program=gl.createProgram()!
    for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
      const s=gl.createShader(kind)!
      gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(program,s)
    }
    gl.bindAttribLocation(program,0,'corner')
    gl.linkProgram(program)
    this.programs.set(name,{program,at:new Map()})
  }
  ready(name:string){
    const gl=this.gl,{program}=this.programs.get(name)!
    const ext=gl.getExtension('KHR_parallel_shader_compile')
    if(ext&&!gl.isContextLost()&&!gl.getProgramParameter(program,ext.COMPLETION_STATUS_KHR))return false
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)&&!gl.isContextLost())
      throw Error(name+': '+gl.getProgramInfoLog(program)+gl.getAttachedShaders(program)!.map(s=>gl.getShaderInfoLog(s)).join())
    return true
  }
  // A picture goes to the card in strips, one for each step, while the film
  // before is still playing. Its colours arrive multiplied by its opacity:
  // Safari unpacks the whole file again for every strip that shouldn't be.
  *send(image:HTMLImageElement|ImageData,repeat=false):Generator<Step,Texture>{
    const gl=this.gl,data='data' in image?image:undefined,[w,h]='data' in image?[image.width,image.height]:[image.naturalWidth,image.naturalHeight]
    const texture=gl.createTexture()!,rows=Math.max(8,Math.floor(180000/w)),wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE
    const bind=()=>{
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    }
    bind()
    gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(Math.max(w,h)))+1,gl.RGBA8,w,h)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    yield 'work'
    for(let y=0;y<h;y+=rows){
      const n=Math.min(rows,h-y)
      if(data){
        bind();gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,w,n,gl.RGBA,gl.UNSIGNED_BYTE,data.data.subarray(y*w*4,(y+n)*w*4))
      }else{
        const now:{strip?:ImageBitmap,failed?:unknown}={}
        createImageBitmap(image as HTMLImageElement,0,y,w,n).then(b=>{if(this.gone)b.close();else now.strip=b},e=>{now.failed=e??Error('strip')})
        while(!now.strip){if(now.failed)throw now.failed;yield 'wait'}
        bind();gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,gl.RGBA,gl.UNSIGNED_BYTE,now.strip);now.strip.close()
      }
      yield 'work'
    }
    bind();gl.generateMipmap(gl.TEXTURE_2D);yield 'work'
    return {texture}
  }
  size(w:number,h:number){
    if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}
    this.gl.viewport(0,0,w,h)
  }
  clear(){const gl=this.gl;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)}
  use(name:string,uniforms:Record<string,Uniform>){
    const gl=this.gl,p=this.programs.get(name)!
    gl.useProgram(p.program)
    let unit=0
    for(const [key,value] of Object.entries(uniforms)){
      let at=p.at.get(key)
      if(at===undefined)p.at.set(key,at=gl.getUniformLocation(p.program,key))
      if(!at)continue
      if(typeof value==='number')gl.uniform1f(at,value)
      else if('texture' in value){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,value.texture);gl.uniform1i(at,unit++)}
      else if('floats' in value)gl.uniform1fv(at,value.floats as number[])
      else if(value.length===2)gl.uniform2fv(at,value as number[])
      else if(value.length===3)gl.uniform3fv(at,value as number[])
      else if(value.length===4)gl.uniform4fv(at,value as number[])
      else if(value.length===9)gl.uniformMatrix3fv(at,false,value as number[])
      else gl.uniform4fv(at,value as number[])
    }
  }
  fill(mode:'over'|'add'|'none'='none'){
    const gl=this.gl
    this.blend(mode)
    gl.bindBuffer(gl.ARRAY_BUFFER,this.corners)
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.vertexAttribDivisor(0,0)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  // As many quads as asked for; the vertex shader places them. Adds light.
  many(count:number){
    const gl=this.gl
    this.blend('add')
    this.square??=gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER,this.square)
    if(!this.filled){gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);this.filled=true}
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count)
  }
  blend(mode:'over'|'add'|'none'){
    const gl=this.gl
    if(mode==='none'){gl.disable(gl.BLEND);return}
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,mode==='add'?gl.ONE:gl.ONE_MINUS_SRC_ALPHA)
  }
  dispose(){this.gone=true;this.gl.getExtension('WEBGL_lose_context')?.loseContext();this.canvas.width=this.canvas.height=1}
}
