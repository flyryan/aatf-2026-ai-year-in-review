import {WebGLRenderer,WebGLRenderTarget,DepthTexture,UnsignedIntType,HalfFloatType,LinearFilter,LinearMipmapLinearFilter,
  Group,Mesh,PlaneGeometry,CylinderGeometry,InstancedMesh,ShaderMaterial,DoubleSide,PerspectiveCamera,Matrix4,Vector2,Vector3,type Scene} from 'three'
import {lit,noise,thrown} from './glsl.ts'
import type {Lights} from './light.ts'
import {type Air,lighting} from './air.ts'

// The place itself: black water-lacquer under our feet, pillars that lose
// themselves in the dark, and the night outside.
const fog=/* glsl */`
uniform float shown;
vec3 night(vec3 r){
  float up=r.y;
  vec3 c=mix(vec3(.0009,.0021,.0048),vec3(.0004,.0009,.0021),smoothstep(0.,.55,up));
  c+=vec3(.0020,.0048,.0098)*exp(-abs(up)*9.);
  return c*(1.+dusk);
}
vec3 fade(vec3 c,vec3 ray,float d){return mix(night(ray),c,exp(-pow(d*.024,1.7)));}`

const flip=new Matrix4().makeScale(1,-1,1)
// From one pillar to the next.
export const step=6.4
export class Hall{
  readonly group=new Group()
  private readonly mirror=new WebGLRenderTarget(2,2,{type:HalfFloatType,samples:4,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter})
  private readonly camera=new PerspectiveCamera()
  private readonly floor:Mesh<PlaneGeometry,ShaderMaterial>
  private readonly sky:Mesh<PlaneGeometry,ShaderMaterial>
  private readonly pillars:InstancedMesh
  private readonly rails:InstancedMesh
  private readonly windows:Mesh[]
  private readonly shown={value:1}
  // Where a point on the floor lies in the mirrored picture.
  readonly from=new Matrix4()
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
      uniforms:{...shared,shown:this.shown,mirror:{value:this.mirror.texture},deep:{value:this.mirror.depthTexture},seenFrom:{value:this.from},near:{value:new Vector2()}},
      vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`uniform sampler2D mirror;uniform sampler2D deep;uniform mat4 seenFrom;uniform vec2 near;uniform vec3 eye;uniform float now;varying vec3 w;
        ${noise}${lit}${thrown}${fog}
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
          at+=wave*vec2(.0018,.0060)*(1.-exp(-d*.4));
          // The further a thing stands above the floor, the softer its image.
          // Depth has no soft edges of its own: four points around it, each on a row
          // and a column of its own, keep the coarser grid of the picture out of sight.
          vec2 t1=1./vec2(textureSize(deep,0)),t2=t1*vec2(1.2,.4),t3=t1*vec2(-.4,1.2);
          float gap=.25*(max(0.,away(at+t2)-q.w)+max(0.,away(at-t2)-q.w)+max(0.,away(at+t3)-q.w)+max(0.,away(at-t3)-q.w));
          float worn=.72+.56*fbm(p*.9)+.25*fbm(p*7.);
          float rough=clamp(gap/(gap+d)*.95,0.,1.)*worn+.004;
          float size=float(textureSize(mirror,0).y),lod=log2(1.+rough*size*.017);
          vec3 image=vec3(0.);float total=0.;
          float turn=6.2831*hash(gl_FragCoord.xy+fract(now)*0.);
          for(int i=0;i<7;i++){
            float k=float(i)/6.,a=turn+float(i)*2.4;
            vec2 o=vec2(cos(a)*.55,sin(a)*1.5)*sqrt(k)*rough*.0105;
            float g=1.-.5*k;image+=min(vec3(7.),max(vec3(0.),textureLod(mirror,at+o,lod).rgb))*g;total+=g;
          }
          image/=total;
          // The wide, soft part of the shine: what is above colours the floor.
          vec3 wide=max(vec3(0.),textureLod(mirror,at+vec2(0.,.03),log2(size)-3.6).rgb);
          // Where a thing touches the lacquer its image is nearly as bright.
          float shine=mix(.50,.97,pow(graze,2.5))*(.62+.38*exp(-gap*.55));
          // Large slabs, laid without a gap you could feel.
          vec2 s=abs(fract(p/vec2(3.2,3.2)+vec2(.5,.13))-.5)*3.2,line=smoothstep(fwidth(p)*1.2+.004,vec2(.002),s);
          float joint=max(line.x,line.y)*smoothstep(26.,4.,d);
          vec3 c=image*shine*(1.-joint*.5)+wide*.05;
          c+=lightAt(vec3(w.x,.0,w.z),vec3(0.,1.,0.),.25)*vec3(.020,.022,.025)*(.7+.6*fbm(p*3.))+castAt(w)*.17*(.75+.5*worn);
          // The windows lie on the floor as well, where the moon gets that far.
          float beam=moonAt(vec3(w.x,0.,w.z),.05+.012*d+fwidth(w.x));
          c+=moonInk*beam*(.050+.045*worn)*(1.-joint*.6);
          gl_FragColor=vec4(fade(c,ray,d),shown);
        }`}))
    this.floor.rotation.x=-Math.PI/2;this.floor.layers.set(1);this.floor.renderOrder=-90
    // Pillars in two rows, further apart than any picture is wide. `centroid`: at the
    // rim of a round thing the middle of a pixel can lie outside the triangle, far
    // enough for its position to be no number any more.
    const stone=(k:number)=>new ShaderMaterial({uniforms:{...shared,shown:this.shown},defines:{RAIL:k},
      vertexShader:'centroid varying vec3 w;centroid varying vec3 n;centroid varying vec3 o;void main(){o=position;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`uniform float now;centroid varying vec3 w;centroid varying vec3 n;centroid varying vec3 o;${noise}${lit}${fog}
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
          c+=moonInk*base*5.*max(0.,dot(m,moonward))*moonAt(w,.12);
          c+=vec3(.0003,.0007,.0015);
          gl_FragColor=vec4(mix(night(ray),fade(c,ray,d*.62),shown),1.);
        }`})
    // Between the pillars and the night: tall windows, a long way off to the
    // left and right, and behind them the lights of the town.
    const wall=new PlaneGeometry(step*22,30);wall.translate(0,15,0)
    this.windows=[-1,1].map(side=>{
      const o=new Mesh(wall,new ShaderMaterial({uniforms:{...shared,shown:this.shown},side:DoubleSide,
        vertexShader:'varying vec3 w;varying vec2 q;void main(){q=position.xy;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:`uniform float now;varying vec3 w;varying vec2 q;${noise}${lit}${fog}
          void main(){
            vec3 ray=w-cameraPosition;float d=length(ray);ray/=d;
            float pitch=${step.toFixed(1)},cell=floor(q.x/pitch),x=(fract(q.x/pitch)-.5)*pitch,y=q.y;
            // A round arch on straight sides, with thin bars across.
            float aa=max(fwidth(q.x),fwidth(q.y))*1.2;
            float open1=windowAt(vec2(w.z,y),max(aa,.004),1.);
            float side=cell*3.+(w.x>0.?50.:0.);
            vec3 sky1=mix(vec3(.085,.150,.235),vec3(.014,.032,.074),smoothstep(1.,17.,y));
            // Houses: a dark edge, and few warm windows, never sharp.
            float roof=2.2+2.6*hash(vec2(floor((x+w.x*.0)*1.3+side*7.),side))+.8*hash(vec2(floor(x*3.1),side+3.));
            float house=smoothstep(roof+.05,roof-.05,y);
            vec3 town=vec3(.010,.020,.040);
            vec2 pane=vec2(x*5.3,y*4.1),id=floor(pane);
            float on=step(.80,hash(id+side*13.))*smoothstep(.42,.2,abs(fract(pane.x)-.5))*smoothstep(.42,.2,abs(fract(pane.y)-.5));
            town+=mix(vec3(1.3,.62,.17),vec3(.26,.42,.62),step(.7,hash(id+side+5.)))*on*(.5+.5*hash(id+9.));
            vec3 c=mix(sky1,town,house)*(.8+.4*fbm(q*.6))*open1*(1.+dusk*3.);
            c+=lightAt(w,vec3(sign(-w.x),0.,0.),.3)*vec3(.030,.038,.052)*(1.-open1);
            gl_FragColor=vec4(mix(night(ray),fade(c,ray,d*.55),shown),1.);
          }`}))
      o.position.x=side*13.2;o.rotation.y=-side*Math.PI/2;o.frustumCulled=false
      return o
    })
    const rows=15,m=new Matrix4()
    this.pillars=new InstancedMesh(new CylinderGeometry(.50,.56,44,40,1,true),stone(0),rows*2)
    this.rails=new InstancedMesh(new CylinderGeometry(.62,.70,.16,40),stone(1),rows*2)
    for(let i=0;i<rows*2;i++){
      const x=(i%2?1:-1)*9.4,z=(2.5-Math.floor(i/2))*step
      this.pillars.setMatrixAt(i,m.makeTranslation(x,22,z));this.rails.setMatrixAt(i,m.makeTranslation(x,.08,z))
    }
    this.pillars.frustumCulled=this.rails.frustumCulled=false
    this.group.add(this.sky,this.floor,this.pillars,this.rails,...this.windows)
  }
  resize(w:number,h:number,k=.5){this.mirror.setSize(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)))}
  // The hall goes on for as long as we walk: its rows follow, a pair at a time.
  follow(eye:Vector3,shown:number){
    this.shown.value=shown
    this.floor.position.set(eye.x,0,eye.z)
    for(const o of [this.pillars,this.rails,...this.windows])o.position.z=Math.floor(eye.z/step)*step
    for(const o of [this.floor,this.pillars,this.rails,...this.windows])o.visible=shown>.002
  }
  // Everything once more, from under the floor. The mirrored picture is turned
  // over as well, so that nothing is inside out.
  reflect(r:WebGLRenderer,scene:Scene,from:PerspectiveCamera,wanted=false){
    if(this.shown.value<=.002&&!wanted)return
    const c=this.camera
    c.near=from.near;c.far=from.far
    c.projectionMatrix.copy(from.projectionMatrix);c.projectionMatrixInverse.copy(from.projectionMatrixInverse)
    c.matrixWorld.copy(flip).multiply(from.matrixWorld).multiply(flip)
    c.matrixWorldInverse.copy(c.matrixWorld).invert()
    const u=this.floor.material.uniforms
    this.from.copy(c.projectionMatrix).multiply(c.matrixWorldInverse)
    u.near.value.set(c.near,c.far)
    r.setRenderTarget(this.mirror);r.render(scene,c);r.setRenderTarget(null)
  }
  get target(){return this.mirror}
  get under(){return this.camera}
  dispose(){
    this.mirror.depthTexture?.dispose();this.mirror.dispose()
    for(const o of [this.floor,this.sky,this.pillars,this.rails,...this.windows]){o.geometry.dispose();(o.material as ShaderMaterial).dispose()}
    this.pillars.dispose();this.rails.dispose()
  }
}
