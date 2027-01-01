import * as T from 'three'
import {bascule,type Panel} from './bascule.ts'
import {dart,cameraAt,reflected} from './crossing.ts'
import type {Art} from './art.ts'
import {layout,meets,eases} from './tide.ts'
import {compile,proof,upload,type Step} from '../overture/shaders.ts'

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
  // From just under one back to nought in steps. Rounding can put a point on either side
  // there, and the water broke off along a straight line.
  float r=fract((q.x+q.y)*q.z);
  return min(r,49.*(1.-r));
}
float noise(vec2 p) {
  // The next cell is a whole number, see light.ts.
  vec2 i=floor(p), o=floor(i+1.5), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(vec2(o.x,i.y)),f.x),
             mix(hash(vec2(i.x,o.y)),hash(o),f.x),f.y);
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
const f=(x:number)=>x.toFixed(5)
const row=(y:number)=>f(y/layout.height)
const curtainFragment=blueHour+`
uniform sampler2D shore;
uniform sampler2D tide;
uniform sampler2D reversed;
uniform vec4 step4;
uniform mat4 toWorld;
uniform mat4 unproject;
uniform vec3 paper;
uniform float elapsed;
uniform float reflection;
uniform float upright;
varying vec2 pixel;

// The skyline is on a distant vertical plane, meeting the water at its
// painted horizon. The sun and its reflected sliver use that same ray.
vec2 painting(vec3 dir) {
  float span=max(.05,-dir.z);
  vec2 bank=cameraPosition.xy+dir.xy*((1075.+cameraPosition.z)/span);
  return vec2(.558,.6995)+vec2(bank.x/1760.,-bank.y/990.);
}
float column(float x) {
  float edge=.172;
  if(x<edge)return edge*exp((x-edge)/edge);
  if(x>1.-edge)return 1.-edge*exp((1.-edge-x)/edge);
  return x;
}
vec3 city(vec2 at,float soft) {
  float y=at.y<.11?.11*exp((at.y-.11)/.11):at.y;
  return texture2D(shore,vec2(column(at.x),y),soft).rgb;
}
vec3 evening(vec3 color,vec2 at,vec3 dir) {
  // A continuous roll into the upper sky. No second Shard or reversed
  // sun appears beyond the edges of the painted skyline.
  float mist=clamp(smoothstep(.19,.71,abs(at.x-.53)),0.,1.);
  float share=max(1.-smoothstep(-.075,.143,at.y),mist*.76);
  if(share>0.){
    float cloud=noise(12.*dir.xy)*.42+noise(28.*dir.xy)*.18;
    vec3 high=mix(vec3(.102,.206,.343),vec3(.471,.612,.738),.24+.7*cloud);
    high+=vec3(.43,.22,.095)*(1.-smoothstep(.06,.36,.27-at.y));
    color=mix(color,high,share);
  }
  vec2 sun=(at-vec2(.649,.495))*vec2(1.77,1.);
  float rays=exp(-9.*length(sun));
  color+=vec3(.216,.136,.044)*rays;
  return color;
}
// What the water mirrors at a place of the painting below its city. Each thing hangs from
// its own waterline there (art/september/tide.mjs). Above the city is only sky.
vec3 mirrored(vec2 at,vec3 dir) {
  // Higher up there is no water, and nobody looks.
  if(at.y<.6)return vec3(1.,.8,.5);
  float line=mix(${row(744)},${row(meets)},smoothstep(${row(eases[0])},${row(eases[1])},at.y));
  vec2 above=vec2(at.x,2.*line-at.y);
  float past=smoothstep(${row(layout.top+layout.mirror-70)},${row(layout.top+layout.mirror-8)},at.y);
  vec3 color=vec3(0.);
  if(past<1.){
    float j=clamp(at.y*${f(layout.height)}-${f(layout.top)},.5,${f(layout.mirror-1)});
    color=texture2D(tide,vec2(column(at.x),(${f(layout.shore+layout.guard)}+j)/${f(layout.rows)})).rgb;
  }
  if(past>0.)color=mix(color,city(above,2.),past);
  return evening(color,above,dir);
}

void main(){
  vec3 direction=(unproject*vec4(pixel*2.-1.,.3,1.)).xyz;
  vec3 d=normalize((toWorld*vec4(direction,0.)).xyz);
  vec2 at=painting(d);
  if(reflection>.5){gl_FragColor=vec4(mirrored(at,d),1.);return;}
  // The painter stood ${f(54)} metres above the river and we fly lower. So the flat river ends in
  // the painting's own water, further up. There the distance grows on, up to the far bank.
  float down=-d.y,lift=max(.002,.5*(54.-cameraPosition.y)/(1075.+cameraPosition.z));
  float z=2.*cameraPosition.y/(down+sqrt(down*down+lift*lift));
  vec3 p=cameraPosition+z*d;
  float filterWidth=abs(dFdy(p.z));
  // Where the painting shows water, up to the foot of each quay and hull.
  vec2 place=vec2(column(at.x),(at.y*${f(layout.height)}-${f(layout.top)})/${f(layout.rows)});
  // Both pictures are read at every dot, needed or not: a graphics card works in blocks of four
  // and would otherwise guess how finely to read along the edge, as a thin bright line.
  float wet=1.,known=texture2D(tide,place).r;
  vec3 town=city(at,0.);
  if(d.z>=-.006||at.y<${row(layout.top+1)})wet=0.;
  else if(at.y<${row(meets)})wet=known;
  vec3 horizon=wet<1.?evening(town,at,d):vec3(0.);
  if(wet<=0.){gl_FragColor=vec4(horizon,1.);return;}
  float depth=1.-smoothstep(9.,335.,z);
  float t=elapsed;
  vec2 uv=p.xz;
  // The waves advance in metres. Projected wavelength varies with both
  // height and distance, so they can never detach from the pier footings.
  vec2 tex=vec2(.358,1.84);
  // Out there the waves belong to the painting, and are smaller the nearer they come to its bank.
  // The river's own are finer than a pixel by then, and would only be grain.
  float away=1.-smoothstep(.015,.11,down),off=max(.034,at.y-.6);
  float grain=max(away,smoothstep(.8,4.,filterWidth)),fine=0.;
  vec2 crest=vec2((at.x-.6)*3.8/off+.42*t,27.*log(off)-1.4*t);
  float ends=1.-smoothstep(.4,1.1,abs(dFdy(crest.y)));
  if(grain*ends>0.)fine=(noise(crest)-.5)*ends;
  float a=.5+.4*fine,b=.5,c=.5+.5*fine,h=.51+.3*fine;
  if(grain<1.){
    float A=noise(uv*tex*.35-vec2(.13,.51)*t);
    float B=noise(uv*tex*1.65+vec2(-.23,1.10)*t+A*.48);
    float C=noise(uv*tex*.19+vec2(.21,-.61)*t);
    h=mix(mix(.51,.59*A+.23*B+.18*C,1.-.71*smoothstep(.8,5.,filterWidth)),h,grain);
    a=mix(A,a,grain);b=mix(B,b,grain);c=mix(C,c,grain);
  }
  // An upright picture looks further down, at water that passes close by. Its swell is
  // lower there and its light softer, or the glints blink ten times a second.
  float near=upright*smoothstep(.2,.45,-d.y);
  h=mix(h,.51,.2*near);c=mix(c,.5,.2*near);
  float depthFade=smoothstep(0.,.146,-d.y);
  vec2 distort=vec2(h-.5,a*.57+b*.1+c*.33-.5)*vec2(.023,.065);
  vec2 metre=.5/vec2(unproject[0][0],unproject[1][1])/(1075.+cameraPosition.z);
  vec2 wave=pixel+distort*(.52+.48*depth)*depthFade+away*fine*off*metre*vec2(36.,96.);
  // The mirror picture is about half as large as this one. Four looks round the spot take the
  // steps off its edges, and cost less than a smooth picture would.
  wave=clamp(wave,.001,.999);
  vec3 image=.25*(texture2D(reversed,wave+step4.xy).rgb+texture2D(reversed,wave-step4.xy).rgb+
    texture2D(reversed,wave+step4.zw).rgb+texture2D(reversed,wave-step4.zw).rgb);
  vec2 stroke=vec2(.555+.375*d.x+distort.x,.716+.271*smoothstep(.006,.56,-d.y)+.54*distort.y);
  vec3 paint=texture2D(shore,stroke).rgb;
  float amber=1.-smoothstep(.012,.103+max(0.,h-.25)*.19,abs(d.x/max(.05,-d.z)+.036*(c-.5)-(160.-cameraPosition.x)/(1075.+cameraPosition.z)));
  // The bridge's shadow lies on the river and ends at its banks.
  float shade=(1.-smoothstep(9.1,17.,abs(p.z)))*(1.-smoothstep(168.,180.,abs(p.x)));
  float tilt=smoothstep(.08,.68,-d.y);
  vec3 water=mix(mix(vec3(.243,.341,.373),vec3(.145,.26,.317),tilt),vec3(.6,.43,.32),.6*away);
  vec3 river=mix(mix(water,paint,.51),image,.691+.15*away-.374*tilt);
  river=mix(river,paint,.23*tilt);
  river=mix(river,vec3(.975,.611,.313),amber*.185);
  river+=amber*away*smoothstep(-.12,.2,fine)*vec3(.34,.24,.09);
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
  gl_FragColor=vec4(mix(horizon,river,wet),1.);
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
    shore:{value:new T.Texture()},tide:{value:new T.Texture()},reversed:{value:null as T.Texture|null},step4:{value:new T.Vector4()},
  }
  constructor(canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,a:Art){
    this.renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
    const pieces=bascule()
    this.images=[page(a.river),page(a.belfry),page(a.wharf),page(a.tide)]
    this.values.shore.value=this.images[0];this.values.tide.value=this.images[3]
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
    yield* upload(this.renderer,this.images)
    yield* proof(this.renderer,views)
  }
  render(w:number,h:number,t:number){
    const r=this.renderer,canvas=r.domElement
    if(canvas.width!==w||canvas.height!==h){
      r.setSize(w,h,false)
      const across=Math.ceil(w*.56),down=Math.ceil(h*.56)
      this.mirror.setSize(across,down)
      this.values.step4.value.set(1/across,.35/down,-.35/across,1/down)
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
