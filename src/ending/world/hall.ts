import {WebGLRenderer,WebGLRenderTarget,DepthTexture,UnsignedIntType,HalfFloatType,LinearFilter,LinearMipmapLinearFilter,
  Group,Mesh,PlaneGeometry,CylinderGeometry,InstancedMesh,ShaderMaterial,PerspectiveCamera,Matrix4,Vector2,Vector3,type Scene} from 'three'
import {lit,noise} from './glsl.ts'
import type {Lights} from './light.ts'
import {type Air,lighting} from './air.ts'

// The place itself: black water-lacquer under our feet, pillars that lose
// themselves in the dark, and the night outside.
const fog=/* glsl */`
uniform float shown;
vec3 night(vec3 r){
  float up=r.y;
  vec3 c=mix(vec3(.0024,.0058,.0125),vec3(.0011,.0024,.0058),smoothstep(0.,.55,up));
  c+=vec3(.0052,.0118,.0225)*exp(-abs(up)*7.);
  return c*(1.+dusk);
}
vec3 fade(vec3 c,vec3 ray,float d){return mix(night(ray),c,exp(-pow(d*.031,1.7)));}`

const flip=new Matrix4().makeScale(1,-1,1)
// From one pillar to the next.
export const step=6.4
export class Hall{
  readonly group=new Group()
  private readonly mirror=new WebGLRenderTarget(2,2,{type:HalfFloatType,samples:0,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter})
  private readonly camera=new PerspectiveCamera()
  private readonly floor:Mesh<PlaneGeometry,ShaderMaterial>
  private readonly sky:Mesh<PlaneGeometry,ShaderMaterial>
  private readonly pillars:InstancedMesh
  private readonly rails:InstancedMesh
  private readonly shown={value:1}
  constructor(lights:Lights,a:Air){
    this.mirror.depthTexture=new DepthTexture(2,2,UnsignedIntType)
    this.camera.matrixAutoUpdate=this.camera.matrixWorldAutoUpdate=false
    this.camera.layers.set(0);this.camera.layers.enable(2)
    const shared=lighting(lights,a)
    this.sky=new Mesh(new PlaneGeometry(),new ShaderMaterial({depthWrite:false,uniforms:{...shared,shown:this.shown},
      vertexShader:`varying vec3 ray;
        void main(){vec4 q=inverse(projectionMatrix*viewMatrix)*vec4(position.xy*2.,1.,1.);ray=q.xyz/q.w-cameraPosition;gl_Position=vec4(position.xy*2.,.99999,1.);}`,
      fragmentShader:`uniform float dusk;varying vec3 ray;${fog}
        void main(){gl_FragColor=vec4(night(normalize(ray))*shown,1.);}`}))
    this.sky.frustumCulled=false;this.sky.renderOrder=-100
    this.floor=new Mesh(new PlaneGeometry(170,170),new ShaderMaterial({transparent:true,
      uniforms:{...shared,shown:this.shown,mirror:{value:this.mirror.texture},deep:{value:this.mirror.depthTexture},seenFrom:{value:new Matrix4()},near:{value:new Vector2()}},
      vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`uniform sampler2D mirror;uniform sampler2D deep;uniform mat4 seenFrom;uniform vec2 near;uniform vec3 eye;uniform float now;varying vec3 w;
        ${noise}${lit}${fog}
        float away(vec2 q){return near.x*near.y/(near.y-(near.y-near.x)*textureLod(deep,q,0.).r);}
        void main(){
          vec3 ray=w-eye;float d=length(ray);ray/=d;
          float slope=-ray.y,graze=1.-slope;
          // Barely a wave: the lacquer has been still for a long time.
          vec2 p=w.xz;
          vec2 wave=vec2(value(p*1.1+now*.05)-value(p*1.1+9.+now*.05),value(p*1.1+31.-now*.04)-value(p*1.1+47.-now*.04));
          wave+=.35*vec2(value(p*4.3+3.-now*.11)-.5,value(p*4.3+71.+now*.09)-.5);
          vec4 q=seenFrom*vec4(w.x,0.,w.z,1.);
          vec2 at=q.xy/q.w*.5+.5;
          at+=wave*vec2(.0035,.0075)*(1.-exp(-d*.4));
          // The further a thing stands above the floor, the softer its image.
          float gap=max(0.,away(at)-q.w);
          float worn=.72+.56*fbm(p*.9)+.25*fbm(p*7.);
          float rough=clamp(gap/(gap+d)*2.1+.06,0.,1.)*worn;
          float size=float(textureSize(mirror,0).y),lod=log2(1.+rough*size*.017);
          vec3 image=vec3(0.);float total=0.;
          float turn=6.2831*hash(gl_FragCoord.xy+fract(now)*0.);
          for(int i=0;i<7;i++){
            float k=float(i)/6.,a=turn+float(i)*2.4;
            vec2 o=vec2(cos(a)*.55,sin(a)*1.5)*sqrt(k)*rough*.0105;
            float g=1.-.5*k;image+=min(textureLod(mirror,at+o,lod).rgb,vec3(7.))*g;total+=g;
          }
          image/=total;
          // The wide, soft part of the shine: what is above colours the floor.
          vec3 wide=textureLod(mirror,at+vec2(0.,.03),log2(size)-3.6).rgb;
          float shine=mix(.34,.96,pow(graze,3.));
          // Large slabs, laid without a gap you could feel.
          vec2 s=abs(fract(p/vec2(3.2,3.2)+vec2(.5,.13))-.5)*3.2,line=smoothstep(fwidth(p)*1.2+.004,vec2(.002),s);
          float joint=max(line.x,line.y)*smoothstep(26.,4.,d);
          vec3 c=image*shine*(1.-joint*.5)+wide*.07;
          c+=lightAt(vec3(w.x,.0,w.z),vec3(0.,1.,0.),.25)*vec3(.020,.024,.030)*(1.+.5*fbm(p*3.));
          c+=vec3(.0010,.0022,.0044);
          gl_FragColor=vec4(fade(c,ray,d),shown);
        }`}))
    this.floor.rotation.x=-Math.PI/2;this.floor.layers.set(1);this.floor.renderOrder=-90
    // Pillars in two rows, further apart than any picture is wide.
    const stone=(k:number)=>new ShaderMaterial({uniforms:{...shared,shown:this.shown},defines:{RAIL:k},
      vertexShader:'varying vec3 w;varying vec3 n;varying vec3 o;void main(){o=position;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`uniform float now;varying vec3 w;varying vec3 n;varying vec3 o;${noise}${lit}${fog}
        void main(){
          vec3 ray=w-cameraPosition;float d=length(ray);ray/=d;vec3 m=normalize(n);
          #if RAIL==0
          // Fluted, so that light finds an edge to run along.
          float a=atan(o.x,o.z)*18.,flute=cos(a);m=normalize(m+vec3(o.z,0.,-o.x)*sin(a)*.5);
          vec3 base=vec3(.030,.040,.058)*(.72+.28*flute);
          #else
          vec3 base=vec3(.10,.072,.034);
          #endif
          vec3 c=lightAt(w,m,.15)*base*1.6+seen(w,reflect(ray,m),.35,-1)*base*3.2;
          c+=vec3(.0008,.0019,.0040)*(1.+.8*m.x*sign(-w.x));
          gl_FragColor=vec4(mix(night(ray),fade(c,ray,d*.62),shown),1.);
        }`})
    const rows=15,m=new Matrix4()
    this.pillars=new InstancedMesh(new CylinderGeometry(.46,.5,15,36,1,true),stone(0),rows*2)
    this.rails=new InstancedMesh(new CylinderGeometry(.56,.62,.16,36),stone(1),rows*2)
    for(let i=0;i<rows*2;i++){
      const x=(i%2?1:-1)*9.4,z=(2.5-Math.floor(i/2))*step
      this.pillars.setMatrixAt(i,m.makeTranslation(x,7.5,z));this.rails.setMatrixAt(i,m.makeTranslation(x,.08,z))
    }
    this.pillars.frustumCulled=this.rails.frustumCulled=false
    this.group.add(this.sky,this.floor,this.pillars,this.rails)
  }
  resize(w:number,h:number,k=.5){this.mirror.setSize(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)))}
  // The hall goes on for as long as we walk: its rows follow, a pair at a time.
  follow(eye:Vector3,shown:number){
    this.shown.value=shown
    this.floor.position.set(eye.x,0,eye.z)
    for(const o of [this.pillars,this.rails])o.position.z=Math.floor(eye.z/step)*step
    for(const o of [this.floor,this.pillars,this.rails])o.visible=shown>.002
  }
  // Everything once more, from under the floor. The mirrored picture is turned
  // over as well, so that nothing is inside out.
  reflect(r:WebGLRenderer,scene:Scene,from:PerspectiveCamera){
    if(this.shown.value<=.002)return
    const c=this.camera
    c.near=from.near;c.far=from.far
    c.projectionMatrix.copy(from.projectionMatrix);c.projectionMatrixInverse.copy(from.projectionMatrixInverse)
    c.matrixWorld.copy(flip).multiply(from.matrixWorld).multiply(flip)
    c.matrixWorldInverse.copy(c.matrixWorld).invert()
    const u=this.floor.material.uniforms
    u.seenFrom.value.copy(c.projectionMatrix).multiply(c.matrixWorldInverse)
    u.near.value.set(c.near,c.far)
    r.setRenderTarget(this.mirror);r.render(scene,c);r.setRenderTarget(null)
  }
  get target(){return this.mirror}
  get under(){return this.camera}
  dispose(){
    this.mirror.depthTexture?.dispose();this.mirror.dispose()
    for(const o of [this.floor,this.sky,this.pillars,this.rails]){o.geometry.dispose();(o.material as ShaderMaterial).dispose()}
    this.pillars.dispose();this.rails.dispose()
  }
}
