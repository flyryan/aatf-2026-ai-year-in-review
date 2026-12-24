import {DataTexture,Group,Matrix4,Object3D,PerspectiveCamera,Quaternion,Vector3} from 'three'
import {smooth} from '../../stage/math.ts'
import type {Step} from '../../overture/shaders.ts'
import type {Frame,Kit,Make,Station} from '../station.ts'
import {pane,type Pane} from '../world/pane.ts'
import {line,type Line} from '../world/line.ts'
import {label,type Label} from '../world/label.ts'
import type {Panel} from '../world/light.ts'
import {Town,writing} from './town.ts'
import {Answer,pictures} from './film.ts'
import {camera} from './view.ts'
import {calm,heard,lasts,taps,town as when} from './clock.ts'
import {desk,facing,glass,inTown,pane as at,sheet,unit} from './place.ts'
import {landings} from '../year/city.ts'
import {leads} from '../path.ts'
import {Leaving,Score} from './glow.ts'
import {Whale} from './whale.ts'

const names=[['The City That Answered','GPT-6.3 Astra'],['Fourteen Lines','Claude Opus 5.6']] as const
// A film's name and who made it, as one plate of light.
function plate(kit:Kit,[name,by]:readonly [string,string],size=.2){
  const root=new Group(),a=label(kit,{text:name,size,font:'900 Gotham'}),b=label(kit,{text:'{'+by+'}',size:size*.56})
  b.root.position.y=-size*.92;root.add(a.root,b.root)
  return {root,set(k:number,bright=1){a.set(Math.min(1,k*1.4),bright);b.set(Math.max(0,k*1.4-.4),bright)},dispose(){a.dispose();b.dispose()}}
}
// How the hall's camera comes over from one station to the next.
const soft=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*t*(t*(t*6-15)+10)}
class Films implements Station{
  readonly group=new Group()
  readonly says=[
    [0,'Two AIs each got six hours to make a film of their own.'],
    [2.4,'“The City That Answered” by GPT-6.3 Astra. Skunky taps five notes on a glass of water. The notes come out of the picture as light, and bells, a train, a bridge and a whale answer.'],
    [11.2,'The whale swims out of the picture, across the dark hall, and dives into the floor.'],
    [14.4,'“Fourteen Lines” by Claude Opus 5.6. A folded sheet of paper opens. A hill and a small paper town rise from the words written on it.'],
    [22,'The camera flies down its street and into the hill, where everything is handwriting.'],
    [24.9,'A window lights up, and it snows.']
  ] as const
  readonly red={enter:[0,.02,-1.2],until:.8,leave:[1.5,.02,-4.4],from:when.rise} as const
  // The last lights are still on their way when the next picture has begun.
  readonly late=2.9
  readonly stills=[[0,1.7],[2.4,5.6],[8,10.4],[11.2,13.9],[14.4,20.2],[22,24.5],[24.8,26.9]] as const
  private readonly score=new Score()
  private readonly town=new Town()
  private readonly answer=new Answer()
  private readonly probe=new PerspectiveCamera()
  private whale?:Whale
  private leaving?:Leaving
  private screen!:Pane
  private stroke!:Line
  // What is said of both of them, for a wide picture and for an upright one.
  private readonly said=[new Group(),new Group()] as const
  private words:Label[]=[]
  private lines:Label[]=[]
  private plates:ReturnType<typeof plate>[]=[]
  // The sheet lights the hall from below, as a white page does.
  private readonly page=new Object3D()
  private readonly white=new DataTexture(new Uint8Array([255,240,212,255]),1,1)
  private shine!:Panel
  private forget=()=>{}
  constructor(private readonly kit:Kit){this.group.add(this.score.root,this.town.root,this.page)}
  *prepare():Generator<Step>{
    const {kit,group}=this
    let art:Awaited<ReturnType<typeof writing>>|undefined,plates:Awaited<ReturnType<typeof pictures>>|undefined,failed:unknown
    writing().then(a=>{art=a},e=>{failed=e??Error('writing')});pictures().then(a=>{plates=a},e=>{failed=e??Error('pictures')})
    while(!plates){if(failed)throw failed;yield 'wait'}
    yield* this.answer.prepare(kit.renderer,plates,()=>calm(kit.air.now))
    this.screen=pane(kit,{picture:this.answer.at(kit.renderer,0,480,270),raw:true,w:at.w,h:at.h,height:at.at[1]})
    this.screen.root.position.set(...at.at);this.screen.root.rotation.y=at.turn;group.add(this.screen.root);yield 'work'
    // The person's line comes to the glass. The first tap answers it.
    this.stroke=line(kit,{points:[[0,.02,-1.2],[-.5,.02,-2.3],[-1.7,.02,-2.9],[-2.5,.02,-4.1],[glass.x,.02,glass.z]],seed:12})
    group.add(this.stroke.root);yield 'work'
    // Both worlds stand below what is said of them, one on each side.
    const say=(on:Group,rows:string[],size:number)=>rows.map((text,i)=>{
      const l=label(kit,{text,size,font:'900 Gotham',align:'center'});l.root.position.y=((rows.length-1)/2-i)*size*1.16;on.add(l.root);return l
    })
    this.words=say(this.said[0],['Two AIs each got six hours','to make a film of their own.'],.44)
    this.lines=say(this.said[1],['Two AIs each','got six hours','to make a film','of their own.'],.66);group.add(...this.said);yield 'work'
    const a=plate(kit,names[0]),b=plate(kit,names[1]);this.plates=[a,b]
    a.root.position.set(at.at[0]-Math.cos(at.turn)*1.6+facing.x*.14,.43,at.at[2]+Math.sin(at.turn)*1.6+facing.z*.14);a.root.rotation.y=at.turn
    b.root.rotation.set(-.30,sheet.turn,0,'YXZ')
    group.add(a.root,b.root);yield 'work'
    this.whale=new Whale();group.add(this.whale.mesh);yield 'work'
    while(!art){if(failed)throw failed;yield 'wait'}
    yield* this.town.build(kit.renderer,art)
    this.leaving=new Leaving(this.town.hearths(),landings().map(([x,y,z,at])=>[x+leads.films[0],y,z+leads.films[1],at]),when.rise,lasts);group.add(this.leaving.root);yield 'work'
    this.white.needsUpdate=true
    this.page.matrixAutoUpdate=false;this.page.matrix.copy(desk).multiply(new Object3D().matrix.makeRotationX(-Math.PI/2)).scale(new Vector3(1/unit,1/unit,1/unit))
    this.shine={object:this.page,w:36*unit,h:23*unit,power:0,picture:this.white}
    this.forget=kit.lights.add(this.shine)
    // Its shadows have a shader of their own. Let it be ready too.
    this.town.pose(20,false,new Vector3(4,1,-3),false);this.town.shade(kit.renderer);yield 'work'
  }
  view(f:Frame){return camera(f)}
  // The sentence can be read for four seconds. The camera is still coming from the
  // station before while it lights up, so it is as much larger as it is further
  // away. When the camera leaves for the picture, most of the way it comes along.
  private hold(f:Frame){
    const k=soft((f.t+1.6)/3.2),from=2.6,at=(t:number)=>{
      const v=camera({...f,t}),o=new Object3D(),roll=v.roll??0
      return o.matrix.lookAt(new Vector3(...v.position),new Vector3(...v.target),new Vector3(Math.sin(roll),Math.cos(roll),0)).setPosition(...v.position)
    }
    const along=f.t>from&&f.t<5?at(f.t).multiply(at(from).invert()):new Matrix4()
    this.said.forEach((g,i)=>{
      // Upright we come over from the middle of the hall. The picture grows from
      // below, so the sentence makes room for it.
      const rest=i?new Vector3(-1.95*k+3.4*(1-k),4.4+1.5*smooth(3.2,4.5,f.t),-6.4):new Vector3(-.3,3.69+.7*smooth(3.5,4.7,f.t),-6.4)
      g.position.copy(rest).lerp(rest.clone().applyMatrix4(along),.8)
      g.quaternion.identity().slerp(new Quaternion().setFromRotationMatrix(along),.8)
      g.scale.setScalar(1+(1-k)*-leads.music[1]/(i?14.2:9.8))
    })
  }
  // How much of the picture's width Astra's pane takes, 0 when it is out of it.
  private across(f:Frame){
    const c=this.probe,v=camera(f),x=Math.cos(at.turn)*at.w/2,z=-Math.sin(at.turn)*at.w/2
    c.fov=v.fov;c.aspect=f.w/f.h;c.near=.05;c.position.set(...v.position);c.lookAt(...v.target);c.updateMatrixWorld();c.updateProjectionMatrix()
    let left=9,right=-9,near=false
    for(const s of [-1,1]){
      const p=new Vector3(at.at[0]+s*x,at.at[1],at.at[2]+s*z).applyMatrix4(c.matrixWorldInverse)
      if(p.z>-.1){near=true;continue}
      p.applyMatrix4(c.projectionMatrix);left=Math.min(left,p.x);right=Math.max(right,p.x)
    }
    // A little more than the picture's edge: the camera also leans.
    return near?left<1.2?1:0:right<-1.2||left>1.2?0:(right-left)/2
  }
  update(f:Frame){
    const {group,score,whale,town,kit}=this,{t}=f
    group.updateWorldMatrix(true,false)
    score.clock.home.value.copy(group.matrixWorld).invert()
    score.update(t,f.h,f.phone)
    const near=smooth(.6,2.2,t),leave=1-smooth(14.4,16,t)
    if(t<17){
      // No finer than it is seen, and not at all behind our back.
      const wide=Math.max(this.across(f),t<2?this.across({...f,t:2}):0)
      if(wide>0&&t>-1.6){
        // The size changes with a cut of the film, or while the pane is still small.
        const best=Math.min(1280,Math.ceil(f.w*(f.phone?.98:.66)/64)*64),w=t<5||t>=11.2?[480,800].find(w=>w>=wide*f.w*1.15&&w<best)??best:best
        this.screen.picture(this.answer.at(kit.renderer,heard(t),w,Math.round(w*9/16)))
      }
      this.screen.set({show:1,lit:(.24+.76*near)*(.12+.88*leave)*smooth(-1.5,-.3,t)+.0001,edge:.5*near*leave+.6*taps.reduce((s,n)=>s+(t>=n.at?Math.exp(-(t-n.at)*5):0),0)*.4})
    }else this.screen.set({show:0})
    const l=this.stroke
    l.set(l.length*smooth(.7,taps[0].at,t),l.length*smooth(3.2,6,t),1)
    this.stroke.root.visible=t<6
    for(const [set,on] of [[this.words,!f.phone],[this.lines,f.phone]] as const)set.forEach((w,i)=>w.set(on?smooth(-.95+i*.7/set.length,-.35+i*.7/set.length,t):0,1-smooth(4.25,4.7,t)))
    this.hold(f)
    // Both names: as large, in the same place of the picture and as long.
    this.plates[0].set(smooth(4.75,5.5,t),1-smooth(9.7,10.4,t))
    this.plates[1].set(smooth(15.7,16.5,t),1-smooth(20.3,20.9,t))
    this.plates[1].root.position.copy(inTown(f.phone?[-1.2,0,15.6]:[-6.9,0,16])).setY(.24)
    whale?.pose(t,Math.max(44.4,heard(Math.max(t,11.2))+Math.min(0,t-11.2)),group.matrixWorld)
    if(whale){
      const n=whale.nose,h=whale.heading,k=smooth(11.6,12.8,t)*(1-smooth(15.2,16.2,t))
      score.shine([n.x,n.y,n.z],[h.x,h.y,h.z],k)
      if(k>.01)kit.lights.spark(group.localToWorld(new Vector3(n.x-h.x*1.4,Math.max(.4,n.y),n.z-h.z*1.4)),[.10*k,.42*k,.75*k],1.3)
    }
    const v=camera(f),day=(1-smooth(20.4,22.2,t))
    town.place.dim.value=(t<16?.70+.12*smooth(13.4,15,t)-.42*smooth(3,5,t)*(1-smooth(11,13,t)):.82+.18*(1-day))*(1-smooth(28.9,30.2,t))
    this.shine.power=.035*day*smooth(14.4,16,t)
    town.pose(t,f.low,new Vector3(...v.position),f.phone)
    town.root.visible=t<30.3
    town.shade(kit.renderer);this.leaving?.update(t,f.h)
    if(t>24.8&&t<29.6)kit.lights.spark(group.localToWorld(inTown([7,6,1])),[.7*smooth(24.9,25.4,t),.34*smooth(24.9,25.4,t),.10*smooth(24.9,25.4,t)],.7)
  }
  dispose(){
    this.forget();this.white.dispose();this.answer.dispose()
    this.screen?.dispose();this.stroke?.dispose();for(const l of [...this.words,...this.lines,...this.plates])l.dispose()
    this.whale?.dispose();this.leaving?.dispose();this.score.dispose();this.town.dispose()
  }
}
export const make:Make=kit=>new Films(kit)
export {lasts}
