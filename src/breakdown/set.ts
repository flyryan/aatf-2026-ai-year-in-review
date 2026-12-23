import {DoubleSide,Group,Matrix4,Mesh,PlaneGeometry,Quaternion,ShaderMaterial,Vector3,type Texture} from 'three'
import {Sheets,stock} from '../opus/kit.ts'
import {red,teal,gold,type Inks} from '../opus/town.ts'
import {page} from '../opus/land.ts'
import type {View} from '../opus/stage.ts'
import type {Point} from './orbit.ts'

// The set, seen from beside it. The film is a camera on the paper town with a
// painting of the studio behind, always square to the camera and always just
// as big as the picture. Here both of them are things that you can look at.
const cream=stock(0xfff3da,0xc08a55),dark=stock(0x2a3a44,0x16222a),glass=stock(0x9fd8e6,0,0,.55),wood=stock(0xc88548,0x5b2f16)
const {tan,max,min,PI}=Math

// Folded from card, with two reels on top. It looks along -z, like the real one.
function camera(ink:Inks){
  const s=new Sheets(),g=new Group()
  s.box(0,-.62,.95,.86,1.24,1.7,teal);s.box(0,-.7,.95,.94,.1,1.78,gold);s.box(0,.6,.95,.94,.08,1.78,gold)
  s.tube([0,0,.1],[0,0,-.34],.3,.3,14,dark);s.tube([0,0,-.34],[0,0,-.72],.3,.46,14,gold,0,false)
  s.tube([0,0,-.3],[0,0,-.33],.24,.24,14,glass)
  // The viewfinder at the back, and the legs' plate underneath.
  s.box(.26,.2,2.02,.26,.26,.5,dark);s.box(0,-.86,.95,.6,.16,.9,dark)
  const turn=[[.52,.68],[1.5,.56]].map(([z,r])=>{
    const reel=new Sheets(),m=new Group()
    for(const x of [-.17,.13])reel.tube([x,0,0],[x+.04,0,0],r,r,18,red)
    reel.tube([-.13,0,0],[.13,0,0],r*.74,r*.74,16,dark,0,false)
    for(let i=0;i<5;i++){
      const a=i/5*PI*2
      for(const x of [-.176,.176])reel.box(x,Math.cos(a)*r*.52-.09,Math.sin(a)*r*.52,.012,.18,.18,cream)
    }
    m.position.set(0,.68+r,z);m.add(new Mesh(reel.geometry(),ink.plain()));g.add(m)
    return m
  })
  const crank=new Group(),c=new Sheets()
  c.box(.06,-.04,0,.05,.44,.07,gold);c.tube([.08,.36,0],[.3,.36,0],.06,.06,8,wood)
  crank.position.set(.44,-.1,1.1);crank.add(new Mesh(c.geometry(),ink.plain()));g.add(crank)
  g.add(new Mesh(s.geometry(),ink.plain()))
  g.traverse(o=>o.layers.enable(1))
  return {root:g,turn,crank}
}

const down=new Vector3(0,1,0)
const corners:Point[]=[[-18,0,11.6],[18,0,11.6],[18,0,-11.5],[-18,0,-11.5]]
export class FilmSet{
  readonly root=new Group()
  private machine:ReturnType<typeof camera>
  private flat:Mesh<PlaneGeometry,ShaderMaterial>
  private back=new Group()
  private threads:Mesh[]
  private frustum:Mesh[]
  // Where the camera and the painting are, on their way to the next mark.
  private eye?:Vector3
  private turn=new Quaternion()
  private far=40
  private high=20
  private rolling=0
  constructor(ink:Inks,plate:Texture){
    this.machine=camera(ink)
    this.flat=new Mesh(new PlaneGeometry(),new ShaderMaterial({side:DoubleSide,uniforms:{plate:{value:plate},edge:{value:.012}},
      vertexShader:'varying vec2 at;varying float far;void main(){at=uv;vec4 v=modelViewMatrix*vec4(position,1.);far=length(v.xyz);gl_Position=projectionMatrix*v;}',
      // A painting on card: a white edge in front, plain card behind.
      fragmentShader:`uniform sampler2D plate;uniform float edge;varying vec2 at;varying float far;void main(){
        vec2 e=min(at,1.-at)*vec2(16./9.,1.);
        vec3 c=gl_FrontFacing?mix(vec3(.86,.80,.68),texture2D(plate,at).rgb,step(edge,min(e.x,e.y))):vec3(.42,.35,.27)*(.8+.2*at.y);
        gl_FragColor=vec4(c,far);}`}))
    // What holds it up, on the side that the film never sees.
    const s=new Sheets()
    for(const x of [-.32,.32])s.box(x,-.5,-.012,.02,.98,.012,wood)
    s.box(0,.16,-.018,.8,.022,.008,wood);s.box(0,-.2,-.018,.8,.022,.008,wood)
    this.back.add(new Mesh(s.geometry(),ink.plain()))
    const line=new Sheets(),bright=ink.plain();bright.uniforms.power.value=.42;bright.uniforms.snow={value:0}
    line.tube([0,0,0],[0,1,0],1,1,5,stock(0xfff3d6,0xfff3d6,0,.8),0,false)
    const cord=()=>{const m=new Mesh(line.geometry(),bright);m.frustumCulled=false;return m}
    // It hangs on two threads, like the moon. Four more run from the lens to
    // the corners of the picture.
    this.threads=[cord(),cord()];this.frustum=[0,1,2,3].map(cord)
    this.root.add(this.machine.root,this.flat,this.back,...this.threads,...this.frustum)
    this.root.visible=false
  }
  private string(m:Mesh,from:Vector3,to:Vector3,thick:number){
    const d=to.clone().sub(from),long=d.length()||1
    m.position.copy(from);m.scale.set(thick,long,thick);m.quaternion.setFromUnitVectors(down,d.divideScalar(long))
  }
  // Follow the film's camera. seen is how far away the reader is, so that a
  // thread is never thinner than a pixel.
  pose(v:View,dt:number,still:boolean,running:boolean,seen:number){
    const turn=new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(v.eye,v.at,new Vector3(Math.sin(v.roll),Math.cos(v.roll),0)))
    const ahead=new Vector3(0,0,-1).applyQuaternion(turn),k=tan(v.fov*PI/360)
    // The painting stands just clear of the town. Any distance shows the lens
    // the same picture, because it grows as it goes back.
    let far=12
    for(const x of [-page.w/2,page.w/2])for(const [y,z] of [[0,-page.d/2],[0,page.d/2],[11,-9]])
      far=max(far,new Vector3(x,y,z).sub(v.eye).dot(ahead)+1.2)
    far=min(far,62)
    const first=!this.eye,q=still||first?1:1-Math.exp(-dt*9)
    this.eye??=v.eye.clone()
    this.eye.lerp(v.eye,q);this.turn.slerp(turn,q);this.far+=(far-this.far)*q;this.high+=(2*far*k-this.high)*q
    const {root:m}=this.machine,eye=this.eye,size=max(.62,min(1.9,seen*.021))
    m.position.copy(eye);m.quaternion.copy(this.turn);m.scale.setScalar(size)
    // The lens is where the picture is taken from, and the rest stands behind.
    m.translateZ(.72*size)
    if(running&&!still)this.rolling+=dt
    this.machine.turn.forEach((r,i)=>{r.rotation.x=this.rolling*(2.2+i*.5)});this.machine.crank.rotation.x=this.rolling*4.6
    const way=new Vector3(0,0,-1).applyQuaternion(this.turn),middle=eye.clone().addScaledVector(way,this.far),h=this.high,w=h*16/9
    this.flat.position.copy(middle);this.flat.quaternion.copy(this.turn);this.flat.scale.set(w,h,1)
    this.back.position.copy(middle);this.back.quaternion.copy(this.turn);this.back.scale.set(w,h,h)
    const thin=max(.012,seen*.00042)
    this.frustum.forEach((t,i)=>{
      const corner=new Vector3((i%2?.5:-.5)*w,(i>1?.5:-.5)*h,0).applyQuaternion(this.turn).add(middle)
      this.string(t,eye,corner,thin)
    })
    m.updateMatrix()
    this.threads.forEach((t,i)=>{
      const hook=new Vector3(0,.66,i?1.7:.2).applyMatrix4(m.matrix)
      this.string(t,hook,hook.clone().add(new Vector3(0,70,0)),thin)
    })
    // Everything that has to be in the reader's picture. What the painting
    // has below the table is out of sight.
    const seen0=[-1,1].flatMap(x=>[-1,1].map((y):Point=>{const p=new Vector3(x*w/2,y*h/2,0).applyQuaternion(this.turn).add(middle);return [p.x,max(0,p.y),p.z]}))
    const back=eye.clone().addScaledVector(way,-2.6*size)
    // The paper camera is as wide as it is tall, whichever way it faces.
    const body=[-1,1].flatMap(x=>[-1,1].map((z):Point=>[back.x+x*1.7*size,back.y+(z>0?2*size:0),back.z+z*1.7*size]))
    return [...seen0,...body,[eye.x,max(0,eye.y-size),eye.z] as Point,...corners]
  }
  // The next look starts where the film is by then.
  forget(){this.eye=undefined}
}
