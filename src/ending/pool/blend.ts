import * as T from 'three'
import {address} from '../../overture/stream.ts'
import type {Kit} from '../station.ts'
import {grain} from '../../september/light.ts'
import {TAU} from '../../stage/math.ts'
import {Strokes,type P3} from './lines.ts'

// The plan as it stood in Blender at 2:32 AM: art/ending/pool/plan.py reads it
// out of the file that was saved then. Units are the radius of his pool.
export interface Lens{at:P3,ahead:P3,up:P3,f:number,x:number,y:number}
interface Head{
  unit:number,colors:number[][],world:number[],exposure:number,fps:number,lens:number[][]
  tubes:{name:string,kind:number,radius:number,lines:number[]}[]
  figure:{at:P3,verts:number,tail:number,parts:[number,number][]}
}
export interface Blend{head:Head,lines:{kind:number,radius:number,points:P3[]}[],verts:Int16Array,faces:Uint16Array,lens:Lens[]}
export async function readBlend({surely}:Pick<Kit,'surely'>):Promise<Blend>{
  const b=await (await surely.file(address('ending/pool/plan.bin'))).arrayBuffer()
  const n=new DataView(b).getUint32(0,true)
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))) as Head
  const count=head.tubes.reduce((s,o)=>s+o.lines.reduce((a,x)=>a+x,0),0)
  const p=new Int16Array(b,4+n,count*3),k=1/head.unit
  const lines:Blend['lines']=[]
  let i=0
  for(const o of head.tubes)for(const l of o.lines){
    const points:P3[]=[]
    for(let j=0;j<l;j++,i+=3)points.push([p[i]*k,p[i+1]*k,p[i+2]*k])
    lines.push({kind:o.kind,radius:o.radius,points})
  }
  const verts=new Int16Array(b,4+n+count*6,head.figure.verts*3)
  const faces=new Uint16Array(b.slice(4+n+count*6+verts.byteLength))
  const lens=head.lens.map((a):Lens=>({at:[a[0],a[1],a[2]],ahead:[a[3],a[4],a[5]],up:[a[6],a[7],a[8]],f:a[9],x:a[10],y:a[11]}))
  return {head,lines,verts,faces,lens}
}

// Round tubes around the centre lines, as Blender bevels them.
export function* tubes(b:Blend){
  const p:number[]=[],n:number[]=[],k:number[]=[],ids:number[]=[]
  const a=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
  let done=0
  for(const {points:l,radius,kind} of b.lines){
    done+=l.length;if(done>900){done=0;yield}
    const N=l.length,sides=radius>.02?6:5,base0=p.length/3
    const closed=N>3&&Math.hypot(l[0][0]-l[N-1][0],l[0][1]-l[N-1][1],l[0][2]-l[N-1][2])<.02
    for(let i=0;i<N;i++){
      const f=l[i?i-1:closed?N-2:0],t=l[i<N-1?i+1:closed?1:N-1]
      a.set(t[0]-f[0],t[1]-f[1],t[2]-f[2]).normalize()
      u.set(0,1,0);if(Math.abs(a.y)>.9)u.set(1,0,0)
      u.cross(a).normalize();v.crossVectors(a,u)
      for(let j=0;j<=sides;j++){
        const g=TAU*j/sides,x=Math.cos(g),y=Math.sin(g),nx=u.x*x+v.x*y,ny=u.y*x+v.y*y,nz=u.z*x+v.z*y
        p.push(l[i][0]+nx*radius,l[i][1]+ny*radius,l[i][2]+nz*radius);n.push(nx,ny,nz);k.push(kind)
        if(i&&j){const w=base0+i*(sides+1)+j;ids.push(w-sides-2,w-sides-1,w-1,w-1,w-sides-1,w)}
      }
    }
  }
  yield
  return geometry(p,n,k,ids)
}
// The plan's rail, windows and roof as thin strokes, for when it is far away.
export function outline(b:Blend){
  const s=new Strokes(),names=['Rail','Profile','Roof','Windows']
  let i=0
  for(const o of b.head.tubes)for(const _ of o.lines){
    const l=b.lines[i++]
    if(names.includes(o.name))s.line(l.points.filter((_,j)=>j%2===0||j===l.points.length-1),{weight:o.name==='Rail'?1.7:1.05,ink:o.name==='Roof'?.5:1.35})
  }
  return s
}
// Skunky's place is held by a plain figure of clay (plain.py). Its last round pieces
// are the tail, which can swing about its back.
export function* standin(b:Blend){
  const {verts,faces,head}=b,k=1/head.unit,p=new Float32Array(verts.length)
  verts.forEach((v,i)=>{p[i]=v*k})
  yield
  // Parts of different colours never share a point.
  const kind=new Float32Array(head.figure.verts)
  let f=0
  for(const [which,count] of head.figure.parts)for(let j=0;j<count*3;j++)kind[faces[f++]]=which
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('kind',new T.BufferAttribute(kind,1))
  g.setAttribute('tail',new T.BufferAttribute(Float32Array.from({length:kind.length},(_,i)=>+(i>=head.figure.tail)),1))
  g.setIndex(new T.BufferAttribute(faces,1));yield
  g.computeVertexNormals()
  return g
}
function geometry(p:number[],n:number[],k:number[],ids:number[]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('kind',new T.Float32BufferAttribute(k,1));g.setAttribute('tail',new T.Float32BufferAttribute(new Float32Array(k.length),1));g.setIndex(ids)
  return g
}

// Blender's plain studio light, fixed to the camera, and the file's own colours.
// `reach` lets the plan come out of the dark from the pool outwards.
export function blendMaterial(b:Blend){
  const flat=b.head.colors.map(c=>new T.Vector3(...c))
  return new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{color:{value:flat},reach:{value:9},drain:{value:0},rise:{value:1},swing:{value:0},lift:{value:1},haze:{value:.05},far:{value:new T.Vector3(.010,.034,.052)}},
    vertexShader:`attribute float kind,tail;uniform vec3 color[${flat.length}];uniform float swing,rise;
      varying vec3 n,e,ink;varying float gloss,r,water;
      void main(){
        water=step(1.5,kind)*step(kind,3.5);
        float c=cos(swing*tail),s=sin(swing*tail);
        mat2 sway=mat2(c,-s,s,c);
        vec3 p=position,m=normal;p.xz=sway*p.xz;m.xz=sway*m.xz;
        // The film's rail is as high as each format needs it.
        if(kind<3.5&&p.y>0.&&p.y<.3&&length(p.xz)<1.2)p.y*=rise;
        vec4 view=modelViewMatrix*vec4(p,1.);
        vec4 room=modelMatrix*vec4(p,1.);
        n=normalMatrix*m;e=view.xyz;ink=color[int(kind+.5)];
        gloss=kind>3.5?.12:.45;
        r=length(room.xz)/1.659+.35*abs(room.y+27.852)/1.659;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:grain+`
      uniform float reach,lift,haze,drain;uniform vec3 far;
      varying vec3 n,e,ink;varying float gloss,r,water;
      vec3 shown(vec3 c){return mix(c*12.92,1.055*pow(max(c,.0031308),vec3(1./2.4))-.055,step(.0031308,c));}
      void main(){
        float d=reach-r;
        if(d<0.||water*drain>.5)discard;
        vec3 N=normalize(n),V=normalize(-e);
        if(dot(N,V)<0.)N=-N;
        vec3 A=normalize(vec3(-.45,.62,.64)),B=normalize(vec3(.86,.10,.50)),C=normalize(vec3(-.30,-.74,.60));
        float a=max(0.,dot(N,A)),b=max(0.,dot(N,B)),c=max(0.,dot(N,C));
        vec3 light=vec3(.09,.11,.15)+vec3(1.,.96,.90)*a*.62+vec3(.46,.56,.70)*b*.24+vec3(.40,.42,.50)*c*.14;
        vec3 col=ink*light;
        vec3 H=normalize(A+V),G=normalize(B+V);
        col+=gloss*(vec3(.20)*pow(max(0.,dot(N,H)),26.)+vec3(.05,.07,.09)*pow(max(0.,dot(N,G)),12.));
        col*=${Math.pow(2,b.head.exposure).toFixed(4)}*lift;
        col=mix(far,col,exp(-max(0.,length(e)-2.)*haze));
        col+=vec3(.36,.52,.50)*exp(-d*7.)*step(reach,9.5);
        gl_FragColor=vec4(shown(col),1.);
      }`})
}
