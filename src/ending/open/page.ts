import {ClampToEdgeWrapping,CustomBlending,AddEquation,DataTexture,DataUtils,Group,HalfFloatType,LinearFilter,Matrix4,Mesh,OneFactor,OneMinusSrcAlphaFactor,PlaneGeometry,RedFormat,ShaderMaterial,Vector2,Vector3,Vector4,type Texture} from 'three'
import type {Kit} from '../station.ts'
import {tone} from '../world/glsl.ts'
import {finest} from '../landing/macro.ts'
import {fibres} from './fibres.ts'
import {ink} from './ink.ts'
import runs from './ink.json' with {type:'json'}

// The page of the landing, from a hand's breadth to the whole desk. It starts
// as exactly the last picture of the landing: src/ending/landing/macro.ts.
export interface Shape{size:number[],edge:number,beside:number,dots:number[][],r:number,area:number[],box:number[],page:number[]|number[][],sheets:Record<string,number[]>}
export class Page{
  readonly mesh:Mesh<PlaneGeometry,ShaderMaterial>
  readonly root=new Group()
  private readonly u
  private readonly way:DataTexture
  constructor(kit:Kit,shape:Shape,maps:{page:Texture,wax:Texture,through:Texture,ink:Texture},phone:boolean){
    const {size:[w,h],edge,beside,dots,r,area}=shape,{box,span,step,y,pools:rests}=runs[phone?'tall':'wide']
    // Where the line runs, as heights over the way to the right, four between two of the list.
    const fine=Array.from({length:(y.length-1)*4+1},(_,i)=>{
      const k=Math.floor(i/4),x=i/4-k,[a,b,c,d]=[k-1,k,k+1,k+2].map(j=>y[Math.max(0,Math.min(y.length-1,j))])
      return b+x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)))/2
    })
    this.way=new DataTexture(Uint16Array.from(fine,v=>DataUtils.toHalfFloat(v)),fine.length,1,RedFormat,HalfFloatType)
    Object.assign(this.way,{minFilter:LinearFilter,magFilter:LinearFilter,wrapS:ClampToEdgeWrapping,needsUpdate:true})
    this.u={map:{value:maps.page},wax:{value:maps.wax},through:{value:maps.through},area:{value:new Vector4(...area)},dot1:{value:new Vector3(dots[2][0],dots[2][1],r)},
      ink:{value:maps.ink},box:{value:new Vector4(...box)},span:{value:new Vector2(...span)},way:{value:this.way},far:{value:(y.length-1)*step},texels:{value:fine.length},deep:{value:h+2*edge},pools:{value:new Vector2(...rests)},
      amount:{value:1},scale:{value:10},time:{value:0},tip:{value:0},size:{value:kit.air.size.value},dim:{value:1},head:{value:1}}
    const g=new PlaneGeometry(w+2*edge+beside,h+2*edge)
    // In the page's own units: y runs down.
    g.applyMatrix4(new Matrix4().makeScale(1,-1,1)).applyMatrix4(new Matrix4().makeTranslation((w+beside)/2,h/2,0))
    this.mesh=new Mesh(g,new ShaderMaterial({uniforms:this.u,transparent:true,side:2,
      blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,
      vertexShader:'varying vec2 at;varying vec2 p;void main(){at=uv;p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:/* glsl */`
uniform sampler2D map;uniform sampler2D wax;uniform sampler2D through;uniform vec4 area;uniform vec3 dot1;uniform vec2 size;
uniform float amount;uniform float scale;uniform float dim;uniform float deep;
varying vec2 at;varying vec2 p;${tone}${fibres}${ink}
// Three or four stops with even steps between them, as the painter's own spots.
vec4 lie(vec3 c,float a){return vec4(c*a,a);}
vec3 lay(vec3 below,vec4 c){return below*(1.-c.a)+c.rgb;}
void main(){
  vec4 s=texture2D(map,at);
  if(s.a<.004)discard;
  vec3 c=display(s.rgb);
  // The page was printed with its dots. Below the last one the paper is the
  // same without it: that is what the ink runs into.
  vec3 bare=mix(display(texture2D(map,at-vec2(0.,2.4*dot1.z/deep)).rgb),c,smoothstep(1.15,1.5,length(p-dot1.xy)/dot1.z));
  if(amount>.002){vec3 f=mix(vec3(1.),fibre(p,scale),amount);c*=f;bare*=f;}
  vec2 q=(p-area.xy)/area.zw;
  if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.){
    q.y=1.-q.y;
    vec3 t=display(texture2D(through,q).rgb),l=display(texture2D(wax,q).rgb);
    vec2 e=smoothstep(vec2(0.),vec2(.03),min(q,1.-q));float in1=e.x*e.y;
    c=mix(c,l+t*c,in1);
  }
  c=bleed(c,bare,p);
  // The landing's own dark corners, as far as they are still there.
  if(dim>.002){
    vec2 f=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
    vec2 c0=size*vec2(.47,.46),c1=size*vec2(.5,.48);float r0=min(size.x,size.y)*.18,r1=length(size)*.55;
    // Where on the way from the small circle to the large one this point lies.
    vec2 cd=c1-c0,pd=f-c0;float dr=r1-r0,A=dot(cd,cd)-dr*dr,B=dot(pd,cd)+r0*dr,C=dot(pd,pd)-r0*r0;
    float g=clamp((B-sqrt(max(0.,B*B-A*C)))/A,0.,1.)*3.;
    vec4 v=g<1.?mix(lie(vec3(.0745,.0588,.0314),0.),lie(vec3(.0627,.0471,.0431),.0078),g):g<2.?mix(lie(vec3(.0627,.0471,.0431),.0078),lie(vec3(.0863,.0471,.051),.0941),g-1.):mix(lie(vec3(.0863,.0471,.051),.0941),lie(vec3(.0392,.0196,.0314),.3137),g-2.);
    c=lay(c,v*dim);
  }
  gl_FragColor=vec4(light(clamp(c,0.,1.))*s.a,s.a);
}`}))
    this.mesh.matrixAutoUpdate=false;this.root.add(this.mesh)
  }
  // `frame` is how many units of the page the short side of the picture covers.
  set(o:{frame:number,pixels:number,phone:boolean,time:number,tip:number,dim:number,head:number}){
    const u=this.u,ease=(a:number,b:number,x:number)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)}
    u.amount.value=ease(2.6,7.5,1080/o.frame*(o.phone?1.35:1));u.scale.value=o.pixels/o.frame*Math.min(1,finest/Math.max(u.size.value.x,u.size.value.y))
    u.time.value=o.time;u.tip.value=o.tip;u.dim.value=o.dim;u.head.value=o.head
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();this.way.dispose()}
}
