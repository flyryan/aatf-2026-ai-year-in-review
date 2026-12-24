import {type Object3D,type Texture,type WebGLRenderer,Vector2,Vector3,Vector4,WebGLRenderTarget,HalfFloatType,LinearFilter,
  OrthographicCamera,Mesh,PlaneGeometry,Scene,ShaderMaterial,NoBlending} from 'three'
import {panels,lamps,tone} from './glsl.ts'

// Who lights the hall. A pane says every frame where it stands and how bright
// it is. Its picture is reduced to a few colours on the graphics card, so a
// living picture throws living light.
export interface Panel{
  readonly object:Object3D
  w:number
  h:number
  // How much light it gives: 0 is dark.
  power:number
  picture?:Texture
  raw?:boolean
}
const across=8,down=4,fineX=96,fineY=54
export class Lights{
  private readonly list=new Set<Panel>()
  private readonly ink=new WebGLRenderTarget(across,down*panels,{type:HalfFloatType,depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter})
  private readonly cast=new WebGLRenderTarget(fineX,fineY*panels,{type:HalfFloatType,depthBuffer:false,minFilter:LinearFilter,magFilter:LinearFilter})
  readonly uniforms={
    panelCount:{value:0},
    panelAt:{value:Array.from({length:panels},()=>new Vector4())},
    panelU:{value:Array.from({length:panels},()=>new Vector4(1,0,0,1))},
    panelV:{value:Array.from({length:panels},()=>new Vector4(0,1,0,1))},
    panelInk:{value:this.ink.texture},
    // The same pictures, fine enough to be recognised on the floor.
    panelCast:{value:this.cast.texture},
    lampAt:{value:Array.from({length:lamps},()=>new Vector4(0,-99,0,1))},
    lampInk:{value:Array.from({length:lamps},()=>new Vector3())}
  }
  private readonly scene=new Scene()
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly material=new ShaderMaterial({depthTest:false,depthWrite:false,blending:NoBlending,
    uniforms:{map:{value:null},raw:{value:0},power:{value:1},lod:{value:0},cells:{value:new Vector2()}},
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy*2.,0.,1.);}',
    fragmentShader:`uniform sampler2D map;uniform float raw;uniform float power;uniform float lod;uniform vec2 cells;varying vec2 at;${tone}
      void main(){vec3 c=vec3(0.);
        for(int i=0;i<4;i++)for(int j=0;j<4;j++){
          vec4 s=textureLod(map,at+((vec2(float(i),float(j))+.5)/4.-.5)/cells,lod);
          c+=(raw>.5?light(s.rgb):s.rgb)*s.a;}
        gl_FragColor=vec4(c/16.*power,1.);}`})
  private lamp=0
  // Which place in the list a pane has, so that it does not see itself.
  readonly places=new Map<Panel,number>()
  constructor(){
    const quad=new Mesh(new PlaneGeometry(),this.material);quad.frustumCulled=false
    this.scene.add(quad)
  }
  add(p:Panel){this.list.add(p);return ()=>{this.list.delete(p)}}
  // A small light for this frame only: the tip of the line, a lit gold spot.
  // Say it again in every update. `size` is how far it reaches, in metres.
  spark(at:Vector3|readonly [number,number,number],colour:readonly [number,number,number],size=.5){
    if(this.lamp>=lamps)return
    const {lampAt,lampInk}=this.uniforms,[x,y,z]=at instanceof Vector3?at.toArray():at
    lampAt.value[this.lamp].set(x,y,z,size*size)
    lampInk.value[this.lamp].set(...colour);this.lamp++
  }
  // Before the stations move: last frame's small lights go out.
  clear(){
    this.lamp=0
    for(const v of this.uniforms.lampInk.value)v.set(0,0,0)
  }
  // After they have moved: the brightest six near the camera light the hall.
  expose(r:WebGLRenderer,eye:Vector3){
    const u=this.uniforms,at=new Vector3(),seen:[Panel,number][]=[]
    for(const p of this.list){
      if(p.power<=.002||!p.picture)continue
      let o:Object3D|null=p.object,on=true
      while(o){on&&=o.visible;if(!o.parent&&!(o as Scene).isScene)on=false;o=o.parent}
      if(on)seen.push([p,p.power*p.w*p.h/(4+at.setFromMatrixPosition(p.object.matrixWorld).distanceToSquared(eye))])
    }
    seen.sort((a,b)=>b[1]-a[1])
    // The sixth fades before a seventh takes its place, so that no light jumps.
    const next=seen[panels]?.[1]??0;seen.length=Math.min(seen.length,panels)
    u.panelCount.value=seen.length;this.places.clear()
    const size=new Vector3()
    r.setRenderTarget(this.ink);r.autoClear=false
    seen.forEach(([p,much],i)=>{
      this.places.set(p,i);const share=Math.min(1,(much-next)/(much*.35))
      const m=p.object.matrixWorld.elements
      u.panelAt.value[i].set(m[12],m[13],m[14],1)
      size.set(m[0],m[1],m[2]);const sx=size.length()
      u.panelU.value[i].set(m[0]/sx,m[1]/sx,m[2]/sx,p.w*sx/2)
      size.set(m[4],m[5],m[6]);const sy=size.length()
      u.panelV.value[i].set(m[4]/sy,m[5]/sy,m[6]/sy,p.h*sy/2)
      const {map,raw,power,lod,cells}=this.material.uniforms
      map.value=p.picture;raw.value=p.raw?1:0;power.value=p.power*share
      const width=(p.picture!.image as {width?:number}|undefined)?.width??1
      for(const [t,x,y] of [[this.ink,across,down],[this.cast,fineX,fineY]] as const){
        cells.value.set(x,y);lod.value=p.picture!.generateMipmaps?Math.max(0,Math.log2(width/(x*4))):0
        t.viewport.set(0,i*y,x,y);t.scissor.set(0,i*y,x,y);t.scissorTest=true
        r.setRenderTarget(t);r.render(this.scene,this.camera)
      }
    })
    r.autoClear=true;r.setRenderTarget(null)
  }
  get view(){return [this.scene,this.camera,this.ink] as const}
  dispose(){this.ink.dispose();this.cast.dispose();this.material.dispose();(this.scene.children[0] as Mesh).geometry.dispose()}
}
