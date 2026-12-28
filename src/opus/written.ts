import {Mesh,ShaderMaterial,type ShaderMaterialParameters,BufferGeometry,BufferAttribute,InstancedBufferGeometry,InstancedBufferAttribute,DoubleSide,Vector2,Vector3,Vector4,type Texture} from 'three'
import rainSheet from '../../art/opus/rain.json' with {type:'json'}
import heroSheet from '../../art/opus/hero.json' with {type:'json'}
import {rand,mix,sat} from '../stage/math.ts'
import {overlay,stamp} from './paper.ts'
import {type V3} from './kit.ts'
import {most,type Bone} from './gait.ts'

// Everything here is made of lines that people wrote. The rain, the lines
// that lift off the hill, and whoever is running home.
const read=/* glsl */`
uniform sampler2D writing;
float penned(vec2 st){
  float soft=1.-texture2D(writing,st).r;
  float grow=max(length(dFdx(st)),length(dFdy(st)))*float(textureSize(writing,0).x);
  return mix(smoothstep(.30,.60,soft),soft*1.15,smoothstep(.6,1.8,grow));
}`

// Two passes over the same strokes: how far away they are, then the light.
function pen(options:ShaderMaterialParameters){
  const ink=new ShaderMaterial({...options,...overlay,side:DoubleSide}),far=new ShaderMaterial({...options,...stamp,side:DoubleSide,defines:{STAMP:1}})
  far.uniforms=ink.uniforms
  return {ink,far}
}
function twice<G extends BufferGeometry>(g:G,order:number,options:ShaderMaterialParameters){
  const {ink,far}=pen(options),mesh=new Mesh(g,ink),under=new Mesh(g,far)
  mesh.frustumCulled=under.frustumCulled=false;mesh.renderOrder=order;under.renderOrder=order-.5
  mesh.add(under)
  return mesh
}
const span=17
export class Downpour{
  readonly mesh:Mesh<InstancedBufferGeometry,ShaderMaterial>
  constructor(writing:Texture,count=420){
    const g=new InstancedBufferGeometry()
    g.setAttribute('position',new BufferAttribute(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),3));g.setIndex([0,1,2,0,2,3])
    const at=new Float32Array(count*4),strip=new Float32Array(count*4),tint=new Float32Array(count*2)
    const {strips,width,height}=rainSheet
    for(let i=0;i<count;i++){
      const s=strips[Math.floor(rand(i*3.71+.2)*strips.length)%strips.length]
      at.set([mix(-9,22,rand(i*1.7+.9)),mix(-12,17,rand(i*2.3+4)),rand(i*5.9+2),.8+.55*rand(i*4.1)],i*4)
      strip.set([1-(s.y+s.height)/height,1-s.y/height,s.width/width,s.width/s.height],i*4)
      tint.set([.13+.13*rand(i*7.3)**2,rand(i*8.7)],i*2)
    }
    g.setAttribute('at',new InstancedBufferAttribute(at,4));g.setAttribute('strip',new InstancedBufferAttribute(strip,4));g.setAttribute('kind',new InstancedBufferAttribute(tint,2))
    g.instanceCount=count
    this.mesh=twice(g,20,{
      uniforms:{writing:{value:writing},fallen:{value:0},show:{value:0},warm:{value:new Vector4(0,-99,0,1)},clear:{value:new Vector2(6.9,1.5)}},
      vertexShader:/* glsl */`
      attribute vec4 at;attribute vec4 strip;attribute vec2 kind;
      uniform float fallen;uniform vec2 clear;varying float keep;
      varying vec2 st;varying float far;varying float pale;varying float down;varying vec3 where;
      void main(){
        float size=kind.x,len=size*strip.w;
        float y=at.z*${span}.+${span}.-fallen*at.w;
        y=y>${span}.?-90.:mod(y,${span}.);
        // It reads from the top down, letters leaning into the fall.
        vec3 p=vec3(at.x,y+len*(1.-position.x),at.y);
        vec3 look=normalize(vec3(cameraPosition.x-p.x,0.,cameraPosition.z-p.z));
        p+=vec3(look.z,0.,-look.x)*(position.y-.5)*size;
        p.x+=.07*(p.y-y);
        // None of it falls between us and the house.
        keep=p.z<-3.2?1.:smoothstep(clear.y,clear.y+.7,abs(p.x-clear.x));
        where=p;st=vec2(position.x*strip.z,mix(strip.x,strip.y,position.y));pale=kind.y;down=position.x;
        vec4 v=viewMatrix*vec4(p,1.);far=length(v.xyz);
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:/* glsl */`${read}
      uniform float show;uniform vec4 warm;varying float keep;
      varying vec2 st;varying float far;varying float pale;varying float down;varying vec3 where;
      void main(){
        float ink=penned(st);
        float a=ink*show*keep*smoothstep(1.8,4.6,far)*exp(-far*.034)*(.45+.55*down);
        #ifdef STAMP
        if(a<.3)discard;gl_FragColor=vec4(0.,0.,0.,far);return;
        #endif
        float near=exp(-pow(length(where-warm.xyz)/warm.w,2.));
        vec3 c=mix(vec3(.50,.74,1.),vec3(.86,.93,1.),pale)*1.12;
        gl_FragColor=vec4(mix(c,vec3(1.5,1.06,.58),near),clamp(a*(1.+.8*near),0.,1.));
      }`})
  }
}

// One written line on a path of its own. The place of each letter is asked
// for by its distance from the first one.
const cuts=64
export type Way=(d:number)=>{p:V3,up:V3}
export class Line{
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>
  private aspect:number
  tall=1
  get long(){return this.tall*this.aspect}
  private xyz=new Float32Array((cuts+1)*6)
  constructor(writing:Texture,index:number){
    const {strips,width,height}=heroSheet,s=strips[index],g=new BufferGeometry()
    this.aspect=s.width/s.height
    const uv=new Float32Array((cuts+1)*4),along=new Float32Array((cuts+1)*2),order:number[]=[]
    for(let i=0;i<=cuts;i++){
      const u=i/cuts
      uv.set([u*s.width/width,1-(s.y+s.height)/height,u*s.width/width,1-s.y/height],i*4);along.set([u,u],i*2)
      if(i<cuts)order.push(i*2,i*2+2,i*2+3,i*2,i*2+3,i*2+1)
    }
    g.setAttribute('position',new BufferAttribute(this.xyz,3));g.setAttribute('uv',new BufferAttribute(uv,2));g.setAttribute('along',new BufferAttribute(along,1));g.setIndex(order)
    this.mesh=twice(g,22,{
      uniforms:{writing:{value:writing},shown:{value:0},from:{value:0},last:{value:9},glow:{value:1},cool:{value:0}},
      vertexShader:`attribute float along;varying vec2 st;varying float k;varying float far;
      void main(){st=uv;k=along;vec4 v=modelViewMatrix*vec4(position,1.);far=length(v.xyz);gl_Position=projectionMatrix*v;}`,
      fragmentShader:/* glsl */`${read}
      uniform float shown;uniform float from;uniform float last;uniform float glow;uniform float cool;varying vec2 st;varying float k;varying float far;
      void main(){
        float ink=penned(st)*step(from,k)*step(k,last);
        float wet=smoothstep(shown,shown-.02,k);
        #ifdef STAMP
        if(ink*wet*glow<.3)discard;gl_FragColor=vec4(0.,0.,0.,far);return;
        #endif
        float off1=(k-shown)/.035,nib=exp(-off1*off1)*step(shown,.999);
        vec3 c=mix(vec3(1.75,1.28,.78),vec3(.72,.92,1.2),cool)*(1.+1.6*nib);
        gl_FragColor=vec4(c,clamp(ink*wet*glow*smoothstep(.35,1.1,far),0.,1.));
      }`})
  }
  pose(way:Way,shown:number,glow:number,from=0,cool=0){
    const m=this.mesh,{uniforms:u}=m.material
    m.visible=glow>.004&&shown>0
    if(!m.visible)return
    u.shown.value=shown;u.glow.value=glow;u.from.value=from;u.cool.value=cool
    for(let i=0;i<=cuts;i++){
      const {p,up}=way(i/cuts*this.long),h=this.tall/2
      for(let k=0;k<3;k++){this.xyz[i*6+k]=p[k]-up[k]*h;this.xyz[i*6+3+k]=p[k]+up[k]*h}
    }
    m.geometry.getAttribute('position').needsUpdate=true
  }
}

export class Someone{
  readonly mesh:Mesh<BufferGeometry,ShaderMaterial>
  constructor(scan:Texture,shade=false){
    const g=new BufferGeometry()
    g.setAttribute('position',new BufferAttribute(new Float32Array([-.75,-.1,0,.75,-.1,0,.75,1.3,0,-.75,1.3,0]),3));g.setIndex([0,1,2,0,2,3])
    this.mesh=twice(g,24,{
      uniforms:{writing:{value:scan},bones:{value:Array.from({length:most},()=>new Vector4())},wide:{value:Array.from({length:most},()=>new Vector2())},
        count:{value:0},show:{value:1},shade:{value:shade?1:0}},
      vertexShader:`varying vec2 p;varying float far;void main(){p=position.xy;vec4 v=modelViewMatrix*vec4(position,1.);far=length(v.xyz);gl_Position=projectionMatrix*v;}`,
      fragmentShader:/* glsl */`${read}
      uniform vec4 bones[${most}];uniform vec2 wide[${most}];uniform int count;uniform float show;uniform float shade;varying vec2 p;varying float far;
      void main(){
        float body=9.;vec2 st=vec2(0.);float gap=9.;
        for(int i=0;i<${most};i++){
          if(i>=count)break;
          vec2 a=bones[i].xy,ab=bones[i].zw-a;float l=max(length(ab),.0001);vec2 n=ab/l;
          float h=clamp(dot(p-a,n)/l,0.,1.);
          vec2 q=p-a-ab*h;float d=length(q)-mix(wide[i].x,wide[i].y,h);
          // Later limbs lie over earlier ones, with a dark gap between.
          if(d<0.||d<body){if(d<.012&&body<0.)gap=min(gap,abs(d));if(d<0.||body>0.){
            st=l<.03?p:vec2(dot(p-a,n),dot(p-a,vec2(-n.y,n.x)));st+=vec2(float(i)*.317,float(i)*.171);}
            if(d<0.)gap=abs(d);body=min(body,d);}
        }
        float px=fwidth(p.x)+.0005;
        float inside=smoothstep(px,-px,body);
        #ifdef STAMP
        if(inside*show<.5)discard;gl_FragColor=vec4(0.,0.,0.,far);return;
        #endif
        if(shade>.5){gl_FragColor=vec4(.10,.035,.02,inside*.93*show);return;}
        float ink=penned(st*2.1);
        float line=smoothstep(.0075+px,.0035,abs(body+.0035));
        float light=max(line,ink*inside);
        vec3 c=mix(vec3(.075,.07,.095),vec3(1.22,.90,.54),light);
        gl_FragColor=vec4(c,show*max(light,inside*.93));
      }`})
  }
  pose(bones:Bone[]){
    const {uniforms:u}=this.mesh.material
    u.count.value=bones.length
    bones.forEach(([a,b,ra,rb],i)=>{u.bones.value[i].set(a[0],a[1],b[0],b[1]);u.wide.value[i].set(ra,rb)})
  }
  stand(at:V3,size:number,eye:Vector3,way:number){
    const m=this.mesh
    m.position.set(...at);m.scale.set(size*way,size,size);m.rotation.set(0,Math.atan2(eye.x-at[0],eye.z-at[2]),0)
  }
}
export {sat}
