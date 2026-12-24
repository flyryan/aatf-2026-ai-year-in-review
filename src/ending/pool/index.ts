import * as T from 'three'
import type {Frame,Kit,Make,Point,Station,View} from '../station.ts'
import {screenVertex} from '../../september/entrance.ts'
import {meniscus} from '../../september/breach.ts'
import {surfaceTime} from '../../september/ascent.ts'
import {decode,loadCels} from '../../overture/stream.ts'
import {mix,smooth,sat} from '../../stage/math.ts'
import {travel} from '../../september/camera.ts'
import type {Step} from '../../overture/shaders.ts'
import {Flight,type Plates} from './flight.ts'
import {readBlend,type Blend} from './blend.ts'
import {under as toLibrary} from './plan.ts'
import {beats,filmTime} from './clock.ts'
import {drops,waterMaterial,type Drop} from './water.ts'
import {drip} from './drip.ts'
import {landings} from '../snow/landings.ts'
import {leads} from '../path.ts'
import {pane,type Pane} from '../world/pane.ts'
import {writing,type Note} from '../world/note.ts'
import {label,lettering,clock,type Label,type Clock} from '../world/label.ts'
import {line,type Line} from '../world/line.ts'
import {tone} from '../world/glsl.ts'

// Single frames of the study clip. We walk between them as they come up; the
// last one, where it went wrong, stays in front of us.
const last=3
const wide=[[-1.95,-3.5,.40],[1.95,-5.6,-.38],[-2.1,-8.3,.36],[-1.0,-14.4,.04]] as const
const tall=[[-.22,-3.7,.10],[.2,-6.4,-.10],[-.2,-10.2,.10],[0,-14.4,0]] as const
// How bright each one hangs, and when it goes back under.
const shine=[1,.62,.9,1],sinks=[3.15,4.45,5.05]
const size=(i:number)=>i===last?[3.3,1.856,1.78] as const:[2.8,1.575,1.5] as const
// Real flakes of the snow before touch the water here.
const touched:Drop[]=landings.filter(({x,z})=>Math.abs(x)<2.6&&z>-5&&z<2.2).sort((a,b)=>Math.abs(a.x)-Math.abs(b.x)).slice(0,8)
  .map(l=>({...l,size:.55}))
const rings=(phone:boolean):Drop[]=>[...(phone?tall:wide).map(([x,z],i)=>({x,z:z+.1,t:beats.prints[i]-.3,size:1.6})),
  {x:.35,z:-12.75,t:beats.under-.5,size:2.2},...touched]

// The way down to the plan and past it. First in the metres of his pool, then
// in the library's: everything hangs head down there, and so do we.
const there=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyMatrix4(toLibrary)
const near=[[11.4,-1.4,5.2,-4.6],[12.8,-1.15,2.6,-2.9],[13.5,-1.1,1.22,-1.9],[15.1,-1.95,1.0,-.95]] as const
const inside=(t:number)=>there(...[1,2,3].map(k=>travel(t,near.map(a=>[a[0],a[k]]))) as [number,number,number])
const seenThere=(t:number,phone:boolean)=>there(travel(t,[[13.5,.02],[15.1,phone?.02:-.3]]),travel(t,[[12.8,0],[13.8,.12]]),travel(t,[[11.4,.1],[13.5,.72],[15.1,1.35]]))
function outer(t:number,phone:boolean){
  const d=phone?186:127,turn=-1.45+.10*(t-15),low=.26
  const ring=new T.Vector3(d*Math.cos(low)*Math.sin(turn),9-d*Math.sin(low),d*Math.cos(low)*Math.cos(turn)),middle=new T.Vector3(0,9,0)
  const out=smooth(15,15.7,t),fall=smooth(16.8,17.55,t)
  const at=inside(t).lerp(ring,out**1.6).lerp(new T.Vector3(3,22,2),fall)
  const to=seenThere(t,phone).lerp(middle,out).lerp(new T.Vector3(0,-6,0),fall)
  // Its name stands beside it, upright below it.
  const aside=out*(1-fall)
  return {at,to,beside:phone?[0,-.10*aside]:[-.21*aside,0],fov:mix(mix(50,44,out),74,fall)*(phone?mix(1.38,1,out*(1-fall)):1)}
}

// It came out over there, on the floor on our side of the rail.
const arrow:Point[]=[[820,548],[806,470],[748,404],[662,384],[572,412],[500,484],[458,570],[446,606],[424,520],[446,606],[520,556]]
  .map(([x,y]):Point=>[(x/1280-.5)*3.3,(.5-y/720)*1.856,.045])
// How the night of December 19 went, on Astra's own clock: the clip, a look at it, the note, the plan, the first version.
// It changes once for each of them: a running clock would flicker beside words that have to be read.
const night=[[-9,131],[beats.note-.1,137],[13,152],[17.3,169]]
function clockAt(t:number,phone:boolean){
  // Upright the first time comes later, so it stays a little longer.
  const m=night.findLast(([from,m])=>t>=from+(phone&&m===137?.3:0))?.[1]??131
  return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+' AM'
}

// Pane and note stand side by side: a squarer picture has to be as wide.
const across=(shape:number)=>2*Math.atan(Math.tan(21*Math.PI/180)*Math.max(1,16/9/shape))*180/Math.PI

class Pool implements Station{
  readonly group=new T.Group()
  readonly late=2.9
  readonly red={enter:[0,.012,.9] as Point,until:.1,leave:[.6,.012,-23.4] as Point,from:30.8}
  readonly stills=[[0,2.6],[4.2,10],[12.8,14.6],[15.4,16.3],[17,18.5],[20,23.7],[25.2,28.4]] as const
  readonly says=[
    [beats.shot,'One shot: down the whirlpool, up through the pool.'],
    [beats.prints[1],'2:11 AM. Single frames of a study clip rise out of black water. In the last one the camera comes up on the wrong side, behind Skunky.'],
    [beats.note,'Ryan’s note, 2:17 AM: You may need to 3D model that to see it, or generate a video. That sweep around is a major 3D shift.'],
    [beats.plan,'The room in Blender, to plan the camera, 2:32 AM. A gold curve shows its way up through the pool and around the rail.'],
    [beats.first,'First version in code, 2:49 AM.'],
    [beats.line,'The water runs down the picture. Below it is the plan, above it the film, in the same place.'],
    [26.6,'In the film: the camera has come up in front of Skunky and swept around the rail.']
  ] as const
  private flight?:Flight
  private stage=new T.Group()
  private water:T.ShaderMaterial
  private prints:{pane:Pane,drip:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,name:Label}[]=[]
  private notes:Note[]=[]
  // Everything that has to be given back, from the moment it exists.
  private own:{dispose():void}[]=[]
  private night?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private arrow?:Line
  private thread?:Line
  private pull?:Line
  private shots:Label[]=[]
  private labels:Record<'blender'|'first'|'film',Label>|undefined
  private clock?:Clock
  private pane:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private sink:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private eye=new T.PerspectiveCamera()
  private mix=new T.PerspectiveCamera()
  private full=new T.WebGLRenderTarget(4,4,{depthBuffer:false})
  private sent:T.Texture[]=[]
  private u={scene:{value:null as T.Texture|null},seconds:{value:0},ratio:{value:1},alpha:{value:1},
    // The part of the picture that keeps quiet behind words, and the light of the lamps.
    hush:{value:new T.Vector4(0,0,1,1)},quiet:{value:0},ground:{value:0},warm:{value:0},wet:{value:1}}
  constructor(private kit:Kit){
    this.water=waterMaterial(kit)
    const full=(fragmentShader:string,uniforms:Record<string,T.IUniform>,order:number)=>{
      const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:screenVertex,fragmentShader,
        depthTest:false,depthWrite:false,transparent:true}))
      mesh.frustumCulled=false;mesh.renderOrder=order;mesh.visible=false
      return mesh
    }
    this.pane=full(tone+`varying vec2 xy;uniform sampler2D scene;uniform float alpha,quiet,ground,warm;uniform vec4 hush;void main(){
      vec3 c=texture2D(scene,xy*.5+.5).rgb;
      vec2 d=(xy-hush.xy)/hush.zw;
      c*=1.-quiet*exp(-pow(dot(d,d),1.5));
      // Night comes up from below, so that words stand on nothing.
      c*=1.-ground*(1.-smoothstep(-.44,.04,xy.y));
      vec2 w=(xy-vec2(.22,-.62))*vec2(1.,1.5);
      c+=c*warm*vec3(1.25,.66,.22)*exp(-dot(w,w)*1.6);
      gl_FragColor=vec4(light(c),alpha);}`,this.u,1)
    this.sink=full(tone.replace(/vec3 light\(/,'vec3 linear(')+meniscus.replace('wet*.52','wet*.24').replace('gl_FragColor=vec4(through,1.);','gl_FragColor=vec4(linear(through),smoothstep(-.035,.004,d)*wet_);').replace('uniform float ratio;','uniform float ratio;uniform float wet_;'),{...this.u,wet_:this.u.wet},2)
    this.group.add(this.stage,this.pane,this.sink)
  }
  *prepare():Generator<Step>{
    let found:[Record<string,HTMLImageElement>,Blend,...HTMLImageElement[]]|undefined,failed:unknown
    Promise.all([loadCels('september',['stack','dome','portrait','coat','paw','witness']).then(async p=>{await Promise.all(Object.values(p).map(decode));return p}),
      readBlend(),...['study-1','study-2','study-3','study-4','first'].map(n=>this.kit.picture(`ending/pool/${n}.webp`))])
      .then(all=>{found=all as typeof found},e=>{failed=e??Error('pool')})
    while(!found){if(failed)throw failed;yield 'wait'}
    const [plates,blend,...pictures]=found
    yield 'work'
    this.flight=new Flight(this.kit,this.kit.renderer,plates as Plates,blend)
    yield 'work'
    const {x,y}=this.kit.air.size.value
    this.full.setSize(x,y)
    yield* this.flight.prepare(pictures[last+1],this.full)
    yield* this.build(pictures)
  }
  private *build(pictures:HTMLImageElement[]):Generator<Step>{
    const {kit}=this
    const lake=new T.Mesh(new T.PlaneGeometry(60,60),this.water)
    lake.rotation.x=-Math.PI/2;lake.position.set(0,.002,-14);lake.layers.set(1)
    this.stage.add(lake)
    for(let i=0;i<=last;i++){
      const [w,h,height]=size(i),picture=yield* kit.send(pictures[i])
      this.sent.push(picture)
      const p=pane(kit,{picture,w,h,height})
      const d=drip(w,h,i);d.position.z=.032
      const name=label(kit,{text:'Study clip',size:.1});name.root.position.set(-w/2+.02,h/2+.07,.03)
      p.root.add(d,name.root);p.root.rotation.order='YXZ'
      this.prints.push({pane:p,drip:d,name});this.stage.add(p.root)
      yield 'work'
    }
    this.arrow=line(kit,{points:arrow,width:.030,unrest:.35,sharp:true});this.prints[last].pane.root.add(this.arrow.root)
    // From the snow over the water, and up to where the note begins.
    this.thread=line(kit,{points:[[0,.012,.9],[.25,.03,-1.4],[-.3,.03,-4],[.3,.03,-6.6],[-.2,.03,-9.2],[.45,.04,-11.6],[.9,.5,-13.6],[.90,1.7,-14.36],[.94,2.38,-14.4]],width:.017,seed:5})
    this.pull=line(kit,{points:[[3.42,1.10,-14.4],[3.55,.78,-14.2],[2.7,.42,-13.8],[1.3,.26,-13.3],[.5,.02,-12.85],[.36,-.7,-12.75]],width:.019,seed:8})
    this.stage.add(this.thread.root,this.pull.root)
    yield 'work'
    const shot=(size:number,x:number,y:number,z:number)=>function*(this:Pool){
      const l=yield* lettering(kit,{text:['One shot:','down the whirlpool,','up through the pool.'],size,font:'900 Gotham',leading:1.18})
      l.root.position.set(x,y,z);l.set(0);this.shots.push(l);this.stage.add(l.root)
    }.call(this)
    yield* shot(.30,.02,2.06,-4.4);yield* shot(.20,-1.13,3.0,-3.7)
    const text='You may need to 3D model that to see it, or generate a video. That sweep around is a major 3D shift.'
    const w=yield* writing(kit,{text,width:5,size:.36,rows:['You may need to 3D model','that to see it, or generate','a video. That sweep around','is a major 3D shift.']})
    this.own.push(w);w.root.position.set(.92,2.42,-14.4)
    const n=yield* writing(kit,{text,width:4,size:.33,rows:['You may need to','3D model that to see it,','or generate a video.','That sweep around','is a major 3D shift.']})
    this.own.push(n);n.root.position.set(-1.5,4.55,-14.4)
    this.notes=[w,n]
    // The lit windows far behind it go quiet while it is read.
    this.night=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{on:{value:0}},
      vertexShader:'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 at;uniform float on;void main(){float a=on*(1.-smoothstep(.45,1.,length(pow(abs(at),vec2(1.5)))));gl_FragColor=vec4(.0022,.0034,.0068,a);}'}))
    this.night.renderOrder=-1;this.stage.add(this.night)
    yield 'work'
    const own=this.own,say=function*(text:string|string[]){const l=yield* lettering(kit,{text,size:.1});own.push(l);return l}
    this.labels={blender:yield* say(['The room in Blender,','to plan the camera']),first:yield* say('First version in code'),film:yield* say('In the film')}
    this.clock=clock(kit,{size:.12})
    for(const l of [...this.notes,...Object.values(this.labels)])l.set(0)
    this.clock.set('',0)
    this.group.add(...this.notes.map(n=>n.root),...Object.values(this.labels).map(l=>l.root),this.clock.root)
    const {lights}=this.flight!
    lights.visible=false;this.group.add(lights)
    yield 'work'
  }
  view({t,w,h,phone}:Frame):View{
    if(t>=beats.plan){
      // From here on we stand where the next station begins.
      const k=Math.max(0,t-30.4)
      return {position:[0,1.6,leads.pool[1]+2.6-.3125*k],target:[0,1.55-.219*k,leads.pool[1]-10],fov:phone?66:40,plain:1,focus:3,blur:0}
    }
    const z=travel(t,phone?[[-1.6,3.4],[0,2.5],[2.8,1.9],[3.6,.7],[4.3,-2.1],[5,-5.2],[5.7,-6.9],[6.3,-7.2],[11.5,-7.4],[12.25,-10.3],[13.2,-12.6]]
      :[[-1.6,3.4],[0,2.3],[2.8,1.65],[3.6,.4],[4.3,-2.8],[5,-6.2],[5.7,-8],[6.3,-8.35],[11.5,-8.5],[12.25,-11.1],[13.2,-12.6]])
    const x=travel(t,phone?[[-1.6,.3],[0,-.05],[2.8,-.1],[4.3,.05],[5.8,0],[11.2,0],[13.2,.35]]
      :[[-1.6,.3],[0,-.2],[2.8,-.2],[3.8,-.1],[4.6,.25],[5.8,.64],[11.2,.65],[13.2,.35]])
    const y=travel(t,[[-1.6,1.5],[1,phone?1.7:1.4],[3.4,phone?1.7:1.4],[6,phone?2.3:1.6],[11.5,phone?2.34:1.64],[12.25,phone?1.25:1.1],[12.8,.17],[13.2,-.35]])
    const down=Math.min(1,travel(t,[[11.55,0],[12.4,1],[13.2,1]]))
    const tx=travel(t,phone?[[-1.6,0],[0,-.1],[2.9,-.15],[4,.12],[4.7,-.12],[5.6,0],[11.2,0]]
      :[[-1.6,.1],[0,-.2],[2.9,-.16],[3.9,.75],[4.7,-.5],[5.8,.72],[11.2,.73]])
    const ty=travel(t,[[-1.6,.9],[1,phone?1.95:1.42],[3.4,phone?1.95:1.42],[5.9,phone?2.5:1.66],[11.5,phone?2.52:1.68]])
    const d=5.1,a=down*1.18
    return {position:[x,y,z],target:[mix(tx,x+.02,down),y+(ty-y)*(1-down)-Math.sin(a)*d,z-Math.cos(a)*d],fov:phone?56:across(w/h),
      focus:t<3.6?(phone?5.6:6):phone&&t>5?7.1:5.6,blur:.30*smooth(3.2,4,t)*(1-smooth(phone?11.2:11.6,phone?12:12.5,t)),plain:smooth(12.5,13,t)}
  }
  hall({t}:Frame){return 1-smooth(12.85,13.2,t)}
  update(f:Frame){
    const {t,w,h}=f,{flight}=this
    if(!flight)return
    const above=t<13.22,gone=1-smooth(29.6,31.6,t)
    this.stage.visible=above
    this.u.ratio.value=w/h
    this.pane.visible=this.sink.visible=false
    if(t>11.6&&gone>0){flight.resize(w,h);this.dive(f)}
    if(!f.low)flight.warm(t)
    if(above)this.shore(f)
    flight.lights.visible=t>beats.loose-.3
    if(flight.lights.visible)flight.light(t,w,h)
    if(t>=beats.under&&gone>0){
      this.u.alpha.value=gone
      this.u.warm.value=.9*smooth(28.7,30.2,t)
      if(flight.output.scene.value===null){
        const r=this.kit.renderer
        this.full.setSize(w,h)
        r.setRenderTarget(this.full);r.render(flight.surfaceScene,this.eye);r.setRenderTarget(null)
        this.u.scene.value=this.full.texture
        this.pane.visible=true
      }else{
        this.u.scene.value=flight.output.scene.value
        // Above the line we still see through the water's skin, below it we are in it.
        this.pane.visible=true
        this.u.seconds.value=surfaceTime+Math.max(-.17,.14-.9*(t-beats.under));this.u.wet.value=1-smooth(13.1,13.55,t)
        this.sink.visible=t<13.55
      }
    }
    this.speak(f)
  }
  private dive({t,w,h,phone}:Frame){
    const flight=this.flight!
    if(t>=17.5){flight.draw(t);return}
    const o=outer(t,phone),c=flight.outside(o.at,o.to,Math.min(104,o.fov),o.beside),k=smooth(16.85,17.5,t)
    if(k<=0){flight.draw(t,c);return}
    const m=this.mix;m.copy(c)
    const real=flight.inside(filmTime(t,w/h)),v=real.view!
    const p=m.position.clone().lerp(real.position,k),q=m.quaternion.clone().slerp(real.quaternion,phone?smooth(17.06,17.5,t):k),fov=mix(m.fov,real.fov,k)
    real.setViewOffset(w,h,mix(m.view!.offsetX,v.offsetX,k),mix(m.view!.offsetY,v.offsetY,k),w,h)
    real.position.copy(p);real.quaternion.copy(q);real.fov=fov
    real.updateProjectionMatrix();real.updateMatrixWorld()
    flight.draw(t,real)
  }
  private shore({t,w,h,phone}:Frame){
    const u=this.water.uniforms
    u.t.value=t;u.open.value=smooth(11.6,12.8,t)
    u.below.value=t>11.6?this.flight!.output.scene.value:null;u.screen.value.set(w,h)
    const all=rings(phone)
    for(let i=0;i<drops;i++){const d=all[i];u.drop.value[i].set(d?.x??0,d?.z??0,d?.t??0,d?.size??0)}
    this.prints.forEach(({pane:p,drip:d,name},i)=>{
      const [x,z,turn]=(phone?tall:wide)[i],[,tallness,height]=size(i)
      const e=t-beats.prints[i]+.42,small=phone&&i<last?i?.80:.82:1
      // Upright there is no room beside them: the water takes each one back. It
      // also clears the way to where the note will stand.
      const back=i<last&&(phone||i===2)?smooth(sinks[i],sinks[i]+.6,t):0,up=(1-(1-sat(e/1.7))**3)*(1-back)
      p.root.position.set(x,height-(tallness+.9)*(1-up)+.012*Math.sin(t*1.1+i*2)*sat(e-1),z)
      p.root.rotation.set(.13*(1-up),turn,.010*Math.sin(t*.8+i)*sat(e))
      const dim=shine[i]*(1-.7*smooth(11.6,12.8,t)),show=e>0&&back<1&&(i===last||t<5.8)
      p.root.scale.setScalar(small)
      // Its mirror image rises while it sinks. Upright that fills the floor, so its light goes out on the way.
      const left=show?1-(phone?smooth(.2,.92,back):0):0
      const glass=(p.root.children[0] as T.Mesh).material as T.ShaderMaterial
      glass.transparent=left<1;glass.blending=left<1?T.CustomBlending:T.NoBlending
      glass.blendSrc=T.OneFactor;glass.blendDst=T.OneMinusSrcAlphaFactor
      p.set({lit:(.3+.75*smooth(.1,1.1,e))*dim*left,edge:.5*smooth(0,.8,e),show:left})
      // Only where the eye has time for it: at the first and at the last.
      const seen=i===last?smooth(phone?5.25:5,phone?5.45:5.2,t):i?0:smooth(.2,.5,t)*(1-smooth(2.6,2.85,t))
      name.set(show&&seen>0?1:0,seen*dim);name.root.visible=seen>0
      d.visible=show;d.material.uniforms.t.value=Math.max(0,e-.25)
    })
    this.kit.mirror.wanted=true
    this.group.updateWorldMatrix(true,false)
    u.room.value.copy(this.group.matrixWorld).invert()
    u.show.value=smooth(-1.6,-.4,t)
  }
  private speak(f:Frame){
    const {t,w,h,phone}=f,L=this.labels!,c=this.clock!,at=clockAt(t,phone)
    const on=(from:number,to:number)=>smooth(from,from+.6,t)*(t<to?1:0),bright=(to:number)=>1-smooth(to-.4,to,t)
    const above=t<12.9,k=sat((t-beats.note)/(beats.noted-beats.note)),dim=1-.6*smooth(12,12.9,t)
    this.notes.forEach((n,i)=>{n.set(above&&!!i===phone?k:0);n.root.visible=above&&!!i===phone&&k>0})
    this.shots.forEach((l,i)=>{const show=sat((t-beats.shot)/.6),bright=!!i===phone?1-smooth(3.2,3.5,t):0;l.set(show,bright);l.root.visible=show>0&&bright>0})
    const night=this.night!
    night.position.set(phone?.1:2.5,phone?3.7:1.95,-15.6);night.scale.set(phone?6:7.2,phone?4.6:4.6,1)
    if(t<4)night.position.set(phone?0:3.6,phone?3.6:2.1,-12),night.scale.set(phone?7:9,5,1)
    night.material.uniforms.on.value=.86*Math.max(smooth(-.6,.4,t)*(1-smooth(3.4,3.9,t)),smooth(beats.note-.6,beats.note+.8,t)*(1-smooth(11.5,12,t)));night.visible=night.material.uniforms.on.value>0
    // Upright the sheet in front has to be gone first.
    const drawn=beats.arrow+(phone?.2:-.2),a=this.arrow!,s=this.thread!,p=this.pull!
    a.set(a.length*smooth(drawn,drawn+.9,t));a.root.visible=above&&t>drawn
    // On the phone the note stands higher, so the line only runs up to the picture.
    s.set(s.length*Math.min(phone?.86:1,travel(t,[[.1,0],[3,.16],[beats.note,1],[7,1]])),s.length*.97*smooth(beats.note,beats.note+1.6,t));s.root.visible=above&&t>.1&&t<beats.note+1.6
    p.set(p.length*smooth(beats.bow,12.4,t));p.root.visible=above&&t>beats.bow
    for(const l of Object.values(L))l.root.visible=false
    this.u.quiet.value=this.u.ground.value=0;c.root.rotation.z=0
    if(above){
      const s=1.05
      c.root.scale.setScalar(s)
      if(phone)c.root.position.set(-1.5,5.0,-14.4);else c.root.position.set(.94,2.92,-14.4)
      c.set(at,(phone?smooth(5.15,5.4,t)*(t<12.8?1:0):on(beats.arrow-.2,12.8))*dim)
      return
    }
    const v=this.view(f),d=3,H=Math.tan(v.fov*Math.PI/360)*d,W=H*w/h
    const X=-W*(phone?.88:.9),Y=v.position[1]+(v.target[1]-v.position[1])*d/Math.abs(v.target[2]-v.position[2])-H*(phone?.70:.80),Z=v.position[2]-d,q=(phone?W/.52*.60:H/1.09)
    const place=(l:Label,from:number,to:number,lines=1)=>{
      l.root.position.set(X,Y+(lines-1)*.124*q,Z);l.root.scale.setScalar(q);l.set(on(from,to),bright(to))
    }
    // The plan keeps its name until we have flown into it.
    const named=phone?17.1:17.3
    place(L.blender,beats.plan,named,2)
    place(L.film,26.5,29.4);if(phone)L.film.root.position.y=Y-.20*H
    const lines=2
    c.root.position.set(X,Y+(.165+(lines-1)*.124)*q,Z);c.root.scale.setScalar(q)
    c.set(at,on(beats.plan-.1,named)*bright(named))
    this.u.ground.value=.95*smooth(13.1,13.4,t)*(1-smooth(15.1,15.6,t))+(phone?.8*smooth(16.55,16.8,t)*(1-smooth(16.85,17.05,t)):0)
    this.u.hush.value.set(phone?-.2:-.55,phone?-.66:-.76,phone?1.3:.78,phone?.25:.27)
    this.u.quiet.value=.88*smooth(17.2,17.5,t)*(1-smooth(19.4,19.58,t))+.5*smooth(26.3,26.8,t)*(1-smooth(29,29.5,t))
    if(t>17.25&&t<19.6){
      // The first version carries its name on its own upper edge.
      const p=this.flight!.corner(-1,1),r=this.flight!.corner(1,1),l=L.first,mid=Y+H*(phone?.70:.80)
      const ax=p.x*W,ay=p.y*H,edge=Math.atan2(r.y*H-ay,r.x*W-ax),a=edge*.5,cos=Math.cos(a),sin=Math.sin(a),size=q*(phone?.92:.9)
      const reach=21*.6*.1*size*cos,x=Math.max(-W*.93,Math.min(ax,W*.93-reach)),along=(x:number)=>ay+(x-ax)*Math.tan(edge)
      // Above the edge as long as there is room, then inside the picture.
      const y=Math.min(H*.93-.32*size-Math.max(0,sin)*reach/cos,Math.max(along(x),along(x+reach)-reach*sin/cos))
      const put=(o:{root:T.Group},up:number)=>{o.root.position.set(x-sin*up*size,mid+y+cos*up*size,Z);o.root.rotation.z=a;o.root.scale.setScalar(size)}
      put(l,.065);put(c,.215)
      const here=smooth(17.3,17.55,t)*(1-smooth(19.4,19.55,t))
      l.set(1,here);c.set(at,here)
      this.u.hush.value.set((x+reach*.5)/W,(y+(.14*cos+reach/size*.5*sin/cos)*size)/H,reach/W*.85,.30)
    }
  }
  dispose(){
    for(const x of [...this.prints.flatMap(p=>[p.pane,p.name]),...this.shots,this.arrow,this.thread,this.pull,this.clock,...this.own])x?.dispose()
    this.flight?.dispose();this.full.dispose();for(const t of this.sent)t.dispose()
    this.group.traverse(o=>{const m=o as T.Mesh;m.geometry?.dispose();(m.material as T.ShaderMaterial|undefined)?.dispose?.()})
    this.group.clear()
  }
}
export const make:Make=kit=>new Pool(kit)
