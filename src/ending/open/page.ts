import {Group,Matrix4,Mesh,PlaneGeometry,ShaderMaterial,CustomBlending,AddEquation,OneFactor,OneMinusSrcAlphaFactor,Vector2,Vector3,Vector4,type Texture} from 'three'
import type {Kit} from '../station.ts'
import {tone} from '../world/glsl.ts'
import {finest} from '../landing/macro.ts'
import {fibres} from './fibres.ts'

// The page of the landing, from a hand's breadth to the whole desk. It starts
// as exactly the last picture of the landing: src/ending/landing/macro.ts.
export interface Shape{size:number[],edge:number,dots:number[][],r:number,area:number[],box:number[],page:number[]|number[][],sheets:Record<string,number[]>}
export class Page{
  readonly mesh:Mesh<PlaneGeometry,ShaderMaterial>
  readonly root=new Group()
  private readonly u
  constructor(kit:Kit,shape:Shape,maps:{page:Texture,wax:Texture,through:Texture}){
    const {size:[w,h],edge,dots,r,area}=shape
    this.u={map:{value:maps.page},wax:{value:maps.wax},through:{value:maps.through},area:{value:new Vector4(...area)},dot1:{value:new Vector3(dots[2][0],dots[2][1],r)},
      amount:{value:1},scale:{value:10},run:{value:2.3},size:{value:kit.air.size.value},dim:{value:1},gone:{value:0},head:{value:1},shown:{value:1},page:{value:new Vector2(w,h)}}
    const g=new PlaneGeometry(w+2*edge,h+2*edge)
    // In the page's own units: y runs down.
    g.applyMatrix4(new Matrix4().makeScale(1,-1,1)).applyMatrix4(new Matrix4().makeTranslation(w/2,h/2,0))
    this.mesh=new Mesh(g,new ShaderMaterial({uniforms:this.u,transparent:true,side:2,
      blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,
      vertexShader:'varying vec2 at;varying vec2 p;void main(){at=uv;p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:/* glsl */`
uniform sampler2D map;uniform sampler2D wax;uniform sampler2D through;uniform vec4 area;uniform vec3 dot1;uniform vec2 size;uniform vec2 page;
uniform float amount;uniform float scale;uniform float run;uniform float dim;uniform float head;uniform float shown;
varying vec2 at;varying vec2 p;${tone}${fibres}
// Three or four stops with even steps between them, as the painter's own spots.
vec4 lie(vec3 c,float a){return vec4(c*a,a);}
vec3 lay(vec3 below,vec4 c){return below*(1.-c.a)+c.rgb;}
void main(){
  vec4 s=texture2D(map,at);
  if(s.a<.004)discard;
  vec3 c=display(s.rgb);
  if(amount>.002)c*=mix(vec3(1.),fibre(p,scale),amount);
  vec2 q=(p-area.xy)/area.zw;
  if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.){
    q.y=1.-q.y;
    vec3 t=display(texture2D(through,q).rgb),l=display(texture2D(wax,q).rgb);
    vec2 e=smoothstep(vec2(0.),vec2(.03),min(q,1.-q));float in1=e.x*e.y;
    c=mix(c,l+t*c,in1);
  }
  // The line on its way. It never gets thinner than one can see.
  float r=dot1.z,end=dot1.x+run*r,px=length(fwidth(p))*.7071;
  float d=length(vec2(p.x-clamp(p.x,dot1.x,end),p.y-dot1.y)),half1=max(.08*r,1.25*px),k=half1/(.08*r);
  #define STROKE(w,a) (a)*smoothstep(px*.6,-px*.6,d-(w)*.5*r*min(k,2.6))
  float wide=1.-smoothstep(4.,12.,k);
  c=lay(c,lie(vec3(1.,.353,.235),STROKE(.62,.071)*wide));
  c=lay(c,lie(vec3(1.,.353,.235),STROKE(.44,.118)*wide));
  c=lay(c,lie(vec3(1.,.353,.235),STROKE(.29,.235)*wide));
  c=lay(c,lie(mix(vec3(1.,.416,.282),vec3(.90,.17,.12),smoothstep(1.,5.,k)),smoothstep(px*.6,-px*.6,d-half1)));
  float o=length(p-vec2(end,dot1.y))/(r*max(1.,min(k,6.)));
  vec4 big=o<.21?mix(lie(vec3(1.,.722,.604),.816),lie(vec3(1.,.478,.329),.345),o/.21):mix(lie(vec3(1.,.478,.329),.345),vec4(0.),min(1.,(o-.21)/.21));
  vec4 small=o<.05?mix(lie(vec3(1.,.945,.902),1.),lie(vec3(1.,.945,.902),.878),o/.05):mix(lie(vec3(1.,.945,.902),.878),vec4(0.),min(1.,(o-.05)/.05));
  c=lay(lay(c,big*head),small*head);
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
  float a=s.a*shown;
  gl_FragColor=vec4(light(clamp(c,0.,1.))*a,a);
}`}))
    this.mesh.matrixAutoUpdate=false;this.root.add(this.mesh)
  }
  // `frame` is how many units of the page the short side of the picture covers.
  set(o:{frame:number,pixels:number,phone:boolean,run:number,dim:number,head:number,shown:number}){
    const u=this.u,ease=(a:number,b:number,x:number)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)}
    u.amount.value=ease(2.6,7.5,1080/o.frame*(o.phone?1.35:1));u.scale.value=o.pixels/o.frame*Math.min(1,finest/Math.max(u.size.value.x,u.size.value.y))
    u.run.value=o.run;u.dim.value=o.dim;u.head.value=o.head;u.shown.value=o.shown
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
