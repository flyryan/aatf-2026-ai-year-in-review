import {BufferGeometry,Vector3,DoubleSide,ShaderMaterial,DynamicDrawUsage,PlaneGeometry,BufferAttribute,Mesh} from 'three'
import {smooth,TAU} from '../stage/math.ts'
import {hits} from './cues.ts'
import {common} from './palette.ts'
import {breach} from './current.ts'
import {Swim} from './swim.ts'
import type {Stage} from './night.ts'
import type {Pt} from './route.ts'

const up=hits.breach[0]
type Sample={p:Pt,at:number}

// March along each streamline of the actual hull to find where its
// posed surface crosses the harbour, independent of the camera angle.
export class Contact{
  readonly sections:Sample[][]
  readonly centre=new Vector3(...breach)
  readonly edge:Vector3[]
  constructor(shape:BufferGeometry){
    const {position:p,guide:g}=shape.attributes
    let n=1
    while(g.getY(n+1)===g.getY(n))n++
    const rows=Array.from({length:n},()=>[] as Sample[])
    for(let k=0;g.getX(k)===0;k++){
      const s:Sample={p:[p.getX(k),p.getY(k),p.getZ(k)],at:g.getW(k)}
      if(!k||g.getY(k)===1)rows.forEach(row=>row.push(s))
      else rows[(k-1)%n].push(s)
    }
    this.sections=rows
    this.edge=rows.map(()=>new Vector3())
  }
  update(pose:Swim){
    const prev=new Vector3(),next=new Vector3()
    this.centre.set(0,0,0)
    for(const [i,row] of this.sections.entries()){
      let j=0,l=row.length-1
      while(l>j+1){
        const k=(l+j)>>1
        pose.send(next,row[k].p,row[k].at)
        if(next.y<0)j=k
        else l=k
      }
      pose.send(prev,row[j].p,row[j].at)
      pose.send(next,row[l].p,row[l].at)
      const v=this.edge[i]
      if(prev.y>=0||next.y<0)v.set(...breach)
      else v.copy(prev).lerp(next,-prev.y/(next.y-prev.y))
      this.centre.add(v)
    }
    this.centre.divideScalar(this.sections.length)
  }
}

const vertexShader=/* glsl */`
varying vec2 st;
varying vec3 world;
void main(){
  st=uv;
  world=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragmentShader=/* glsl */`
${common}
uniform float rise;
uniform float low;
varying vec2 st;
varying vec3 world;
void main(){
  if(world.y<.001)discard;
  float t=st.y;
  float v=st.x;
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 eye=normalize(cameraPosition-world);
  float fresnel=1.-abs(dot(n,eye));
  float shimmer=grit(world.xz*4.64+vec2(0.,time*2.77));
  float foam=grit(world.xz*vec2(11.96,9.13)+12.116+world.y*3.6);
  float fall=grit(world.xz*4.63+world.y*vec2(6.1,6.7)-time*vec2(3.,5.));
  float fine=smoothstep(.093,.45,foam+shimmer*.56+fall*.44);
  float bright=smoothstep(.646,.95,t+.11*fall);
  float f=(1.-smoothstep(.79,.999,t))*(1.-smoothstep(.64,1.,t+.22*shimmer+.26*foam));
  float transparency=(.17+.72*bright+.82*pow(max(0.,fresnel),2.)+.87*fine);
  float opacity=min(1.,transparency)*f*smoothstep(.017,.126,rise)
    *(1.-smoothstep(1.37,1.96,rise));
  opacity*=1.-.26*low;
  opacity*=smoothstep(0.,.12,world.y);
  vec3 water=mix(vec3(.029,.189,.372),vec3(.359,.847,.962),.53+.54*n.y);
  water+=vec3(.38,.564,.614)*(bright*.63+fine*.67+.3*shimmer);
  water+=vec3(.173,.277,.34)*fresnel;
  gl_FragColor=vec4(water*.81,opacity*.91);
}`

export class BowWave{
  readonly contact:Contact
  private g:PlaneGeometry
  private mesh:Mesh
  private rise={value:0}
  private layers=23
  constructor(stage:Stage,shape:BufferGeometry){
    this.contact=new Contact(shape)
    const n=this.contact.edge.length
    this.g=new PlaneGeometry(1,1,n,this.layers)
    const p=this.g.getAttribute('position')
    if(p instanceof BufferAttribute)p.setUsage(DynamicDrawUsage)
    this.mesh=new Mesh(this.g,new ShaderMaterial({vertexShader,fragmentShader,
      uniforms:{...stage.uniforms,rise:this.rise},transparent:true,
      side:DoubleSide,depthWrite:false,forceSinglePass:true}))
    this.mesh.frustumCulled=false
    this.mesh.renderOrder=14
    stage.scene.add(this.mesh)
  }
  draw(t:number,swim:Swim){
    const d=t-up
    this.mesh.visible=d>0&&d<1.96
    if(!this.mesh.visible)return
    this.rise.value=d
    this.contact.update(swim)
    const {edge,centre}=this.contact,position=this.g.getAttribute('position')
    const n=edge.length
    const amp=(1-Math.exp(-d*7.481))*(1-smooth(1.36,2,d))
    for(let i=0;i<n;i++){
      const p=edge[i],u=i/n,a=u*TAU
      const dx=p.x-centre.x,dz=p.z-centre.z,L=Math.hypot(dx,dz,.0001)
      const x=dx/L,z=dz/L
      const w=.48+.15*Math.sin(12*a+d*14)+.23*Math.cos(7*a-d*9)+.14*Math.sin(28*a+13.6*d)
      const b=1.16+.21*Math.cos(6*a-d*6)+.18*Math.sin(11*a+d*4)
      const crest=.271+w*w*1.35
      for(let j=0;j<=this.layers;j++){
        const v=j/this.layers
        const r=-.157+b*amp*(v**1.57+.45*v**5+.19*w*v**2)
        const y=-.045+amp*(crest*v+.51*Math.sin(Math.PI*v)-.079*v*v*w)
        const key=(this.layers-j)*(n+1)+i
        position.setXYZ(key,p.x+r*x,y,p.z+r*z)
        if(i===0)position.setXYZ(key+n,p.x+r*x,y,p.z+r*z)
      }
    }
    position.needsUpdate=true
  }
}
