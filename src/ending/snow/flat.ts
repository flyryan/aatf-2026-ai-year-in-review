import {CustomBlending,AddEquation,Mesh,NoBlending,OneFactor,OneMinusSrcAlphaFactor,OrthographicCamera,PlaneGeometry,Scene,ShaderMaterial,Vector4,WebGLRenderTarget,
  LinearFilter,LinearMipmapLinearFilter,UnsignedByteType,type IUniform,type Points,type WebGLRenderer} from 'three'
import {compile,proof,type Step} from '../../overture/shaders.ts'

export type Box=readonly [x:number,y:number,w:number,h:number]
// A small picture that the graphics card puts together from parts that lie
// there already. `of` is the piece of the drawing it shows, in the drawing's own
// units, y down. Colours are display values, multiplied by what they cover.
export const flatVertex=/* glsl */`
uniform vec4 frame;uniform vec4 box;varying vec2 q;varying vec2 st;
void main(){st=uv;q=box.xy+vec2(uv.x,1.-uv.y)*box.zw;vec2 p=(q-frame.xy)/frame.zw*2.-1.;gl_Position=vec4(p.x,-p.y,0.,1.);}`
export const over={blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,transparent:true,depthTest:false,depthWrite:false} as const
export class Flat{
  readonly map:WebGLRenderTarget
  readonly frame
  private readonly scene=new Scene()
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly renderer:WebGLRenderer
  readonly of:Box
  readonly k:number
  constructor(renderer:WebGLRenderer,of:Box,k:number){
    this.renderer=renderer;this.of=of;this.k=k
    this.map=new WebGLRenderTarget(Math.round(of[2]*k),Math.round(of[3]*k),{type:UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter})
    this.map.texture.anisotropy=8;this.frame={value:new Vector4(...of)}
  }
  add(box:Box,fragmentShader:string,uniforms:Record<string,IUniform>,blend:object=over){
    const m=new Mesh(new PlaneGeometry(1,1),new ShaderMaterial({uniforms:{...uniforms,frame:this.frame,box:{value:new Vector4(...box)}},vertexShader:flatVertex,fragmentShader:'varying vec2 q;varying vec2 st;'+fragmentShader,...over,...blend}))
    return this.put(m)
  }
  put<T extends Mesh|Points>(m:T){m.frustumCulled=false;m.renderOrder=this.scene.children.length;this.scene.add(m);return m}
  draw(){
    const r=this.renderer,before=r.getRenderTarget()
    r.setRenderTarget(this.map);r.setClearColor(0,0);r.clear();r.render(this.scene,this.camera);r.setRenderTarget(before)
  }
  // Its shaders are built and tried out before the film needs them. Whoever only draws it waits
  // for all of them in that picture. If the building is given up halfway, everything goes.
  *ready(all:{dispose():void}):Generator<Step>{
    const views=[[this.scene,this.camera,this.map]] as const;let done=false
    try{yield* compile(this.renderer,views);yield* proof(this.renderer,views);done=true}
    finally{if(!done)all.dispose()}
  }
  dispose(){
    this.map.dispose()
    for(const m of this.scene.children as Mesh<PlaneGeometry,ShaderMaterial>[]){m.geometry.dispose();m.material.dispose()}
  }
}
export const plain={blending:NoBlending} as const
