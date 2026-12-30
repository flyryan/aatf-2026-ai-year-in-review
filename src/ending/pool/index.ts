import * as T from 'three'
import type {Frame,Kit,Make,Point,Station,View} from '../station.ts'
import {screenVertex} from '../../september/entrance.ts'
import {meniscus} from '../../september/breach.ts'
import {level,reach as away,surfaceTime} from '../../september/ascent.ts'
import {ascent} from './stand.ts'
import {loadCels} from '../../overture/stream.ts'
import {mix,smooth,sat} from '../../stage/math.ts'
import {travel} from '../../september/camera.ts'
import type {Step} from '../../overture/shaders.ts'
import {Flight,type Plates} from './flight.ts'
import {readBlend,type Blend} from './blend.ts'
import {under as toLibrary} from './plan.ts'
import {beats,filmTime} from './clock.ts'
import {drops,horizon,pond,waterMaterial,type Drop} from './water.ts'
import {drip} from './drip.ts'
import {Ember,flight as drift,rests} from './ember.ts'
import {departure,view as swirling} from '../swirl/view.ts'
import {leads} from '../path.ts'
import {lasts} from '../timing.ts'
import {eye as middle,filled,opened,turned} from './whirl.ts'
import {pane,type Pane} from '../world/pane.ts'
import {writing,type Note} from '../world/note.ts'
import {label,lettering,clock,type Label,type Clock} from '../world/label.ts'
import {moment} from '../world/moment.ts'
import {line,type Line} from '../world/line.ts'
import {tone} from '../world/glsl.ts'

// Single frames of the study clip, in the order in which they come up out of the
// whirlpool. The last one, where it went wrong, stays in front of us in its middle.
const last=2,[,,Z]=middle
const wide=[[-2.6,-13,.5],[-3.5,-15.6,.42],[0,Z,.04]] as const
const tall=[[-1.8,-11.7,.3],[2.15,-13.2,-.3],[0,Z,0]] as const
const size=(i:number)=>i===last?[3.3,1.856,1.78] as const:[2.8,1.575,1.5] as const
// Upright, what belongs to the note stands a metre further left.
const aside=(phone:boolean)=>phone?-1:0
const rings=(phone:boolean):Drop[]=>[...(phone?tall:wide).map(([x,z],i)=>({x,z:z+.1,t:beats.prints[i]-.3,size:1.6})),
  {x:1.35+aside(phone),z:Z+1.65,t:beats.under-.5,size:2.2}]

// The way down to the plan and past it. First in the metres of his pool, then
// in the library's: everything hangs head down there, and so do we.
const there=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyMatrix4(toLibrary)
const near=[[8.2,-1.4,5.2,-4.6],[9.6,-1.15,2.6,-2.9],[10.3,-1.1,1.22,-1.9],[11.9,-1.95,1.0,-.95]] as const
const inside=(t:number)=>there(...[1,2,3].map(k=>travel(t,near.map(a=>[a[0],a[k]]))) as [number,number,number])
const seenThere=(t:number,phone:boolean)=>there(travel(t,[[10.3,.02],[11.9,phone?.02:-.3]]),travel(t,[[9.6,0],[10.6,.12]]),travel(t,[[8.2,.1],[10.3,.72],[11.9,1.35]]))
function outer(t:number,phone:boolean){
  const d=phone?186:127,turn=-1.45+.10*(t-11.8),low=.26
  const ring=new T.Vector3(d*Math.cos(low)*Math.sin(turn),9-d*Math.sin(low),d*Math.cos(low)*Math.cos(turn)),middle=new T.Vector3(0,9,0)
  const out=smooth(11.8,12.5,t),fall=smooth(13.6,14.35,t)
  const at=inside(t).lerp(ring,out**1.6).lerp(new T.Vector3(3,22,2),fall)
  const to=seenThere(t,phone).lerp(middle,out).lerp(new T.Vector3(0,-6,0),fall)
  // Its name stands beside it, upright below it.
  const aside=out*(1-fall)
  return {at,to,beside:phone?[0,-.10*aside]:[-.21*aside,0],fov:mix(mix(50,44,out),74,fall)*(phone?mix(1.38,1,out*(1-fall)):1)}
}

// It came out over there, on the floor on our side of the rail.
// One sweep of the hand down to the tip, and then the two short strokes of its head, with their corners.
const inked=(points:number[][])=>points.map(([x,y]):Point=>[(x/1280-.5)*3.3,(.5-y/720)*1.856,.045])
const bow=inked([[820,548],[806,470],[748,404],[662,384],[572,412],[500,484],[458,570],[446,606]])
export const arrow:Point[]=[...new T.CatmullRomCurve3(bow.map(p=>new T.Vector3(...p)),false,'centripetal').getPoints(112).map((v):Point=>[v.x,v.y,v.z]),
  ...inked([[424,520],[446,606],[520,556]])]
// The night of December 19, on Astra's own clock: the note, the plan, the first version.
// It changes once for each of them: a running clock would flicker beside words that have to be read.
const hours=[[-9,137],[9.8,152],[14.1,169]]
const clockAt=(t:number)=>moment(19,hours.findLast(([from])=>t>=from)![1])

// Where the red line comes to the water: far out on the whirlpool.
const rim:Point=[-4.2,.03,-10.4]

// Pane and note stand side by side: a squarer picture has to be as wide.
const across=(shape:number)=>2*Math.atan(Math.tan(21*Math.PI/180)*Math.max(1,16/9/shape))*180/Math.PI

class Pool implements Station{
  readonly group=new T.Group()
  // The spark rests a moment at the glass of the next picture.
  readonly late=drift(true)[1]+rests-lasts.pool
  readonly red={enter:rim,until:.3,leave:[.6,.012,-23.4] as Point,from:beats.still+.4}
  readonly stills=[[0,0],[1.8,6.8],[9.6,11.4],[12.2,13.1],[13.8,15.3],[16.8,20.5],[22,25],[26.3,26.4]] as const
  readonly says=[
    [beats.shot,'The lights of the swirl sink onto black water and are a whirlpool. One shot: down the whirlpool, up through the pool.'],
    [beats.prints[1],'Single frames of a study clip rise out of it. In the last one, 2:08 AM, the camera comes up on the wrong side, behind Skunky.'],
    [beats.note,'Ryan’s note, December 19, 2:17 AM: You may need to 3D model that to see it, or generate a video. That sweep around is a major 3D shift.'],
    [beats.plan,'December 19, 2:32 AM: the room in Blender, to plan the camera. A gold curve shows its way up through the pool and around the rail.'],
    [beats.first,'December 19, 2:49 AM: the first version in code.'],
    [beats.line,'The water runs down the picture. Below it is the plan, above it the film, in the same place.'],
    [23.4,'In the film: the camera has come up in front of Skunky and swept around the rail.'],
    [beats.night,'The light goes out in his room. His pool lies still and black, and is the floor of the hall again. Only a spark is left, and drifts over it.']
  ] as const
  private flight?:Flight
  private stage=new T.Group()
  private water:T.ShaderMaterial
  private prints:{pane:Pane,drip:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,name:Label}[]=[]
  private notes:Note[]=[]
  // Everything that has to be given back, from the moment it exists.
  private own:{dispose():void}[]=[]
  private night?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private sky?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private arrow?:Line
  private threads:Line[]=[]
  private pull?:Line
  private shot?:Label
  private labels:Record<'blender'|'first'|'film',Label>|undefined
  private clock?:Clock
  private ember=new Ember()
  private pane:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private sink:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private eye=new T.PerspectiveCamera()
  private mix=new T.PerspectiveCamera()
  private full=new T.WebGLRenderTarget(4,4,{depthBuffer:false})
  private sent:T.Texture[]=[]
  private u={scene:{value:null as T.Texture|null},seconds:{value:0},ratio:{value:1},alpha:{value:1},
    // The part of the picture that keeps quiet behind words, and the light of the lamps.
    hush:{value:new T.Vector4(0,0,1,1)},quiet:{value:0},ground:{value:0},wet:{value:1},
    // The light goes in his room: how far, and where the film's lens sees its floor.
    asleep:{value:0},floor:{value:new T.Vector4()},
    // How far the black water has come, the light on its edge, and how much is gone above it.
    sleep:{value:new T.Vector3()}}
  constructor(private kit:Kit){
    this.water=waterMaterial(kit)
    const full=(fragmentShader:string,uniforms:Record<string,T.IUniform>,order:number)=>{
      const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:screenVertex,fragmentShader,
        depthTest:false,depthWrite:false,transparent:true}))
      mesh.frustumCulled=false;mesh.renderOrder=order;mesh.visible=false
      return mesh
    }
    this.pane=full(tone+`varying vec2 xy;uniform sampler2D scene;uniform float alpha,quiet,ground,asleep,ratio;uniform vec4 hush,floor;uniform vec3 sleep;void main(){
      vec3 c=texture2D(scene,xy*.5+.5).rgb;
      vec2 d=(xy-hush.xy)/hush.zw;
      c*=1.-quiet*exp(-pow(dot(d,d),1.5));
      // Night comes up from below, so that words stand on nothing.
      c*=1.-ground*(1.-smoothstep(-.44,.04,xy.y));
      float shown=alpha;
      if(asleep>0.){
        // It gets dark from the dome down, until nothing of him and the rail is left to see.
        vec2 k=(vec2(xy.x*.5+.5,.5-xy.y*.5)-floor.xy)*vec2(ratio,1.)/floor.z;
        float dark=smoothstep(0.,1.,asleep*1.7-.7*(1.-smoothstep(-.1,.34,-k.y)));
        vec3 night1=vec3(dot(c,vec3(.3,.55,.15)))*vec3(.55,.80,1.)*.16*(1.-smoothstep(.55,1.,asleep));
        c=mix(c,night1,dark);
        // Only then the black water of the pool runs out over everything. It is the hall's own
        // floor: it lies in the same place, and in the same perspective.
        float down=max(k.y,1.e-4),r=length(vec2(k.x/down*${level.toFixed(5)},${away.toFixed(2)}-${level.toFixed(5)}/down)),wide=fwidth(r);
        float water=step(1.e-4,k.y)*(1.-smoothstep(sleep.x-.06-wide,sleep.x,r));
        float off1=(r-sleep.x)/(.010+wide),edge=smoothstep(.012,.05,k.y)*exp(-off1*off1)*sleep.y;
        shown*=mix(1.-water,1.,.5*edge)*(1.-sleep.z);
        c+=vec3(.08,.25,.27)*edge;
      }
      gl_FragColor=vec4(light(c),shown);}`,this.u,1)
    this.sink=full(tone.replace(/vec3 light\(/,'vec3 linear(')+meniscus.replace('wet*.52','wet*.24').replace('gl_FragColor=vec4(through,1.);','gl_FragColor=vec4(linear(through),smoothstep(-.035,.004,d)*wet_);').replace('uniform float ratio;','uniform float ratio;uniform float wet_;'),{...this.u,wet_:this.u.wet},2)
    this.group.add(this.stage,this.pane,this.sink,this.ember.root)
  }
  *prepare():Generator<Step>{
    let found:[Record<string,HTMLImageElement>,Blend,...HTMLImageElement[]]|undefined,failed:unknown
    Promise.all([loadCels('september',['stack','dome','portrait','coat','paw','witness']).then(async p=>{await Promise.all(Object.values(p).map(i=>this.kit.surely.decode(i)));return p}),
      readBlend(this.kit),...['study-2','study-3','study-4','first'].map(n=>this.kit.picture(`ending/pool/${n}.webp`))])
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
    const lake=new T.Mesh(pond(),this.water)
    lake.position.set(middle[0],.002,Z);lake.layers.set(1);lake.frustumCulled=false
    this.stage.add(lake)
    for(let i=0;i<=last;i++){
      const [w,h,height]=size(i),picture=yield* kit.send(pictures[i])
      this.sent.push(picture)
      const p=pane(kit,{picture,w,h,height,fades:true})
      const d=drip(w,h,i);d.position.z=.032
      const name=label(kit,{text:i===last?['Study clip, {2:08 AM}:','up on the wrong side']:'Study clip',size:.15});name.root.position.set(-w/2+.02,h/2+.18+(i===last?.186:0),.03)
      p.root.add(d,name.root);p.root.rotation.order='YXZ'
      this.prints.push({pane:p,drip:d,name});this.stage.add(p.root)
      yield 'work'
    }
    this.arrow=line(kit,{points:arrow,width:.030,unrest:.35,sharp:true});this.prints[last].pane.root.add(this.arrow.root)
    // Once round the front of the whirlpool, and up to where the note begins.
    for(const phone of [false,true]){
      const x=aside(phone)
      this.threads.push(line(kit,{points:[rim,[-1.9,.03,-12.3],[1.0+x*.4,.03,-12.6],[2.9+x*.7,.03,-14.1],[2.9+x,.12,-15.7],[2.0+x,.75,-16.5],[1.88+x,1.7,Z],[1.94+x,2.38,Z]],width:.019,seed:5}))
    }
    this.pull=line(kit,{points:[[4.42,1.10,Z],[4.55,.78,Z+.2],[3.7,.42,Z+.6],[2.3,.26,Z+1.1],[1.5,.02,Z+1.55],[1.36,-.7,Z+1.65]],width:.019,seed:8})
    this.stage.add(...this.threads.map(l=>l.root),this.pull.root)
    yield 'work'
    this.shot=yield* lettering(kit,{text:['One shot:','down the whirlpool,','up through the pool.'],size:.1,font:'900 Gotham',leading:1.18})
    // It hangs before the lens: the water does not mirror it.
    this.shot.set(0);this.shot.root.traverse(o=>o.layers.set(1));this.group.add(this.shot.root)
    const text='You may need to 3D model that to see it, or generate a video. That sweep around is a major 3D shift.'
    const w=yield* writing(kit,{text,width:5,size:.36,rows:['You may need to 3D model','that to see it, or generate','a video. That sweep around','is a major 3D shift.']})
    this.own.push(w);w.root.position.set(1.92,2.42,Z)
    const n=yield* writing(kit,{text,width:4,size:.33,rows:['You may need to','3D model that to see it,','or generate a video.','That sweep around','is a major 3D shift.']})
    this.own.push(n);n.root.position.set(-1.5,4.75,Z)
    this.notes=[w,n]
    // The lit windows far behind it go quiet while it is read.
    this.night=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{on:{value:0}},
      vertexShader:'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 at;uniform float on;void main(){float a=on*(1.-smoothstep(.45,1.,length(pow(abs(at),vec2(1.5)))));gl_FragColor=vec4(.0022,.0034,.0068,a);}'}))
    this.night.renderOrder=-1;this.stage.add(this.night)
    // The night outside, as the hall paints it. While the hall is still coming out of the
    // dark, its walls would stand before nothing.
    this.sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthWrite:false,uniforms:{on:{value:0}},
      vertexShader:'varying vec3 ray;void main(){vec4 q=inverse(projectionMatrix*viewMatrix)*vec4(position.xy,1.,1.);ray=q.xyz/q.w-cameraPosition;gl_Position=vec4(position.xy,.99999,1.);}',
      fragmentShader:`varying vec3 ray;uniform float on;void main(){float up=normalize(ray).y;
        gl_FragColor=vec4((mix(${horizon},vec3(.0004,.0009,.0021),smoothstep(0.,.55,up))+vec3(.0020,.0048,.0098)*exp(-abs(up)*9.))*on,1.);}`}))
    this.sky.frustumCulled=false;this.sky.renderOrder=-99;this.stage.add(this.sky)
    yield 'work'
    const own=this.own,say=function*(text:string|string[]){const l=yield* lettering(kit,{text,size:.1});own.push(l);return l}
    this.labels={blender:yield* say(['The room in Blender,','to plan the camera']),first:yield* say('First version in code'),film:yield* say('In the film')}
    this.clock=clock(kit,{size:.12})
    for(const l of [...this.notes,...Object.values(this.labels)])l.set(0)
    this.clock.set('',0)
    this.group.add(...this.notes.map(n=>n.root),...Object.values(this.labels).map(l=>l.root),this.clock.root)
    yield 'work'
  }
  view(f:Frame):View{
    const {t,w,h,phone}=f
    if(t<0)return swirling({...f,t:t+lasts.swirl})
    if(t>=beats.plan){
      // From here on we stand where the next station begins, as high over its floor as the
      // film's camera over his pool, with the same lens and the same horizon.
      const p=ascent(w,h,filmTime(beats.still,w/h)),y=1.6,z=leads.pool[1]+2.6
      return {position:[0,y,z],target:[(w/2-p.u)/p.f*10,y+(p.v-h/2)/p.f*10,z-10],fov:2*Math.atan(h/2/p.f)*180/Math.PI,plain:1,focus:3,blur:0}
    }
    // From high above the whirlpool down to where the note is written.
    const z=travel(t,phone?[[0,-10.6],[.8,-8.4],[1.6,-7.4],[2.5,-8.7],[3.2,-9.5],[8.3,-9.67],[9.05,-12.57],[10,-14.87]]
      :[[0,-10.6],[.8,-8.6],[1.6,-8.4],[2.5,-10],[3.2,-10.6],[8.3,-10.77],[9.05,-13.37],[10,-14.87]])
    const x=travel(t,phone?[[0,0],[8,0],[10,.35]]:[[0,0],[.8,.3],[1.6,.9],[2.5,1.5],[3.2,1.64],[8,1.65],[10,1.35]])
    const y=travel(t,[[0,phone?14:12.6],[.8,phone?10.6:9.2],[1.6,phone?6.2:5],[2.5,phone?2.9:2.2],[3.2,phone?2.32:1.62],[8.3,phone?2.34:1.64],[9.05,phone?1.25:1.1],[9.6,.17],[10,-.35]])
    const down=Math.min(1,travel(t,[[8.35,0],[9.2,1],[10,1]])),d=5.1,a=down*1.18
    const tx=travel(t,phone?[[0,0],[8,0]]:[[0,0],[.8,.1],[1.6,.7],[2.5,1.5],[3.2,1.72],[8,1.73]])
    const ty=travel(t,[[0,0],[.8,.1],[1.6,phone?1.1:.7],[2.5,phone?2.3:1.55],[3.2,phone?2.51:1.67],[8.3,phone?2.52:1.68]])
    const tz=t<3.2?travel(t,[[0,Z],[1.6,Z],[3.2,(phone?-9.5:-10.6)-d]]):z-Math.cos(a)*d
    const v:View={position:[x,y,z],target:[mix(tx,x+.02,down),y+(ty-y)*(1-down)-Math.sin(a)*d,tz],fov:phone?56:across(w/h),
      focus:mix(14,phone?7.1:5.6,smooth(0,2.6,t)),blur:.30*smooth(1.8,2.8,t)*(1-smooth(phone?8:8.4,phone?8.8:9.3,t)),plain:smooth(9.3,9.8,t)}
    if(t>=1.6)return v
    // Out of the way of the station before, which looks straight down into its whirl.
    const from=departure({t:t+lasts.swirl,w,h}),k=smooth(0,1.6,t),at=(a:readonly number[],b:readonly number[])=>a.map((x,i)=>mix(x,b[i],k)) as [number,number,number]
    return {...v,position:at(from.position,v.position),target:at(from.target,v.target),fov:mix(from.fov,v.fov,k)}
  }
  // The hall comes out of the dark while we come down to its floor: not before the water has
  // filled up again, or the floor would hide its hollow middle at once.
  hall({t}:Frame){return smooth(filled,3,t)*(1-smooth(9.65,10,t))+smooth(beats.night+.4,beats.night+.7,t)}
  update(f:Frame){
    const {t,w,h}=f,{flight}=this
    if(!flight)return
    const above=t<10.02
    this.stage.visible=above
    this.u.ratio.value=w/h
    this.pane.visible=this.sink.visible=false
    // Drawn once more, as large as in the film: on a phone his railing runs through it there.
    const {at,on}=this.ember.set(t,f.phone,smooth(0,.3,smooth(0,1,(t-beats.night)/(beats.dark-beats.night)*1.7-.7)))
    if(on>0)this.kit.lights.spark(this.group.localToWorld(at.clone().setY(at.y+.15)),[.50*on,.30*on,.12*on],.9)
    if(t>8.4&&t<beats.still){flight.resize(w,h);this.dive(f)}
    if(!f.low)flight.warm(t)
    if(above)this.shore(f)
    if(t>=beats.under&&t<beats.still){
      const p=ascent(w,h,filmTime(t,w/h))
      this.u.asleep.value=sat((t-beats.night)/(beats.dark-beats.night))
      this.u.sleep.value.set(travel(t,[[25.7,0],[26,1],[26.45,1.6],[26.8,3.2],[27.1,24]]),smooth(25.9,26.1,t)*(1-smooth(26.5,26.9,t)),smooth(26.5,27.15,t))
      this.u.floor.value.set(p.u/w,p.v/h,p.f/h,0)
      this.pane.visible=true
      if(flight.output.scene.value===null){
        const r=this.kit.renderer
        this.full.setSize(w,h)
        r.setRenderTarget(this.full);r.render(flight.surfaceScene,this.eye);r.setRenderTarget(null)
        this.u.scene.value=this.full.texture
      }else{
        this.u.scene.value=flight.output.scene.value
        // Above the line we still see through the water's skin, below it we are in it.
        this.u.seconds.value=surfaceTime+Math.max(-.17,.14-.9*(t-beats.under));this.u.wet.value=1-smooth(9.9,10.35,t)
        this.sink.visible=t<10.35
      }
    }
    this.speak(f)
  }
  private dive({t,w,h,phone}:Frame){
    const flight=this.flight!
    if(t>=14.3){flight.draw(t);return}
    const o=outer(t,phone),c=flight.outside(o.at,o.to,Math.min(104,o.fov),o.beside),k=smooth(13.65,14.3,t)
    if(k<=0){flight.draw(t,c);return}
    const m=this.mix;m.copy(c)
    const real=flight.inside(filmTime(t,w/h)),v=real.view!
    const p=m.position.clone().lerp(real.position,k),q=m.quaternion.clone().slerp(real.quaternion,phone?smooth(13.86,14.3,t):k),fov=mix(m.fov,real.fov,k)
    real.setViewOffset(w,h,mix(m.view!.offsetX,v.offsetX,k),mix(m.view!.offsetY,v.offsetY,k),w,h)
    real.position.copy(p);real.quaternion.copy(q);real.fov=fov
    real.updateProjectionMatrix();real.updateMatrixWorld()
    flight.draw(t,real)
  }
  private shore({t,w,h,phone}:Frame){
    const u=this.water.uniforms,open=opened(t)
    u.t.value=t;u.open.value=smooth(8.4,9.6,t)
    u.turned.value=turned(t);u.stir.value=smooth(-1.4,.2,t)*(1-smooth(1.1,2.6,t))
    u.below.value=t>8.4?this.flight!.output.scene.value:null;u.screen.value.set(w,h)
    const all=rings(phone)
    for(let i=0;i<drops;i++){const d=all[i];u.drop.value[i].set(d?.x??0,d?.z??0,d?.t??0,d?.size??0)}
    if(open>0)this.kit.lights.spark(this.group.localToWorld(new T.Vector3(0,-.6*open,Z)),[1.5*open,.82*open,.26*open],1.6)
    this.prints.forEach(({pane:p,drip:d,name},i)=>{
      const [x,z,turn]=(phone?tall:wide)[i],[,tallness,height]=size(i)
      // The last of the turning water brings them up, and they come to rest facing us.
      const e=t-beats.prints[i]+.42,up=1-(1-sat(e/1.7))**3
      // The hollow water doesn't hide where they come from, and upright the two small ones are still
      // in the picture when they go: so they appear in it and fade.
      const stays=i===last?1:1-smooth(3.1,3.4,t),share=smooth(0,.25,e)*stays,show=share>0
      p.root.position.set(x,height-(tallness+.9)*(1-up)+.012*Math.sin(t*1.1+i*2)*sat(e-1),z)
      // Seen from above they lean back a little, so that one can tell what is on them.
      p.root.rotation.set(-.5*(1-smooth(1.2,2.8,t))+.13*(1-up),turn-1.1*(1-up),.010*Math.sin(t*.8+i)*sat(e))
      p.root.scale.setScalar(phone&&i<last?.8:1)
      const dim=1-.7*smooth(8.4,9.6,t)
      p.set({lit:(.3+.75*smooth(.1,1.1,e))*dim,edge:.5*smooth(0,.8,e),show:share})
      const seen=smooth(.7,.95,e)
      name.set(show&&seen>0?1:0,seen*dim*stays);name.root.visible=seen>0
      d.visible=share>.5;d.material.uniforms.t.value=Math.max(0,e-.25)
    })
    this.kit.mirror.wanted=true
    this.group.updateWorldMatrix(true,false)
    u.room.value.copy(this.group.matrixWorld).invert()
    u.show.value=smooth(-1.4,-.2,t)
    const sky=smooth(.2,1.4,t)*(1-smooth(1.9,2.7,t))
    u.far.value=sky;this.sky!.material.uniforms.on.value=sky;this.sky!.visible=sky>0
  }
  // Type before the lens. x and y are halves of the picture from its middle, up is in
  // metres on top of that, three metres away.
  private before(root:T.Object3D,f:Frame,x:number,y:number,size:number,up=0,turn=0,far=3){
    const v=this.view(f),at=new T.Vector3(...v.position),m=new T.Matrix4().lookAt(at,new T.Vector3(...v.target),new T.Vector3(0,1,0))
    const H=Math.tan(v.fov*Math.PI/360)*far,p=new T.Vector3(x*H*f.w/f.h-Math.sin(turn)*up,y*H+Math.cos(turn)*up,-far).applyMatrix4(m)
    root.position.copy(p.add(at));root.quaternion.setFromRotationMatrix(m.multiply(new T.Matrix4().makeRotationZ(turn)));root.scale.setScalar(size)
  }
  private speak(f:Frame){
    const {t,w,h,phone}=f,L=this.labels!,c=this.clock!,at=clockAt(t),shot=this.shot!
    const on=(from:number,to:number)=>smooth(from,from+.6,t)*(t<to?1:0),bright=(to:number)=>1-smooth(to-.4,to,t)
    const above=t<9.7,k=sat((t-beats.note)/(beats.noted-beats.note)),dim=1-.6*smooth(8.8,9.7,t)
    // Half the picture's width and height, three metres away.
    const H=Math.tan(this.view(f).fov*Math.PI/360)*3,W=H*w/h
    this.notes.forEach((n,i)=>{n.set(above&&!!i===phone?k:0);n.root.visible=above&&!!i===phone&&k>0})
    const said=sat((t-beats.shot)/.6),stays=1-smooth(2.1,2.4,t),night=this.night!,dark=night.material.uniforms.on
    shot.set(said,stays);shot.root.visible=said>0&&stays>0
    if(shot.root.visible){
      const [x,y,wide]=phone?[-.86,.80,1.5]:[.36,.34,.58]
      this.before(shot.root,f,x,y,wide*W/shot.width)
      this.before(night,f,x+wide*.5,y-(phone?.12:.2),1,0,0,3.3);night.scale.set(W*(phone?3:1.5),H*(phone?1:1.5),1);night.renderOrder=20
      dark.value=.72*smooth(0,1,said)*stays
    }else{
      night.position.set(phone?.1:3.5,phone?3.7:1.95,Z-1.2);night.scale.set(phone?6:7.2,4.6,1);night.quaternion.identity();night.renderOrder=-1
      dark.value=.86*smooth(beats.note-.1,beats.note+1,t)*(1-smooth(8.3,8.8,t))
    }
    night.visible=dark.value>0
    const a=this.arrow!,p=this.pull!
    a.set(a.length*smooth(beats.arrow,beats.arrow+.9,t));a.root.visible=above&&t>beats.arrow
    // On the phone the note stands higher, so the line only runs up to the picture.
    this.threads.forEach((s,i)=>{
      const seen=above&&!!i===phone&&t>.1&&t<beats.note+1.6
      s.root.visible=seen
      if(seen)s.set(s.length*Math.min(phone?.88:1,travel(t,[[.1,0],[1.2,.4],[beats.note,1],[3.8,1]])),s.length*.97*smooth(beats.note,beats.note+1.6,t))
    })
    p.root.position.x=aside(phone);p.set(p.length*smooth(beats.bow,9.2,t));p.root.visible=above&&t>beats.bow
    for(const l of Object.values(L))l.root.visible=false
    this.u.quiet.value=this.u.ground.value=0;c.root.quaternion.identity()
    if(above){
      c.root.scale.setScalar(1.05)
      if(phone)c.root.position.set(-1.5,5.2,Z);else c.root.position.set(1.94,2.92,Z)
      c.set(at,on(beats.note-.05,9.6)*dim)
      return
    }
    const x=phone?-.88:-.9,y=phone?-.70:-.80,q=phone?W/.52*.60:Math.min(H/1.09,W/1.62)
    const place=(l:Label,from:number,to:number,lines=1)=>{this.before(l.root,f,x,y,q,(lines-1)*.124*q);l.set(on(from,to),bright(to))}
    // The plan keeps its name until we have flown into it.
    const named=phone?13.9:14.1
    place(L.blender,beats.plan,named,2)
    // In narrow pictures the rail reaches further left, so it stands below the rail.
    place(L.film,23,25.7);this.before(L.film.root,f,x,-.9+.1*smooth(1.45,1.7,w/h),q)
    this.before(c.root,f,x,y,q,(.165+.124)*q)
    c.set(at,on(beats.plan-.1,named)*bright(named))
    this.u.ground.value=.95*smooth(9.9,10.2,t)*(1-smooth(11.9,12.4,t))+(phone?.8*smooth(13.35,13.6,t)*(1-smooth(13.65,13.85,t)):0)
    this.u.hush.value.set(phone?-.2:-.55,phone?-.66:-.76,phone?1.3:.78,phone?.25:.27)
    this.u.quiet.value=.88*smooth(14,14.3,t)*(1-smooth(16.2,16.38,t))+.5*smooth(22.8,23.3,t)*(1-smooth(25.3,25.8,t))
    if(t>14.05&&t<16.4){
      // The first version carries its name on its own upper edge.
      const p=this.flight!.corner(-1,1),r=this.flight!.corner(1,1),l=L.first
      const ax=p.x*W,ay=p.y*H,edge=Math.atan2(r.y*H-ay,r.x*W-ax),a=edge*.5,cos=Math.cos(a),sin=Math.sin(a),size=q*(phone?.92:.9)
      const reach=21*.6*.12*size*cos,x=Math.max(-W*.93,Math.min(ax,W*.93-reach)),along=(x:number)=>ay+(x-ax)*Math.tan(edge)
      // Above the edge as long as there is room, then inside the picture.
      const y=Math.min(H*.93-.32*size-Math.max(0,sin)*reach/cos,Math.max(along(x),along(x+reach)-reach*sin/cos))
      this.before(l.root,f,x/W,y/H,size,.065*size,a);this.before(c.root,f,x/W,y/H,size,.215*size,a)
      const here=smooth(14.1,14.35,t)*(1-smooth(16.2,16.35,t))
      l.set(1,here);c.set(at,here)
      this.u.hush.value.set((x+reach*.5)/W,(y+(.14*cos+reach/size*.5*sin/cos)*size)/H,reach/W*.85,.30)
    }
  }
  dispose(){
    for(const x of [...this.prints.flatMap(p=>[p.pane,p.name]),this.shot,this.arrow,...this.threads,this.pull,this.clock,...this.own])x?.dispose()
    this.ember.dispose();this.flight?.dispose();this.full.dispose();for(const t of this.sent)t.dispose()
    this.group.traverse(o=>{const m=o as T.Mesh;m.geometry?.dispose();(m.material as T.ShaderMaterial|undefined)?.dispose?.()})
    this.group.clear()
  }
}
export const make:Make=kit=>new Pool(kit)
