import {ClampToEdgeWrapping,CustomBlending,AddEquation,DataTexture,DataUtils,Group,HalfFloatType,LinearFilter,Matrix4,Mesh,OneFactor,OneMinusSrcAlphaFactor,PlaneGeometry,RedFormat,ShaderMaterial,Vector2,Vector3,Vector4,type Texture} from 'three'
import type {Kit} from '../station.ts'
import {tone} from '../world/glsl.ts'
import {finest} from '../landing/macro.ts'
import {fibres} from './fibres.ts'
import {ink} from './ink.ts'
import runs from './ink.json' with {type:'json'}

// The page of the landing, from a hand's breadth to the whole desk. It starts
// as exactly the last picture of the landing: src/ending/landing/macro.ts.
export interface Shape{size:number[],edge:number,gutter:number,left:number,dots:number[][],r:number,area:number[],lit:number[][],box:number[],page:number[],sheets:Record<string,number[]>}
export class Page{
  readonly mesh:Mesh<PlaneGeometry,ShaderMaterial>
  // Last year's leaf, open at its left, with the pencil on it.
  private readonly leaf:Mesh<PlaneGeometry,ShaderMaterial>
  readonly root=new Group()
  private readonly u
  private readonly way:DataTexture
  constructor(kit:Kit,shape:Shape,maps:{page:Texture,wax:Texture,leaf:Texture,ink:Texture},phone:boolean){
    const {size:[w,h],edge,gutter,left,dots,r,area,lit}=shape,[a,,c,,e]=shape.page,{box,span,step,y,pools:rests}=runs[phone?'tall':'wide']
    // Where the line runs, as heights over the way to the right, four between two of the list.
    const fine=Array.from({length:(y.length-1)*4+1},(_,i)=>{
      const k=Math.floor(i/4),x=i/4-k,[a,b,c,d]=[k-1,k,k+1,k+2].map(j=>y[Math.max(0,Math.min(y.length-1,j))])
      return b+x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)))/2
    })
    this.way=new DataTexture(Uint16Array.from(fine,v=>DataUtils.toHalfFloat(v)),fine.length,1,RedFormat,HalfFloatType)
    Object.assign(this.way,{minFilter:LinearFilter,magFilter:LinearFilter,wrapS:ClampToEdgeWrapping,needsUpdate:true})
    this.u={map:{value:maps.page},wax:{value:maps.wax},area:{value:new Vector4(...area)},dot0:{value:new Vector2(...dots[1])},dot1:{value:new Vector3(dots[2][0],dots[2][1],r)},
      ink:{value:maps.ink},box:{value:new Vector4(...box)},span:{value:new Vector2(...span)},way:{value:this.way},far:{value:(y.length-1)*step},texels:{value:fine.length},pools:{value:new Vector2(...rests)},
      amount:{value:1},scale:{value:10},time:{value:0},tip:{value:0},size:{value:kit.air.size.value},dim:{value:1},head:{value:1},night:{value:0},lit:{value:lit.map(v=>new Vector3(...v))},glass:{value:new Vector3(a,c,e-shape.box[0])}}
    // In the page's own units: y runs down.
    const flat=(from:number,to:number)=>new PlaneGeometry(to-from,h+2*edge).applyMatrix4(new Matrix4().makeScale(1,-1,1)).applyMatrix4(new Matrix4().makeTranslation((from+to)/2,h/2,0))
    const as={transparent:true,side:2,blending:CustomBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor,
      vertexShader:'varying vec2 at;varying vec2 p;void main(){at=uv;p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'} as const
    // The lamp is off. From close by the paper is as bright as the landing leaves it. As the
    // room comes into view it gets the light it has there: the tube's, from the upper right.
    // Upright the leaf reaches past the glass and ends with it.
    const place=/* glsl */`
uniform float night;uniform vec3 lit[3];uniform vec3 glass;
vec3 there(vec3 c,vec2 p){return c*mix(vec3(1.),clamp(lit[0]+lit[1]*p.x+lit[2]*p.y,0.,1.2),night);}
float held(vec2 p){float x=dot(glass,vec3(p,1.));return clamp(x/max(fwidth(x),1e-5)+.5,0.,1.);}`
    this.leaf=new Mesh(flat(-left,-gutter),new ShaderMaterial({...as,uniforms:{...this.u,map:{value:maps.leaf}},
      fragmentShader:`uniform sampler2D map;varying vec2 at;varying vec2 p;${tone}${place}
void main(){vec4 s=texture2D(map,at);float a=s.a*held(p);if(a<.004)discard;gl_FragColor=vec4(light(clamp(there(display(s.rgb),p),0.,1.))*a,a);}`}))
    this.mesh=new Mesh(flat(-gutter,w+edge),new ShaderMaterial({...as,uniforms:this.u,
      fragmentShader:/* glsl */`
uniform sampler2D map;uniform sampler2D wax;uniform vec4 area;uniform vec3 dot1;uniform vec2 dot0;uniform vec2 size;
uniform float amount;uniform float scale;uniform float dim;
varying vec2 at;varying vec2 p;${tone}${fibres}${ink}${place}
// Wax has a thickness: the paper round a dot is a little browner (landing/macro.ts).
vec3 beside(vec2 d){return mix(vec3(1.),vec3(.4784,.2275,.1647),.4392*max(0.,1.-abs(3.*length((d/dot1.z-vec2(.10,.13))/vec2(1.22,1.18))-2.)));}
// Three or four stops with even steps between them, as the painter's own spots.
vec4 lie(vec3 c,float a){return vec4(c*a,a);}
vec3 lay(vec3 below,vec4 c){return below*(1.-c.a)+c.rgb;}
void main(){
  vec4 s=texture2D(map,at);
  if(s.a<.004)discard;
  vec3 c=display(s.rgb);
  if(amount>.002)c*=mix(vec3(1.),fibre(p,scale),amount);
  // The last two dots are not on the page: the ink runs into the bare paper below them.
  vec3 bare=c;
  vec2 q=(p-area.xy)/area.zw;
  if(min(q.x,q.y)>0.&&max(q.x,q.y)<1.){
    // A little finer than the smooth way between two sizes: as crisp as the landing's own.
    vec4 dots=texture2D(wax,vec2(q.x,1.-q.y),-.6);
    c=mix(c*beside(p-dot0)*beside(p-dot1.xy),display(dots.rgb),dots.a);
  }
  c=there(bleed(c,bare,p),p);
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
  s.a*=held(p);gl_FragColor=vec4(light(clamp(c,0.,1.))*s.a,s.a);
}`}))
    this.leaf.matrixAutoUpdate=this.mesh.matrixAutoUpdate=false;this.root.add(this.leaf,this.mesh)
  }
  lie(m:Matrix4,order:number){for(const [i,o] of [this.leaf,this.mesh].entries()){o.matrix.copy(m);o.renderOrder=order+i*.5}}
  // `frame` is how many units of the page the short side of the picture covers.
  set(o:{frame:number,pixels:number,phone:boolean,time:number,tip:number,dim:number,head:number,night:number}){
    const u=this.u,ease=(a:number,b:number,x:number)=>{const k=Math.max(0,Math.min(1,(x-a)/(b-a)));return k*k*(3-2*k)}
    u.amount.value=ease(2.6,7.5,1080/o.frame*(o.phone?1.35:1));u.scale.value=o.pixels/o.frame*Math.min(1,finest/Math.max(u.size.value.x,u.size.value.y))
    u.time.value=o.time;u.tip.value=o.tip;u.dim.value=o.dim;u.head.value=o.head;u.night.value=o.night
  }
  dispose(){for(const o of [this.leaf,this.mesh]){o.geometry.dispose();o.material.dispose()};this.way.dispose()}
}
