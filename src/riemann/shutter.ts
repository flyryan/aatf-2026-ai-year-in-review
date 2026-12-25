import * as T from 'three'
import {type View,track} from './light.ts'
import {type Flight,flyby} from './causeway.ts'

// Low above the road the stones, piers and houses close by cross the picture so
// fast that they flicker. A lens stays open for a moment instead: every point is
// spread along the way it goes past in that time. The eye follows the horizon when
// the camera turns, so what goes along with it is no movement: everything far away
// stays as sharp as it was painted.
export const low=[125.6,136] as const
// The two viaducts it flies under pass closest, so there it is open longest.
export const exposure=(t:number)=>track(t,[[low[0],0],[126.8,.06],[127.6,.06],[128.4,.05],[129.2,.065],[130.2,.065],[131.4,.035],[134.4,.035],[low[1],0]])
// No streak is longer than this part of the picture's height.
const longest=.12,close=8

const vertex=`
varying vec2 pixel;
void main(){pixel=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const fragment=`
uniform sampler2D picture;
uniform sampler2D ground;
uniform mat4 before;
uniform mat4 after;
uniform vec4 water;
uniform vec2 size;
uniform vec3 lens;
varying vec2 pixel;
vec4 a0,b0;
vec2 horizon;
vec2 path(float z){
  vec4 a=a0+z*before[2],b=b0+z*after[2];
  return .5*(b.xy/b.w-a.xy/a.w);
}
// The way across the picture of whatever is seen here at this depth.
vec2 way(float z){
  vec2 d=path(z)-horizon*(1.-smoothstep(.0025,.02,lens.x-lens.y*z));
  return d*min(1.,${longest.toFixed(3)}*size.y/max(1.,length(d*size)));
}
float depth(vec2 p){return texture2D(ground,p).r*2.-1.;}
void main(){
  vec4 p=vec4(pixel*2.-1.,0.,1.);
  a0=before*p;b0=after*p;horizon=path(1.);
  float z=depth(pixel),surface=-dot(water,p)/water.z;
  if(surface>-1.)z=min(z,surface);
  vec2 own=way(z),d=own;
  float far=length(d*size);
  // Something closer beside this point may pass over it in the same moment.
  vec2 most=way(lens.z);
  for(int i=0;i<6;i++){
    float k=(i<3?-1.:1.)*(i%3==0?.14:i%3==1?.3:.48);
    vec2 other=way(depth(pixel+k*most));
    float l=length(other*size);
    if(l>far&&.5*l>=abs(k)*length(most*size)){d=other;far=l;}
  }
  if(far<1.5)discard;
  int n=int(clamp(far*.4,3.,32.));
  vec3 sum=vec3(0.);
  for(int i=0;i<n;i++){
    float k=(float(i)+.5)/float(n)-.5;
    vec2 q=pixel+k*d;
    // While nothing is in front, what is behind can be seen here as it is.
    if(d!=own&&length(way(depth(q))*size)<.7*far)q=pixel+k*own;
    sum+=texture2D(picture,q).rgb;
  }
  gl_FragColor=vec4(sum/float(n),1.);
}
`

export class Shutter{
  readonly scene=new T.Scene()
  private picture=new T.FramebufferTexture(1,1)
  private other=new T.PerspectiveCamera()
  private before=new T.Matrix4()
  private after=new T.Matrix4()
  private water=new T.Vector4()
  private size=new T.Vector2()
  private lens=new T.Vector3()
  constructor(ground:T.Texture){
    const {picture,before,after,water,size,lens}=this
    // The city's canvas has no transparency, so its copy may have none either.
    picture.format=T.RGBFormat;picture.internalFormat='RGB8'
    picture.minFilter=picture.magFilter=T.LinearFilter
    const sheet=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms:{picture:{value:picture},ground:{value:ground},before:{value:before},after:{value:after},water:{value:water},size:{value:size},lens:{value:lens}},
      vertexShader:vertex,fragmentShader:fragment,depthTest:false,depthWrite:false
    }))
    sheet.frustumCulled=false
    this.scene.add(sheet)
  }
  // Its copy of the picture is ready long before the first fast second.
  resize(r:T.WebGLRenderer,width:number,height:number){
    const {picture,size}=this
    picture.dispose()
    picture.image.width=width;picture.image.height=height
    picture.needsUpdate=true
    size.set(width,height)
    r.initTexture(picture)
  }
  // `align` points a camera the way the flight looks at that moment.
  draw(r:T.WebGLRenderer,camera:T.PerspectiveCamera,v:View,t:number,align:(c:T.PerspectiveCamera,v:View,g:Flight)=>void){
    const {picture,other,water}=this,open=exposure(t)/2
    const {near,far}=camera
    other.near=near;other.far=far
    // One over the distance is lens.x-lens.y*depth.
    this.lens.set((far+near)/(2*far*near),(far-near)/(2*far*near),(far+near-2*far*near/close)/(far-near))
    const here=camera.matrixWorld.clone().multiply(camera.projectionMatrixInverse),e=here.elements
    water.set(e[1],e[5],e[9],e[13])
    for(const [m,at] of [[this.before,t-open],[this.after,t+open]] as const){
      align(other,v,flyby(at,v))
      m.multiplyMatrices(other.projectionMatrix,other.matrixWorldInverse).multiply(here)
    }
    r.copyFramebufferToTexture(picture)
    const clear=r.autoClear
    r.autoClear=false
    r.render(this.scene,camera)
    r.autoClear=clear
  }
  dispose(){
    for(const o of this.scene.children as T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]){o.geometry.dispose();o.material.dispose()}
    this.picture.dispose()
  }
}
