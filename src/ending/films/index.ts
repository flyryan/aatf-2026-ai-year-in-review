import {DataTexture,Group,Matrix4,Mesh,Object3D,PerspectiveCamera,PlaneGeometry,Quaternion,ShaderMaterial,Vector3,type Texture} from 'three'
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
import {heard,lasts,scene,taps,town as when,windows} from './clock.ts'
import {arrives,desk,facing,glass,inTown,pane as at,unit,water} from './place.ts'
import {Opening} from './opening.ts'
import {leads} from '../path.ts'
import {Leaving,Score} from './glow.ts'
import {Whale} from './whale.ts'
import {Inset} from './inset.ts'
import {sheet} from './leaves.ts'
import {Scored} from './scored.ts'
import {Built} from './built.ts'
import {measure,raised,townPage} from './layout.ts'
import {moment} from '../world/moment.ts'
import {upright} from '../shape.ts'

const films=[{name:['The City','That Answered'],by:'GPT-6.3 Astra',at:moment(22,127)},{name:['Fourteen Lines'],by:'Claude Opus 5.6',at:moment(23,62)}] as const
// The first leaf of the lamp's station, wide and upright, in the hall's own measure.
const lit=[[-3.15,2.35,-6.1],[4.48,5.84,-5.95]] as const
// A film's name, who made it and when its six hours began, as one plate of light.
// `wide` is how long its rows are: behind them the lit windows of the city go dark.
function plate(kit:Kit,{name,by,at}:typeof films[number],size:number,one=false,wide=0){
  const root=new Group(),small=size*(one?.64:.60),rows=one?[name.join(' ')]:name
  const all=[...rows.map(text=>[text,size,'900 Gotham'] as const),['{'+by+'}',small,'600 Jet'] as const,[at,small,'600 Jet'] as const]
  let y=0
  const lines=all.map(([text,s,font],i)=>{const l=label(kit,{text,size:s,font});y-=s*(i===0?.5:i<rows.length?1.12:i===rows.length?1.62:1.42);l.root.position.y=y;root.add(l.root);return l})
  const dark=new Mesh(new PlaneGeometry(),new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0},room:{value:[1,1]}},
    vertexShader:'uniform vec2 room;varying vec2 at;void main(){at=position.xy*2.*(room+1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec2 room;uniform float k;varying vec2 at;void main(){vec2 d=max(abs(at)-room,0.);gl_FragColor=vec4(.0012,.0028,.006,k*.86*smoothstep(1.,0.,length(d)));}'}))
  const tall=-y+small*.5,soft=size*1.1;dark.material.uniforms.room.value=[wide*size/2/soft,tall/2/soft];dark.position.set(wide*size/2,-tall/2,-size*.05)
  dark.scale.set(wide*size+2*soft,tall+2*soft,1);dark.visible=wide>0;root.add(dark)
  return {root,set(k:number,bright=1){dark.material.uniforms.k.value=Math.min(1,k*3)*bright;dark.visible=wide>0&&k*bright>.004;lines.forEach((l,i)=>l.set(Math.max(0,Math.min(1,k*1.8-i*.8/lines.length)),bright))},dispose(){dark.geometry.dispose();dark.material.dispose();for(const l of lines)l.dispose()}}
}
// What belongs to one shape of screen: both pages and both plates.
interface Pages{scored:Scored,built:Built,plates:ReturnType<typeof plate>[],map:Texture}
const back=new Matrix4().copy(desk).invert()
// How the hall's camera comes over from one station to the next.
const soft=(x:number)=>{const t=Math.max(0,Math.min(1,x));return t*t*t*(t*(t*6-15)+10)}
class Films implements Station{
  readonly group=new Group()
  readonly says=[
    [0,'Two AIs each got six hours to make a film of their own.'],
    [2.4,'“The City That Answered” by GPT-6.3 Astra, December 22, 2:07 AM. Skunky taps five notes on a glass of water, and a city answers.'],
    [4.8,'Around the film its own page unfolds: “How Astra scored its film”. A playhead runs over the notes, and a hand pulls it to the harp bridge.'],
    [12.8,'The whale swims out of the picture, across the dark hall, and dives into the floor.'],
    [16,'“Fourteen Lines” by Claude Opus 5.6, December 23, 1:02 AM. A folded sheet of paper opens. In a window, “How Claude built its town”, a hill and a small paper town rise from the words of the poem.'],
    [22,'The house unfolds to the flat sheet it was cut from. A hand pulls a slider, and it folds up again.'],
    [25.2,'A paper camera hangs over the town. Where it moves, its picture moves with it.'],
    [31.6,'The camera flies down its street and into the hill, where everything is handwriting.'],
    [34.5,'A window lights up, and it snows.']
  ] as const
  readonly red={enter:[0,.02,-1.2],until:.8,leave:[1.5,.02,-4.4],from:when.rise} as const
  // The last lights are still on their way when the next picture has begun.
  readonly late=2.9
  readonly stills=[[0,3.6],[2.4,7.2],[8,10.4],[12.8,15.5],[16,20.7],[22,23.1],[23.6,24.7],[25.2,28.9],[31.6,34.1],[34.4,36.5]] as const
  private readonly score=new Score()
  private readonly town=new Town()
  private readonly answer=new Answer()
  private readonly inset=new Inset()
  private readonly probe=new PerspectiveCamera()
  private readonly eye=new Vector3()
  private whale?:Whale
  private leaving:Leaving[]=[]
  private screen!:Pane
  private opening!:Opening
  private stroke!:Line
  // What is said of both of them, for a wide picture and for an upright one.
  private readonly said=[new Group(),new Group()] as const
  private words:Label[]=[]
  private lines:Label[]=[]
  private readonly pages:Partial<Record<'wide'|'tall',Pages>>={}
  private turning?:Generator<Step>
  // The sheet lights the hall from below, as a white page does.
  private readonly page=new Object3D()
  private readonly white=new DataTexture(new Uint8Array([255,240,212,255]),1,1)
  private shine!:Panel
  private forget=()=>{}
  constructor(private readonly kit:Kit){this.group.add(this.score.root,this.town.root,this.page,this.inset.root)}
  *prepare():Generator<Step>{
    const {kit,group}=this
    let art:Awaited<ReturnType<typeof writing>>|undefined,plates:Awaited<ReturnType<typeof pictures>>|undefined,failed:unknown
    writing(kit).then(a=>{art=a},e=>{failed=e??Error('writing')});pictures(kit).then(a=>{plates=a},e=>{failed=e??Error('pictures')})
    while(!plates){if(failed)throw failed;yield 'wait'}
    yield* this.answer.prepare(kit.renderer,plates)
    this.screen=pane(kit,{picture:this.answer.at(kit.renderer,0,480,270),raw:true,w:at.w,h:at.h,height:at.at[1]})
    this.screen.root.position.set(...at.at);this.screen.root.rotation.y=at.turn;group.add(this.screen.root);this.opening=new Opening(this.screen);yield 'work'
    // The person's line comes to the glass. The first tap answers it.
    this.stroke=line(kit,{points:[[0,.02,-1.2],[-.5,.02,-2.3],[-1.7,.02,-2.9],[-2.5,.02,-4.1],[glass.x,.02,glass.z]],seed:12})
    group.add(this.stroke.root);yield 'work'
    // Both worlds stand below what is said of them, one on each side.
    const say=(on:Group,rows:string[],size:number)=>rows.map((text,i)=>{
      const l=label(kit,{text,size,font:'900 Gotham',align:'center'});l.root.position.y=((rows.length-1)/2-i)*size*1.16;on.add(l.root);return l
    })
    this.words=say(this.said[0],['Two AIs each got six hours','to make a film of their own.'],.44)
    this.lines=say(this.said[1],['Two AIs each','got six hours','to make a film','of their own.'],.66);group.add(...this.said);yield 'work'
    const c=kit.renderer.domElement
    yield* this.load(c.width===300&&c.height===150?upright(innerWidth,innerHeight):upright(c.width,c.height))
    this.whale=new Whale(this.answer.body);group.add(this.whale.mesh);yield 'work'
    while(!art){if(failed)throw failed;yield 'wait'}
    yield* this.town.build(kit.renderer,art)
    // The lights go to the first leaf of glass, one place for each shape of screen.
    this.leaving=lit.map(([x,y,z])=>new Leaving(this.town.hearths(),[.15,.35,.55,.75,.95,1.15].map(at=>[x+leads.films[0],y,z+leads.films[1],at]),when.rise,lasts));for(const l of this.leaving)group.add(l.root);yield 'work'
    this.white.needsUpdate=true
    this.page.matrixAutoUpdate=false;this.page.matrix.copy(desk).multiply(new Object3D().matrix.makeRotationX(-Math.PI/2)).scale(new Vector3(1/unit,1/unit,1/unit))
    this.shine={object:this.page,w:36*unit,h:23*unit,power:0,picture:this.white}
    this.forget=kit.lights.add(this.shine)
    // Its shadows have a shader of their own. Let it be ready too.
    this.town.pose(20,false,new Vector3(4,1,-3),false);yield 'work'
    yield* this.town.first(kit.renderer)
  }
  // Both pages and both plates for one shape of the picture.
  private *load(high:boolean):Generator<Step>{
    const {kit,group}=this,own=high?'phone':'wide'
    // Somebody may jump on before both pages are whole. Then what is here goes back.
    const made:{dispose():void}[]=[],keep=<T extends {dispose():void}>(x:T)=>{made.push(x);return x};let whole=false
    try{
      const notes=keep(yield* sheet(kit,('score-'+own) as 'score-wide')),map=keep(yield* sheet(kit,('town-'+own) as 'town-wide'))
      const scored=keep(new Scored(notes,high)),built=keep(new Built(map,high));group.add(scored.leaves.root,built.leaves.root);yield 'work'
      const w=townPage(high),plates=films.map(f=>keep(plate(kit,f,f===films[0]?(high?.255:.2):(high?24.5:42)*w.scale*unit,high,f===films[0]?0:7.7)));yield 'work'
      // Both stand beside their page, or above it where the picture is upright: they are
      // about the film, and not a part of its page.
      const m=measure(high),[a,b]=plates,right=high?m.left+.06:m.right+.20
      a.root.position.set(at.at[0]+Math.cos(at.turn)*right+facing.x*.03,m.top+(high?1.10:-.22),at.at[2]-Math.sin(at.turn)*right+facing.z*.03);a.root.rotation.y=at.turn
      // In a wide picture the film's own icons may lie above it.
      const [x,y]=high?[3,-w.p.bar-80]:[w.p.size[0]+30,10]
      b.root.matrixAutoUpdate=false;b.root.matrix.copy(desk).multiply(w.turn).multiply(new Matrix4().makeTranslation((x-w.centre[0])*w.scale,(w.centre[1]-y)*w.scale,-w.far-.1)).multiply(new Matrix4().makeScale(1/unit,1/unit,1/unit))
      group.add(a.root,b.root);this.pages[high?'tall':'wide']={scored,built,plates,map};whole=true;yield 'work'
    }finally{if(!whole)for(const x of made)x.dispose()}
  }
  // Somebody turned the tablet: the pages of the other shape, a piece at a time.
  turn(w:number,h:number):Step|undefined{
    if(this.pages[upright(w,h)?'tall':'wide'])return
    const next=(this.turning??=this.load(upright(w,h))).next()
    if(!next.done)return next.value
    this.turning=undefined;return 'work'
  }
  view(f:Frame){return camera(f)}
  // How the camera has moved and turned since `from`. What goes this way too stands
  // still before us.
  private carried(f:Frame,from:number){
    if(f.t<=from)return new Matrix4()
    const at=(t:number)=>{
      const v=camera({...f,t}),roll=v.roll??0
      return new Matrix4().lookAt(new Vector3(...v.position),new Vector3(...v.target),new Vector3(Math.sin(roll),Math.cos(roll),0)).setPosition(...v.position)
    }
    return at(f.t).multiply(at(from).invert())
  }
  // The sentence can be read for four seconds. The camera is still coming from the
  // station before while it lights up, so it is as much larger as it is further
  // away. When the camera leaves for the picture, most of the way it comes along.
  private hold(f:Frame){
    const k=soft((f.t+1.6)/3.2),from=2.6,along=f.t<5?this.carried(f,from):new Matrix4()
    this.said.forEach((g,i)=>{
      // Upright we come over from the middle of the hall. The picture grows from
      // below, so the sentence makes room for it.
      const rest=i?new Vector3(-1.95*k+3.4*(1-k),4.4+1.5*smooth(3.2,4.5,f.t),-6.4):new Vector3(-.3,3.69+.7*smooth(3.5,4.7,f.t),-6.4)
      g.position.copy(rest).lerp(rest.clone().applyMatrix4(along),.8)
      g.quaternion.identity().slerp(new Quaternion().setFromRotationMatrix(along),.8)
      g.scale.setScalar(1+(1-k)*-leads.pool[1]/(i?14.2:9.8))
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
    const own=this.pages[f.phone?'tall':'wide'],lifted=raised(t,f.phone)
    if(!own)this.turn(f.w,f.h)
    // The pane goes up when its page unfolds, and its rods grow with it.
    this.screen.root.position.y=at.at[1]+lifted
    // They step back behind the page, or its clamps would come through the paper.
    const rods=this.screen.root.children[1],reach=at.h/2+.1;rods.scale.y=(at.at[1]+reach+lifted)/(at.at[1]+reach);rods.position.y=reach*(1-rods.scale.y);rods.position.z=-.09*smooth(windows[0],windows[0]+.2,t)
    // The light goes out of the page as the whale leaves it: her own film still has her in
    // its picture, and beside the one out here a second whale would hold the eye.
    const near=smooth(.6,2.2,t),leave=1-smooth(14.4,15.5,t)
    if(t<18.6){
      // No finer than it is seen, and not at all behind our back.
      const wide=Math.max(this.across(f),t<2?this.across({...f,t:2}):0)
      if(wide>0&&t>-1.6){
        // The size changes with a cut of the film, or while the pane is still small.
        const best=Math.min(1280,Math.ceil(f.w*(f.phone?.98:.66)/64)*64),w=t<5||t>=12.8?[480,800].find(w=>w>=wide*f.w*1.15&&w<best)??best:best
        this.screen.picture(this.answer.at(kit.renderer,heard(t),w,Math.round(w*9/16)))
      }
      this.screen.set({show:1,lit:(.42+.58*near)*(.12+.88*leave),edge:.5*near*leave+.6*taps.reduce((s,n)=>s+(t>=n.at?Math.exp(-(t-n.at)*5):0),0)*.4})
      // The spark of the pool settles in Skunky's glass, and the picture opens from it.
      const lands=arrives[f.phone?'tall':'wide']
      this.opening.set(Math.max(0,Math.min(1,(t-lands)/1)),group.localToWorld(this.eye.set(...water)),4.8)
    }else this.screen.set({show:0})
    const l=this.stroke
    l.set(l.length*smooth(.7,taps[0].at,t),l.length*smooth(3.2,6,t),1)
    this.stroke.root.visible=t<6
    // Not before the hall of the pool has made room for it.
    const said=f.phone?1:.6
    for(const [set,on] of [[this.words,!f.phone],[this.lines,f.phone]] as const)set.forEach((w,i)=>w.set(on?smooth(said+i*.8/set.length,said+.6+i*.8/set.length,t):0,1-smooth(4.4,4.8,t)))
    this.hold(f)
    // Both names stand as long as their pages do.
    for(const p of Object.values(this.pages)){
      const on=p===own;p.plates[0].set(on?smooth(5.3,6.3,t):0,1-smooth(12.3,12.9,t));p.plates[1].set(on?smooth(18.0,19.0,t):0,1-smooth(24.8,25.2,t))
      if(!on)p.scored.leaves.root.visible=p.built.leaves.root.visible=false
    }
    own?.scored.pose(t,.12+.88*leave)
    whale?.pose(t,Math.max(44.4,heard(Math.max(t,12.8))+Math.min(0,t-12.8)),group.matrixWorld,raised(13,f.phone))
    if(whale){
      const n=whale.nose,h=whale.heading,k=smooth(13.2,14.4,t)*(1-smooth(16.8,17.8,t))
      score.shine([n.x,n.y,n.z],[h.x,h.y,h.z],k)
      if(k>.01)kit.lights.spark(group.localToWorld(new Vector3(n.x-h.x*1.4,Math.max(.4,n.y),n.z-h.z*1.4)),[.10*k,.42*k,.75*k],1.3)
    }
    const v=camera(f),day=1-smooth(31.2,32.4,t)
    town.place.dim.value=(t<17.6?.70+.12*smooth(15,16.6,t)-.42*smooth(3,5,t)*(1-smooth(12.6,14.6,t)):.82+.18*(1-day))*(1-smooth(38.5,39.8,t))
    this.shine.power=.035*day*smooth(16,17.6,t)
    town.pose(t,f.low,new Vector3(...v.position),f.phone,2*Math.tan(v.fov*Math.PI/360)/f.h)
    town.root.visible=t<39.9
    own?.built.pose(t,town.beat,town.slide,town.home,this.eye.set(...v.position).applyMatrix4(back),this.carried(f,scene.from),1)
    town.shade(kit.renderer)
    this.inset.pose(t,f.phone);if(own)this.inset.caption(own.map,f.phone)
    if(this.inset.root.visible){this.inset.size(f.phone?f.w*.8:f.h*.55,f.phone);town.look(kit.renderer,t,f.phone,this.inset.to)}
    this.leaving.forEach((l,i)=>{l.update(t,f.h);if(i!==+upright(f.w,f.h))l.root.visible=false})
    if(t>34.4&&t<39.2)kit.lights.spark(group.localToWorld(inTown([7,6,1])),[.7*smooth(34.5,35,t),.34*smooth(34.5,35,t),.10*smooth(34.5,35,t)],.7)
  }
  dispose(){
    this.forget();this.white.dispose();this.answer.dispose()
    this.screen?.dispose();this.stroke?.dispose();for(const l of [...this.words,...this.lines])l.dispose()
    for(const p of Object.values(this.pages)){p.scored.dispose();p.built.dispose();for(const l of p.plates)l.dispose()}
    this.turning?.return(undefined)
    this.whale?.dispose();for(const l of this.leaving)l.dispose();this.score.dispose();this.town.dispose();this.inset.dispose()
  }
}
export const make:Make=kit=>new Films(kit)
export {lasts}
