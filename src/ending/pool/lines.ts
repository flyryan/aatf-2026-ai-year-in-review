import * as T from 'three'
import {TAU} from '../../stage/math.ts'

// A drawn plan: every stroke is a ribbon that always faces the lens, as thin
// on a phone as on a wall. One draw for all of it.
export type P3=[number,number,number]
export interface Pen{weight:number,ink:number,order?:number,span?:number}
// ink: 0 pale blue, 1 cream, 2 gold.
export class Strokes{
  private a:number[]=[]
  private b:number[]=[]
  private pen:number[]=[]
  line(points:readonly P3[],{weight,ink,order=0,span=0}:Pen){
    const n=points.length-1
    for(let i=0;i<n;i++){
      this.a.push(...points[i],order+span*i/n)
      this.b.push(...points[i+1],order+span*(i+1)/n)
      this.pen.push(weight,ink)
    }
  }
  ring(r:number,y:number,pen:Pen,n=96){
    this.line(Array.from({length:n+1},(_,i):P3=>[r*Math.sin(TAU*i/n),y,r*Math.cos(TAU*i/n)]),pen)
  }
  build(u:Record<string,T.IUniform>){
    const g=new T.InstancedBufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,1,-1,0,0,1,0,1,1,0],3))
    g.setIndex([0,1,2,2,1,3])
    g.setAttribute('from',new T.InstancedBufferAttribute(new Float32Array(this.a),4))
    g.setAttribute('to',new T.InstancedBufferAttribute(new Float32Array(this.b),4))
    g.setAttribute('pen',new T.InstancedBufferAttribute(new Float32Array(this.pen),2))
    g.instanceCount=this.pen.length/2
    const m=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,side:T.DoubleSide})
    m.forceSinglePass=true
    const mesh=new T.Mesh(g,m)
    mesh.frustumCulled=false
    return mesh
  }
}

// drawn: how far the pen has come along \`order\`. gone: strokes above this
// height have become a room already. haze: metres until a stroke is lost.
export const strokeUniforms=()=>({
  size:{value:new T.Vector2(1,1)},drawn:{value:9},gone:{value:1e6},haze:{value:60},
  strength:{value:1},scale:{value:1},pulse:{value:-1},front:{value:0}
})
const vertex=`
attribute vec4 from,to;
attribute vec2 pen;
uniform vec2 size;
uniform float drawn,scale;
varying vec4 v;
varying vec2 at;
varying float up;
void main(){
  vec4 a=modelViewMatrix*vec4(from.xyz,1.),b=modelViewMatrix*vec4(to.xyz,1.);
  float near=-.012*scale;
  if(a.z>near&&b.z>near){gl_Position=vec4(2.,2.,2.,1.);return;}
  float ta=0.,tb=1.;
  if(a.z>near){ta=(near-a.z)/(b.z-a.z);a=mix(a,b,ta);}
  else if(b.z>near){tb=(near-a.z)/(b.z-a.z);b=mix(a,b,tb);}
  vec4 p=projectionMatrix*a,q=projectionMatrix*b;
  vec2 d=(q.xy/q.w-p.xy/p.w)*size;
  float l=length(d);
  d=l>.0001?d/l:vec2(1.,0.);
  float s=position.x;
  vec4 clip=mix(p,q,s);
  float eye=-mix(a.z,b.z,s);
  // Near strokes grow a little, as if the pen had a body.
  float unit=min(size.x*1.25,size.y)/1080.;
  float body=pen.x*unit*(1.+1.6*scale/(eye+scale));
  float w=max(body,.9)+4.*unit;
  clip.xy+=(vec2(-d.y,d.x)*position.y+d*(s*2.-1.)*.5)*w*clip.w/size*2.;
  gl_Position=clip;
  float k=mix(ta,tb,s);
  v=vec4(position.y*w,body,eye,mix(from.w,to.w,k));
  at=vec2(pen.y,min(1.,body/.9));
  up=(modelMatrix*vec4(mix(from.xyz,to.xyz,k),1.)).y;
}`
const fragment=`
varying vec4 v;
varying vec2 at;
varying float up;
uniform float drawn,gone,haze,strength,pulse,front;
void main(){
  if(v.w>drawn)discard;
  float x=abs(v.x);
  float core=1.-smoothstep(v.y*.5-.5,v.y*.5+.6,x);
  float halo=exp(-x*x/(v.y*v.y*3.+3.));
  vec3 blue=vec3(.33,.62,.80),cream=vec3(.93,.93,.84),gold=vec3(1.,.70,.28);
  vec3 ink=at.x<1.?mix(blue,cream,at.x):mix(cream,gold,at.x-1.);
  float far=exp(-max(0.,v.z-front)/haze);
  float tip=exp(-90.*(drawn-v.w))*step(.0001,v.w);
  float a=(core*.86+halo*.2)*far*at.y*strength;
  a*=1.-smoothstep(gone-.7,gone+.2,up);
  float beat=(up-pulse)*.5;a*=1.+2.2*tip+1.8*exp(-beat*beat);
  gl_FragColor=vec4(ink*a,1.);
}`
