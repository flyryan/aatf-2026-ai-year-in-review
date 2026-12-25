import {AdditiveBlending,BufferAttribute,BufferGeometry,DoubleSide,Group,Matrix4,Mesh,Quaternion,ShaderMaterial,Texture,Vector3,Vector4} from 'three'
import {smooth} from '../../stage/math.ts'
import {FilmSet} from '../../breakdown/set.ts'
import {Sheets,stock} from '../../opus/kit.ts'
import {gold,red,type Inks} from '../../opus/town.ts'
import type {Paper} from '../../opus/paper.ts'
import type {Step} from '../../overture/shaders.ts'
import {scene} from './clock.ts'
import {along,floor,go,shot} from './marks.ts'

const cream=stock(0xfff3da,0xc08a55),pale=stock(0xfff3d6,0xfff3d6,0,.8),tape=stock(0x2f8f9d,0x2f8f9d,0,.30),wood=stock(0xc88548,0x5b2f16)
const {tan,PI}=Math,up=new Vector3(0,1,0)
// Where the lamp hangs, and what it lights. It is in the picture all through the
// scene view: whoever sees the long shadows sees what throws them.
export const lampAt={wide:new Vector3(-8,9.4,5),tall:new Vector3(-2.9,8.7,4)},lit=new Vector3(5,0,0)

// What belongs to the scene view: the paper camera of the making-of on its two
// threads, its field of view as four cords that hold a frame, its way over the
// sheet with a cross for every mark, and the lamp.
export class Gear{
  readonly root=new Group()
  private camera!:Group
  private turning!:Group[]
  private crank!:Group
  private frames!:Mesh[]
  private cords!:Mesh[]
  private threads!:Mesh[]
  private ways!:{mesh:Mesh,starts:number[]}[]
  private readonly lamp=new Group()
  private hook!:Mesh
  // The light of the town's lamp reaches over the sheet and no further. This hangs
  // before it and is lit evenly.
  readonly even={value:new Vector4(0,0,14,0)}
  // Its dark paint needs more of the room's light than the town does.
  private readonly sky={value:new Vector3()}
  private readonly bounce={value:new Vector3()}
  private field!:Mesh<BufferGeometry,ShaderMaterial>
  private readonly own:{dispose():void}[]=[]
  private readonly papers:Paper[]=[];
  *build(ink:Inks):Generator<Step>{
    const set=new FilmSet(ink,new Texture()),{machine}=set as unknown as {machine:{root:Group,turn:Group[],crank:Group}}
    this.camera=machine.root;this.turning=machine.turn;this.crank=machine.crank
    set.root.remove(machine.root)
    set.root.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();(o.material as Paper).dispose()}})
    // It throws no shadow either: one would lie in its own picture, and nobody films that.
    machine.root.traverse(o=>{o.layers.disable(1);if(o instanceof Mesh&&!this.papers.includes(o.material as Paper))this.paper(o.material as Paper)})
    yield 'work'
    const plain=this.paper(ink.plain()),bright=this.paper(ink.plain()),taped=this.paper(ink.plain());bright.uniforms.power.value=taped.uniforms.power.value=.42
    const mesh=(s:Sheets,m=plain,shade=true)=>{const o=new Mesh(this.keep(s.geometry()),m);o.frustumCulled=false;if(shade)o.layers.enable(1);return o}
    // An empty frame, as high as one unit, for a wide picture and for a phone.
    this.frames=[16/9,1.1].map(w=>{
      const s=new Sheets(),b=.045,x=w/2
      s.box(0,.5,0,w+2*b,b,.03,cream);s.box(0,-.5-b,0,w+2*b,b,.03,cream)
      s.box(-x-b/2,-.5,0,b,1,.03,cream);s.box(x+b/2,-.5,0,b,1,.03,cream)
      // The frame only shows what is seen. A shadow of it would lie in the camera's
      // picture without anything there that throws it.
      return mesh(s,plain,false)
    })
    yield 'work'
    // What it can see, as a breath of light between the cords.
    const sight=new BufferGeometry();sight.setAttribute('position',new BufferAttribute(new Float32Array([0,0,0,-.5,-.5,-1,.5,-.5,-1,.5,.5,-1,-.5,.5,-1]),3));sight.setIndex([0,1,2,0,2,3,0,3,4,0,4,1])
    const breath=new ShaderMaterial({transparent:true,depthWrite:false,side:DoubleSide,blending:AdditiveBlending,uniforms:{k:{value:0}},
      vertexShader:'varying float far;void main(){far=-position.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float k;varying float far;void main(){gl_FragColor=vec4(vec3(.26,.19,.085)*k*(.30+.70*far),1.);}'})
    this.field=new Mesh(this.keep(sight),breath);this.field.frustumCulled=false;this.own.push(breath)
    const line=new Sheets();line.tube([0,0,0],[0,1,0],1,1,5,pale,0,false)
    const cord=()=>{const m=mesh(line,bright,false);return m}
    this.cords=[0,1,2,3].map(cord);this.threads=[0,1].map(cord);this.hook=cord()
    yield 'work'
    // Its way, in strips of tape, and a cross on every mark.
    this.ways=[];for(const high of [false,true]){
      const s=new Sheets(),starts:number[]=[0],n=30
      const strip=(a:Vector3,b:Vector3,w:number)=>{
        const d=b.clone().sub(a).setY(0).normalize().multiplyScalar(w),l=(p:Vector3,k:number):[number,number,number]=>{const x=p.x-d.z*k,z=p.z+d.x*k;return [x,floor(x,z)+.05,z]}
        s.leaf([l(a,1),l(b,1),l(b,-1),l(a,-1)],tape,[0,1,2,3])
      }
      const cross=(u:number)=>{const {eye:e}=along(u,high);for(const k of [1,-1])strip(e.clone().add(new Vector3(-.42,0,-.42*k)),e.clone().add(new Vector3(.42,0,.42*k)),.075)}
      cross(0);starts.push(s.count)
      for(let i=0;i<3;i++){
        for(let j=1;j<n-1;j+=2)strip(along(i+j/n,high).eye,along(i+(j+1)/n,high).eye,.085)
        cross(i+1);starts.push(s.count)
      }
      // It is laid out strip by strip, so it is drawn in part.
      const way=mesh(s,taped,false);way.geometry.setDrawRange(0,0);this.ways.push({mesh:way,starts});yield 'work'
    }
    // The lamp: a folded shade with a light in it, on one thread.
    const shade=new Sheets(),bulb=new Sheets()
    shade.tube([0,.9,0],[0,-.9,0],.42,1.75,12,red,0,false);shade.tube([0,-.9,0],[0,.88,0],1.70,.38,12,stock(0xffe3a4,0xffe3a4,0,.9),0,false)
    shade.tube([0,.9,0],[0,1.25,0],.42,.16,12,gold);shade.box(0,1.2,0,.1,.5,.1,wood)
    bulb.tube([0,-.35,0],[0,.35,0],.34,.24,10,stock(0xfff2c8,0xfff2c8,0,1))
    const glow=this.paper(ink.plain());glow.uniforms.power.value=1.15
    this.lamp.add(mesh(shade,glow,false),mesh(bulb,glow,false))
    this.root.add(this.camera,this.field,...this.frames,...this.cords,...this.threads,...this.ways.map(w=>w.mesh),this.lamp,this.hook)
    this.root.visible=false
  }
  // Nothing of this has stood in the snow.
  private paper(m:Paper){m.uniforms.snow={value:0};this.own.push(m);this.papers.push(m);return m}
  // After the town's papers have got their own light.
  evenly(){for(const m of this.papers)Object.assign(m.uniforms,{pool:this.even,sky:this.sky,bounce:this.bounce})}
  private keep(g:BufferGeometry){this.own.push(g);return g}
  private string(m:Mesh,from:Vector3,to:Vector3,thick:number){
    const d=to.clone().sub(from),long=d.length()||1
    m.position.copy(from);m.scale.set(thick,long,thick);m.quaternion.setFromUnitVectors(up,d.divideScalar(long))
  }
  // `eye` is ours, in the town's units: no thread gets thinner than a pixel.
  pose(t:number,high:boolean,eye:Vector3,pixel:number,room:{sky:{value:Vector3},bounce:{value:Vector3}}){
    const on=t>scene.from-.2&&t<scene.become[1]+.2;this.root.visible=on
    if(!on)return
    this.sky.value.copy(room.sky.value).multiplyScalar(2.6).add(new Vector3(.16,.14,.11));this.bounce.value.copy(room.bounce.value).multiplyScalar(2.6).add(new Vector3(.13,.10,.07))
    const v=shot(t,high),size=high?1.7:1.55,[b0,b1]=scene.become
    const turn=new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(v.eye,v.at,up)),ahead=new Vector3(0,0,-1).applyQuaternion(turn)
    // It comes down on its threads, sways once, and is pulled up again when we take its place.
    const down=smooth(scene.from,scene.set,t),lift=smooth(b0+.1,b1-.3,t),land=t>scene.set?Math.exp(-(t-scene.set)*5)*Math.sin((t-scene.set)*16):0
    const c=this.camera;c.position.copy(v.eye);c.quaternion.copy(turn);c.scale.setScalar(size);c.translateZ(.72*size)
    c.position.y+=16*(1-down)**2+land*.10+lift*13
    const roll=go(t)*9+Math.max(0,t-scene.set)*1.4
    this.turning.forEach((r,i)=>{r.rotation.x=roll*(1+i*.3)});this.crank.rotation.x=roll*1.8
    c.updateMatrix()
    const thick=(p:Vector3)=>Math.max(.016,eye.distanceTo(p)*pixel*.55),
      // When we come to the lens ourselves they would stand before us like beams.
      cord=(p:Vector3)=>Math.max(.036,eye.distanceTo(p)*pixel*.95)*(1-smooth(b0+.45,b0+.75,t))
    this.threads.forEach((l,i)=>{const a=new Vector3(0,.66,i?1.7:.2).applyMatrix4(c.matrix);this.string(l,a,a.clone().setY(a.y+60),thick(a))})
    // The four cords open once it stands, and hold a frame just before what it looks at.
    const open=smooth(scene.set-.1,scene.set+.5,t),far=Math.min(v.eye.distanceTo(v.at)*.62,high?6.4:7)*(.12+.88*open),h=2*far*tan(v.fov*PI/360),w=h*v.aspect
    const middle=v.eye.clone().addScaledVector(ahead,far),shown=open>0&&t<b1
    this.frames.forEach((f,i)=>{f.visible=shown&&!!i===high;f.position.copy(middle);f.quaternion.copy(turn);f.scale.setScalar(h)})
    this.field.visible=shown;this.field.position.copy(v.eye);this.field.quaternion.copy(turn);this.field.scale.set(w,h,far);this.field.material.uniforms.k.value=open*(1-smooth(b0-.3,b0,t))
    this.cords.forEach((l,i)=>{
      l.visible=shown&&t<b0+.75
      this.string(l,v.eye,new Vector3((i%2?.5:-.5)*w,(i>1?.5:-.5)*h,0).applyQuaternion(turn).add(middle),cord(middle))
    })
    this.ways.forEach(({mesh,starts},i)=>{mesh.visible=!!i===high;mesh.geometry.setDrawRange(0,Math.round(starts[1]+(starts[4]-starts[1])*smooth(scene.set-.3,scene.set+.5,t)))})
    const l=lampAt[high?'tall':'wide'];this.lamp.position.copy(l);this.lamp.quaternion.setFromUnitVectors(up,l.clone().sub(lit).normalize().lerp(up,.35).normalize())
    this.string(this.hook,l.clone().add(new Vector3(0,1.6,0).applyQuaternion(this.lamp.quaternion)),l.clone().add(new Vector3(0,60,0)),thick(l))
  }
  dispose(){for(const o of this.own)o.dispose()}
}
