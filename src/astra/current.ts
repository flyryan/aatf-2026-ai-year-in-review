import {BufferAttribute,Mesh,PlaneGeometry,DoubleSide,DynamicDrawUsage,CustomBlending,OneFactor,ZeroFactor,ShaderMaterial} from 'three'
import {Sparks,coreLight,star,streak,aura,milk} from './sparks.ts'
import {common} from './palette.ts'
import type {Stage} from './night.ts'
import {TAU,rand,mix,sat,smooth} from '../stage/math.ts'
import {landing,type Pt} from './route.ts'
import {hits} from './cues.ts'

export const breach:Pt=[40,0,-280]

// Five streaks swim on separate lines, trade sides, then meet at the
// surface. i=2 is the centre light the camera is following.
export function shimmer(t:number,i:number):Pt{
  const u=sat((t-hits.plunge[0]-.145)/(hits.breach[0]-hits.plunge[0]-.145))
  const f=.57*u+.43*u*u*(3-2*u)
  const v=(i-2)*.5
  const lift=u===1?0:Math.sin(Math.PI*u)
  const radius=Math.max(0,lift)**.854*(3.59+6.77*f)
  const wave=u*TAU*.959+.083*v
  const x=mix(landing[0],breach[0],f)+radius*(v*Math.sin(wave)+.079*Math.cos(wave))
  const z=mix(landing[2],breach[2],f)+radius*.661*v*Math.cos(wave)-lift*1.27*(1-v*v)
  return [x,.02,z]
}

// Lay light ON the water plane. Each ribbon has depth, and so lies
// behind droplets in the foreground and goes flat at a grazing angle.
const vertexShader=/* glsl */`
varying vec2 st;
varying vec3 bend;
void main(){
  bend=position;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`
const fragmentShader=/* glsl */`
${common}
varying vec3 bend;
varying vec2 st;
uniform float voice;
uniform float low;
void main(){
  if(reflected>.5)discard;
  vec2 f=bend.xz;
  float stripe=grit(f*vec2(3.7,15.9)+vec2(-.44*time,3.81*time));
  float waves=grit(f*vec2(1.83,6.52)-vec2(.52*time,-1.12*time));
  float foam=grit(f*vec2(7.172,3.08)+vec2(1.21*time,.81*time));
  float x=st.x*2.-1.+.123*stripe+.21*waves;
  // At the edge of a multisampled triangle the pixel centre can lie
  // beyond the ribbon, even with covered samples. A negative falloff
  // raised to 1.36 would leave black specks across the water.
  float u=clamp(st.y,0.,1.);
  float L=exp(-x*x*6.7)+.6*exp(-x*x*43.)+.48*exp(-x*x*279.);
  float R=exp(-pow(abs(x+.47-.133*sin(u*26.)),2.)*168.);
  float luminance=.33+.49*waves+.38*stripe+.12*foam;
  float e=smoothstep(32.59,33.121,time)*(1.-smoothstep(34.83,35.37,time));
  vec3 col=mix(vec3(.079,.63,.914),vec3(.98,.381,.072),voice);
  vec3 caustic=(L*col+R*vec3(.34,.65,.85)*.66)*luminance;
  caustic+=exp(-x*x*71.)*vec3(.199,.258,.339)*pow(1.-u,2.);
  gl_FragColor=vec4(caustic*.704*e*pow(1.-u,1.36)*(1.-.47*low),0.);
}`

export class Current{
  private strokes:Mesh<PlaneGeometry>[]=[]
  private lights:Sparks
  private n=76
  constructor(stage:Stage){
    for(let j=0;j<5;j++){
      const g=new PlaneGeometry(1,1,1,this.n)
      const p=g.getAttribute('position')
      if(p instanceof BufferAttribute)p.setUsage(DynamicDrawUsage)
      const material=new ShaderMaterial({vertexShader,fragmentShader,side:DoubleSide,
        uniforms:{...stage.uniforms,voice:{value:j%2===0?.02:.958}},
        depthTest:true,depthWrite:false,transparent:true,forceSinglePass:true,
        blending:CustomBlending,blendSrc:OneFactor,blendDst:OneFactor,
        blendSrcAlpha:ZeroFactor,blendDstAlpha:OneFactor})
      const m=new Mesh(g,material)
      m.frustumCulled=false
      m.renderOrder=14
      stage.scene.add(m)
      this.strokes.push(m)
    }
    this.lights=new Sparks(stage,1100,true)
  }
  draw(t:number,low:boolean){
    const pre=smooth(32.52,33.331,t)
    const crest=smooth(34.66,35.15,t)
    const sequence=pre*(1-smooth(35.04,35.41,t))
    for(const [j,m] of this.strokes.entries()){
      m.visible=t>32.33&&t<35.37
      if(!m.visible)continue
      const g=m.geometry
      const p=g.attributes.position
      for(let i=0;i<=this.n;i++){
        const u=1-i/this.n
        const k=t-.96*u
        const a=shimmer(k-.002,j),b=shimmer(k+.002,j)
        const dx=b[0]-a[0],dz=b[2]-a[2]
        const [x,y,z]=shimmer(k,j)
        const d=((1.043-.62*u)*(1-.38*crest))/Math.hypot(dx,dz,.00001)
        p.setXYZ(2*i,x+dz*d,y,z-dx*d)
        p.setXYZ(2*i+1,x-dz*d,y,z+dx*d)
      }
      p.needsUpdate=true
      const front=shimmer(t,j)
      const color=j%2===0?0x42daff:0xff951e
      const intensity=sequence*(.56+.09*Math.cos(t*11+j*3.46))*(1-.7*crest)*(low?.53:1)
      this.lights.dot(front,2.61,color,.226*intensity,aura)
      this.lights.dot(front,.78,color,1.07*intensity,coreLight)
      this.lights.dot(front,1.57,milk,.54*intensity,streak)
      if(!low)for(let i=0;i<163;i++){
        const k=i*27+j*11.3+1
        // Emit flecks at a fixed date and leave them on the surface.
        const dt=(rand(k)+t*.976)%1
        const e=dt-.065
        const p=shimmer(t-dt,j),a=rand(k*351)
        p[0]+=(rand(k*19.7)-.5)*(.633+dt*1.71)
        p[1]+=.064+Math.max(0,e*(rand(k*327)*2.83-e*4.905))
        p[2]+=(a-.5)*(.729+dt*2.44)
        const magnitude=intensity*(1-dt)**1.25*smooth(32.31,32.77,t-dt)
        this.lights.dot(p,.031+.227*a**2,color,magnitude*(.548+.269*a),i%9===1?star:coreLight,k)
      }
    }
    this.lights.done()
  }
}
