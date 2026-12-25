import {BufferGeometry,DynamicDrawUsage,Float32BufferAttribute,Group,InstancedBufferAttribute,InstancedBufferGeometry,InstancedMesh,
  LatheGeometry,Matrix4,Mesh,Quaternion,ShaderMaterial,SphereGeometry,TorusGeometry,Vector2,Vector3} from 'three'
import type {Kit} from '../station.ts'
import {keyboard,weight} from '../../may/keyboard.ts'
import {sat} from '../../stage/math.ts'
import {lighting} from '../world/air.ts'
import {lit,noise} from '../world/glsl.ts'
import {type Limb,type Space,capsHigh,desk,limb,pose} from './space.ts'
import caps from './keys.json' with {type:'json'}

// What the study taught: which parts turn, and where. The bones hang on the
// joints of the film's own rig, so they type exactly what the paws will type.
const up=new Vector3(0,1,0)
const shape=[[0,0],[.35,.004],[.72,.022],[.93,.055],[.88,.10],[.58,.165],[.40,.27],[.34,.42],[.34,.58],[.40,.73],[.60,.835],[.92,.90],[.98,.945],[.74,.98],[.36,.996],[0,1]]
// `run` counts from the fingertips up the arm, in units of the painting: the fur
// closes in that order.
interface Bone{a:Vector3,b:Vector3,wide:number,at:number,limb:number,run:[number,number],side?:number}
interface Joint{at:Vector3,size:number,when:number,ring:boolean,limb:number,run:number,press?:()=>number}

export class Bones{
  readonly group=new Group()
  readonly limbs:[Limb,Limb]=[limb(),limb()]
  private readonly list:Bone[]=[]
  private readonly joints:Joint[]=[]
  private readonly bones:InstancedMesh<BufferGeometry,ShaderMaterial>
  private readonly dots:InstancedMesh<BufferGeometry,ShaderMaterial>
  private readonly rings:InstancedMesh<BufferGeometry,ShaderMaterial>
  private readonly come:InstancedBufferAttribute
  private readonly lamp:InstancedBufferAttribute
  private readonly ringLamp:InstancedBufferAttribute
  private readonly show={value:1}
  private readonly wave={value:0}
  private readonly run:InstancedBufferAttribute[]=[]
  private readonly space:Space
  private readonly begin:number
  constructor(kit:Kit,space:Space,begin:number){
    this.space=space;this.begin=begin
    // One joint after the other, a fifth of a second apart.
    const step=.2
    this.limbs.forEach((l,i)=>{
      const t=begin+i*step*3
      this.joints.push({at:l.shoulder,size:.027,when:t,ring:true,limb:i,run:4},{at:l.elbow,size:.028,when:t+step,ring:true,limb:i,run:3},{at:l.wrist,size:.026,when:t+step*2,ring:true,limb:i,run:2})
      this.list.push({a:l.shoulder,b:l.elbow,wide:.040,at:t,limb:i,run:[4,3]},{a:l.elbow,b:l.wrist,wide:.0225,at:t+step,limb:i,run:[3,2],side:1},{a:l.elbow,b:l.wrist,wide:.0180,at:t+step*1.2,limb:i,run:[3,2],side:-1})
      l.digits.forEach((d,j)=>{
        const u=begin+step*6+step*(i*4+j)
        this.joints.push({at:d.knuckle,size:.0145,when:u,ring:false,limb:i,run:1},{at:d.bend,size:.0115,when:u+.12,ring:false,limb:i,run:.5},{at:d.tip,size:.0105,when:u+.24,ring:false,limb:i,run:0,press:()=>d.press})
        this.list.push({a:l.wrist,b:d.knuckle,wide:.0150,at:u-.1,limb:i,run:[2,1]},{a:d.knuckle,b:d.bend,wide:.0140,at:u+.06,limb:i,run:[1,.5]},{a:d.bend,b:d.tip,wide:.0115,at:u+.18,limb:i,run:[.5,0]})
      })
    })
    const shared={...lighting(kit.lights,kit.air),show:this.show,wave:this.wave}
    const vertexShader=`attribute float come;attribute vec2 run;varying float left;varying vec3 w;varying vec3 n;varying float y;varying float on;
      void main(){y=position.y;on=come;left=mix(run.x,run.y,clamp(y,0.,1.));vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;
        mat3 m=mat3(modelMatrix)*mat3(instanceMatrix);vec3 q=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));n=normalize(m*(normal/max(q,vec3(1e-9))));gl_Position=projectionMatrix*viewMatrix*p;}`
    const bone=new LatheGeometry(shape.map(([r,h])=>new Vector2(r,h)),18)
    this.bones=new InstancedMesh(bone,new ShaderMaterial({uniforms:shared,vertexShader,
      fragmentShader:`uniform float show;uniform float now;uniform float wave;varying float left;varying vec3 w;varying vec3 n;varying float y;varying float on;${noise}${lit}
        void main(){
          if(y>on||show<.01||left<wave-6.)discard;
          vec3 ray=normalize(w-cameraPosition),m=normalize(n);float f=clamp(-dot(ray,m),0.,1.);
          // A bone of light: dark amber inside, a drawn edge outside.
          float rim=pow(1.-f,2.6),line=smoothstep(.62,.86,1.-f);
          float grain=fbm(vec2(atan(m.x,m.z)*3.,y*14.));
          vec3 c=vec3(.052,.026,.0075)*(.6+1.*grain)+vec3(1.,.56,.15)*(rim*.85+line*1.15)+vec3(1.,.74,.36)*pow(f,5.)*.085;
          c+=seen(w,reflect(ray,m),.12,-1)*.10+lightAt(w,m,.3)*vec3(.10,.07,.04);
          c+=vec3(1.,.66,.25)*2.6*exp(-(on-y)*16.)*step(on,1.02);
          c+=vec3(1.,.60,.2)*1.6*exp(-max(0.,left-wave)/16.)*step(.5,wave);
          gl_FragColor=vec4(c*show,1.);
        }`}),this.list.length)
    const ball=new SphereGeometry(1,18,14),ring=new TorusGeometry(1,.045,8,56)
    const bright=`varying vec3 w;varying vec3 n;varying float y;varying float on;varying float left;uniform float wave;uniform float show;`
    this.dots=new InstancedMesh(ball,new ShaderMaterial({uniforms:shared,vertexShader,fragmentShader:`${bright}
      void main(){if(on<=0.||show<.01||left<wave)discard;float f=clamp(-dot(normalize(w-cameraPosition),normalize(n)),0.,1.);
        vec3 c=mix(vec3(1.,.50,.12)*.8,vec3(1.,.74,.36)*1.0,pow(f,1.6))*(.62+on);gl_FragColor=vec4(c*show,1.);}`}),this.joints.length)
    this.rings=new InstancedMesh(ring,new ShaderMaterial({uniforms:shared,vertexShader,fragmentShader:`${bright}
      void main(){if(on<=0.||show<.01||left<wave)discard;gl_FragColor=vec4(vec3(1.,.62,.20)*(.12+1.7*on)*show,1.);}`}),this.joints.length)
    const born=(m:InstancedMesh)=>{
      // The hall's proof draws a stand-in of each part. Three.js notes there what to
      // give back, unless the part itself has a list for it already.
      m.addEventListener('dispose',()=>{})
      const a=new InstancedBufferAttribute(new Float32Array(m.count),1);a.setUsage(DynamicDrawUsage)
      m.geometry.setAttribute('come',a)
      const b=new InstancedBufferAttribute(new Float32Array(m.count*2),2);b.setUsage(DynamicDrawUsage);m.geometry.setAttribute('run',b);this.run.push(b);m.instanceMatrix.setUsage(DynamicDrawUsage);m.frustumCulled=false;this.group.add(m);return a
    }
    this.come=born(this.bones);this.lamp=born(this.dots);this.ringLamp=born(this.rings)
  }
  // `film` is the hands' own time, `t` the station's.
  // `late` is how much later the fur sets out on the arm behind.
  update(t:number,film:number,show:number,wave=0,late=0){
    this.show.value=show;this.wave.value=wave;this.group.visible=show>.01&&t>this.begin-.3
    pose(this.space,film,'left',this.limbs[0]);pose(this.space,film,'right',this.limbs[1])
    if(!this.group.visible)return
    // How far each part is from the fingertips, measured on the painting.
    const along=this.limbs.map(l=>{
      const d=l.digits[l.near?0:2],p=[d.tip,d.knuckle,l.wrist,l.elbow,l.shoulder].map(v=>this.space.look(v)),out=[l.near?0:late]
      for(let i=1;i<p.length;i++)out.push(out[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
      return (k:number)=>{const i=Math.min(3,Math.floor(k));return out[i]+(out[i+1]-out[i])*(k-i)}
    })
    this.list.forEach((b,i)=>this.run[0].setXY(i,along[b.limb](b.run[0]),along[b.limb](b.run[1])))
    this.joints.forEach((j,i)=>{const k=along[j.limb](j.run);this.run[1].setXY(i,k,k);this.run[2].setXY(i,k,k)})
    for(const r of this.run)r.needsUpdate=true
    const m=new Matrix4(),q=new Quaternion(),d=new Vector3(),s=new Vector3(),side=new Vector3(),p=new Vector3()
    this.list.forEach((b,i)=>{
      d.copy(b.b).sub(b.a);const l=d.length();d.divideScalar(l);q.setFromUnitVectors(up,d)
      p.copy(b.a)
      if(b.side){
        // The two bones of the forearm lie side by side and cross a little.
        side.crossVectors(d,this.space.up).normalize().multiplyScalar(b.side*.016);p.add(side)
        d.copy(b.b).addScaledVector(side,-.35).sub(p);const k=d.length();q.setFromUnitVectors(up,d.divideScalar(k))
      }
      this.bones.setMatrixAt(i,m.compose(p,q,s.set(b.wide,l,b.wide)))
      this.come.setX(i,1.08*sat((t-b.at)/.34))
    })
    const face=new Quaternion()
    this.joints.forEach((j,i)=>{
      const a=t-j.when,on=sat(a/.12),press=j.press?.()??0,hit=Math.exp(-Math.max(0,a)*5)*(a>0?1:0)
      const k=j.size*.72*(1+.8*hit+.5*press)
      this.dots.setMatrixAt(i,m.compose(j.at,q.identity(),s.setScalar(a>0?k:.0001)))
      this.lamp.setX(i,on*(.12+1.9*hit+1.5*press))
      // A ring marks what turns. It falls into place around the joint.
      const wide=j.ring?j.size*(1.75+2.6*Math.exp(-Math.max(0,a)*7)):j.size*(1.2+(4.2*(1-Math.exp(-Math.max(0,a)*5))))
      const l=this.limbs[j.limb];side.copy(l.shoulder).sub(l.wrist).cross(d.copy(l.elbow).sub(l.wrist)).normalize()
      face.setFromUnitVectors(new Vector3(0,0,1),side)
      this.rings.setMatrixAt(i,m.compose(j.at,face,s.setScalar(a>0?wide:.0001)))
      this.ringLamp.setX(i,j.ring?on*(.10+1.5*hit):on*(hit-.12))
    })
    for(const o of [this.bones,this.dots,this.rings])o.instanceMatrix.needsUpdate=true
    this.come.needsUpdate=this.lamp.needsUpdate=this.ringLamp.needsUpdate=true
  }
  dispose(){
    for(const o of [this.bones,this.dots,this.rings]){o.geometry.dispose();o.material.dispose();o.dispose()}
  }
}

// The keyboard, only lines: every key where the painting has it.
const outline=[[276.4,452.8],[280,444.3],[628.6,364.3],[640,365],[742.9,412.1],[747.9,420],[746.4,430],[739.3,435.7],[400,544.3],[389.3,545.7],[283,493],[276.4,466]]
const rim=[[280,444.5],[628.6,365],[640,366],[742.9,412.5],[745,418],[738,424],[402,527],[390,529],[284,461]]
export class Board{
  readonly mesh:Mesh<InstancedBufferGeometry,ShaderMaterial>
  private readonly press={value:new Float32Array(16)}
  private readonly u
  constructor(kit:Kit,space:Space){
    const a:number[]=[],b:number[]=[],k:number[]=[],p=new Vector3()
    const put=(x:Vector3,y:Vector3,xTop:number,yTop:number,slot:number,born:number,power:number)=>{
      a.push(x.x,x.y,x.z,xTop);b.push(y.x,y.y,y.z,yTop);k.push(slot,born,power)
    }
    const from=(u:number,v:number)=>Math.min(Math.hypot(u-478,(v-468)*1.7),Math.hypot(u-585,(v-432)*1.7))/330
    caps.forEach((cap,i)=>{
      const flat=i===caps.length-2,[mx,my]=cap.reduce(([x,y],[u,v])=>[x+u/4,y+v/4],[0,0])
      let slot=0
      keyboard.forEach((key,j)=>{
        const x=key.width===115?533.4:key.x,y=key.width===115?464:key.y
        if(Math.hypot(mx-x,(my-y)*1.4)<(key.width>20?26:8.6)&&!slot)slot=j+1
      })
      const high=flat?0:capsHigh,born=from(mx,my)
      const top=cap.map(([u,v])=>space.over(u,v,high).clone())
      top.forEach((v,j)=>put(v,top[(j+1)%4],1,1,slot,born+.05*j,flat?.35:1))
      if(flat)return
      // The skirt of the cap widens towards the board.
      const foot=cap.map(([u,v])=>space.over(mx+(u-mx)*1.16,my+(v-my)*1.30+high*.9,0).clone())
      foot.forEach((v,j)=>{put(v,foot[(j+1)%4],0,0,0,born+.1,.34);put(top[j],v,1,0,slot,born+.08,.5)})
    })
    for(const [line,power] of [[outline,1.25],[rim,.6]] as const)line.forEach(([u,v],i)=>{
      const [x,y]=line[(i+1)%line.length],n=Math.max(1,Math.ceil(Math.hypot(x-u,y-v)/26))
      for(let j=0;j<n;j++)put(
        p.copy(space.at(u+(x-u)*j/n,v+(y-v)*j/n,desk(u+(x-u)*j/n,v+(y-v)*j/n))).clone(),
        space.at(u+(x-u)*(j+1)/n,v+(y-v)*(j+1)/n,desk(u+(x-u)*(j+1)/n,v+(y-v)*(j+1)/n)),0,0,0,.35+from(u,v)*.75+j*.012,power)
    })
    const g=new InstancedBufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute([0,-1,0,1,-1,0,1,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3])
    g.setAttribute('a',new InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('b',new InstancedBufferAttribute(new Float32Array(b),4))
    g.setAttribute('kind',new InstancedBufferAttribute(new Float32Array(k),3));g.instanceCount=k.length/3
    const drop=space.up.clone().multiplyScalar(-.0105)
    const u=this.u={press:this.press,drawn:{value:0},show:{value:1},drop:{value:drop},reach:kit.air.reach,size:kit.air.size}
    this.mesh=new Mesh(g,new ShaderMaterial({uniforms:u,transparent:true,side:2,
      vertexShader:/* glsl */`attribute vec4 a;attribute vec4 b;attribute vec3 kind;uniform float press[16];uniform float drawn;uniform vec3 drop;uniform float reach;uniform vec2 size;
varying vec2 k;varying vec3 what;varying float down;
void main(){
  int slot=int(kind.x+.5);down=slot>0?press[slot]:0.;
  float grown=smoothstep(kind.y,kind.y+.22,drawn);
  vec3 p=(modelMatrix*vec4(a.xyz+drop*a.w*down,1.)).xyz,q=(modelMatrix*vec4(b.xyz+drop*b.w*down,1.)).xyz;q=mix(p,q,max(grown,.001));
  vec3 at=mix(p,q,position.x),eye1=cameraPosition-at;float d=length(eye1);
  vec3 side=normalize(cross(q-p+vec3(1e-6),eye1));
  float pixel=2.*d*reach/size.y,want=.00125*(1.+1.3*down),shown=max(want,pixel*.62);
  at+=side*position.y*shown*1.5+normalize(q-p+vec3(1e-6))*(position.x*2.-1.)*shown*.6;
  what=vec3(kind.z*step(.001,grown),want/shown,exp(-max(0.,drawn-kind.y)*3.2));k=position.xy;
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}`,
      fragmentShader:/* glsl */`uniform float show;varying vec2 k;varying vec3 what;varying float down;
void main(){
  float a=smoothstep(1.,.45,abs(k.y))*what.x*min(1.,what.y*1.3)*show;if(a<.02)discard;
  vec3 c=mix(vec3(.78,.60,.38)*.62,vec3(1.,.66,.24)*3.4,max(down,what.z*.55));
  gl_FragColor=vec4(c,min(1.,a*(1.+down)));
}`}))
    this.mesh.frustumCulled=false;this.mesh.renderOrder=9
  }
  update(film:number,drawn:number,show:number){
    keyboard.forEach((k,i)=>{this.press.value[i+1]=weight(film,k)})
    this.u.drawn.value=drawn;this.u.show.value=show;this.mesh.visible=show>.01&&drawn>0
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose()}
}
