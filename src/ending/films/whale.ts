import {CustomBlending,DataTexture,LinearFilter,LinearMipmapLinearFilter,Matrix4,Mesh,OneFactor,Quaternion,RedFormat,RepeatWrapping,Scene,Vector2,Vector3,Vector4,ZeroFactor,type BufferGeometry,type ShaderMaterial} from 'three'
import {rand,smooth} from '../../stage/math.ts'
import {Singer} from '../../astra/singer.ts'
import {colourAt} from '../../astra/timbre.ts'
import {path} from '../../astra/route.ts'
import {decay,hits} from '../../astra/cues.ts'
import {departures} from '../../astra/arcs.ts'
import type {Stage} from '../../astra/night.ts'
import {Place} from './light.ts'
import {only} from '../../december/body.ts'
import {whale as when} from './clock.ts'
import {course,facing,pane} from './place.ts'

function grain(){
  const field=new Uint8Array(256*256)
  for(let i=0;i<field.length;i++)field[i]=Math.floor(rand(i)*256)
  const t=new DataTexture(field,256,256,RedFormat)
  t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true;t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter
  t.needsUpdate=true
  return t
}
// One of Astra's metres, here.
const size=.125
const ahead=new Vector3(1,0,0),up=new Vector3(0,1,0)
// Astra's own whale: its body, its swimming and its paint, on a course
// through the hall. It comes out of the picture and goes under at the end.
export class Whale{
  readonly mesh:Mesh
  readonly place=new Place()
  private singer:Singer
  private paper=grain()
  // The plane of the glass it swims out of, and the height of the floor.
  private sill={value:new Vector4()}
  private level={value:0}
  private show={value:1}
  readonly nose=new Vector3()
  readonly heading=new Vector3(1,0,0)
  constructor(body:BufferGeometry){
    const uniforms={
      time:{value:46},note:{value:new Vector3()},engine:{value:new Vector3()},spark:{value:0},
      whale:{value:new Vector3()},swell:{value:1},reflected:{value:0},
      chimes:{value:departures().map(({flash,comet})=>new Vector4(...comet(0),flash))},
      paper:{value:this.paper},screen:{value:new Vector2()},pulse:{value:0},
      current:{value:new Vector3()},low:{value:0},focus:{value:10}
    }
    const stub={scene:new Scene(),uniforms,part:()=>new Mesh()} as unknown as Stage
    // The body is the one in the picture: no second one has to be made.
    this.singer=only({},()=>new Singer(stub))
    this.mesh=this.singer.mesh;this.mesh.geometry=body
    this.mesh.removeFromParent()
    const m=this.mesh.material as ShaderMaterial
    m.uniforms.sill=this.sill;m.uniforms.level=this.level;m.uniforms.shown=this.show
    // It is only in the hall where it has come through the glass, and only
    // above the floor. Light gathers where it passes through either.
    this.place.move(this.mesh,f=>'uniform vec4 sill;uniform float level;uniform float shown;\n'+f
      .replace('if(world.y<.001)discard;','vec3 hall=(into*vec4(world,1.)).xyz;float through=dot(hall,sill.xyz)-sill.w,over=hall.y-level;if(through<0.||over<0.)discard;')
      .replace(/gl_FragColor=vec4\(mix\(c,vec3\(\.158,\.271,\.466\),fog\),0\.\);/,
        `float rim2=pow(1.-min(1.,abs(dot(normalize(nrm),normalize(world-(outOf*vec4(cameraPosition,1.)).xyz)))),2.2);
        c=c*1.05+vec3(.05,.34,.55)*rim2;
        c+=vec3(1.,.72,.34)*(.9*exp(-through*22.)+.25*exp(-through*5.))+vec3(.3,.8,1.)*(.8*exp(-over*26.)+.2*exp(-over*6.))*step(0.,.6-over);
        gl_FragColor=vec4(c*shown,1.);`))
    m.blending=CustomBlending;m.blendSrc=OneFactor;m.blendDst=ZeroFactor
    this.mesh.frustumCulled=false
  }
  // `t` on the station's clock, `at` on Astra's, `world` the station's own place.
  // `up` is how far the picture has been lifted since: it leaves it up there.
  pose(t:number,at:number,world:Matrix4,up1=0){
    const on=this.mesh.visible=t>when.from&&t<when.gone+1
    if(!on)return
    const s=this.singer,swim=s.swim
    swim.pose(at)
    s.uniforms.shoulders.value.copy(swim.bones[0]).invert()
    colourAt(at,s.uniforms.timbre.value)
    s.uniforms.voice.value=decay(at,hits.song,.62)
    s.uniforms.time.value=at
    // Take the film's own heading away and give it this one.
    const own=new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(swim.bones[0])).invert()
    const where=(t:number)=>{const v=new Vector3(...path(course,t));v.y+=up1*(1-smooth(13.5,15.6,t));return v},p=where(t),q=where(t+.12),b=where(t-.12)
    const d=q.sub(b).normalize(),side=d.clone().cross(up).normalize(),top=side.clone().cross(d)
    const turn=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(d,top,side))
    const bank=.34*smooth(13.2,14.4,t)*(1-smooth(15.2,16.4,t))+.1*Math.sin(t*1.7)
    turn.multiply(new Quaternion().setFromAxisAngle(ahead,-bank)).multiply(own)
    this.nose.copy(p);this.heading.copy(d)
    const m=new Matrix4().compose(p,turn,new Vector3(size,size,size)).multiply(new Matrix4().makeTranslation(-swim.position.x,-swim.position.y,-swim.position.z))
    this.place.set(m.premultiply(world))
    const n=facing.clone().transformDirection(world),g=new Vector3(pane.at[0],pane.at[1]+up1,pane.at[2]).addScaledVector(facing,.055).applyMatrix4(world)
    this.sill.value.set(n.x,n.y,n.z,n.dot(g))
    this.level.value=new Vector3().applyMatrix4(world).y+.004
  }
  dispose(){this.mesh.geometry.dispose();(this.mesh.material as ShaderMaterial).dispose();this.paper.dispose()}
}
