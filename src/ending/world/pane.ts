import {BufferGeometry,Float32BufferAttribute,Group,Mesh,ShaderMaterial,CylinderGeometry,BoxGeometry,Vector3,Matrix4,Texture,CanvasTexture,
  CustomBlending,AddEquation,OneFactor,OneMinusSrcAlphaFactor,NoBlending,SRGBColorSpace,LinearFilter,LinearMipmapLinearFilter,Euler,Quaternion} from 'three'
import type {Kit} from '../station.ts'
import {lit,noise,tone} from './glsl.ts'
import {lighting} from './air.ts'
import {arrival} from './arrive.ts'
import type {Panel} from './light.ts'

export type Picture=Texture|HTMLImageElement|HTMLCanvasElement
export interface PaneOptions{
  picture:Picture
  // Metres. The height follows the picture if it is left out.
  w?:number,h?:number,depth?:number
  // Only what is painted hides what is behind it. The rest is clear glass.
  clear?:boolean
  // It comes and goes before our eyes: with only a part of `show` one sees through it.
  fades?:boolean
  // The picture holds display values, as kit.film() does.
  raw?:boolean
  // 'rods' stand on the floor behind the glass, 'none' lets it hang.
  stand?:'rods'|'none'
  // Clear glass around the picture, in metres. The picture itself is w by h.
  inset?:number
  // Height of the middle above the floor, for the rods.
  height?:number
}
export interface PaneState{
  // The light behind the picture, the light inside the edge (both 0 to 1, more
  // is brighter), a breath of gold over it, and how much of it is there.
  lit?:number,edge?:number,gold?:number,show?:number
  // The picture painted from the left up to here, 0 to 1.
  painted?:number
}
export interface Pane{
  readonly root:Group
  readonly w:number
  readonly h:number
  readonly panel:Panel
  set(s:PaneState):void
  // Another picture on the same glass.
  picture(p:Picture):void
  dispose():void
}
export function textured(p:Picture,aniso=8):Texture{
  if(p instanceof Texture)return p
  const t=p instanceof HTMLCanvasElement?new CanvasTexture(p):new Texture(p)
  t.colorSpace=SRGBColorSpace;t.generateMipmaps=true
  t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=aniso;t.needsUpdate=true
  return t
}

// A slab with its edges taken off. `side` tells the shader what it is looking
// at: 0 the front, 1 the back, 2 the cut edge, 3 the bevel.
function slab(w:number,h:number,d:number,b=.010){
  const p:number[]=[],n:number[]=[],uv:number[]=[],side:number[]=[]
  const quad=(q:number[][],m:number[],k:number)=>{
    for(const i of [0,1,2,0,2,3]){p.push(...q[i]);n.push(...m);uv.push(q[i][0]/w+.5,q[i][1]/h+.5);side.push(k)}
  }
  const x=w/2,y=h/2,z=d/2,X=x-b,Y=y-b,Z=z-b,s=Math.SQRT1_2
  quad([[-X,-Y,z],[X,-Y,z],[X,Y,z],[-X,Y,z]],[0,0,1],0)
  quad([[X,-Y,-z],[-X,-Y,-z],[-X,Y,-z],[X,Y,-z]],[0,0,-1],1)
  quad([[x,-Y,Z],[x,-Y,-Z],[x,Y,-Z],[x,Y,Z]],[1,0,0],2)
  quad([[-x,-Y,-Z],[-x,-Y,Z],[-x,Y,Z],[-x,Y,-Z]],[-1,0,0],2)
  quad([[-X,y,Z],[X,y,Z],[X,y,-Z],[-X,y,-Z]],[0,1,0],2)
  quad([[-X,-y,-Z],[X,-y,-Z],[X,-y,Z],[-X,-y,Z]],[0,-1,0],2)
  for(const f of [1,-1]){
    quad(f>0?[[X,-Y,z],[x,-Y,Z],[x,Y,Z],[X,Y,z]]:[[x,-Y,-Z],[X,-Y,-z],[X,Y,-z],[x,Y,-Z]],[s,0,s*f],3)
    quad(f>0?[[-x,-Y,Z],[-X,-Y,z],[-X,Y,z],[-x,Y,Z]]:[[-X,-Y,-z],[-x,-Y,-Z],[-x,Y,-Z],[-X,Y,-z]],[-s,0,s*f],3)
    quad(f>0?[[-X,Y,z],[X,Y,z],[X,y,Z],[-X,y,Z]]:[[-X,y,-Z],[X,y,-Z],[X,Y,-z],[-X,Y,-z]],[0,s,s*f],3)
    quad(f>0?[[-X,-y,Z],[X,-y,Z],[X,-Y,z],[-X,-Y,z]]:[[-X,-Y,-z],[X,-Y,-z],[X,-y,-Z],[-X,-y,-Z]],[0,-s,s*f],3)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(n,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('side',new Float32BufferAttribute(side,1))
  return g
}

const glassVertex=/* glsl */`
attribute float side;
varying vec2 at;varying vec3 w;varying vec3 n;varying vec3 o;varying float part;
varying vec3 axisX;varying vec3 axisY;varying vec3 axisZ;
void main(){
  at=uv;o=position;part=side;
  axisX=normalize(modelMatrix[0].xyz);axisY=normalize(modelMatrix[1].xyz);axisZ=normalize(modelMatrix[2].xyz);
  n=mat3(axisX,axisY,axisZ)*normal;
  vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
}`
const glassFragment=/* glsl */`
uniform sampler2D map;uniform vec3 size;uniform vec2 pic;uniform float raw;uniform float clear1;
uniform vec4 state;uniform float painted;uniform float now;uniform int self;
varying vec2 at;varying vec3 w;varying vec3 n;varying vec3 o;varying float part;
varying vec3 axisX;varying vec3 axisY;varying vec3 axisZ;
${tone}${noise}${lit}
const vec3 green=vec3(.42,1.,.80);
// How fast the picture changes from pixel to pixel, asked before any branch: at
// the edge of one WebKit does not know it.
vec2 gx,gy;
vec4 paint(vec2 q,float lod){
  vec4 c=lod<.5?textureGrad(map,q,gx,gy):textureLod(map,q,lod);
  if(raw>.5)c.rgb=light(c.rgb);
  // The picture is painted on from the left, with the edge of a wide brush.
  float brush=.03*(value(vec2(q.y*9.,1.))-.5)+.012*(value(vec2(q.y*70.,4.))-.5);
  c.a*=smoothstep(-.012,.012,painted*1.08-.04+brush-q.x);
  c.rgb*=c.a;
  return c;
}
void main(){
  vec3 ray=normalize(w-cameraPosition),m=normalize(n);
  float side1=floor(part+.5);
  if(dot(ray,m)>0.)m=-m;
  float facing=clamp(-dot(ray,m),0.,1.),mirror1=.04+.96*pow(1.-facing,5.);
  float lit1=state.x,edge1=state.y,gold=state.z,show=state.w;
  float wide=log2(float(textureSize(map,0).x));
  vec3 c=vec3(0.);float a=1.;
  // The paint is on the far side of the glass: look through to it.
  vec3 local=vec3(dot(ray,axisX),dot(ray,axisY),dot(ray,axisZ));
  vec3 bent=normalize(vec3(local.xy/1.5,sign(local.z)*sqrt(max(.01,1.-dot(local.xy,local.xy)/2.25))));
  float front=side1<.5?1.:0.;
  // The picture lies inside the slab, smaller than the glass around it.
  vec2 q=(at-.5)*size.xy/pic+front*bent.xy/abs(bent.z)*size.z*.8/pic+.5;
  gx=dFdx(q);gy=dFdy(q);
  float along=abs(m.x)>.6?o.y:o.x,quick=fwidth(along);
  if(side1<1.5){
    vec2 out1=max(abs(q-.5)-.5,0.)*pic;
    float over=max(out1.x,out1.y);
    if(over>0.){
      // Not the picture any more but the inside of the cut edge.
      vec2 rim=clamp(q,.01,.99);
      c=paint(rim,wide-3.).rgb*green*(.30*lit1+.75*edge1)+green*vec3(.030,.034,.028)*edge1;
      c*=.30+1.5*exp(-over*150.);
      c+=green*vec3(.0025,.005,.0045);
      if(clear1>.5)a=.42;
    }else{
      vec4 s=paint(q,0.);
      float back=front>.5?1.:.34;
      c=s.rgb*lit1*1.15*back;
      a=clear1>.5?s.a:1.;
      // Glass that carries no light is not black: it holds a little night.
      c+=vec3(.0012,.0030,.0044)*(1.-lit1*.6);
      // Close to the rim the light that runs in the glass shows.
      vec2 e=min(q,1.-q)*pic;
      c+=paint(q,wide-3.5).rgb*green*(exp(-min(e.x,e.y)*16.)*(.10*lit1+.30*edge1))*back;
      c+=vec3(1.,.62,.22)*gold*(.35+.65*fbm(q*vec2(5.,3.)+now*.12))*exp(-min(e.x,e.y)*3.)*.5;
    }
    // The hall on the polished front, and dust that only shows at an angle.
    vec3 r=reflect(ray,m);
    float haze1=value(w.xy*2.7+w.z)*.5+value(w.xy*41.)*.5;
    c+=seen(w,r,.02,self)*mirror1*2.2;
    c+=seen(w,r,.5,self)*(.012+.05*pow(1.-facing,3.))*haze1;
    if(clear1>.5)a=max(a,mirror1*.5);
  }else{
    // The cut edge gathers the light of the picture and glows green.
    vec2 rim=clamp(at,.012,.988);
    vec3 in1=paint(rim,wide-4.).rgb*.6+paint(mix(rim,vec2(.5),.12),wide-3.).rgb*.7;
    float fine=1.-smoothstep(.15,.9,quick*17.);
    float vein=.72+.42*value(vec2(along*2.2,o.z*30.*fine))+.24*fine*(value(vec2(along*17.,3.))-.5);
    c=in1*mix(green,vec3(1.),.18)*(lit1*1.15+edge1*2.2)*vein+green*vec3(.16,.17,.13)*edge1*vein;
    if(side1>2.5)c=c*1.5+green*vec3(.03,.03,.026)*(lit1+edge1);
    c+=vec3(1.,.66,.26)*gold*1.2*vein;
    c+=seen(w,reflect(ray,m),side1>2.5?.08:.2,self)*(side1>2.5?.9:.35+mirror1);
    c+=vec3(.002,.005,.0055);
  }
  a*=show;
  if(a<.02)discard;
  gl_FragColor=vec4(c*show,a);
}`

// Rods, clamps and feet: turned brass, a little worn.
function turned(parts:[geometry:BufferGeometry,at:Matrix4][]){
  const p:number[]=[],n:number[]=[]
  for(const [g,m] of parts){
    const q=g.index?g.toNonIndexed():g
    q.applyMatrix4(m)
    p.push(...q.getAttribute('position').array);n.push(...q.getAttribute('normal').array)
    g.dispose();q.dispose()
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(n,3))
  return g
}
export function brass(kit:Kit){
  return new ShaderMaterial({uniforms:lighting(kit.lights,kit.air),
    // `centroid`: where a rod or a foot is seen on edge, its colour must not be asked for
    // a point beside it. How fast something changes only the other ones say rightly.
    vertexShader:'centroid varying vec3 w;centroid varying vec3 n;centroid varying vec3 o;varying vec3 n1;varying vec3 o1;void main(){o=o1=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=n1=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform float now;centroid varying vec3 w;centroid varying vec3 n;centroid varying vec3 o;varying vec3 n1;varying vec3 o1;${noise}${lit}
      void main(){
        // Seen from afar one pixel holds half a rod: its glints melt together.
        vec3 ray=normalize(w-cameraPosition),m=normalize(n);float turn=length(fwidth(normalize(n1)));
        float fine=1.-smoothstep(.2,1.2,max(fwidth(o1.x),fwidth(o1.y))*90.);
        m=normalize(m+.05*fine*(vec3(value(o.yz*90.),value(o.zx*90.),value(o.xy*90.))-.5));
        float graze=pow(1.-clamp(-dot(ray,m),0.,1.),5.),worn=min(.9,.12+.16*fbm(o.xy*7.+o.z*5.)+.9*turn);
        vec3 metal=mix(vec3(.93,.60,.22),vec3(1.,.86,.62),graze);
        vec3 c=seen(w,reflect(ray,m),worn,-1)*metal*3.+lightAt(w,m,.25)*metal*.8+moonInk*metal*.35*max(0.,dot(m,moonward))*moonAt(w,.08);
        c+=metal*vec3(.010,.011,.012);
        gl_FragColor=vec4(c,1.);
      }`})
}
const move=(x:number,y:number,z:number,sx=1,sy=1,sz=1,turn=0)=>new Matrix4().compose(new Vector3(x,y,z),new Quaternion().setFromEuler(new Euler(turn,0,0)),new Vector3(sx,sy,sz))
// `out` is how far from the middle they stand, as a part of the width.
export function rods(w:number,h:number,d:number,height:number,out=.36){
  const list:[BufferGeometry,Matrix4][]=[],z=-d/2-.034,top=h/2+.075
  for(const x of [-w*out,w*out]){
    const long=height+top-.03
    list.push([new CylinderGeometry(.0125,.0125,long,18,1,true),move(x,top-long/2,z)])
    list.push([new CylinderGeometry(.024,.018,.03,20),move(x,top+.012,z)],[new CylinderGeometry(.006,.02,.022,20),move(x,top+.037,z)])
    // The foot: a heavy turned disc with a collar.
    list.push([new CylinderGeometry(.135,.150,.018,40),move(x,-height+.009,z)],[new CylinderGeometry(.045,.128,.022,40),move(x,-height+.029,z)],
      [new CylinderGeometry(.022,.030,.07,24),move(x,-height+.074,z)])
    for(const y of [-h/2+.0,h/2-.0]){
      const s=Math.sign(y)
      // A jaw that takes the slab over its edge, with a thumb screw in front.
      list.push([new BoxGeometry(.062,.014,d+.066),move(x,y+s*.008,-.018)],[new BoxGeometry(.062,.052,.011),move(x,y-s*.017,d/2+.0062)],
        [new BoxGeometry(.062,.052,.014),move(x,y-s*.017,-d/2-.0075)],
        [new CylinderGeometry(.0125,.0125,.012,20),move(x,y-s*.018,d/2+.017,1,1,1,Math.PI/2)],[new CylinderGeometry(.019,.019,.03,20),move(x,y+s*.004,z)])
    }
  }
  return turned(list)
}

export function pane(kit:Kit,o:PaneOptions):Pane{
  const own=!(o.picture instanceof Texture)
  let map=textured(o.picture)
  const image=map.image as {width:number,height:number}|undefined
  const w=o.w??3.2,h=o.h??(image?.width?w*image.height/image.width:1.8),d=o.depth??.05,rim=(o.inset??.026)*2,W=w+rim,H=h+rim
  const root=new Group(),state={value:[1,0,0,1]},painted={value:2},self={value:-1}
  const glass=new Mesh(slab(W,H,d),new ShaderMaterial({
    uniforms:{...lighting(kit.lights,kit.air),map:{value:map},size:{value:new Vector3(W,H,d)},pic:{value:[w,h]},raw:{value:o.raw?1:0},clear1:{value:o.clear?1:0},state,painted,self},
    vertexShader:glassVertex,fragmentShader:glassFragment,transparent:!!o.clear,
    blending:o.clear?CustomBlending:NoBlending,blendEquation:AddEquation,blendSrc:OneFactor,blendDst:OneMinusSrcAlphaFactor
  }))
  root.add(glass)
  // Only clear glass, or one that fades, lets the hall behind it be seen while it comes.
  const coming=o.clear||o.fades?arrival(glass,'state.w','uniform vec4 state;','',30):undefined
  if(coming)root.add(coming.twin)
  let stand:Mesh|undefined
  if((o.stand??'rods')==='rods'){stand=new Mesh(rods(W,H,d,o.height??1.55),brass(kit));root.add(stand)}
  const panel:Panel={object:glass,w,h,power:1,picture:map,raw:o.raw}
  const forget=kit.lights.add(panel)
  glass.onBeforeRender=()=>{self.value=kit.lights.places.get(panel)??-1}
  return {root,w,h,panel,
    set(s){
      const v=state.value
      v[0]=s.lit??v[0];v[1]=s.edge??v[1];v[2]=s.gold??v[2];v[3]=s.show??v[3]
      if(s.painted!==undefined)painted.value=s.painted
      panel.power=v[0]*v[3]*Math.min(1,painted.value)
      root.visible=v[3]>.002;coming?.set(v[3])
      // All there, a fading one is as solid as every other.
      if(o.fades&&!o.clear){
        const all=v[3]>=.999;glass.material.transparent=!all;glass.material.blending=all?NoBlending:CustomBlending
        if(stand)stand.visible=v[3]>.5
      }
    },
    picture(p){if(own)map.dispose();map=textured(p);glass.material.uniforms.map.value=panel.picture=map},
    dispose(){
      forget();if(own)map.dispose()
      glass.geometry.dispose();glass.material.dispose();coming?.dispose()
      stand?.geometry.dispose();(stand?.material as ShaderMaterial|undefined)?.dispose()
    }
  }
}
