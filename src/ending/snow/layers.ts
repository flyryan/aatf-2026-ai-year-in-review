import {AdditiveBlending,DoubleSide,Float32BufferAttribute,BufferGeometry,Group,LinearFilter,LinearMipmapLinearFilter,Mesh,OrthographicCamera,PlaneGeometry,
  ShaderMaterial,Texture,Vector4,WebGLRenderTarget,UnsignedByteType} from 'three'
import type {Kit} from '../station.ts'
import {lit,noise,tone} from '../world/glsl.ts'
import {lighting} from '../world/air.ts'
import {arrival} from '../world/arrive.ts'
import {sat,smooth} from '../../stage/math.ts'
import {type Space,capsHigh,ground} from './space.ts'
import type {Box} from './flat.ts'
import type {Live,Skin} from './live.ts'
import {at} from './times.ts'

// `far` is where a sheet stands between the painter's eye and the glass: 1 is
// in the glass, 2 twice as far away. From that eye they always look like one.
// `comes` is when it slides in out of the depth.
// `skin` is a part that moves, `map` a painted one that does not. `as` says how
// it comes: an arm or the rest of him, in one wave of fur, or the drawing of
// light that is there before the fur.
type As='arm'|'fur'|'gold'
// `desk` is a part that does not slide in: it appears on the desk where the lines were,
// and then rises into its sheet.
export interface SheetOptions{of:Box,map?:Texture,skin?:Skin,far:number,order:number,as?:As,comes?:number,rim?:boolean,desk?:boolean}
// Of one arm, in units from its fingertips: how much later its fur sets out, and
// where its outline ends at the body.
export interface Reach{late:number,ends:number}
// What art/ending/snow/outline.py found in the painting.
export const drawing:Box=[515,50,485,740]
// All of the shot, from the wall to the arm that is nearest.
export function shot({plate,monitor,keys,sit,gold,live}:{plate:Texture,monitor:Texture,keys:Texture,sit:Texture,gold:Texture,live:Live},phone:boolean):SheetOptions[]{
  const part=(name:keyof Live['skins'])=>({of:live.skins[name].of,skin:live.skins[name]})
  return [
    {of:[-100,-257.8,1100,1269.5],map:plate,far:phone?1.22:1.50,order:20,comes:20.55,rim:true},
    {of:[112,40,520,412],map:monitor,far:phone?1.10:1.22,order:22,comes:20.8,rim:true},
    {...part('screen'),far:phone?1.097:1.217,order:22.5,comes:20.8},
    {of:[252,340,520,221.78],map:keys,far:1.0,order:24,comes:20.65,rim:true,desk:true},
    {...part('caps'),far:.998,order:24.5,comes:20.65,desk:true},
    {...part('far'),far:.93,order:26,as:'arm'},
    {of:[525,268,475.1,742.2],map:sit,far:phone?.86:.80,order:28,comes:at.draw,as:'fur',rim:true},
    {...part('head'),far:phone?.855:.795,order:28.5,as:'fur'},
    {of:drawing,map:gold,far:phone?.853:.793,order:28.7,as:'gold'},
    {...part('near'),far:.72,order:30,as:'arm'}
  ]
}
// How far away a sheet is while it slides in out of the depth.
const slides=(o:{far:number,comes?:number},t:number)=>o.far+1.05*Math.pow(1-sat((t-(o.comes??0))/1.15),3.2)
// When a sheet begins to show itself. The monitor sets out from behind the painted wall:
// it would stand there from one picture to the next as it comes through. So it waits for
// that, and its case and its screen come as one.
function shows(list:readonly SheetOptions[],o:SheetOptions){
  const wall=list[0],own=list.filter(p=>p.comes===o.comes);let t=o.comes??0
  if(o!==wall&&!o.as&&!o.desk)while(own.some(p=>slides(p,t)>slides(wall,t)))t+=1/240
  return t
}
// How much of the keyboard still lies on the desk.
export const lying=(t:number)=>1-smooth(21,22.2,t)
const lies=(o:SheetOptions)=>1-(o.order-20)*.0006
const vertex=/* glsl */`
uniform vec4 box;uniform vec4 window;uniform vec3 eye;uniform float scale;uniform float far;uniform float closed;uniform float plain;uniform float lie;
uniform vec4 spine[5];uniform float relief;uniform float late;uniform float low;
varying vec2 q;varying vec2 st;varying float chain;
// How far away the caps of the keys are on the desk.
float keys(vec2 q){return 1./max(.2,dot(vec3(${ground.map(v=>v.toFixed(8)).join(',')}),vec3(q.x,q.y+${capsHigh},1.)));}
vec3 place(vec2 q,float r){vec2 p=(q-window.xy-window.zw*.5)*vec2(scale,-scale);return vec3(eye.xy+(p-eye.xy)*r,eye.z*(1.-r));}
void main(){
  st=uv;q=box.xy+vec2(uv.x,1.-uv.y)*box.zw;chain=0.;
  float r=mix(far,far*keys(q),low);
  if(relief>0.){
    // Bend the sheet around the bones: every point takes its depth from the
    // nearest part of the arm, and stands a little in front of it.
    float sum=0.,w=0.,least=1e4,run=late;
    for(int i=0;i<4;i++){
      vec2 a=spine[i].xy,b=spine[i+1].xy,d=b-a;float l=length(d),k=clamp(dot(q-a,d)/max(l*l,1e-3),0.,1.),o=length(q-a-d*k),g=1./(o*o*o+30.);
      sum+=g*(mix(spine[i].z,spine[i+1].z,k)-.011*sqrt(max(0.,1.-pow(o/spine[i].w,2.))));w+=g;
      // Past the shoulder it goes on straight, into the body.
      if(o<least){least=o;chain=run+(i==3?max(0.,dot(q-a,d)/max(l,1e-3)):l*k);}
      run+=l;
    }
    // Never behind the keys, whose sheet stands upright at 1 or still lies on the desk.
    r=mix(far,min(sum/w-.012,min(.985,mix(1.,keys(q),low)-.012)),relief);
  }
  // Closed, they still lie one upon the other, a millimetre apart.
  r=mix(r,lie,closed);
  vec2 flat2=(q-window.xy)/window.zw*2.-1.;
  gl_Position=plain>.5?vec4(flat2.x,-flat2.y,0.,1.):projectionMatrix*modelViewMatrix*vec4(place(q,r),1.);
}`
const still='uniform sampler2D map;vec4 inkAt(vec2 q,vec2 st){return texture2D(map,st);}'
// Fur closes over the bones in one wave, from the fingertips to the shoulders and
// on over all of him. Ahead of it always stands the drawing of light, and where
// the wave is, its edge glows. `fur` is how far the wave has come, `pencil` how
// much of the drawing is there, from 0 to 1.
const comes={
  none:'float in1=1e3,a=grown,g=0.,tip=0.;',
  arm:/* glsl */`
  float in1=fur-chain+(value(vec2(chain*.05+q.x*.02,(q.y+q.x*.35)*.42))-.5)*13.+(value(vec2(chain*.12,(q.y+q.x*.35)*.95))-.5)*6.,a=smoothstep(0.,15.,in1),g=0.,tip=0.;
  if(a<1.&&pencil>0.){
    // The outline of paw and arm, off the drawing itself: it moves as they do.
    float d=1.7,least=min(min(inkAt(q+vec2(d,0.),st).a,inkAt(q-vec2(d,0.),st).a),min(inkAt(q+vec2(0.,d),st).a,inkAt(q-vec2(0.,d),st).a));
    float run=chain-late,left=run-ends*(1.-pencil*1.08);
    g=smoothstep(.25,.65,c.a-least)*smoothstep(0.,6.,left)*(1.-smoothstep(ends-9.,ends,run));tip=exp(-max(0.,left)/20.)*step(pencil,.999);
  }`,
  fur:/* glsl */`
  float in1=fur-from-far1(q)+(value(vec2(q.x*.30+q.y*.06,q.y*.055))-.5)*15.+(value(vec2(q.x*.72+q.y*.15,q.y*.13))-.5)*7.,a=smoothstep(0.,15.,in1),g=0.,tip=0.;`,
  gold:/* glsl */`
  float in1=fur-from-far1(q),a=0.,left=pencil*1.04-when(q);
  float g=c.r*smoothstep(0.,.012,left)*(1.-smoothstep(6.,95.,in1)),tip=exp(-max(0.,left)*26.)*step(pencil,.999);c.a=1.;`
}
const map=/* glsl */`uniform sampler2D gold;uniform float from;
vec2 half1(vec2 q){vec2 p=(q-vec2(${drawing[0]}.,${drawing[1]}.))/vec2(${drawing[2]}.,${drawing[3]}.);return clamp(vec2(p.x,1.-p.y),vec2(.004),vec2(.996))*vec2(1./3.,.5)+vec2(2./3.,0.);}
float far1(vec2 q){return texture2D(gold,half1(q)).r*765.-60.;}
float when(vec2 q){return texture2D(gold,half1(q)+vec2(0.,.5)).r;}`
const ink=`uniform sampler2D map;vec4 inkAt(vec2 q,vec2 st){return texture2D(map,vec2(st.x*2./3.,st.y));}`
const fragment=(code:string,as:As|'none')=>/* glsl */`
${code}
uniform vec4 window;uniform float grown;uniform float fur;uniform float pencil;uniform float late;uniform float ends;uniform float plain;uniform float gain;
varying vec2 q;varying vec2 st;varying float chain;
${tone}${noise}${as==='fur'||as==='gold'?map:''}
void main(){
  vec2 e=min(q-window.xy,window.xy+window.zw-q);if(min(e.x,e.y)<0.)discard;
  vec4 c=inkAt(q,st);
  ${comes[as]}
  c.a*=a;
  if(plain>.5){if(c.a<.012)discard;gl_FragColor=c;return;}
  g*=1.-c.a;float all=c.a+g;if(all<.012)discard;
  vec3 l=light(c.rgb)*gain;float deep=(in1-9.)/9.;
  l+=vec3(1.,.58,.17)*(exp(-deep*deep)*1.15+exp(-max(0.,in1)/34.)*.16)*step(in1,400.);
  gl_FragColor=vec4((l*c.a+vec3(1.,.60,.19)*(1.25+3.2*tip)*g)/all,all);
}`

export class Sheets{
  readonly group=new Group()
  readonly map:WebGLRenderTarget
  // Small, for the light alone, as long as the sheets are open.
  readonly glow:WebGLRenderTarget
  private readonly camera=new OrthographicCamera(-1,1,1,-1,0,1)
  private readonly own:{mesh:Mesh<BufferGeometry,ShaderMaterial>,rim?:Mesh<BufferGeometry,ShaderMaterial>,comes:number,shows:number,far:number,as?:As,desk?:boolean}[]=[]
  private readonly shared
  // The painted wall fills the whole pane and comes first: before it there was only the hall.
  private readonly wall:ReturnType<typeof arrival>
  private readonly gloss:Mesh<BufferGeometry,ShaderMaterial>
  private readonly kit:Kit
  private readonly space:Space
  constructor(kit:Kit,space:Space,list:readonly SheetOptions[],tall:number){
    this.kit=kit;this.space=space
    const {window:{left,top,w,h,scale},eye}=space
    const target=(tall:number)=>new WebGLRenderTarget(Math.round(tall*w/h),tall,{type:UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:LinearMipmapLinearFilter,magFilter:LinearFilter,samples:0})
    this.map=target(tall);this.glow=target(256)
    this.shared={fur:{value:0},pencil:{value:0},from:{value:300},gold:{value:list.find(o=>o.as==='gold')?.map},window:{value:new Vector4(left,top,w,h)},eye:{value:eye},scale:{value:scale},closed:{value:0},plain:{value:0},gain:{value:1}}
    for(const o of list){
      const g=new PlaneGeometry(1,1,o.as==='arm'?56:o.desk?48:1,o.as==='arm'?28:o.desk?24:1)
      const mesh=new Mesh(g as BufferGeometry,new ShaderMaterial({transparent:true,side:DoubleSide,vertexShader:vertex,fragmentShader:fragment(o.skin?.code??(o.as==='gold'?ink:still),o.as??'none'),
        // Whatever is his lies in one order; the arm before him is not to hide behind him.
        depthWrite:o.as!=='fur'&&o.as!=='gold',
        uniforms:{...this.shared,box:{value:new Vector4(...o.of)},...(o.skin?.uniforms??{map:{value:o.map}}),far:{value:o.far},lie:{value:lies(o)},grown:{value:0},
          late:{value:0},ends:{value:1},low:{value:0},relief:{value:o.as==='arm'?1:0},spine:{value:Array.from({length:5},()=>new Vector4(0,0,1,20))}}}))
      mesh.frustumCulled=false;mesh.renderOrder=o.order
      let rim
      if(o.rim){
        // Seen on edge, the card asks for points outside its triangles: `k` can lie far out.
        rim=new Mesh(edge(),new ShaderMaterial({transparent:true,side:DoubleSide,uniforms:{...this.shared,far:{value:o.far},lie:{value:lies(o)},show:{value:0}},
          vertexShader:`attribute vec3 corner;uniform vec4 window;uniform vec3 eye;uniform float scale;uniform float far;uniform float lie;uniform float closed;varying vec3 k;varying vec2 along;
            void main(){float r=mix(far,lie,closed)+corner.z*.0042;vec2 q=window.xy+window.zw*.5+position.xy*(window.zw*.5+corner.xy*3.+closed*closed*.026/scale);vec2 p=(q-window.xy-window.zw*.5)*vec2(scale,-scale);
              k=corner;along=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(eye.xy+(p-eye.xy)*r,eye.z*(1.-r),1.);}`,
          fragmentShader:`uniform float show;varying vec3 k;varying vec2 along;${noise}void main(){if(show<.01)discard;float v=.6+.6*value(along*vec2(5.,4.)+3.);
            gl_FragColor=vec4((vec3(.36,.95,.76)*v*(.20+.55*clamp(k.z,0.,1.))+vec3(1.,.8,.5)*.05)*max(1.,show),min(1.,show));}`}))
        rim.frustumCulled=false;rim.renderOrder=o.order+.4;this.group.add(rim)
      }
      this.own.push({mesh,rim,comes:o.comes??0,shows:shows(list,o),far:o.far,as:o.as,desk:o.desk});this.group.add(mesh)
    }
    this.wall=arrival(this.own[0].mesh,'grown','uniform vec4 window;uniform float grown;varying vec2 q;','vec2 e=min(q-window.xy,window.xy+window.zw-q);if(min(e.x,e.y)<0.)discard;')
    this.group.add(this.wall.twin)
    // The hall mirrors in them as they close, as it will in the pane that they become.
    this.gloss=new Mesh(new PlaneGeometry(w*scale,h*scale) as BufferGeometry,new ShaderMaterial({transparent:true,depthWrite:false,blending:AdditiveBlending,uniforms:{...lighting(kit.lights,kit.air),much:{value:0}},
      vertexShader:'varying vec3 w;varying vec3 n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`uniform float much;varying vec3 w;varying vec3 n;${noise}${lit}
        void main(){vec3 ray=normalize(w-cameraPosition),m=normalize(n);float turn=1.-clamp(-dot(ray,m),0.,1.);vec3 r=reflect(ray,m);
          float dust1=value(w.xy*2.7+w.z)*.5+value(w.xy*41.)*.5;
          gl_FragColor=vec4((seen(w,r,.02,-1)*(.04+.96*pow(turn,5.))*2.2+seen(w,r,.5,-1)*(.012+.05*pow(turn,3.))*dust1)*much,1.);}`}))
    this.gloss.position.z=.03;this.gloss.renderOrder=31;this.group.add(this.gloss)
  }
  // The arms' joints in the painting, from the fingertips to the shoulder. The paws
  // stay at the keys and the shoulders at him, from wherever one looks: nothing of
  // him comes apart.
  bones(index:number,spine:readonly (readonly [x:number,y:number,far:number,wide:number])[],{late,ends}:Reach){
    const u=this.own[index].mesh.material.uniforms;u.late.value=late;u.ends.value=ends
    spine.forEach((p,i)=>{u.spine.value[i].set(...p)})
  }
  // `fur` counts from the fingertips, `from` is where the shoulder lies in it.
  set({t,fur,from,pencil,closed,show}:{t:number,fur:number,from:number,pencil:number,closed:number,show:boolean}){
    const s=this.shared;s.closed.value=closed;s.fur.value=fur;s.from.value=from;s.pencil.value=pencil
    const much=closed*closed*closed;this.gloss.material.uniforms.much.value=much;this.gloss.visible=show&&much>.01
    this.wall.set(show?smooth(0,.42,(t-this.own[0].shows)/1.15):0)
    for(const {mesh,rim,comes,shows,far,as,desk} of this.own){
      const u=mesh.material.uniforms,x=sat((t-comes)/1.15)
      const g=as==='arm'?Math.max(fur,pencil):as==='fur'?Math.max(0,fur-from+90):as==='gold'?pencil*(fur<from+600?1:0):smooth(0,.42,(t-shows)/1.15)
      u.grown.value=g;mesh.visible=g>0&&show
      const r=as?far:slides({far,comes},t);u.far.value=desk?far:r
      // An arm gives way to the lying keys a moment before they are there.
      u.low.value=desk?lying(t):as==='arm'?smooth(20.1,20.65,t)*lying(t):0
      if(rim){
        const v=rim.material.uniforms;v.far.value=r
        v.show.value=smooth(0,.25,x)*(1+1.4*Math.exp(-Math.max(0,t-comes-.75)*2.6)*smooth(.3,.7,x))*(1-.55*closed);rim.visible=show&&v.show.value>.01
      }
    }
  }
  // The same sheets as one flat picture, for the pane and for the light it gives.
  flatten(to=this.map){
    const r=this.kit.renderer,seen=this.own.map(o=>[o.mesh.visible,o.rim?.visible] as const),shown=this.group.visible
    this.shared.plain.value=1;this.group.visible=true
    const gloss=this.gloss.visible;this.gloss.visible=false
    for(const o of this.own){o.mesh.visible=o.as!=='gold'&&o.mesh.material.uniforms.grown.value>0;if(o.rim)o.rim.visible=false}
    const before=r.getRenderTarget()
    r.setRenderTarget(to);r.setClearColor(0x050b14,1);r.clear();r.render(this.group as never,this.camera);r.setRenderTarget(before)
    this.shared.plain.value=0;this.group.visible=shown;this.gloss.visible=gloss
    this.own.forEach((o,i)=>{o.mesh.visible=seen[i][0];if(o.rim)o.rim.visible=!!seen[i][1]})
  }
  dispose(){
    this.map.dispose();this.glow.dispose();this.gloss.geometry.dispose();this.gloss.material.dispose();this.wall.dispose()
    for(const {mesh,rim} of this.own){mesh.geometry.dispose();mesh.material.dispose();rim?.geometry.dispose();rim?.material.dispose()}
  }
}
// The cut edge of a sheet: a narrow face and the thickness behind it.
function edge(){
  const p:number[]=[],c:number[]=[],index:number[]=[],at=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const strip=(a:readonly number[],b:readonly number[])=>{
    at.forEach(([x,y],i)=>{
      const [u,v]=at[(i+1)%4],n=p.length/3
      for(const [s,t,k] of [[x,y,a],[u,v,a],[u,v,b],[x,y,b]] as const){p.push(s,t,0);c.push(s*k[0],t*k[0],k[1])}
      index.push(n,n+1,n+2,n,n+2,n+3)
    })
  }
  strip([0,0],[1,0]);strip([1,0],[1,1])
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('corner',new Float32BufferAttribute(c,3));g.setIndex(index)
  return g
}
