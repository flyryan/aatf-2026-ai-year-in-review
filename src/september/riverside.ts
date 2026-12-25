import * as T from 'three'
import {bascule,type Panel} from './bascule.ts'
import {dart,cameraAt,reflected} from './crossing.ts'
import type {Art} from './art.ts'
import {compile,proof,type Step} from '../overture/shaders.ts'

function page(im:HTMLImageElement){
  const tex=new T.Texture(im)
  tex.flipY=false
  tex.anisotropy=4
  tex.needsUpdate=true
  return tex
}

const blueHour=`
float hash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
`

const banksVertex=`
varying vec3 surface;
varying vec3 shade;
varying vec2 art;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  surface=p.xyz;
  shade=color;
  art=uv;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const banksFragment=blueHour+`
uniform sampler2D cel;
uniform float skin;
varying vec3 surface;
varying vec3 shade;
varying vec2 art;
void main(){
  vec3 pigment=shade;
  if(skin>.5){
    vec4 ink=texture2D(cel,art);
    if(ink.a<.44)discard;
    pigment*=ink.rgb;
  }else{
    // Raking light along the steel beams, soot in the shadow of the deck.
    float stripe=noise(surface.xy*.82+surface.z*.18);
    pigment*=.915+.17*stripe;
  }
  float distanceToEye=length(cameraPosition-surface);
  float haze=smoothstep(36.,1200.,distanceToEye);
  pigment=mix(pigment,vec3(1.,.736,.452),haze*.38);
  float shadeUnder=smoothstep(0.,3.,abs(surface.y));
  vec3 base=mix(pigment*vec3(.61,.72,.78),pigment,shadeUnder);
  gl_FragColor=vec4(base,1.);
}`

function mesh(items:Panel[],map:T.Texture|null){
  const p:number[]=[],uv:number[]=[],rgb:number[]=[],ix:number[]=[]
  for(const {p:corners,ink,uv:[x,y,r,b]} of items){
    const i=p.length/3
    for(const pt of corners){
      p.push(...pt)
      rgb.push(((ink>>16)&255)/255,((ink>>8)&255)/255,(ink&255)/255)
    }
    uv.push(x,y,r,y,r,b,x,b)
    ix.push(i,i+1,i+2,i+2,i+3,i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(ix)
  const mat=new T.ShaderMaterial({vertexShader:banksVertex,fragmentShader:banksFragment,
    side:T.DoubleSide,vertexColors:true,uniforms:{cel:{value:map},skin:{value:map?1:0}}})
  return new T.Mesh(g,mat)
}

const curtainVertex=`
varying vec2 pixel;
void main(){
  pixel=uv;
  gl_Position=vec4(position.xy,1.,1.);
}`
const curtainFragment=blueHour+`
uniform sampler2D shore;
uniform sampler2D reversed;
uniform mat4 toWorld;
uniform mat4 unproject;
uniform vec3 paper;
uniform float elapsed;
uniform float reflection;
uniform float upright;
varying vec2 pixel;

vec3 distanceView(vec3 dir) {
  // The skyline is on a distant vertical plane, meeting the water at its
  // painted horizon. The sun and its reflected sliver use that same ray.
  float span=max(.05,-dir.z);
  vec2 bank=cameraPosition.xy+dir.xy*((1075.+cameraPosition.z)/span);
  if(reflection>.5)bank.y=-bank.y;
  vec2 at=vec2(.558,.6995)+vec2(bank.x/1760.,-bank.y/990.);
  float edge=.172;
  float x=at.x;
  if(x<edge)x=edge*exp((x-edge)/edge);
  if(x>1.-edge)x=1.-edge*exp((1.-edge-x)/edge);
  float y=at.y<.11?.11*exp((at.y-.11)/.11):at.y;
  vec3 color=texture2D(shore,vec2(x,y)).rgb;
  // A continuous roll into the upper sky. No second Shard or reversed
  // sun appears beyond the edges of the painted skyline.
  float mist=clamp(smoothstep(.19,.71,abs(at.x-.53)),0.,1.);
  float cloud=noise(12.*dir.xy)*.42+noise(28.*dir.xy)*.18;
  vec3 high=mix(vec3(.102,.206,.343),vec3(.471,.612,.738),.24+.7*cloud);
  high+=vec3(.43,.22,.095)*(1.-smoothstep(.06,.36,.27-at.y));
  color=mix(color,high,max(1.-smoothstep(-.075,.143,at.y),mist*.76));
  vec2 sun=(at-vec2(.649,.495))*vec2(1.77,1.);
  float rays=exp(-9.*length(sun));
  color+=vec3(.216,.136,.044)*rays;
  return color;
}

void main(){
  vec3 direction=(unproject*vec4(pixel*2.-1.,.3,1.)).xyz;
  vec3 d=normalize((toWorld*vec4(direction,0.)).xyz);
  vec3 horizon=distanceView(d);
  if(reflection>.5||d.y>=-.0001||d.z>=-.006){
    gl_FragColor=vec4(horizon,1.);return;
  }
  float z=-cameraPosition.y/d.y;
  vec3 p=cameraPosition+z*d;
  if(p.z< -1082.){gl_FragColor=vec4(horizon,1.);return;}
  float depth=1.-smoothstep(9.,335.,z);
  float t=elapsed;
  vec2 uv=p.xz;
  // The waves advance in metres. Projected wavelength varies with both
  // height and distance, so they can never detach from the pier footings.
  vec2 tex=vec2(.358,1.84);
  float filterWidth=abs(dFdy(p.z));
  float a=noise(uv*tex*.35-vec2(.13,.51)*t);
  float b=noise(uv*tex*1.65+vec2(-.23,1.10)*t+a*.48);
  float c=noise(uv*tex*.19+vec2(.21,-.61)*t);
  float h=mix(.51,.59*a+.23*b+.18*c,1.-.71*smoothstep(.8,5.,filterWidth));
  // An upright picture looks further down, at water that passes close by. Its swell is
  // lower there and its light softer, or the glints blink ten times a second.
  float near=upright*smoothstep(.2,.45,-d.y);
  h=mix(h,.51,.2*near);c=mix(c,.5,.2*near);
  float depthFade=smoothstep(0.,.146,-d.y);
  vec2 distort=vec2(h-.5,a*.57+b*.1+c*.33-.5)*vec2(.023,.065);
  vec2 wave=pixel+distort*(.52+.48*depth)*depthFade;
  vec3 image=texture2D(reversed,clamp(wave,.001,.999)).rgb;
  vec2 stroke=vec2(.555+.375*d.x+distort.x,.716+.271*smoothstep(.006,.56,-d.y)+.54*distort.y);
  vec3 paint=texture2D(shore,stroke).rgb;
  float amber=1.-smoothstep(.012,.103+max(0.,h-.25)*.19,abs(d.x+.036*(c-.5)-.085));
  float shade=1.-smoothstep(9.1,17.,abs(p.z));
  float tilt=smoothstep(.08,.68,-d.y);
  vec3 water=mix(vec3(.243,.341,.373),vec3(.145,.26,.317),tilt);
  vec3 river=mix(mix(water,paint,.51),image,.691-.374*tilt);
  river=mix(river,paint,.23*tilt);
  river=mix(river,vec3(.975,.611,.313),amber*.185);
  river+=vec3(.16,.135,.084)*(c-.37);
  float crests=mix(smoothstep(.545,.602,h),.7*smoothstep(.48,.72,h),near);
  river+=vec3(.106,.076,.066)*crests*depthFade;
  river+=vec3(.67,.612,.371)*smoothstep(.678,.81,h)*(.094+.94*amber)*(1.-.25*near);
  river-=vec3(.086,.061,.026)*(1.-smoothstep(.22,.29,h));
  river*=mix(vec3(1.),vec3(.42,.556,.737),shade);
  // Diffuse red where a low-flying paper dart shadows the sunlit water.
  vec2 wake=p.xz-paper.xz;
  wake.y*=.52;
  float close=exp(-.29*dot(wake,wake))*(1.-smoothstep(2.,12.,paper.y));
  river=mix(river,river*vec3(.54,.48,.51),close*.63);
  gl_FragColor=vec4(mix(river,horizon,1.-smoothstep(-1082.,-890.,p.z)),1.);
}`

const screen=(uniforms:Record<string,T.IUniform>)=>{
  const p=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,vertexShader:curtainVertex,fragmentShader:curtainFragment,
    depthTest:false,depthWrite:false}))
  p.frustumCulled=false
  p.renderOrder=-45
  return p
}

export class Riverside{
  private renderer:T.WebGLRenderer
  private scene=new T.Scene()
  private camera=new T.PerspectiveCamera()
  private mirror=new T.WebGLRenderTarget(1,1,{samples:0})
  private bridge=new T.Group()
  private glass:T.Mesh
  private paper:T.Mesh
  private images:T.Texture[]
  private values={
    unproject:{value:this.camera.projectionMatrixInverse},toWorld:{value:this.camera.matrixWorld},
    reflection:{value:0},upright:{value:0},elapsed:{value:0},paper:{value:new T.Vector3()},
    shore:{value:new T.Texture()},reversed:{value:null as T.Texture|null},
  }
  constructor(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,a:Art){
    this.renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
    const pieces=bascule()
    this.images=[page(a.river),page(a.belfry),page(a.wharf)]
    this.values.shore.value=this.images[0]
    for(const [i,skin] of (['paint','belfry','wharf'] as const).entries())
      this.bridge.add(mesh(pieces.filter(p=>p.skin===skin),i?this.images[i]:null))
    // A simple reflection mesh follows the detailed paper, including roll.
    // Two wings and the keel keep the fold readable through the ripples.
    const dart=new T.BufferGeometry()
    const nose=[.664,0,0],tail=[-.454,-.196,0],root=[-.478,-.012]
    const folds:[number[],number[],number[]][]=[
      [[...root,-.038],[-.536,.105,-.438],[.98,.37,.16]],
      [[-.536,.105,.438],[...root,.038],[.85,.24,.1]],
      [tail,[...root,-.038],[.45,.09,.08]],[[...root,.038],tail,[.38,.07,.07]]]
    dart.setAttribute('position',new T.Float32BufferAttribute(folds.flatMap(([a,b])=>[...nose,...a,...b]),3))
    dart.setAttribute('color',new T.Float32BufferAttribute(folds.flatMap(([,,ink])=>[...ink,...ink,...ink]),3))
    this.paper=new T.Mesh(dart,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
    this.bridge.add(this.paper)
    this.glass=screen(this.values)
    this.scene.add(this.bridge,this.glass)
  }
  *warm():Generator<Step>{
    const views=[[this.scene,this.camera],[this.scene,this.camera,this.mirror]] as const
    yield* compile(this.renderer,views)
    for(const image of this.images){this.renderer.initTexture(image);yield 'work'}
    yield* proof(this.renderer,views)
  }
  render(w:number,h:number,t:number){
    const r=this.renderer,canvas=r.domElement
    if(canvas.width!==w||canvas.height!==h){
      r.setSize(w,h,false)
      this.mirror.setSize(Math.ceil(w*.56),Math.ceil(h*.56))
    }
    cameraAt(this.camera,w,h,t)
    const flight=dart(t),{position:{x,y,z},rotation,span}=reflected(this.camera.position,flight)
    // The parent is turned upside down for the mirror pass.
    this.paper.position.set(x,-y,z);this.paper.quaternion.copy(rotation);this.paper.scale.setScalar(span)
    this.values.elapsed.value=t;this.values.upright.value=w<h?1:0
    this.values.paper.value.copy(flight.position)
    this.values.reflection.value=1;this.values.reversed.value=null
    this.paper.visible=true
    this.bridge.scale.y=-1
    r.setRenderTarget(this.mirror)
    // Mirror the skyline about the same physical surface as the pier.
    r.render(this.scene,this.camera)
    this.bridge.scale.y=1
    this.paper.visible=false
    this.values.reflection.value=0;this.values.reversed.value=this.mirror.texture
    r.setRenderTarget(null)
    r.render(this.scene,this.camera)
    return canvas
  }
  dispose(){
    this.bridge.children.concat(this.glass).forEach(item=>{
      if(item instanceof T.Mesh){item.geometry.dispose();item.material.dispose()}
    })
    this.mirror.dispose()
    this.images.forEach(m=>m.dispose())
    this.renderer.setSize(1,1,false)
    this.renderer.dispose()
  }
}
