import {Matrix4,Mesh,Vector3,type Object3D,type ShaderMaterial,type WebGLRenderer} from 'three'

// The hall works in linear light. Both films were painted in the values that
// a screen shows.
export const light=/* glsl */`
vec3 toLight(vec3 c){c=max(c,0.);return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
`
// At the rim of something steep the middle of a pixel can lie outside the
// triangle, and what the shader works out there may be no number any more. The
// glow would spread it over the picture for one frame, so it stays dark.
const sound='if(any(equal(floatBitsToUint(gl_FragColor)&uvec4(0x7f800000u),uvec4(0x7f800000u))))gl_FragColor=vec4(0.,0.,0.,1.);'
// Such a point can also be a number, and a huge one. `gl_FragCoord.w` is one over
// the distance: it says when the point has slid out to the horizon or past it.
// Nothing of either film stands further away than 80 m.
const inside=(s:string)=>s.replace(/void main\(\)\s*{/,'void main(){\n  if(gl_FragCoord.w<1./80.)discard;')
// A set from one of the films, standing in the hall at another size. Its
// shaders go on thinking in the units they were written in: `into` leads from
// there into the hall, `out` leads back.
export class Place{
  readonly into={value:new Matrix4()}
  readonly out={value:new Matrix4()}
  readonly far={value:1}
  // How brightly it stands in the hall.
  readonly dim={value:1}
  set(m:Matrix4){
    this.into.value.copy(m);this.out.value.copy(m).invert()
    this.far.value=1/new Vector3().setFromMatrixColumn(m,0).length()
  }
  private readonly known=new Set<ShaderMaterial>()
  // `edit` can change the text of a shader once more before it is compiled.
  move(o:Object3D,edit?:(fragment:string)=>string){
    o.traverse(p=>{
      const m=(p as Mesh).material as ShaderMaterial|undefined
      // What only draws a shadow already thinks in the hall's metres.
      if(!m?.isShaderMaterial||!m.allowOverride||this.known.has(m))return
      this.known.add(m)
      const eye='(outOf*vec4(cameraPosition,1.)).xyz'
      const swap=(s:string)=>s.replace(/\bmodelMatrix\b/g,'(outOf*modelMatrix)').replace(/\bviewMatrix\b/g,'(viewMatrix*into)')
        .replace(/\bcameraPosition\b/g,eye).replace(/length\(v\.xyz\)/g,'(length(v.xyz)*farther)')
      const head='uniform mat4 into;uniform mat4 outOf;uniform float farther;uniform float dim;\n'
      m.vertexShader=head+swap(m.vertexShader)
      const f=inside(swap(m.fragmentShader)).replace(/}\s*$/,`gl_FragColor.rgb=toLight(gl_FragColor.rgb)*dim;
        ${sound}}`)
      m.fragmentShader=head+light+(edit?edit(f):f)
      m.uniforms.into=this.into;m.uniforms.outOf=this.out;m.uniforms.farther=this.far;m.uniforms.dim=this.dim
      m.needsUpdate=true
    })
  }
}
// Each film starts a renderer of its own on the hall's context and needs it for
// a moment only. Three.js leaves things on the card when a renderer goes, so
// whatever is made while the context is lent out is noted and taken back.
const kinds=['Texture','Framebuffer','Buffer','Renderbuffer','VertexArray','Program','Shader'] as const
export class Loan{
  private readonly g:WebGL2RenderingContext
  private readonly made=kinds.map(()=>new Set<object>())
  private over=false
  constructor(private readonly r:WebGLRenderer){this.g=r.getContext() as WebGL2RenderingContext}
  use<T>(work:(g:WebGL2RenderingContext)=>T):T{
    const {g,made}=this,own=g as unknown as Record<string,((...a:unknown[])=>object)|undefined>
    // Its first textures must not find the switches still on that the last
    // picture needed.
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    kinds.forEach((kind,i)=>{
      const create=own['create'+kind]!,free=own['delete'+kind]!
      own['create'+kind]=(...a)=>{const x=create.apply(g,a);made[i].add(x);return x}
      own['delete'+kind]=(...a)=>{made[i].delete(a[0] as object);return free.apply(g,a)}
    })
    try{return work(g)}finally{for(const kind of kinds){delete own['create'+kind];delete own['delete'+kind]}}
  }
  back(renderer?:WebGLRenderer){
    if(this.over)return
    this.over=true
    if(renderer)this.use(()=>renderer.dispose())
    const own=this.g as unknown as Record<string,(x:object)=>void>
    kinds.forEach((kind,i)=>{for(const x of this.made[i])own['delete'+kind](x);this.made[i].clear()})
    this.r.resetState()
  }
}
