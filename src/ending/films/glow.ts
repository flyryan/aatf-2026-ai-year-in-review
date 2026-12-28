import {AdditiveBlending,BufferAttribute,BufferGeometry,DoubleSide,Group,InstancedBufferAttribute,InstancedBufferGeometry,Matrix4,Mesh,PlaneGeometry,Points,ShaderMaterial,Vector3,Vector4} from 'three'
import {rand} from '../../stage/math.ts'
import {notes,whale,type Voice} from './clock.ts'
import {dive,glass,steps,ways,type V3} from './place.ts'

// Astra's score, unrolling out of its picture. Time runs along the way,
// pitch runs up, and a note is a rod of light as long as it sounds.
const kinds:Voice[]=['solo','glass','bells','train','harp','song']
// The two colours of its listening room, gold for the orchestra and ice for
// the city, and what each thing in the city is made of.
const hue:Record<string,[number,number,number]>={
  solo:[1,.62,.17],glass:[1,.86,.62],bells:[1,.52,.12],train:[.32,.78,1],harp:[.55,.93,1],song:[.12,.62,1]
}
const shared=/* glsl */`
uniform float t;
uniform mat4 home;
vec3 eyeAt(){return (home*vec4(cameraPosition,1.)).xyz;}
uniform vec3 way[${steps}];
uniform vec3 lift[${steps}];
uniform float whole;
vec3 along(float s){
  float k=clamp(s/whole,0.,1.)*${steps-1}.;
  float i=min(floor(k),${steps-2}.);
  int j=int(i);float f=k-i;
  vec3 a=way[j>0?j-1:0],b=way[j],c=way[j+1],d=way[j<${steps-2}?j+2:${steps-1}];
  return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
}
vec3 liftAt(float s){float k=clamp(s/whole,0.,1.)*${steps-1}.,i=min(floor(k),${steps-2}.);int j=int(i);return mix(lift[j],lift[j+1],k-i);}
// How far a note has come. It leaves the picture slowly and flies past us.
float run(float age){age=max(age,0.);return age*(1.05+.17*age);}
// The staff is as high as the picture when it leaves it, wider when it passes
// us, and closes to a single line at the end.
float open(float s){return (1.+.55*smoothstep(.6,3.8,s))*(1.-smoothstep(whole-6.,whole-.2,s));}
// The last of it goes out before the second title stands across its way.
float over(float t){return 1.-smoothstep(16.5,17.5,t);}
vec3 stand(float s,float pitch,float side){
  vec3 p=along(s),l=liftAt(s),r=normalize(cross(l,along(s+.05)-along(s-.05))+vec3(0.,1e-6,0.));
  float o=open(s);
  return p+l*(pitch-66.)*o+r*side*o;
}`
const uniforms=()=>({t:{value:0},home:{value:new Matrix4()},way:{value:ways.wide.way},lift:{value:ways.wide.lift},whole:{value:ways.wide.whole},show:{value:1}})
export type Clock=ReturnType<typeof uniforms>

const plain={transparent:true,depthWrite:false,blending:AdditiveBlending,side:DoubleSide} as const
function strip(cells:number,rows:Float32Array,size:number,name:string,g=new InstancedBufferGeometry()){
  const at:number[]=[],order:number[]=[]
  for(let i=0;i<=cells;i++){
    at.push(i/cells,-1,0,i/cells,1,0)
    if(i<cells)order.push(i*2,i*2+2,i*2+3,i*2,i*2+3,i*2+1)
  }
  g.setAttribute('position',new BufferAttribute(new Float32Array(at),3));g.setIndex(order)
  g.setAttribute(name,new InstancedBufferAttribute(rows,size));g.instanceCount=rows.length/size
  return g
}
const heard=notes.filter(n=>n.voice!=='desk')
const depth:Record<string,number>={solo:.10,glass:0,bells:-.05,train:-.10,harp:0,song:.05}

// Rods. The soft light around them comes first, then a core that the lens can
// focus on.
function rods(clock:Clock){
  const a=new Float32Array(heard.flatMap(n=>[n.at,n.pitch,n.long,kinds.indexOf(n.voice)]))
  const b=new Float32Array(heard.flatMap(n=>[...hue[n.voice],depth[n.voice]]))
  const g=strip(14,a,4,'note');g.setAttribute('tint',new InstancedBufferAttribute(b,4))
  const make=(core:boolean)=>new ShaderMaterial({...plain,depthWrite:core,defines:core?{CORE:1}:{},uniforms:clock,
    vertexShader:/* glsl */`${shared}
    attribute vec4 note;attribute vec4 tint;
    varying vec2 at;varying float reach;varying vec3 c;varying float thick;varying float life;
    void main(){
      float age=t-note.x,head=run(age),tail=run(age-note.z);
      thick=note.w>4.5?.026:note.w<.5?.008:.012;
      float halo=
      #ifdef CORE
      thick*2.2;
      #else
      thick*7.+.05;
      #endif
      reach=head-tail;
      float s=mix(tail,head,position.x);
      vec3 p=stand(s,note.y,tint.w),q=stand(min(s+.04,whole),note.y,tint.w)-stand(s-.04,note.y,tint.w);
      vec3 x=normalize(q),v=normalize(eyeAt()-p),y=normalize(cross(v,x));
      p+=y*position.y*halo+x*(position.x<.001?-halo:position.x>.999?halo:0.);
      at=vec2(position.x*reach+(position.x<.001?-halo:position.x>.999?halo:0.),position.y*halo);
      // Brightest while it sounds.
      float on=step(0.,age),now=on*(1.-smoothstep(note.z,note.z+.5,age));
      life=on*(.42+2.6*now+1.6*exp(-max(age,0.)*6.))*(1.-smoothstep(whole-1.6,whole-.1,head))*over(t);
      // The harp's steps go out before the whale comes past.
      if(note.w>3.5&&note.w<4.5)life*=1.-smoothstep(2.6,4.4,head);
      c=tint.rgb;
      gl_Position=age<0.||tail>=whole?vec4(3.,3.,3.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:/* glsl */`
    uniform float show;varying vec2 at;varying float reach;varying vec3 c;varying float thick;varying float life;
    void main(){
      float d=length(vec2(at.x-clamp(at.x,0.,reach),at.y));
      float k=smoothstep(thick,thick*.35,d);
      #ifdef CORE
      if(k*life<.05)discard;
      gl_FragColor=vec4((c*1.25+.16*vec3(1.,.95,.86)*life)*k*(.35+.75*life)*show,1.);
      #else
      float far=d/thick;
      gl_FragColor=vec4(c*(.20/(1.+far*far*.6)+.06*exp(-far*.5))*smoothstep(7.5,3.,far)*life*show,1.);
      #endif
    }`})
  const soft=new Mesh(g,make(false)),core=new Mesh(g,make(true))
  soft.renderOrder=6;core.renderOrder=7
  return [soft,core]
}

// The two staves, hair thin: E G B D F, and G B D F A below.
function staves(clock:Clock){
  const rows=[64,67,71,74,77,43,47,50,53,57].flatMap((p,i)=>[p,0,i])
  const g=strip(280,new Float32Array(rows),3,'row')
  const m=new Mesh(g,new ShaderMaterial({...plain,uniforms:clock,
    vertexShader:/* glsl */`${shared}
    attribute vec3 row;varying float y;varying float s;varying float dim;
    void main(){
      s=position.x*whole;
      float came=smoothstep(0.,1.,(t-2.2)*4.-s);
      vec3 p=stand(s,row.x,row.y),q=stand(min(s+.05,whole),row.x,row.y)-stand(s-.05,row.x,row.y),v=eyeAt()-p;
      float wide=max(.0032,length(v)*.0011);
      p+=normalize(cross(v,q))*position.y*wide;y=position.y;
      dim=came*.0045/wide*(1.-smoothstep(15.2,17.,t)*(1.-smoothstep(whole-3.,whole,s)))*over(t);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform float show;uniform float whole;varying float y;varying float s;varying float dim;void main(){
      float a=(1.-y*y)*dim*(.16+.9*smoothstep(whole-3.4,whole,s));gl_FragColor=vec4(vec3(1.,.7,.3)*a*show*1.1,1.);}`}))
  m.renderOrder=5
  return m
}

// Hoops of light: from the glass, and larger ones from the whale's voice.
function hoops(clock:Clock){
  const some=heard.filter(n=>n.voice==='glass'||n.voice==='song'||n.voice==='bells')
  const a=new Float32Array(some.flatMap(n=>[n.at,n.pitch,n.voice==='song'?2.1:n.voice==='bells'?.7:1,depth[n.voice]]))
  const b=new Float32Array(some.flatMap(n=>hue[n.voice]))
  const g=strip(1,a,4,'note');g.setAttribute('tint',new InstancedBufferAttribute(b,3))
  const m=new Mesh(g,new ShaderMaterial({...plain,uniforms:clock,
    vertexShader:/* glsl */`${shared}
    attribute vec4 note;attribute vec3 tint;varying vec2 q;varying vec3 c;varying float life;
    void main(){
      float age=t-note.x,s=run(age);
      vec3 p=stand(s,note.y,note.w),d=normalize(along(s+.05)-along(s-.05)),x=normalize(cross(vec3(0.,1.,0.),d)),y=cross(d,x);
      float r=note.z*(.05+.26*(1.-exp(-age*1.1)));
      q=vec2(position.x*2.-1.,position.y)*1.35;
      p+=(x*q.x+y*q.y)*r;c=tint;
      life=step(0.,age)*exp(-age*.62)*(1.-smoothstep(whole-3.,whole-1.,s));
      gl_Position=age<0.||s>whole?vec4(3.,3.,3.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform float show;varying vec2 q;varying vec3 c;varying float life;void main(){
      float r=length(q),w=fwidth(r)+.012;
      float a=smoothstep(w*1.4,0.,abs(r-1.))+.35*smoothstep(w,0.,abs(r-.86))+.10*exp(-abs(r-1.)*9.);
      gl_FragColor=vec4(c*a*life*1.5*show*smoothstep(1.35,1.2,r),1.);}`}))
  m.renderOrder=6
  return m
}

// Sixteen strings in a second and a half. Each one runs the whole height of
// the staff and still shakes as it goes by.
function strings(clock:Clock){
  const some=heard.filter(n=>n.voice==='harp')
  const g=strip(24,new Float32Array(some.flatMap(n=>[n.at,n.pitch])),2,'note')
  const m=new Mesh(g,new ShaderMaterial({...plain,uniforms:clock,
    vertexShader:/* glsl */`${shared}
    attribute vec2 note;varying float y;varying float k;varying float life;varying float bead;
    void main(){
      float age=t-note.x,s=run(age);k=position.x;
      vec3 p=stand(s,mix(41.,93.,k),0.),d=normalize(along(s+.05)-along(s-.05));
      p+=d*.05*sin(3.14159*k)*sin(age*47.+note.y)*exp(-age*1.3);
      vec3 v=eyeAt()-p;float wide=max(.007,length(v)*.0016);
      p+=normalize(cross(v,liftAt(s)))*position.y*wide;y=position.y;
      bead=mix(41.,93.,k)-note.y;
      life=step(0.,age)*(.16+1.5*exp(-age*1.15))*(1.-smoothstep(3.2,5.4,s));
      gl_Position=age<0.||s>whole?vec4(3.,3.,3.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`uniform float show;varying float y;varying float k;varying float life;varying float bead;void main(){
      float a=(1.-y*y)*smoothstep(0.,.06,k)*smoothstep(1.,.94,k)*(.6+1.8*exp(-bead*bead*.06));
      gl_FragColor=vec4(vec3(.5,.9,1.)*a*life*1.25*show,1.);}`}))
  m.renderOrder=6
  return m
}

// Sparks that come out with each note and fall behind it.
function motes(clock:Clock){
  const each=26,data:number[]=[],tint:number[]=[],seed:number[]=[]
  heard.forEach((n,i)=>{for(let j=0;j<each;j++){
    const r=(k:number)=>rand(i*61.7+j*7.13+k*19.7)
    data.push(n.at+r(1)*Math.min(.5,n.long),n.pitch+(r(2)-.5)*2,depth[n.voice]+(r(3)-.5)*.1)
    tint.push(...hue[n.voice]);seed.push(r(4),r(5),r(6),r(7))
  }})
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(data),3));g.setAttribute('tint',new BufferAttribute(new Float32Array(tint),3));g.setAttribute('seed',new BufferAttribute(new Float32Array(seed),4))
  const m=new Points(g,new ShaderMaterial({...plain,uniforms:{...clock,high:{value:1080}},
    vertexShader:/* glsl */`${shared}
    attribute vec3 tint;attribute vec4 seed;uniform float high;varying vec3 c;
    void main(){
      float age=t-position.x,s=run(age)*(.55+.4*seed.x);
      vec3 p=stand(s,position.y,position.z);
      float a=6.283*seed.y,out1=(1.-exp(-age*1.4))*(.06+.34*seed.z*seed.z);
      p+=vec3(cos(a),sin(a)*.8,sin(a*1.7))*out1;p.y-=.05*age*age*seed.w;
      p.y=max(p.y,.01);
      vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=age<0.||s>whole?vec4(3.,3.,3.,1.):projectionMatrix*v;
      float size=.011*(.5+seed.w)*high*projectionMatrix[1][1]*.5/max(.2,-v.z);
      float life=step(0.,age)*exp(-age*(.7+seed.x))*(.6+.4*sin(age*(9.+14.*seed.z)+a));
      c=tint*life*min(1.,size*size*.3)*2.4;gl_PointSize=clamp(size,1.6,40.);
    }`,
    fragmentShader:`uniform float show;varying vec3 c;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);gl_FragColor=vec4(c*exp(-r*5.)*smoothstep(1.,.6,r)*show,1.);}`}))
  m.frustumCulled=false;m.renderOrder=6
  return m
}

// What the notes do to the floor: a ring for each tap, one for the dive.
function floor(clock:Clock){
  const rings=[
    ...notes.filter(n=>n.voice==='desk').map(n=>[n.at,.16,glass.x,glass.z]),
    ...notes.filter(n=>n.voice==='glass').map(n=>[n.at,1,glass.x,glass.z]),
    [whale.dive,2.2,dive[0],dive[2]],[whale.dive+.32,1.3,dive[0],dive[2]]
  ].map(r=>new Vector4(...r))
  const m=new Mesh(new PlaneGeometry(26,26),new ShaderMaterial({...plain,uniforms:{...clock,rings:{value:rings},gold:{value:new Vector3(1,.66,.26)},ice:{value:new Vector3(.3,.72,1)},ribs:{value:new Vector4()},heading:{value:new Vector4(1,0,0,0)}},
    vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=position;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:/* glsl */`uniform float t;uniform float show;uniform vec4 rings[${rings.length}];uniform vec3 gold;uniform vec3 ice;uniform vec4 ribs;uniform vec4 heading;varying vec3 w;
    void main(){
      vec2 p=vec2(w.x,-w.y);vec3 c=vec3(0.);
      for(int i=0;i<${rings.length};i++){
        float age=t-rings[i].x;if(age<=0.||age>7.)continue;
        vec2 d=p-rings[i].zw;float r=length(d),reach=2.45*age/(1.+.05*age);
        float wide=.020+.018*age,x=(r-reach)/wide,px=fwidth(r)/wide;
        // A crest, and the smaller ones that follow it.
        float x1=(r-reach+.17+.03*age)/(wide*.8),x2=(r-reach+.33+.05*age)/(wide*.8),a=exp(-x*x)+.36*exp(-x1*x1)+.16*exp(-x2*x2);
        a+=.10*exp(-abs(r-reach)*3.)*step(r,reach);
        a*=rings[i].y*exp(-age*.72)*(1.-exp(-age*22.))/(1.+px*.4);
        c+=mix(gold,ice,step(1.2,rings[i].y))*a;
        c+=gold*rings[i].y*exp(-r*r*16.)*exp(-age*4.)*.9;
      }
      c*=.55;
      // The light between the whale's ribs, on the floor below it.
      if(ribs.w>0.){
        vec2 d=p-ribs.xz,q=vec2(dot(d,heading.xy),dot(d,vec2(-heading.y,heading.x)));
        float soft=.35+ribs.y*.38,body=smoothstep(.5,-.5,q.x)*smoothstep(-4.4,-2.2,q.x),far=exp(-q.y*q.y/(soft*soft));
        float bars=.5+.5*sin(q.x*13.+q.y*q.y*2.2-t*1.6),ripple=.86+.14*sin(q.x*2.3+q.y*5.+t*2.7);
        c+=mix(ice,vec3(1.,.86,.55),.30)*body*far*ripple*(.35+.65*mix(.5,bars,exp(-ribs.y*.55)))*ribs.w*1.5/(1.+ribs.y*.55);
      }
      gl_FragColor=vec4(c*show,1.);
    }`}))
  // The plane is turned to lie down, but keeps its own coordinates.
  m.rotation.x=-Math.PI/2;m.position.set(0,.004,0);m.layers.set(1);m.renderOrder=3
  return m
}

// At the end every lit window lets its light go. They rise out of the town and
// come down in the first street of the year, where they wake its covers.
const travel=/* glsl */`
attribute vec3 start;attribute vec4 goal;attribute vec4 seed;uniform float t;
vec3 where(float now){
  float k=clamp((now-seed.x)/(goal.w-seed.x),0.,1.),e=k*k*(3.-2.*k);
  vec3 p=mix(start,goal.xyz,e*e*(1.4-.4*e));
  // First straight up, like a spark over a chimney, then away.
  p.y+=(1.5+1.6*seed.y)*sin(3.14159*pow(e,.62));
  p.x+=(seed.z-.5)*1.5*sin(3.14159*e)+.10*sin(now*2.3+seed.w*40.)*(1.-e);
  return p;
}
float alight(float now){return smoothstep(seed.x,seed.x+.25,now)*(1.-smoothstep(goal.w,goal.w+.7,t));}
`
export class Leaving{
  readonly root=new Group()
  private readonly u={t:{value:0},high:{value:1080}}
  constructor(from:readonly Vector3[],to:readonly (readonly number[])[],rise:number,arrive:number){
    const n=44,a:number[]=[],b:number[]=[],c:number[]=[]
    for(let i=0;i<n;i++){
      const r=(k:number)=>rand(i*17.3+k*5.9),p=from[i%from.length],q=to[Math.floor(i*to.length/n)%to.length]
      a.push(p.x+(r(1)-.5)*.08,p.y+(r(2)-.5)*.06,p.z+.02);b.push(q[0],q[1],q[2],arrive+q[3]);c.push(rise+1.1*(i/n)*.8+.25*r(3),r(4),r(5),r(6))
    }
    const heads=new BufferGeometry(),f=(v:number[])=>new Float32Array(v)
    heads.setAttribute('position',new BufferAttribute(f(a),3));heads.setAttribute('start',new BufferAttribute(f(a),3));heads.setAttribute('goal',new BufferAttribute(f(b),4));heads.setAttribute('seed',new BufferAttribute(f(c),4))
    const spark=new Points(heads,new ShaderMaterial({...plain,uniforms:this.u,
      vertexShader:/* glsl */`${travel}uniform float high;varying float life;
      void main(){
        vec4 v=modelViewMatrix*vec4(where(t),1.);gl_Position=t<seed.x||t>goal.w+.7?vec4(3.,3.,3.,1.):projectionMatrix*v;
        life=alight(t);
        gl_PointSize=clamp(.27*high*projectionMatrix[1][1]*.5/max(.2,-v.z),high*.016,high*.11);
      }`,
      fragmentShader:'varying float life;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);float a=exp(-r*r*26.)*3.2+.30*exp(-r*r*5.)*smoothstep(1.,.5,r);gl_FragColor=vec4(vec3(1.,.63,.22)*a*life,1.);}'}))
    // Behind each of them the way it has just come.
    const g=strip(18,f(a),3,'start');g.setAttribute('goal',new InstancedBufferAttribute(f(b),4));g.setAttribute('seed',new InstancedBufferAttribute(f(c),4))
    const trail=new Mesh(g,new ShaderMaterial({...plain,uniforms:this.u,
      vertexShader:/* glsl */`${travel}varying float life;varying float y;
      void main(){
        float k=position.x,now=t-k*.26;
        vec3 p=where(now),d=where(now+.012)-where(now-.012),e=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-p;
        vec3 s=cross(e,d);s/=max(length(s),1e-5);
        p+=s*position.y*max(.030,length(e)*.0032)*(1.-.75*k);y=position.y;
        life=alight(now)*pow(1.-k,1.7)*step(1e-4,length(d));
        gl_Position=t<seed.x||t>goal.w+.7?vec4(3.,3.,3.,1.):projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader:'varying float life;varying float y;void main(){float a=exp(-y*y*5.)*(1.-y*y);gl_FragColor=vec4(vec3(1.,.60,.20)*a*life*1.15,1.);}'}))
    this.root.add(spark,trail);for(const o of this.root.children){o.frustumCulled=false;o.renderOrder=7}
  }
  update(t:number,h:number){this.root.visible=t>36.4;this.u.t.value=t;this.u.high.value=h}
  dispose(){for(const o of this.root.children as Mesh<BufferGeometry,ShaderMaterial>[]){o.geometry.dispose();o.material.dispose()}}
}

export class Score{
  readonly root=new Group()
  readonly clock:Clock=uniforms()
  private points:Points<BufferGeometry,ShaderMaterial>
  private ground=floor(this.clock) as Mesh<PlaneGeometry,ShaderMaterial>
  constructor(){
    this.points=motes(this.clock) as Points<BufferGeometry,ShaderMaterial>
    this.root.add(staves(this.clock),hoops(this.clock),strings(this.clock),...rods(this.clock),this.points,this.ground)
    this.root.traverse(o=>{o.frustumCulled=false})
  }
  // Where the whale is, which way it goes and how bright it is.
  shine([x,y,z]:V3,[dx,,dz]:V3,power:number){
    const u=this.ground.material.uniforms,n=Math.hypot(dx,dz)||1
    u.ribs.value.set(x,Math.max(0,y),z,power);u.heading.value.set(dx/n,dz/n,0,0)
  }
  update(t:number,h:number,tall:boolean){
    const {way,lift,whole}=ways[tall?'tall':'wide'],c=this.clock
    c.way.value=way;c.lift.value=lift;c.whole.value=whole
    // On the floor the score has no reflection of its own.
    for(const o of this.root.children)if(o!==this.ground)o.layers.set(tall?1:0)
    this.clock.t.value=t;this.points.material.uniforms.high.value=h
    this.root.visible=t>-.1&&t<20
  }
  dispose(){this.root.traverse(o=>{const m=o as Mesh;m.geometry?.dispose();(m.material as ShaderMaterial|undefined)?.dispose()})}
}

