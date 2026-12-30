import {Group,Vector3,Vector4,type DataTexture,type IUniform,type Texture} from 'three'
import type {Kit,Step} from '../station.ts'
import {upright} from '../shape.ts'
import {line,type Line} from '../world/line.ts'
import {lift} from '../world/type.ts'
import {build,route,type City} from './city.ts'
import {thread} from './swirl.ts'
import {Runner} from './runner.ts'
import {Threads} from './threads.ts'
import {Pages} from './pages.ts'
import {Windows,bend} from './windows.ts'
import {Towers,chartOf,pass,setChart} from './days.ts'
import {Town} from './town.ts'
import {cue,end,homeward,sat,smooth} from './time.ts'
import {days} from './numbers.ts'
import {flowTable} from './swirl.ts'

// The river's red line follows the bed, and bends to the left at its far end.
// From there the hall draws it on, home to the page.
const bed=[[-4,-53.2],[-1.9,-50.4],[.1,-46],[1.45,-40.6],...Array.from({length:12},(_,i)=>{const a=15-2*i;return [bend(a),-20-a]})]
export const parting=[-4,.06,-53.2] as const
// Where its tail is so many seconds before it gets there.
export function upstream(before:number){
  const [[x,z],[X,Z]]=bed,m=homeward(cue.homeEnd-before)/Math.hypot(X-x,Z-z)
  return [x+(X-x)*m,parting[1],z+(Z-z)*m] as const
}
// The river's line, at any second of `year`.
export function rivers(kit:Kit){
  // Drawn ten times smaller: its grain then runs as long as the river does.
  const finer=10,l=line(kit,{points:bed.map(([x,z])=>[x/finer,parting[1]/finer,z/finer] as const),width:.10,unrest:0})
  l.root.scale.setScalar(finer)
  return {...l,goes(t:number){
    // Its end in front goes out before it comes into the picture, on its way to the page.
    l.set(t>cue.release+.6?Math.min(l.length*smooth(cue.release+.6,cue.river+1.4,t),homeward(t)/finer):0,0,0,.9*(1-smooth(end-1.6,end-.9,t)))
    // The hall may have moved it: see `behind` in station.ts.
    l.root.matrixAutoUpdate=true;l.through(0)
  }}
}
// `year` and `names` are one place with one set of windows. Whoever comes
// first builds it, whoever leaves last gives it back.
// The hall's own line is as thin as a crayon. Here it grows, over its first metres, to the
// width that one can follow from above.
const broad=.15,grows=(m:number)=>.017/broad+(1-.017/broad)*smooth(0,7,m)
export class World{
  readonly group=new Group()
  private readonly city:City
  private readonly pages=new Pages()
  private readonly shared:Record<string,IUniform>
  private table?:DataTexture
  private later?:Texture
  private threads?:Threads
  // Four strokes that take over from each other: through the streets, past the
  // eight days, through the swirl, and down the middle of the river.
  private past?:Line
  private pastFrom=0
  private pastTo=0
  private shape=0
  private towers?:Towers
  private second?:Line
  private third?:ReturnType<typeof rivers>
  private straight=0
  private half=.6
  private windows?:Windows
  private town?:Town
  private red?:Line
  private runner?:Runner
  private marks:[time:number,metres:number][]=[]
  private users=0
  private steps?:Generator<Step>
  private ready=false
  constructor(private readonly kit:Kit){
    this.city=build()
    this.shared={now:{value:0},fogs:{value:new Vector4(1/126,.0052,.0118,.0225)},hush:{value:new Vector3(1,1,1)},
      flow:{value:null},pageA:{value:this.pages.sheets[0]},pageB:{value:this.pages.sheets[1]},pageC:{value:this.pages.sheets[2]},close1:{value:this.pages.close},later:{value:null},chart:{value:new Vector4()},chart2:{value:new Vector4()},riverAt:{value:new Vector4()},goalA:{value:new Vector3()},goalB:{value:new Vector3()},
      reach:kit.air.reach,size:kit.air.size}
  }
  // The river's line, for whoever draws it on.
  get river(){return this.third}
  // Where December's covers end: a row under the address.
  // `half` is half the picture's width, one metre away.
  goals(a:Vector3,b:Vector3,half:number){this.half=half;this.shared.goalA.value.copy(a);this.shared.goalB.value.copy(b)}
  // Some lit windows, for the sparks that become letters.
  sparks(){
    const {ids,home,count}=this.city,out:[number,number,number][]=[]
    for(let i=0;i<count;i+=2)if(ids[4*i+2]<11)out.push([home[4*i],home[4*i+1],home[4*i+2]])
    return out
  }
  // The towers and the line at their feet, for this shape of the picture.
  arrange(ratio:number){
    if(this.shape===ratio||!this.red)return
    this.shape=ratio
    const chart=chartOf(ratio),{points,ring,from,to}=pass(chart,ratio);setChart(chart,this.shared)
    if(this.past){this.group.remove(this.past.root);this.past.dispose()}
    const past=this.past=line(this.kit,{points:[...points.map(([x,z])=>[x,.05,z] as const),...ring],width:.19,unrest:0})
    // A station is lifted once, when it is built. This line may come later, with a new shape of the picture.
    lift(past.root)
    this.group.add(past.root)
    // How far along it the last day ends, just before the ring, and the first one begins:
    // counted back from there, and no farther than its bend.
    let m=0;while(m<past.length&&past.at(m).x<to-chart.step*.14)m+=.1
    this.pastTo=m;while(m>.1&&past.at(m).x>from&&past.at(m-.1).x<past.at(m).x)m-=.1
    this.pastFrom=m
  }
  static of(kit:Kit){
    const world=kept.get(kit)??new World(kit)
    kept.set(kit,world);world.users++
    return world
  }
  // Both stations may ask for the same work. It is done once.
  *prepare():Generator<Step>{
    this.steps??=this.make()
    while(!this.ready){
      const next=this.steps.next()
      if(next.done){this.ready=true;break}
      yield next.value
    }
  }
  private *make():Generator<Step>{
    yield 'work'
    this.table=this.shared.flow.value=yield* flowTable()
    yield 'work'
    yield* this.pages.load(this.kit)
    // Its pixels as they are: the towers mix them like those of the pages.
    this.later=this.shared.later.value=yield* this.kit.texture('ending/year/later.avif',{color:'',aniso:1})
    const w=this.windows=new Windows(this.city,this.shared)
    yield 'work'
    const {width,height}=this.kit.renderer.domElement,small=upright(width,height)
    this.town=new Town(this.city,this.shared);this.towers=new Towers(this.shared);this.threads=new Threads(this.shared,small?3200:6000,small?10:14)
    this.group.add(...this.town.meshes,this.town.twin,...this.towers.meshes,...this.towers.coming,...w.meshes,...this.threads.meshes)
    yield 'work'
    const way=route(),points=way.points.map(([x,z])=>[x,.05,z] as const)
    yield 'work'
    const red=this.red=line(this.kit,{points,width:broad,unrest:0,finer:10,press:grows})
    yield 'work'
    // How far the line is when each street begins.
    const far=[0];for(let i=1;i<points.length;i++)far.push(far[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][2]-points[i-1][2]))
    this.runner=new Runner(red,this.shared);this.group.add(this.runner.mesh)
    const k=red.length/far[far.length-1]
    this.straight=k*far[way.first]
    this.marks=[[cue.enter,0],[cue.light,this.straight],...way.ends.map((e,m)=>[cue.light+(m+1)*cue.lightStep,k*far[e]] as [number,number])]
    yield 'work'
    const mouth=new Vector3(points[way.first][0],.05,points[way.first][2]),turn=thread(mouth,this.table!.image.data as Float32Array)
    const second=this.second=line(this.kit,{points:[[points[0][0],.05,points[0][2]],[mouth.x,.05,mouth.z+14],[mouth.x,.05,mouth.z+8],...turn.map(p=>p.toArray())],width:.20,unrest:0,finer:10,press:grows})
    yield 'work'
    const third=this.third=rivers(this.kit)
    this.group.add(red.root,second.root,third.root)
    yield 'work'
    const c=this.kit.renderer.domElement;this.arrange(c.width/c.height)
    yield 'work'
  }
  update(t:number,phone:boolean,hush=1){
    const {shared}=this
    shared.now.value=t;shared.hush.value.x=hush
    // What still hangs on its house steps back while the days are counted.
    shared.hush.value.y=1-.62*smooth(cue.clear,cue.days[0],t)
    this.arrange(this.kit.renderer.domElement.width/this.kit.renderer.domElement.height)
    shared.riverAt.value.set(this.half,-20,phone?13:19,phone?3.8:2.7)
    this.threads!.set(t);this.town!.set(t);this.windows!.set(t);this.towers!.set(t);this.runner!.set(t)
    // Out through all the streets, and back to the square, its end first.
    const m=this.marks,i=Math.max(1,m.findIndex(([at])=>at>t)),[a,b]=t>=m[m.length-1][0]?[m[m.length-1],m[m.length-1]]:[m[i-1],m[i]]
    let to=t<=m[0][0]?0:a===b?a[1]:a[1]+(b[1]-a[1])*sat((t-a[0])/(b[0]-a[0]))
    to+=(this.straight-to)*smooth(cue.streets,cue.streetsEnd,t)
    const over=t>=cue.pulled+.05
    this.red!.set(over?0:to,0,0,.9)
    // Past the eight days, one every three beats. Then once round the last one, and home, its end first.
    const past=this.past!,gone=(t-cue.days[0])/(cue.day*days)
    const at=t<cue.days[0]?this.pastFrom*smooth(cue.streetsEnd-.1,cue.days[0]+.12,t):this.pastFrom+(this.pastTo-this.pastFrom)*sat(gone)+(past.length-this.pastTo)*(.5*smooth(cue.circle,cue.circled,t)+.5*sat((t-cue.circle)/(cue.circled-cue.circle)))
    past.set(at*(1-smooth(cue.pull,cue.pulled,t)),0,0,.9)
    // Into the swirl with the windows, and up.
    const second=this.second!,run=sat((t-cue.pulled-.3)/4.4),begin=this.straight/second.length
    second.set(over?second.length*(begin+(1-begin)*(run*run*(3-2*run)*.6+run*.4)):0,second.length*smooth(cue.full+.4,cue.release+1.4,t),0,1)
    this.third!.goes(t)
  }
  release(){
    if(--this.users>0)return
    kept.delete(this.kit);this.steps?.return(undefined)
    this.windows?.dispose();this.town?.dispose();this.threads?.dispose();this.table?.dispose();this.later?.dispose()
    this.runner?.dispose();this.towers?.dispose();this.past?.dispose();this.red?.dispose();this.second?.dispose();this.third?.dispose();this.pages.dispose()
  }
}
const kept=new Map<Kit,World>()
