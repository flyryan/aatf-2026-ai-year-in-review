import {WebGLRenderer,PerspectiveCamera,Scene,type Texture,CanvasTexture,Vector3,Matrix4,LinearFilter,Color,
  type Object3D,type Mesh,type Material,type BufferGeometry} from 'three'
import {compile,proof,type Step} from '../overture/shaders.ts'
import {loadCels,lettered} from '../overture/stream.ts'
import {Surely} from './surely.ts'
import {mix,sat} from '../stage/math.ts'
import {Pace} from '../opus/pace.ts'
import {stations,at,lasts,credits as end,type StationId} from './timing.ts'
import {fewer,upright} from './shape.ts'
import type {Kit,Station,Frame,Make,Point} from './station.ts'
import {finder} from './places.ts'
import {standin} from './standin.ts'
import {leads,joined,over,reach} from './path.ts'
import {Lights} from './world/light.ts'
import {air} from './world/air.ts'
import {Lens,type Look} from './world/lens.ts'
import {Hall} from './world/hall.ts'
import {Dust} from './world/dust.ts'
import {line,type Line} from './world/line.ts'
import {thread,type Eye,type Thread} from './world/thread.ts'
import {send,type SendOptions} from './world/send.ts'
import {lift} from './world/type.ts'
import {graphics} from '../overture/kept.ts'

const ids=stations.map(([id])=>id)
const soft=(x:number)=>{const t=sat(x);return t*t*t*(t*(t*6-15)+10)}
// More pixels than a full HD picture has are not worth their time on a laptop.
const limit=1920*1200
// This long before a station is seen, its work begins.
const lead=17
// How long the red line is still seen after it has come to a station.
const runs=(s:Station)=>s.red?.enter?(s.red.until??0)+(s.red.takes??.5):0
// A camera in the world.
interface Watch{position:Vector3,ahead:Vector3,fov:number,roll:number,focus:number,blur:number,hall:number,plain:number}
interface Place{
  id:StationId
  matrix:Matrix4
  station?:Station
  steps?:Generator<Step>
  ready:boolean
  // What it loads, for as long as it is there.
  surely?:Surely
  // The size its art was last known to fit.
  fits?:string
  // How long it is seen before and after its own time. It says so when it is
  // built, and that still holds when it has been cleared away.
  early?:number
  late?:number
}
export interface Host{
  // The finished film at any second of the live player's clock.
  film(seconds:number,w:number,h:number):HTMLCanvasElement|undefined
  // A picture has arrived that a waiting frame could use.
  arrived():void
  // What a screen reader hears from this second of the credits on.
  says?(from:number,lines:Station['says']):void
  // The graphics card came back empty after it was lost. These credits are over.
  emptied?():void
}

// A station that is not on the way, for whoever stays after the film.
export interface Visit{
  draw(seconds:number,low?:boolean):void
  leave():void
}

// `year` has four megabytes of its own, and Safari needs more than half a second for `films`.
// Whoever jumps so many seconds before one of them waits for it there, and not a second time
// when it comes.
const heavy:Partial<Record<StationId,number>>={year:7.5,films:7.5}

export class Credits{
  readonly renderer:WebGLRenderer
  readonly camera=new PerspectiveCamera(40,1,.05,260)
  // Sees every layer, for compiling and first draws.
  private readonly probe=new PerspectiveCamera(40,1,.05,260)
  readonly scene=new Scene()
  readonly lights=new Lights()
  readonly air=air()
  readonly lens:Lens
  // Four points of the lens's picture, of the same kind. What a station draws for the
  // first time goes here: each draw into the whole one settles all of its samples, and
  // sixty of those at once hold up the film for four pictures.
  private readonly trial:Lens['stage']
  readonly hall:Hall
  readonly dust:Dust
  readonly kit:Kit
  private readonly places:Place[]
  private readonly links=new Map<StationId,Line|Thread>()
  private guest?:Place
  private readonly opening:Generator<Step>
  private set=false
  private readonly pace=new Pace
  private light=false
  private filmed?:CanvasTexture
  private lost=false
  private wide=1
  private tall=1
  constructor(readonly canvas:HTMLCanvasElement,private readonly host:Host,private readonly master=false,private readonly only?:StationId){
    const context=graphics(canvas,{alpha:false,antialias:false,preserveDrawingBuffer:master,powerPreference:'high-performance'})
    if(!context)throw Error('The credits need WebGL 2')
    // Safari can stop its graphics process when memory is short.
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true})
    canvas.addEventListener('webglcontextrestored',()=>this.host.emptied?.())
    const r=this.renderer=new WebGLRenderer({canvas,context,alpha:false,antialias:false,preserveDrawingBuffer:master,powerPreference:'high-performance'})
    r.setClearColor(new Color(0,0,0),1);r.info.autoReset=false
    this.lens=new Lens(r,this.lights,this.air,master)
    this.trial=this.lens.stage.clone();this.trial.setSize(4,4)
    this.hall=new Hall(this.lights,this.air);this.dust=new Dust(this.lights,this.air)
    this.scene.add(this.hall.group,this.dust.points)
    this.camera.layers.enable(1);this.probe.layers.enableAll()
    this.kit={renderer:r,camera:this.camera,lights:this.lights,air:this.air,...this.loads(new Surely()),send:(image,o)=>send(r,image,o),
      mirror:{picture:this.hall.target.texture,depth:this.hall.target.depthTexture!,from:this.hall.from,wanted:false},film:(s,w,h)=>this.film(s,w,h)}
    const m=new Matrix4()
    this.places=[...ids,...only&&!ids.includes(only)?[only]:[]].map(id=>{
      const place:Place={id,matrix:only?new Matrix4():m.clone(),ready:false},[x,z,turn]=leads[id]??[0,0,0]
      m.multiply(new Matrix4().makeRotationY(turn).setPosition(x,0,z))
      return place
    })
    this.opening=this.hang()
  }
  private loads(surely:Surely):Pick<Kit,'surely'|'picture'|'texture'>{
    return {surely,picture:path=>this.picture(path,surely),texture:(path,o)=>this.texture(path,surely,o)}
  }
  private async picture(path:string,surely:Surely){
    const cut=path.lastIndexOf('/'),dot=path.lastIndexOf('.'),name=path.slice(cut+1,dot)
    const found=await loadCels(path.slice(0,cut),[name],path.slice(dot+1) as 'webp')
    await surely.decode(found[name])
    return found[name]
  }
  private *texture(path:string,surely:Surely,o?:SendOptions):Generator<Step,Texture>{
    let image:HTMLImageElement|undefined,failed:unknown
    this.picture(path,surely).then(i=>{image=i},e=>{failed=e??Error(path)})
    while(!image){if(failed)throw failed;yield 'wait'}
    return yield* send(this.renderer,image,o)
  }
  private film(seconds:number,w:number,h:number){
    const c=this.host.film(seconds,Math.round(w),Math.round(h))
    if(c&&(!this.filmed||this.filmed.image!==c||this.filmed.userData.size!==c.width+'x'+c.height)){
      this.filmed?.dispose()
      this.filmed=new CanvasTexture(c);this.filmed.generateMipmaps=false;this.filmed.minFilter=LinearFilter
      // Nothing of it is see-through, so this changes no value. WebKit sends it in two thirds of the time.
      this.filmed.premultiplyAlpha=true;this.filmed.userData.size=c.width+'x'+c.height
    }
    if(!this.filmed){const e=document.createElement('canvas');e.width=e.height=2;this.filmed=new CanvasTexture(e);this.filmed.generateMipmaps=false}
    this.filmed.needsUpdate=true
    return this.filmed
  }
  resize(w:number,h:number){
    this.wide=w;this.tall=h
    const k=this.master?1:Math.min(1,Math.sqrt(limit/(w*h)))*this.pace.scale
    const [W,H]=fewer(w,h,k)
    this.canvas.width=W;this.canvas.height=H
    this.renderer.setViewport(0,0,W,H)
    this.lens.resize(W,H);this.hall.resize(W,H,this.light?.4:.5)
    this.air.size.value.set(W,H)
  }
  // Too slow, by the clock and not by name. First the floor's picture and the air
  // are drawn a little more coarsely, which nobody sees. Only then the whole
  // picture gets softer.
  private keepUp(time:number){
    if(this.master||!this.pace.late(performance.now(),time))return
    if(this.light)this.resize(this.wide,this.tall)
    else{this.pace.scale=1;this.lighter()}
  }
  lighter(){this.light=true;this.lens.light();this.resize(this.wide,this.tall)}
  // The hall itself, once.
  private *hang():Generator<Step>{
    // Type on a canvas is painted once: its typefaces have to be here before.
    let typed=false
    lettered(['900 40px Gotham','700 40px Gotham','600 40px Jet','500 40px Work','700 40px Caveat','500 40px Newsreader']).finally(()=>{typed=true})
    while(!typed)yield 'wait'
    const r=this.renderer,views=[[this.scene,this.probe,this.lens.stage],this.lights.view,...this.lens.views] as const
    yield* compile(r,views);yield* proof(r,views)
    this.set=true
  }
  private *build(p:Place,make?:Make):Generator<Step>{
    const load=make?undefined:finder(p.id)
    if(load){
      let over=false
      load().then(m=>{make=m.make;over=true},e=>{console.error('Station '+p.id,e);over=true})
      while(!over)yield 'wait'
    }
    p.surely?.close()
    const kit={...this.kit,...this.loads(p.surely=new Surely())}
    for(const one of p===this.guest?[make]:[make,standin(p.id)]){
      if(!one)continue
      let s:Station|undefined
      try{
        s=one(kit);p.early=s.early;p.late=s.late;yield 'work'
        yield* s.prepare()
        s.group.matrixAutoUpdate=false;s.group.matrix.copy(p.matrix)
        lift(s.group)
        const view=[s.group as unknown as Scene,this.probe,this.trial] as const
        this.canvas.dataset.station=p.id
        yield* compile(this.renderer,[view]);yield* proof(this.renderer,[view])
        s.group.visible=false;this.scene.add(s.group);p.station=s;p.ready=true
        if(p!==this.guest)this.host.says?.(at[p.id],s.says)
        return
      }catch(e){console.error('Station '+p.id+' could not be built',e)}
      // It failed, or somebody jumped on in the middle of it (see `drop`). It may
      // not have got far enough to clear up after itself.
      finally{if(s&&p.station!==s)try{s.dispose()}catch(e){console.error('Station '+p.id+' did not clear up',e)}}
    }
  }
  // The last one stays for as long as somebody looks at it.
  private span({id,early=over,late=reach[id]?.late??over}:Place){return [at[id]-early,id===ids[ids.length-1]?Infinity:at[id]+lasts[id]+late] as const}
  private wanted(time:number){
    if(this.only)return this.places.filter(p=>p.id===this.only)
    // What is seen now comes first: somebody may have jumped here.
    const now=(p:Place)=>{const [a,b]=this.span(p);return time>=a&&time<b?0:1}
    return this.places.filter(p=>{const [a,b]=this.span(p);return time>a-lead&&time<b+2}).sort((a,b)=>now(a)-now(b))
  }
  private drop(p:Place){
    p.surely?.close()
    p.steps?.return(undefined as never);p.steps=p.fits=p.surely=undefined;p.ready=false
    if(!p.station)return
    this.scene.remove(p.station.group);p.station.dispose();p.station=undefined
    for(const [id,l] of this.links)if(id===p.id||ids[ids.indexOf(id)+1]===p.id){this.scene.remove(l.root);l.dispose();this.links.delete(id)}
  }
  // One step of a place, undefined if it can't be built. When it stands, the page hears of
  // it, and only after the step: it draws at once, and may let go of this very place.
  private next(p:Place):Step|undefined{
    const next=(p.steps??=this.build(p)).next()
    if(!next.done)return next.value
    if(p.ready){this.host.arrived();return 'work'}
  }
  // One small piece of work. Says whether anything is left to do.
  step(time:number):Step|undefined{
    // While somebody is away on a visit, nothing else is built.
    if(this.lost||this.guest)return
    if(!this.set)return (this.opening.next().value as Step|undefined)??'work'
    const wanted=this.wanted(time)
    // One that turns out to be seen a little later than expected is kept.
    if(!this.master)for(const p of this.places)if((p.station||p.steps)&&!wanted.includes(p)&&!(time<at[p.id]&&time>at[p.id]-over-lead))this.drop(p)
    for(const p of wanted){
      const step=this.further(this.asks=p,time)
      if(step)return step
    }
  }
  private further(p:Place,time:number):Step|undefined{
    // Built, but does its art fit this shape? That is the step after the last one.
    if(!p.ready)return this.next(p)
    if(!this.fits(p)){
      const {width:w,height:h}=this.canvas,left=p.station!.turn!(w,h)
      if(left)return left
      p.fits=w+'x'+h
      // Now it can say what else it needs.
      return p.station!.step&&'work'
    }
    const [now,next]=this.low?this.stills(time):[time,time]
    return p.station!.step?.(now-at[p.id],next-at[p.id],!!this.master)
  }
  // The place that the last step was for. It may have been built long ago and only now need more.
  private asks?:Place
  // Was something for it lost on its way?
  get missing(){return !!this.asks?.surely?.missing}
  again(time:number){for(const p of this.wanted(time))p.surely?.again()}
  private fits(p:Place){return !p.station?.turn||p.fits===this.canvas.width+'x'+this.canvas.height}
  private stands(p:Place,time:number,fresh=false){return p.ready&&this.fits(p)&&(p.station!.whole?.(time-at[p.id],fresh)??true)}
  // Whether everything stands that this moment shows. Nothing helps a lost card. While the
  // film plays on, it is held up only for a place that is already seen. After a jump the
  // first picture has to be all it will be: nothing may turn up in it later.
  whole(time:number,low=false){
    this.low=low
    if(this.lost||this.guest)return true
    const on=time>=this.stood&&time-this.stood<1,shown=low?this.still(time):time
    const seen=(p:Place)=>{const [a,b]=this.span(p);return time>=a&&time<b}
    const soon=(p:Place)=>{const left=this.span(p)[0]-time;return left>0&&left<(heavy[p.id]??0)}
    const all=this.set&&this.wanted(time).every(p=>this.stands(p,shown,!on)||!this.only&&!seen(p)&&(on||!this.needs(shown,p)&&!soon(p)))
    if(all)this.stood=time;else if(!on)this.stood=NaN
    return all
  }
  // The last moment that stood. None yet, or somebody has jumped since.
  private stood=NaN
  // Without motion something else is seen than what the clock says.
  private low=false
  // Whether a place has a part in the picture of second `t`: it is seen itself, the camera is
  // still on its way from it or already on its way to it, or the red line runs between the two.
  private needs(t:number,p:Place){
    const i=this.places.indexOf(p),before=this.places[i-1],next=this.places[i+1],since=t-at[p.id]-lasts[p.id]
    const {early=over,late=over}=reach[p.id]??{},turns=(q:Place)=>joined.includes(q.id)?0:over
    if(t<at[p.id]){
      const red=before?.station?.red
      return at[p.id]-t<=Math.max(early,turns(p))||!!red?.leave&&t>at[before.id]+(red.from??lasts[before.id]-2)
    }
    if(since<0||!next)return true
    const red=next.station?.red
    return since<Math.max(late,turns(next),red?runs(next.station!):0)
  }
  // Seconds until something is seen that isn't ready yet.
  left(time:number){return Math.min(this.set?Infinity:-time,...this.wanted(time).filter(p=>!p.ready).map(p=>this.span(p)[0]-time))}
  // Everything that this moment needs, for a jump and for a render job.
  async ready(time:number){
    while(!this.lost&&!this.guest){
      const s=this.step(time)
      if(!s&&this.set&&this.wanted(time).every(p=>p.ready||p.steps&&!this.next(p)))return
      if(s==='wait')await new Promise<void>(go=>setTimeout(go,4))
    }
  }
  async everything(){for(const id of this.only?[this.only]:ids)await this.ready(at[id]+.01)}
  private frame(p:Place,time:number,low:boolean):Frame{
    const w=this.canvas.width,h=this.canvas.height,{id}=p
    return {...p===this.guest?{t:time,lasts:Infinity}:{t:time-at[id],lasts:lasts[id]},time,w,h,phone:upright(w,h),low}
  }
  // The camera of one station, in the world.
  private seen(p:Place,f:Frame):Watch{
    const v=p.station!.view(f),position=new Vector3(...v.position),target=new Vector3(...v.target)
    const focus=v.focus??position.distanceTo(target)
    position.applyMatrix4(p.matrix);target.applyMatrix4(p.matrix)
    return {position,ahead:target.sub(position).normalize(),fov:v.fov,roll:v.roll??0,focus,blur:v.blur??.35,hall:p.station!.hall?.(f)??1,plain:v.plain??0}
  }
  // Until when the line between two stations is drawn.
  private gone(a:Place,b:Place){return at[b.id]+Math.max(a.station!.late??over,runs(b.station!))}
  // From the end of one station to the start of the next the line runs on by
  // itself, low over the floor.
  private lead(a:Place,b:Place,time:number){
    const from=a.station?.red,to=b.station?.red
    if(!from?.leave||!to?.enter)return
    if(to.takes)return this.home(a,b,time)
    let l=this.links.get(a.id) as Line|undefined
    if(!l){
      const p=new Vector3(...from.leave).applyMatrix4(a.matrix),q=new Vector3(...to.enter).applyMatrix4(b.matrix),far=p.distanceTo(q)
      // It sways across its own way.
      const d=q.clone().sub(p).setY(0).normalize()
      const mid=(k:number,x:number,y:number)=>{const m=p.clone().lerp(q,k);return [m.x-x*d.z,Math.max(.03,mix(p.y,q.y,k)*.2+y),m.z+x*d.x] as const}
      const sway=Math.min(1.1,far*.09)*sat((far-4)/11)
      l=line(this.kit,{points:[p.toArray(),mid(.18,sway*.5,.10),mid(.4,-sway,.05),mid(.62,sway*.8,.07),mid(.84,-sway*.3,.05),q.toArray()],seed:ids.indexOf(a.id)+3,
        press:(m,all)=>mix(from.leaves??.017,to.enters??.017,m/all)/.017})
      lift(l.root);this.links.set(a.id,l);this.scene.add(l.root)
    }
    const t0=at[a.id]+(from.from??lasts[a.id]-2),t1=at[b.id]+(to.until??0),k=sat((time-t0)/Math.max(.1,t1-t0)),run=k*k*(3-2*k)*.6+k*.4
    // Its tail follows it into its end, or it would be gone from one picture to the next.
    const gone=this.gone(a,b)
    l.set(l.length*run,l.length*soft((time-gone+.9)/.9),0,1)
    if(k>0&&k<1)this.lights.spark(l.at(l.length*run),[1.4,.16,.06],.55)
  }
  // Into a painted place it does not stay behind: all of it runs into its end there.
  private home(a:Place,b:Place,time:number){
    const from=a.station!.red!,to=b.station!.red!,{behind}=from,sets=at[a.id]+(from.from??lasts[a.id]-2),there=at[b.id]+(to.until??0)
    if(!behind)return
    let l=this.links.get(a.id) as Thread|undefined
    if(!l){
      l=thread(this.kit,{leaves:from.leaves??.017,enters:to.enters??.017,leans:behind.leans,seed:ids.indexOf(a.id)+3})
      lift(l.root);this.links.set(a.id,l);this.scene.add(l.root)
    }
    if(time<=sets){l.root.visible=false;return}
    // While there is still a hall to see it lies in the hall, and moves with it. When the last
    // of that goes it has come to rest, and from then on it lies still in the picture. The
    // painting's own camera always knows where the end lies.
    const [shut,open]=to.opens??[0,0],slows=.6,late=Math.min(slows,Math.max(0,time-at[b.id]-open+slows))
    const rest=this.eye(this.look(Math.min(time,at[b.id]+open-slows)+late-late*late/(2*slows))!),now=this.eye(this.look(time)!),end=new Vector3(...to.enter!).applyMatrix4(b.matrix)
    const start=(p:Point)=>rest.spot(new Vector3(...p).applyMatrix4(a.matrix)),{w,h}=this.frame(b,time,false),goal=this.eye(this.seen(b,this.frame(b,time,false))).spot(end)
    l.pull(now,{from:start(behind.place),by:start(from.leave!),to:goal,comes:to.comes?.(w,h)??[1,0],time,sets,there,frees:at[a.id]+behind.at,takes:behind.for,gone:there+to.takes!})
    const own=behind.line?.root,through=soft((time-at[b.id]-shut)/Math.max(.1,open-shut))
    l.through(through);behind.line?.through(through)
    if(own?.parent){
      const up=own.parent;up.updateWorldMatrix(true,false);own.updateMatrix();own.matrixAutoUpdate=false
      own.matrix.premultiply(up.matrixWorld).premultiply(rest.back).premultiply(now.out).premultiply(up.matrixWorld.clone().invert())
      own.matrixWorldNeedsUpdate=true
    }
    if(time<there)this.lights.spark(l.tip,[1.4,.16,.06],.55)
  }
  // From places in the hall to places in the picture of one camera, and back.
  private eye({position,ahead,fov,roll}:Watch):Eye{
    const g=2*Math.tan(fov*Math.PI/360),up=new Vector3(Math.sin(roll),Math.cos(roll),0),v=new Vector3()
    const out=new Matrix4().lookAt(position,position.clone().add(ahead),up).setPosition(position).scale(new Vector3(g,g,1)),back=out.clone().invert()
    return {out,back,metre:1/g,spot(p){v.copy(p).applyMatrix4(back);return [-v.x/v.z,-v.y/v.z,-v.z]},place:([x,y,z],to)=>to.set(x*z,y*z,-z).applyMatrix4(out)}
  }
  // One more station in this same hall, with a clock of its own. The others go,
  // so that a tablet has room for it. A frame of the film ends the visit.
  async visit(make:Make,onStep?:(done:number)=>void):Promise<Visit>{
    this.leave()
    const p:Place={id:'visit' as StationId,matrix:new Matrix4(),ready:false},pause=(ms:number)=>new Promise<void>(go=>setTimeout(go,ms))
    this.guest=p
    while(!this.set){if(this.opening.next().value==='wait')await pause(4)}
    for(const one of this.places)this.drop(one)
    p.steps=this.build(p,make)
    for(let done=0,since=performance.now();;){
      if(this.guest!==p)throw new DOMException('The visit is over','AbortError')
      const next=p.steps.next()
      if(next.done)break
      onStep?.(++done)
      if(next.value==='wait'||performance.now()-since>8){await pause(next.value==='wait'?4:0);since=performance.now()}
    }
    if(!p.station){this.leave();throw Error('This place could not be built')}
    return {
      draw:(seconds,low=false)=>{
        if(this.guest!==p||this.lost)return
        if(!low)this.keepUp(seconds)
        this.draw(seconds,low)
      },
      leave:()=>{if(this.guest===p)this.leave()}
    }
  }
  private leave(){const p=this.guest;this.guest=undefined;if(p)this.drop(p)}
  frameAt(time:number,low=false){
    if(this.lost)return
    this.leave()
    if(!low&&this.set)this.keepUp(time)
    if(low)time=this.still(time)
    this.draw(time,low)
  }
  // Without motion: each station shows a few finished pictures.
  private still(time:number){return this.stills(time)[0]}
  // The one that is shown now, and the one after it.
  private stills(time:number){
    const p=this.places.findLast(p=>time>=at[p.id]&&(!this.only||p.id===this.only))??this.places[0],t=time-at[p.id],follows=this.only?undefined:this.places[this.places.indexOf(p)+1]
    const list=(p:Place)=>p.station?.stills??[[0,lasts[p.id]*.42],[lasts[p.id]*.5,lasts[p.id]*.9]] as const
    const mine=list(p),i=Math.max(0,mine.findLastIndex(([from])=>t>=from)),now=at[p.id]+mine[i][1]
    return [now,mine[i+1]?at[p.id]+mine[i+1][1]:follows?at[follows.id]+list(follows)[0][1]:now] as const
  }
  // Whose camera it is. Around a boundary it goes from one to the other.
  private look(time:number,low=false,alone?:Place):Watch|undefined{
    const index=Math.max(0,ids.findLastIndex(id=>time>=at[id]))
    const here=this.places[index],before=this.places[index-1],after=this.places[index+1]
    const take=(p:Place|undefined)=>p?.ready?this.seen(p,this.frame(p,time,low)):undefined
    if(alone)return take(alone)
    const since=time-at[here.id],left=at[here.id]+lasts[here.id]-time
    const back=before&&!joined.includes(here.id)&&since<over?before:undefined,on1=after&&!joined.includes(after.id)&&left<over?after:undefined
    const A=take(back??here),B=take(back?here:on1)
    const k=back?soft((since+over)/(2*over)):on1?soft((over-left)/(2*over)):0
    if(A&&B&&(back||on1))return {position:A.position.lerp(B.position,k),ahead:A.ahead.lerp(B.ahead,k).normalize(),fov:mix(A.fov,B.fov,k),roll:mix(A.roll,B.roll,k),
      focus:mix(A.focus,B.focus,k),blur:mix(A.blur,B.blur,k),hall:mix(A.hall,B.hall,k),plain:mix(A.plain,B.plain,k)}
    return A??B
  }
  private draw(time:number,low:boolean){
    const {camera:c,renderer:r,lights,air:a,hall,scene}=this
    a.now.value=time+100;lights.clear();this.kit.mirror.wanted=false;r.info.reset()
    const alone=this.guest??(this.only?this.places.find(p=>p.id===this.only):undefined)
    const on=(this.guest?[this.guest]:this.places).filter(p=>{
      const [from,to]=this.span(p),here=p.ready&&(alone?p===alone:time>=from&&time<to)
      if(p.station)p.station.group.visible=here
      return here
    })
    for(const p of on)p.station!.update(this.frame(p,time,low))
    const look=this.look(time,low,alone)??{position:new Vector3(0,1.5,3),ahead:new Vector3(0,0,-1),fov:40,roll:0,focus:5,blur:.3,hall:1,plain:0}
    c.fov=look.fov;c.aspect=this.canvas.width/this.canvas.height
    c.position.copy(look.position);c.up.set(Math.sin(look.roll),Math.cos(look.roll),0);c.lookAt(look.position.clone().add(look.ahead))
    c.updateProjectionMatrix();c.updateMatrixWorld()
    for(const l of this.links.values())l.root.visible=false
    if(!alone)this.places.forEach((p,i)=>{
      const next=this.places[i+1]
      if(p.ready&&next?.ready&&time>at[next.id]-lasts[p.id]&&time<this.gone(p,next))this.lead(p,next,time)
    })
    a.eye.value.copy(c.position);a.reach.value=Math.tan(c.fov*Math.PI/360)
    const shown=sat(look.hall)
    const lens:Look={focus:look.focus,aperture:.034*look.blur**2.2,widest:.024,bloom:.42,grain:1,edge:.62,split:1,haze:.052*shown,plain:look.plain}
    a.sharp.value.set(lens.focus,lens.aperture);a.widest.value=lens.widest;a.span.value.set(c.near,c.far)
    hall.follow(c.position,shown);this.dust.set(shown*(1-look.plain))
    // The scene is drawn three times. Where everything in it stands is worked out once.
    scene.updateMatrixWorld();scene.matrixWorldAutoUpdate=false
    lights.expose(r,c.position)
    hall.reflect(r,scene,c,this.kit.mirror.wanted)
    r.setRenderTarget(this.lens.stage);r.render(scene,c)
    // Once more, only what belongs after the lens.
    a.veil.value=1;a.behind.value=this.lens.stage.depthTexture;c.layers.set(3)
    r.setRenderTarget(this.lens.type);r.setClearColor(0,0);r.clear();r.autoClear=false;r.render(scene,c);r.autoClear=true;r.setClearColor(0,1)
    a.veil.value=0;a.behind.value=null;c.layers.set(0);c.layers.enable(1);scene.matrixWorldAutoUpdate=true
    this.lens.finish(lens,c,Math.round(time*24)%997)
  }
  dispose(){
    // After a loss nothing of ours is on the card any more. Let go of it first, or
    // it complains about each thing we give back.
    if(this.lost)this.renderer.forceContextLoss()
    this.leave()
    for(const p of this.places)this.drop(p)
    for(const l of this.links.values())l.dispose()
    this.scene.traverse((o:Object3D)=>{const m=o as Mesh;(m.geometry as BufferGeometry|undefined)?.dispose();for(const k of [m.material].flat() as (Material|undefined)[])k?.dispose()})
    this.filmed?.dispose();this.hall.dispose();this.dust.dispose();this.lens.dispose();this.lights.dispose()
    this.trial.depthTexture?.dispose();this.trial.dispose()
    if(!this.lost)this.renderer.forceContextLoss()
    this.renderer.dispose()
  }
}
export {end}
