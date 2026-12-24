import {BufferGeometry,Float32BufferAttribute,Uint32BufferAttribute,Group,Mesh,ShaderMaterial,DoubleSide,AdditiveBlending,CatmullRomCurve3,Vector3} from 'three'
import type {Kit,Point} from '../station.ts'
import {noise} from './glsl.ts'
import {rand} from '../../stage/math.ts'

// The red pencil's line. It is a real stroke: it has grain, it gets thicker
// where the hand leans on it, and it is never perfectly smooth. Behind the
// tip, gold light runs after it.
export const red=[.80,.075,.045] as const
export interface LineOptions{
  points:readonly Point[]
  // Metres across, at a normal pressure.
  width?:number
  // 1 is the hand's own unrest. 0 for a line that has to meet a mark exactly.
  unrest?:number
  // Points that lie on corners stay corners.
  sharp?:boolean
  seed?:number
}
export interface Line{
  readonly root:Group
  // How long the whole stroke is, in metres.
  readonly length:number
  // Drawn from `from` to `to` metres. Gold (0 to 1) follows the tip.
  set(to:number,from?:number,gold?:number,glow?:number):void
  // Where the stroke is after so many metres, in the line's own space.
  at(metres:number):Vector3
  dispose():void
}
export function line(kit:Kit,{points,width=.017,unrest=1,sharp=false,seed=1}:LineOptions):Line{
  const given=points.map(p=>new Vector3(...p))
  const curve=new CatmullRomCurve3(given,false,'centripetal')
  const rough=sharp?given.slice(1).reduce((s,p,i)=>s+p.distanceTo(given[i]),0):curve.getLength()
  const count=Math.max(8,Math.min(2600,Math.ceil(rough*46)))
  curve.arcLengthDivisions=count*2
  const path:Vector3[]=[]
  if(sharp){
    let i=1,done=0
    for(let k=0;k<=count;k++){
      const d=rough*k/count
      while(i<given.length-1&&done+given[i].distanceTo(given[i-1])<d)done+=given[i].distanceTo(given[i++-1])
      path.push(given[i-1].clone().lerp(given[i],Math.min(1,(d-done)/Math.max(1e-6,given[i].distanceTo(given[i-1])))))
    }
  }else path.push(...curve.getSpacedPoints(count))
  // The hand's unrest: slow, small, and none at either end.
  const wave=(s:number,k:number)=>Math.sin(s*5.1+k)*.5+Math.sin(s*12.7+k*2.3)*.22+Math.sin(s*2.1+k*.7)*.6
  path.forEach((p,i)=>{
    const s=rough*i/count,ends=Math.min(1,s*3,(rough-s)*3)*unrest*.006
    p.x+=wave(s,seed*3)*ends;p.y+=wave(s,seed*7+2)*ends;p.z+=wave(s,seed*5+4)*ends
  })
  const sums=[0];for(let i=1;i<path.length;i++)sums.push(sums[i-1]+path[i].distanceTo(path[i-1]))
  const length=sums[sums.length-1]
  const build=()=>{
    const p:number[]=[],along:number[]=[],info:number[]=[],index:number[]=[]
    path.forEach((v,i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],t=b.clone().sub(a).normalize()
      const bend=i&&i<path.length-1?path[i+1].clone().sub(v).normalize().dot(v.clone().sub(a).normalize()):1
      const press=.86+.2*Math.sin(sums[i]*1.7+seed)+.14*Math.sin(sums[i]*6.3+seed*4)+.5*Math.min(1,(1-bend)*18)+.06*(rand(i+seed)-.5)
      for(const s of [-1,1]){p.push(v.x,v.y,v.z);along.push(t.x,t.y,t.z);info.push(sums[i],s,press)}
      if(i)index.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)
    })
    const g=new BufferGeometry()
    g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('along',new Float32BufferAttribute(along,3))
    g.setAttribute('info',new Float32BufferAttribute(info,3));g.setIndex(new Uint32BufferAttribute(index,1))
    return g
  }
  const geometry=build()
  const u={drawn:{value:[0,0]},gold:{value:0},glow:{value:1},half1:{value:width/2},reach:kit.air.reach,size:kit.air.size,now:kit.air.now}
  // The ribbon turns to whoever looks at it, and never gets thinner than the
  // picture can show.
  const vertex=(wide:number)=>/* glsl */`
attribute vec3 along;attribute vec3 info;uniform float half1;uniform float reach;uniform vec2 size;
varying vec3 k;varying float thin;varying float px;
void main(){
  vec4 p=modelMatrix*vec4(position,1.);vec3 t=normalize(mat3(modelMatrix)*along);
  vec3 eye1=cameraPosition-p.xyz;float d=length(eye1);
  vec3 across=cross(t,eye1/d);float l=length(across);across=l>.001?across/l:vec3(0.,1.,0.);
  float pixel=2.*d*reach/size.y,half2=half1*info.z,shown=max(half2,pixel*.75);
  thin=half2/shown;px=half2/pixel;
  p.xyz+=across*info.y*shown*${wide.toFixed(1)};
  k=info;gl_Position=projectionMatrix*viewMatrix*p;
}`
  const stroke=new Mesh(geometry,new ShaderMaterial({uniforms:u,transparent:true,side:DoubleSide,vertexShader:vertex(1.15),
    fragmentShader:/* glsl */`uniform vec2 drawn;uniform float glow;uniform float gold;uniform float half1;varying vec3 k;varying float thin;varying float px;${noise}
void main(){
  if(k.x>drawn.x||k.x<drawn.y)discard;
  float v=k.y*1.15,s=k.x;
  // Wax on a tooth: it catches on the high spots and tears along the rim.
  float tooth=value(vec2(s*420.,v*7.))*.6+value(vec2(s*130.+9.,v*3.))*.4;
  float rim=1.-smoothstep(.62,1.08,abs(v)+(tooth-.5)*.5);
  float body=rim*mix(1.,smoothstep(.16,.46,tooth+.34*(1.-abs(v))),smoothstep(1.2,4.,px));
  float a=body*thin;
  float fresh=exp(-(drawn.x-s)*2.2);
  vec3 c=vec3(${red.join()})*(.62+.5*tooth);
  c+=vec3(.85,.10,.03)*(.22*glow+1.5*fresh*glow);
  if(a<.03)discard;
  gl_FragColor=vec4(c,a);
}`}))
  const light=new Mesh(geometry,new ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending,vertexShader:vertex(7),
    fragmentShader:/* glsl */`uniform vec2 drawn;uniform float glow;uniform float gold;uniform float now;varying vec3 k;varying float thin;varying float px;${noise}
void main(){
  if(k.x>drawn.x||k.x<drawn.y)discard;
  float v=k.y*7.,behind=drawn.x-k.x;
  // Gold starts a hand behind the tip and runs on in small pulses.
  float on=gold*smoothstep(.18,1.1,behind);
  float run=.55+.45*sin(k.x*5.2-now*3.1)*sin(k.x*1.7-now*1.3+2.);
  float halo=exp(-v*v*.30),core=exp(-pow(v-1.15-.35*sin(k.x*3.1+now*.7),2.)*9.);
  vec3 c=vec3(1.,.60,.18)*on*(halo*.10+core*.85*run);
  c+=vec3(1.,.12,.05)*halo*glow*(.055+.75*exp(-behind*5.));
  gl_FragColor=vec4(c*mix(.35,1.,thin),1.);
}`}))
  stroke.frustumCulled=light.frustumCulled=false;light.renderOrder=6;stroke.renderOrder=5
  const root=new Group();root.add(stroke,light)
  return {root,length,
    set(to,from=0,gold=0,glow=1){
      u.drawn.value[0]=to;u.drawn.value[1]=from;u.gold.value=gold;u.glow.value=glow
      root.visible=to>from
    },
    at(m){
      if(m<=0)return path[0].clone()
      if(m>=length)return path[path.length-1].clone()
      let a=0,b=sums.length-1
      while(b-a>1){const c=(a+b)>>1;if(sums[c]<=m)a=c;else b=c}
      return path[a].clone().lerp(path[b],(m-sums[a])/(sums[b]-sums[a]||1))
    },
    dispose(){geometry.dispose();stroke.material.dispose();light.material.dispose()}
  }
}
