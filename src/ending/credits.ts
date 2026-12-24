import {WebGLRenderer,PerspectiveCamera,Scene,Group,Texture,CanvasTexture,Vector3,Matrix4,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace,Color,
  type Object3D,type Mesh,type Material,type BufferGeometry} from 'three'
import {compile,proof,type Step} from '../overture/shaders.ts'
import {loadCels,decode} from '../overture/stream.ts'
import {mix,sat} from '../stage/math.ts'
import {Pace} from '../opus/pace.ts'
import {stations,at,lasts,credits as end,type StationId} from './timing.ts'
import type {Kit,Station,Frame,Make} from './station.ts'
import {finder} from './places.ts'
import {standin} from './standin.ts'
import {leads,joined,over} from './path.ts'
import {Lights} from './world/light.ts'
import {air} from './world/air.ts'
import {Lens,type Look} from './world/lens.ts'
import {Hall} from './world/hall.ts'
import {Dust} from './world/dust.ts'
import {line,type Line} from './world/line.ts'
import {lift} from './world/type.ts'

const ids=stations.map(([id])=>id)
const soft=(x:number)=>{const t=sat(x);return t*t*t*(t*(t*6-15)+10)}
// More pixels than a full HD picture has are not worth their time on a laptop.
const limit=1920*1200
// This long before a station is seen, its work begins.
const lead=17
interface Place{
  id:StationId
  matrix:Matrix4
  station?:Station
  steps?:Generator<Step>
  ready:boolean
}
export interface Host{
  // The finished film at any second of the live player's clock.
  film(seconds:number,w:number,h:number):HTMLCanvasElement|undefined
  // A picture has arrived that a waiting frame could use.
  arrived():void
}

export class Credits{
  readonly renderer:WebGLRenderer
  readonly camera=new PerspectiveCamera(40,1,.05,260)
  // Sees every layer, for compiling and first draws.
  private readonly probe=new PerspectiveCamera(40,1,.05,260)
  readonly scene=new Scene()
  readonly lights=new Lights()
  readonly air=air()
  readonly lens:Lens
  readonly hall:Hall
  readonly dust:Dust
  readonly kit:Kit
  private readonly places:Place[]
  private readonly links=new Map<StationId,Line>()
  private readonly opening:Generator<Step>
  private set=false
  private readonly pace=new Pace
  private filmed?:CanvasTexture
  private lost=false
  private wide=1
  private tall=1
  constructor(readonly canvas:HTMLCanvasElement,private readonly host:Host,private readonly master=false,private readonly only?:StationId){
    const context=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:master,powerPreference:'high-performance'})
    if(!context)throw Error('The credits need WebGL 2')
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.lost=true})
    const r=this.renderer=new WebGLRenderer({canvas,context,alpha:false,antialias:false,preserveDrawingBuffer:master,powerPreference:'high-performance'})
    r.setClearColor(new Color(0,0,0),1);r.info.autoReset=false
    this.lens=new Lens(r,this.lights,this.air,master)
    this.hall=new Hall(this.lights,this.air);this.dust=new Dust(this.lights,this.air)
    this.scene.add(this.hall.group,this.dust.points)
    this.camera.layers.enable(1);this.probe.layers.enableAll()
    this.kit={renderer:r,camera:this.camera,lights:this.lights,air:this.air,
      picture:path=>this.picture(path),texture:path=>this.texture(path),
      mirror:{picture:this.hall.target.texture,depth:this.hall.target.depthTexture!,from:this.hall.from,wanted:false},film:(s,w,h)=>this.film(s,w,h)}
    const m=new Matrix4()
    this.places=[...ids,...only&&!ids.includes(only)?[only]:[]].map(id=>{
      const place:Place={id,matrix:only?new Matrix4():m.clone(),ready:false},[x,z,turn]=leads[id]??[0,0,0]
      m.multiply(new Matrix4().makeRotationY(turn).setPosition(x,0,z))
      return place
    })
    this.opening=this.hang()
  }
  private async picture(path:string){
    const cut=path.lastIndexOf('/'),dot=path.lastIndexOf('.'),name=path.slice(cut+1,dot)
    const found=await loadCels(path.slice(0,cut),[name],path.slice(dot+1) as 'webp')
    await decode(found[name])
    return found[name]
  }
  // Decoded off the page's own thread, sent to the card in a step of its own.
  private *texture(path:string):Generator<Step,Texture>{
    let bitmap:ImageBitmap|undefined,failed:unknown
    this.picture(path).then(i=>createImageBitmap(i,{imageOrientation:'flipY',premultiplyAlpha:'none'})).then(b=>{bitmap=b},e=>{failed=e??Error(path)})
    while(!bitmap){if(failed)throw failed;yield 'wait'}
    const t=new Texture(bitmap),{width,height}=bitmap
    t.flipY=false;t.colorSpace=SRGBColorSpace;t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;t.anisotropy=8;t.needsUpdate=true
    this.renderer.initTexture(t);(t.source as {data:unknown}).data={width,height};bitmap.close()
    yield 'work'
    return t
  }
  private film(seconds:number,w:number,h:number){
    const c=this.host.film(seconds,Math.round(w),Math.round(h))
    if(c&&(!this.filmed||this.filmed.image!==c||this.filmed.userData.size!==c.width+'x'+c.height)){
      this.filmed?.dispose()
      this.filmed=new CanvasTexture(c);this.filmed.generateMipmaps=false;this.filmed.minFilter=LinearFilter;this.filmed.userData.size=c.width+'x'+c.height
    }
    if(!this.filmed){const e=document.createElement('canvas');e.width=e.height=2;this.filmed=new CanvasTexture(e);this.filmed.generateMipmaps=false}
    this.filmed.needsUpdate=true
    return this.filmed
  }
  resize(w:number,h:number){
    this.wide=w;this.tall=h
    const k=this.master?1:Math.min(1,Math.sqrt(limit/(w*h)))*this.pace.scale
    const W=Math.round(w*k),H=Math.round(h*k)
    this.canvas.width=W;this.canvas.height=H
    this.renderer.setViewport(0,0,W,H)
    this.lens.resize(W,H);this.hall.resize(W,H)
    this.air.size.value.set(W,H)
  }
  // The hall itself, once.
  private *hang():Generator<Step>{
    // Type on a canvas is painted once: its typefaces have to be here before.
    let typed=false
    Promise.all(['900 40px Gotham','700 40px Gotham','600 40px Jet','500 40px Work','700 40px Caveat','500 40px Newsreader'].map(f=>document.fonts.load(f))).finally(()=>{typed=true})
    while(!typed)yield 'wait'
    const r=this.renderer,views=[[this.scene,this.probe,this.lens.stage],this.lights.view,...this.lens.views] as const
    yield* compile(r,views);yield* proof(r,views)
    this.set=true
  }
  private *build(p:Place):Generator<Step>{
    let make:Make|undefined
    const load=finder(p.id)
    if(load){
      let over=false
      load().then(m=>{make=m.make;over=true},e=>{console.error('Station '+p.id,e);over=true})
      while(!over)yield 'wait'
    }
    for(const one of [make,standin(p.id)]){
      if(!one)continue
      let s:Station|undefined
      try{
        s=one(this.kit);yield 'work'
        yield* s.prepare()
        s.group.matrixAutoUpdate=false;s.group.matrix.copy(p.matrix)
        lift(s.group)
        const view=[s.group as unknown as Scene,this.probe,this.lens.stage] as const
        yield* compile(this.renderer,[view]);yield* proof(this.renderer,[view])
        s.group.visible=false;this.scene.add(s.group);p.station=s;p.ready=true
        this.host.arrived()
        return
      }catch(e){console.error('Station '+p.id+' could not be built',e);s?.dispose()}
    }
  }
  private span({id,station:s}:Place){return [at[id]-(s?.early??over),at[id]+lasts[id]+(s?.late??over)] as const}
  private wanted(time:number){
    if(this.only)return this.places.filter(p=>p.id===this.only)
    return this.places.filter(p=>{const [a,b]=this.span(p);return time>a-lead&&time<b+2})
  }
  private drop(p:Place){
    p.steps=undefined;p.ready=false
    if(!p.station)return
    this.scene.remove(p.station.group);p.station.dispose();p.station=undefined
    for(const [id,l] of this.links)if(id===p.id||ids[ids.indexOf(id)+1]===p.id){this.scene.remove(l.root);l.dispose();this.links.delete(id)}
  }
  // One small piece of work. Says whether anything is left to do.
  step(time:number):Step|undefined{
    if(this.lost)return
    if(!this.set)return this.opening.next().value as Step|undefined
    const wanted=this.wanted(time)
    if(!this.master)for(const p of this.places)if((p.station||p.steps)&&!wanted.includes(p))this.drop(p)
    for(const p of wanted)if(!p.ready){
      const next=(p.steps??=this.build(p)).next()
      if(!next.done)return next.value
    }
  }
  // Everything that this moment needs, for a jump and for a render job.
  async ready(time:number){
    for(;;){
      const s=this.step(time)
      if(!s&&this.set&&this.wanted(time).every(p=>p.ready||p.steps?.next().done))return
      if(s==='wait')await new Promise<void>(go=>setTimeout(go,4))
    }
  }
  async everything(){for(const id of this.only?[this.only]:ids)await this.ready(at[id]+.01)}
  private frame(id:StationId,time:number,low:boolean):Frame{
    const w=this.canvas.width,h=this.canvas.height
    return {t:time-at[id],lasts:lasts[id],time,w,h,phone:w/h<1,low}
  }
  // The camera of one station, in the world.
  private seen(p:Place,f:Frame){
    const v=p.station!.view(f),position=new Vector3(...v.position),target=new Vector3(...v.target)
    const focus=v.focus??position.distanceTo(target)
    position.applyMatrix4(p.matrix);target.applyMatrix4(p.matrix)
    return {position,ahead:target.sub(position).normalize(),fov:v.fov,roll:v.roll??0,focus,blur:v.blur??.35,hall:p.station!.hall?.(f)??1,plain:v.plain??0}
  }
  // From the end of one station to the start of the next the line runs on by
  // itself, low over the floor.
  private lead(a:Place,b:Place,time:number){
    const from=a.station?.red,to=b.station?.red
    if(!from?.leave||!to?.enter)return
    let l=this.links.get(a.id)
    if(!l){
      const p=new Vector3(...from.leave).applyMatrix4(a.matrix),q=new Vector3(...to.enter).applyMatrix4(b.matrix),far=p.distanceTo(q)
      const mid=(k:number,x:number,y:number)=>{const m=p.clone().lerp(q,k);return [m.x+x,Math.max(.03,mix(p.y,q.y,k)*.2+y),m.z] as const}
      const sway=Math.min(1.1,far*.09)
      l=line(this.kit,{points:[p.toArray(),mid(.18,sway*.5,.10),mid(.4,-sway,.05),mid(.62,sway*.8,.07),mid(.84,-sway*.3,.05),q.toArray()],seed:ids.indexOf(a.id)+3})
      lift(l.root);this.links.set(a.id,l);this.scene.add(l.root)
    }
    const t0=at[a.id]+(from.from??lasts[a.id]-2),t1=at[b.id]+(to.until??0),k=sat((time-t0)/Math.max(.1,t1-t0)),run=k*k*(3-2*k)*.6+k*.4
    // Into a place without a floor it does not stay behind: its tail comes along.
    const tail=(b.station!.hall?.(this.frame(b.id,t1,false))??1)<.02?soft((time-t1+1.1)/1.5):0
    l.set(l.length*run,l.length*tail,0,1)
    if(k>0&&k<1)this.lights.spark(l.at(l.length*run),[1.4,.16,.06],.55)
  }
  frameAt(time:number,low=false){
    if(this.lost)return
    if(!low&&!this.master&&this.set&&this.pace.late(performance.now(),time))this.resize(this.wide,this.tall)
    if(low)time=this.still(time)
    this.draw(time,low)
  }
  // Without motion: each station shows a few finished pictures.
  private still(time:number){
    const p=this.places.findLast(p=>time>=at[p.id]&&(!this.only||p.id===this.only))??this.places[0],t=time-at[p.id],long=lasts[p.id]
    const list=p.station?.stills??[[0,long*.42],[long*.5,long*.9]]
    return at[p.id]+(list.findLast(([from])=>t>=from)??list[0])[1]
  }
  private draw(time:number,low:boolean){
    const {camera:c,renderer:r,lights,air:a,hall,scene}=this
    a.now.value=time+100;lights.clear();this.kit.mirror.wanted=false;r.info.reset()
    const on=this.places.filter(p=>{
      const [from,to]=this.span(p),here=p.ready&&(this.only?p.id===this.only:time>=from&&time<to)
      if(p.station)p.station.group.visible=here
      return here
    })
    for(const p of on)p.station!.update(this.frame(p.id,time,low))
    for(const l of this.links.values())l.root.visible=false
    if(!this.only)this.places.forEach((p,i)=>{
      const next=this.places[i+1]
      if(p.ready&&next?.ready&&time>at[next.id]-lasts[p.id]&&time<at[next.id]+Math.max(p.station!.late??over,(next.station!.red?.until??0)+.5))this.lead(p,next,time)
    })
    // Whose camera it is. Around a boundary it goes from one to the other.
    let index=Math.max(0,ids.findLastIndex(id=>time>=at[id]))
    if(this.only)index=this.places.findIndex(p=>p.id===this.only)
    const here=this.places[index],before=this.places[index-1],after=this.places[index+1]
    let look:ReturnType<Credits['seen']>|undefined
    const take=(p:Place|undefined)=>p?.ready?this.seen(p,this.frame(p.id,time,low)):undefined
    if(this.only)look=take(here)
    else{
      const since=time-at[here.id],left=at[here.id]+lasts[here.id]-time
      const back=before&&!joined.includes(here.id)&&since<over?before:undefined,on1=after&&!joined.includes(after.id)&&left<over?after:undefined
      const A=take(back??here),B=take(back?here:on1)
      const k=back?soft((since+over)/(2*over)):on1?soft((over-left)/(2*over)):0
      if(A&&B&&(back||on1))look={position:A.position.lerp(B.position,k),ahead:A.ahead.lerp(B.ahead,k).normalize(),fov:mix(A.fov,B.fov,k),roll:mix(A.roll,B.roll,k),
        focus:mix(A.focus,B.focus,k),blur:mix(A.blur,B.blur,k),hall:mix(A.hall,B.hall,k),plain:mix(A.plain,B.plain,k)}
      else look=A??B
    }
    look??={position:new Vector3(0,1.5,3),ahead:new Vector3(0,0,-1),fov:40,roll:0,focus:5,blur:.3,hall:1,plain:0}
    c.fov=look.fov;c.aspect=this.canvas.width/this.canvas.height
    c.position.copy(look.position);c.up.set(Math.sin(look.roll),Math.cos(look.roll),0);c.lookAt(look.position.clone().add(look.ahead))
    c.updateProjectionMatrix();c.updateMatrixWorld()
    a.eye.value.copy(c.position);a.reach.value=Math.tan(c.fov*Math.PI/360)
    const shown=sat(look.hall)
    const lens:Look={focus:look.focus,aperture:.034*look.blur**2.2,widest:.024,bloom:.42,grain:1,edge:.62,split:1,haze:.052*shown,plain:look.plain}
    a.sharp.value.set(lens.focus,lens.aperture);a.widest.value=lens.widest;a.span.value.set(c.near,c.far)
    hall.follow(c.position,shown);this.dust.set(shown*(1-look.plain))
    scene.updateMatrixWorld()
    lights.expose(r,c.position)
    hall.reflect(r,scene,c,this.kit.mirror.wanted)
    r.setRenderTarget(this.lens.stage);r.render(scene,c)
    // Once more, only what belongs after the lens.
    a.veil.value=1;a.behind.value=this.lens.stage.depthTexture;c.layers.set(3)
    r.setRenderTarget(this.lens.type);r.setClearColor(0,0);r.clear();r.autoClear=false;r.render(scene,c);r.autoClear=true;r.setClearColor(0,1)
    a.veil.value=0;a.behind.value=null;c.layers.set(0);c.layers.enable(1)
    this.lens.finish(lens,c,Math.round(time*24)%997)
  }
  dispose(){
    for(const p of this.places)this.drop(p)
    for(const l of this.links.values())l.dispose()
    this.scene.traverse((o:Object3D)=>{const m=o as Mesh;(m.geometry as BufferGeometry|undefined)?.dispose();for(const k of [m.material].flat() as (Material|undefined)[])k?.dispose()})
    this.filmed?.dispose();this.hall.dispose();this.dust.dispose();this.lens.dispose();this.lights.dispose()
    this.renderer.forceContextLoss();this.renderer.dispose()
  }
}
export {end}
