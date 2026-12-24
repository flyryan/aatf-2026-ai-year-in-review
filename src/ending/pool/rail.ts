import * as T from 'three'
import {mix,smooth} from '../../stage/math.ts'
import {post,project,reach,type Ascent} from '../../september/ascent.ts'

// The railing around his pool and the first spark in it, as the film paints them
// (`banister` in september/poolside.ts, `star` in entrance.ts): the same places,
// widths and colours, layer upon layer. The card draws them itself, so nothing of
// them has to be painted and sent for every frame.
const n=196,posts=14
const hex=(c:string)=>'vec3('+[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)/255).toFixed(5)).join(',')+')'
// Colours one after another, evenly spaced, as `tint` lays them.
const ramp=(name:string,...colors:string[])=>`vec3 ${name}(float u){u=clamp(u,0.,1.)*${colors.length-1}.;vec3 c=${hex(colors[0])};${
  colors.slice(1).map((c,i)=>`c=mix(c,${hex(c)},clamp(u-${i}.,0.,1.));`).join('')}return c;}`
const tools=`uniform float on;
vec4 over(vec4 d,vec3 c,float a){a*=on;return vec4(c*a,a)+d*(1.-a);}
float inside(float d){return clamp(.5-d,0.,1.);}
float edge(float d,float w){return clamp(.5*w+.5-abs(d),0.,1.)*min(1.,w);}
float round1(vec2 p,vec2 r){float l=length(p/r);return (l-1.)*l/max(1e-5,length(p/(r*r)));}`
const paint={depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide} as const
const place='gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);'
type Uniforms=Record<string,T.IUniform>
const shape=(g:T.BufferGeometry,uniforms:Uniforms,vertexShader:string,fragmentShader:string,order:number)=>{
  const m=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...paint}))
  m.material.forceSinglePass=true;m.frustumCulled=false;m.renderOrder=order
  return m
}
type Top={x:number,y:number,width:number}

class Half{
  private post=new T.InstancedBufferAttribute(new Float32Array(posts*4),4)
  private turn=new T.InstancedBufferAttribute(new Float32Array(posts),1)
  // Two more places for each interruption, where the bar passes behind the lens.
  private at=new T.BufferAttribute(new Float32Array((n+17)*2*4),4)
  private side=new T.BufferAttribute(new Float32Array((n+17)*2),1)
  private stands=new T.InstancedBufferGeometry()
  private bar=new T.InstancedBufferGeometry()
  readonly meshes:T.Mesh[]
  constructor(private front:boolean,u:Uniforms,order:number){
    const back=front?'':'c=over(c,vec3(.02353,.05490,.07843),.53*inside(box));'
    this.stands.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));this.stands.setIndex([0,1,2,2,1,3])
    this.stands.setAttribute('stand',this.post);this.stands.setAttribute('turn',this.turn)
    this.bar.setAttribute('position',new T.BufferAttribute(new Float32Array((n+17)*2*3),3))
    this.bar.setAttribute('at',this.at);this.bar.setAttribute('side',this.side)
    const ids:number[]=[];for(let i=0;i<n+16;i++)ids.push(i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3)
    this.bar.setIndex(ids);this.bar.instanceCount=front?4:5
    // Shadow, brass, its light, the bright edge; and at the back the night over it.
    this.bar.setAttribute('layer',new T.InstancedBufferAttribute(new Float32Array([0,1.64,0,.06,1.305,1,-.37,.745,2,-.72,.265,3,0,1.68,4]),3))
    for(const a of [this.post,this.turn,this.at])a.setUsage(T.DynamicDrawUsage)
    this.meshes=[shape(this.stands,u,`attribute vec4 stand;attribute float turn;uniform vec2 size;varying vec2 q;varying vec2 body;
      void main(){
        float h=stand.z,r=stand.w,c=cos(turn),s=sin(turn);body=vec2(h,r);
        q=vec2(position.x*(1.8*r+1.5),mix(-.85*r-1.5,h+.5*r+1.5,position.y));
        vec2 p=stand.xy+vec2(c*q.x-s*q.y,s*q.x+c*q.y);${place}
      }`,`varying vec2 q;varying vec2 body;${tools}${ramp('brass','#110f12','#b58347','#f4c26d','#734327','#2d1e1a')}
      void main(){
        float h=body.x,r=body.y;vec3 metal=brass(q.x/r*.5+.5);vec4 c=vec4(0.);
        float box=max(abs(q.x)-r,max(-q.y,q.y-h));
        c=over(c,metal,inside(box));c=over(c,${hex('#1d1413')},edge(box,.18*r));
        float foot=round1(q-vec2(0.,h-.5*r),vec2(1.6*r,.78*r));
        c=over(c,metal,inside(foot));c=over(c,${hex('#21191b')},edge(foot,.2*r));
        float knob=round1(q-vec2(0.,r),vec2(1.21*r,1.66*r));
        c=over(c,metal,inside(knob));c=over(c,${hex('#281d16')},edge(knob,.12*r));
        ${back}gl_FragColor=c;
      }`,order),
    shape(this.bar,u,`attribute vec4 at;attribute float side;attribute vec3 layer;uniform vec2 size;varying float across,wide,which;varying float x;
      void main(){
        float w=abs(side);wide=layer.y*w;across=sign(side)*(wide+1.)*step(1e-6,w);which=layer.z;
        vec2 p=at.xy+at.zw*across+vec2(0.,layer.x*w);x=p.x;${place}
      }`,`varying float across,wide,which;varying float x;uniform vec2 span;${tools}
      ${ramp('gleam','#4c3424','#a4804d','#734522','#ab7934','#573921','#c29453','#644b2b')}
      void main(){
        vec3 ink=which<.5?${hex('#171215')}:which<1.5?${hex('#654327')}:which<2.5?gleam((x-span.x)/(span.y-span.x)):which<3.5?${hex('#f2cc8b')}:vec3(.01961,.05098,.07843);
        float a=clamp(wide+.5-abs(across),0.,1.)*min(1.,2.*wide)*(which>3.5?.43:1.);
        gl_FragColor=over(vec4(0.),ink,a);
      }`,order+1)]
  }
  set(eye:Ascent){
    const {q,w}=eye,start=this.front?0:Math.PI
    const at=(a:number)=>{
      const b=post(a,q.railHeight/q.S),top=project(eye,b.x,b.y,b.z),foot=project(eye,b.x,0,b.z)
      return {top,foot,width:Math.min(2.36*q.S,.055*q.railHeight)*top.k*b.y/q.railHeight}
    }
    let count=0
    for(let i=0;i<posts;i++){
      const {top:a,foot:b,width}=at(start+(i+.5)*Math.PI/posts),r=(this.front?1:.77)*width,h=Math.hypot(b.x-a.x,b.y-a.y)
      if(a.d<.035||b.d<.035||!h||Math.min(a.x,b.x)>w+2*r||Math.max(a.x,b.x)<-2*r)continue
      this.post.setXYZW(count,a.x,a.y,h,r);this.turn.setX(count++,Math.atan2(a.x-b.x,b.y-a.y))
    }
    this.stands.instanceCount=count;this.meshes[0].visible=count>0
    let k=0,line:Top[]=[]
    const point=(p:Top,nx:number,ny:number,wide:number)=>{
      if(k>=n+17)return
      for(const s of [-1,1]){const i=k*2+(s>0?1:0);this.at.setXYZW(i,p.x,p.y,nx,ny);this.side.setX(i,s*wide)}
      k++
    }
    const flush=()=>{
      if(line.length>1){
        // Between two pieces the strip shrinks to nothing.
        if(k)point(line[0],0,0,0)
        line.forEach((p,i)=>{
          const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
          point(p,-dy/d,dx/d,p.width)
        })
        point(line[line.length-1],0,0,0)
      }
      line=[]
    }
    for(let i=0;i<=n;i++){
      const {top,width}=at(start+Math.PI*i/n)
      if(top.d<.035){flush();continue}
      line.push({x:top.x,y:top.y,width})
    }
    flush()
    this.bar.setDrawRange(0,Math.max(0,k-1)*6);this.meshes[1].visible=k>1
    for(const a of [this.post,this.turn,this.at,this.side])a.needsUpdate=true
  }
}

export function railing(){
  const u={on:{value:1},size:{value:new T.Vector2(1,1)},span:{value:new T.Vector2()}}
  const back=new Half(false,u,1),front=new Half(true,u,5)
  const light={on:u.on,size:u.size,at:{value:new T.Vector4()},glow:{value:new T.Vector3()}}
  // His first spark. Light adds up here, so it covers nothing.
  const spark=shape(new T.PlaneGeometry(2,2),light,`uniform vec4 at;uniform vec3 glow;uniform vec2 size;varying vec2 q;
    void main(){q=position.xy*vec2(1.,-1.)*(max(vec2(glow.x,glow.y),vec2(2.5*at.z))+1.);vec2 p=at.xy+q;${place}}`,
  `varying vec2 q;uniform vec4 at;uniform vec3 glow;uniform float on;
    vec4 fall(float l,vec4 a,vec4 b,vec4 c){l=min(1.,l)*2.;return l<1.?mix(a,b,l):mix(b,c,l-1.);}
    // One side of the star is a curve from tip to tip: how far we are from it, in pixels.
    float leaf(vec2 p,vec2 a,vec2 b,vec2 c){
      mat2 m=inverse(mat2(a-b,c-b));vec2 k=m*(p-b);float w=1.-k.x-k.y,f=w*w-4.*k.x*k.y;
      vec2 up=vec2(m[0][0],m[1][0]),vp=vec2(m[0][1],m[1][1]),g=-2.*w*(up+vp)-4.*(up*k.y+vp*k.x);
      return w<0.?-1e3:f/max(1e-4,length(g));
    }
    void main(){
      vec4 c=vec4(0.);
      vec4 g=fall(length(q/glow.xy),vec4(1.,.93725,.67059,.74902),vec4(1.,.51765,.16863,.26667),vec4(.86275,.42745,.01961,0.));
      c+=vec4(g.rgb*g.a,g.a)*glow.z;
      float s=sin(at.w),o=cos(at.w),r=at.z;vec2 p=vec2(o*q.x+s*q.y,o*q.y-s*q.x)/r;
      vec4 h=fall(length(p)/2.4,vec4(1.,.79216,.54118,.86275),vec4(.99216,.57255,.14510,.19608),vec4(.96471,.47451,.02745,0.));
      if(max(abs(p.x),abs(p.y))<2.4)c+=vec4(h.rgb*h.a,h.a)*glow.z;
      vec2 a=vec2(0.,p.y<0.?-1.62:1.62),b=vec2(p.x<0.?-1.14:1.14,0.);
      float d=leaf(p,a,p.y<0.?(p.x<0.?vec2(-.06,-.1):vec2(.08,-.1)):(p.x<0.?vec2(-.08,.1):vec2(.08,.07)),b)*r;
      if(abs(p.x)<1.2&&abs(p.y)<1.7)c+=vec4(1.,.96078,.78824,1.)*clamp(.5+d,0.,1.)*glow.z;
      c+=vec4(1.,.98431,.91765,1.)*clamp(.5-(length(p/vec2(.223,.21))-1.)*.216*r,0.,1.)*glow.z;
      gl_FragColor=min(c,1.);
    }`,3)
  const meshes=[...back.meshes,spark,...front.meshes]
  return {meshes,set(eye:Ascent,t:number){
    const {q,w,h}=eye
    u.size.value.set(w,h);u.span.value.set(q.X-q.railX,q.X+q.railX);u.on.value=smooth(30.15,30.65,t)
    back.set(eye);front.set(eye)
    spark.visible=t>32.15
    if(!spark.visible)return
    const at=project(eye,0,0,1/reach)
    light.at.value.set(at.x,at.y,(4+10*Math.exp(-(((t-33.675)/.3)**2)))*q.S,t*.317)
    light.glow.value.set(112*q.S,14*q.S,smooth(32.15,33.7,t))
  }}
}
