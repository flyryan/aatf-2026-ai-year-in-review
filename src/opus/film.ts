import {type C,ease,safari} from '../overture/paint.ts'
import {duration,prelude,at} from './cues.ts'
import {type Art,bitmap} from './art.ts'
import {fibres} from './paper.ts'
import {Stage} from './stage.ts'
import {view} from './shots.ts'
import {acting,posing} from './acting.ts'
import {ramp} from './clock.ts'
import {mix} from '../stage/math.ts'
import {ahead} from '../overture/plates.ts'
import {room,posed,seated} from './room.ts'
import {out} from './reach.ts'
import {sheet,caption,byline} from './words.ts'
import {Pace} from './pace.ts'
import {approach,greet} from './opening.ts'
import {follow,loose,watch} from './follow.ts'
import {type Next} from './arrival.ts'
import {tail} from './berth.ts'
import {graphics} from '../overture/kept.ts'

export {plates} from './plates.ts'

const master=new URLSearchParams(location.search).has('capture')
// The stage draws no more pixels than a full HD frame needs on a laptop.
const limit=master?1e9:1920*1200
// The studio is behind the lens's focus in every shot. The lens looks at it in half the size
// anyway, so it is painted no larger, and goes over to the graphics card in a quarter of the bytes.
// Safari on an iPad spent more than half of each picture on that. Without a town in front of it
// it is the picture itself, and a card that can't keep distances can't blur it.
const softly=master?1:.5

// Reduced motion turns the film into picture cards: one for each thing a line
// asks for, drawn once it is there and all the words are down.
const cards=[[-4,3.3],[4.2,7.4],[8,15.2],[16,22.9],[24,28],[30,31.2],[32,39.2],[40,41.4],[42,43.4],[44,47],[48,55.2],[56,63],
  [64,75.4],[76,85.2],[86,95],[96,101],[103.2,111.4],[116,123.2],[123.6,130.9],[133.6,136.9]]
export const card=(b:number)=>cards.findLast(([from])=>b>=from)![1]

// His parts from the opening, and the drawings made for this film.
const cels=['head','tail','torso','awe','string','offer','blink']
// His head, loose, for the tree.
const turning=['tree-body','tree-heads']

// One moment of the film: its camera, and where that points in the studio. The
// town that people can walk round shows the film too, and asks here as well.
export function moment(b:number,aspect:number,paper=true):Moment{
  const {view:v,frame,shot}=approach(b,aspect,view(b,aspect))
  // Without the town there is nothing to come closer to.
  return {view:v,frame:paper||shot.who?frame:view(0,aspect).frame,shot}
}
// In the room the tree can be at another beat than the poem, or folded away, and
// his arm can be painted flat with the rest of him.
export type Moment=ReturnType<typeof view>&{tree?:number,flat?:boolean}
// The first line is on the page before it is over the picture.
export const spoken=(c:C,b:number,low:boolean,paper=true)=>caption(c,b,i=>i===0&&paper?ease(10.2,10.9,b):1,low)

// The studio, with Skunky in it, for one camera. It goes behind the paper, and
// it fades while only the writing is left. Says how far that has gone.
export function studio(g:C,art:Art,b:number,{view:v,frame,shot,tree=b,flat=false}:Moment,low:boolean,paper:boolean,full=false,t=b*at(1),shape=g.canvas.height/g.canvas.width,small=false){
  const {width:w,height:h}=g.canvas,dark=ramp(75.7,78.5,b)*(1-ramp(115.9,118.4,b))
  v.plate=mix(v.plate,v.look.focus*1.7,dark)
  if(dark<1&&!full){
    const pose=greet(b,acting(b,low),low)
    if(shot.who&&shot.who!=='none'&&(paper||shot.who!=='string'))Object.assign(pose,{cel:shot.who},posing(shot.who,b,low,tree))
    if(frame.desk){pose.x+=70;pose.y+=(frame.duck??0)-11}
    if(shot.id==='tree')watch(b,1/shape,pose,tree)
    if(shot.id==='awe'&&loose(tree))pose.head=follow(b,1/shape,pose,low,tree)
    if(shot.who==='string'){
      const [x,y]=posed(pose)
      v.beat=b;v.thread=[(x-frame.x)/frame.width*2,-(y-frame.y)/(frame.width*shape)*2]
    }
    if(shot.who==='offer'){
      // His left arm comes out over the town, which draws it.
      pose.reach=out(b);if(!paper||flat)pose.flat=frame.duck??0;pose.bare=!paper
      const at=seated(pose)
      if(pose.flat===undefined)v.arm={b,seat:(p,q)=>{const [x,y]=at(p,q);return [(x-frame.x)/frame.width*2,-(y-frame.y)/(frame.width*shape)*2]}}
    }
    room(g,art,frame,t,pose,0,low,shot.id==='land'?b:undefined,small)
  }
  if(dark>0){
    const fill=g.createLinearGradient(0,0,0,h)
    fill.addColorStop(0,'#050c1c');fill.addColorStop(.62,'#0a1832');fill.addColorStop(1,'#060d1c')
    g.save();g.globalAlpha=dark;g.fillStyle=fill;g.fillRect(0,0,w,h);g.restore()
  }
  return dark
}

export class Opus{
  private readonly c:C
  // No WebGL 2, or the graphics card has dropped us: see flat() below.
  private readonly gl:WebGL2RenderingContext|null
  private made?:Stage
  private lost=false
  private readonly plate=document.createElement('canvas')
  private readonly behind:C
  private readonly warming:Generator<void>
  private empty=false
  private decoded?:(t:number)=>void
  private pace=new Pace
  view?:Partial<ReturnType<typeof view>['view']>
  constructor(private canvas:HTMLCanvasElement,private art:Art,private next?:Next){
    this.c=canvas.getContext('2d',{alpha:false})!
    this.plate.width=960;this.plate.height=540
    this.behind=this.plate.getContext('2d',{alpha:false})!
    const g=document.createElement('canvas')
    this.gl=graphics(g,{alpha:false,antialias:false,preserveDrawingBuffer:master,powerPreference:'high-performance'})
    g.addEventListener('webglcontextlost',()=>{this.lost=true})
    this.warming=this.warm()
  }
  // Starting WebGL and setting the stage are two steps, unless a frame is
  // asked for in between.
  get stage(){
    const {gl}=this
    if(!this.made&&gl&&!this.lost){
      this.made=new Stage(gl.canvas as HTMLCanvasElement,gl,this.art,this.plate,sheet(),master,this.next)
      this.lay(this.share);this.fit(this.made)
    }
    return this.made
  }
  resize(w:number,h:number){
    this.canvas.width=w;this.canvas.height=h
    this.lay(this.share);this.empty=false
    if(this.made)this.fit(this.made)
  }
  // How many pixels the town has.
  private get town(){
    const {width:w,height:h}=this.canvas,k=Math.min(1,Math.sqrt(limit/(w*h)))*this.pace.scale
    return [Math.round(w*k),Math.round(h*k)]
  }
  private get share(){return this.gl&&!this.lost&&this.made?.lens.deep!==false?softly:1}
  private lay(share:number){
    const [w,h]=this.town.map(n=>Math.round(n*share)),{plate}=this
    if(plate.width===w&&plate.height===h)return
    plate.width=w;plate.height=h
  }
  private fit(stage:Stage){
    const {width:w,height:h}=this.canvas,[wide,high]=this.town
    stage.resize(wide,high);stage.plate.dispose()
    // Its cards are painted once, whatever the pace.
    stage.arrival?.resize(w,h,Math.min(1,Math.sqrt(limit/(w*h))))
  }
  // One small piece of work per tick, during the scene before.
  prepareNext(t:number){
    if(this.warming.next().done&&this.made&&!this.lost&&t>at(112))this.made.arrival?.ahead(this.made.renderer)
  }
  // How long it plays on past its last beat, while the next scene takes over.
  get tail(){return this.made?.arrival?.possible&&!this.lost?tail:0}
  private *warm():Generator<void>{
    yield
    if(!this.made)yield* fibres()
    yield
    const {stage}=this
    if(!stage)return
    yield
    while(stage.grow())yield
    const tall=this.canvas.width/this.canvas.height<1.2
    // Two queues, because the clock below ends before a longer one would.
    this.decoded=ahead([[tall?'studio-phone':'studio',...cels],[...turning,...tall?[]:['room']]].map(l=>[9,1e9,...l.map(k=>this.art[k])] as const),bitmap)
    // The studio's pictures come in one after the other meanwhile.
    const warm=stage.warm()
    for(let i=0,done=false;!done||i<60;i++){
      done=!!warm.next().done
      if(i<60)this.decoded(6+i*.05)
      yield
    }
    // Safari would unpack these two inside the first of the pictures below.
    if(safari)for(const k of ['torso','cheek'])this.art[k]?.decode().catch(()=>{})
    for(const b of [2,10,13,20,28,37,43,50,58,70,86,99,107,122,132,138]){
      for(let i=0;i<3;i++)yield
      // The last of them shows the station. Its painting comes in pieces, too, once its art is there.
      if(b===138)for(let i=0;i<60&&stage.arrival?.wanting;i++){stage.arrival.ahead(stage.renderer);yield}
      yield* this.rehearse(at(b))
    }
  }
  // The same as draw(), in three pictures of the film: the studio is painted, goes over to the
  // graphics card, and is drawn with the town in front of it. In one go, Safari on an iPad stood
  // still for three pictures. A frame that is asked for in between paints the studio anew, so
  // whatever is on the plate then goes over once more.
  private *rehearse(t:number):Generator<void>{
    const seen=this.paint(t,false),{stage}=seen
    if(stage&&!this.lost){
      if(!seen.full){this.empty=false;yield;if(this.lost)return;stage.plate.needsUpdate=true;stage.renderer.initTexture(stage.plate)}
      yield
      if(this.lost)return
    }
    this.show(seen)
  }
  frameAt(t:number,low=false){
    t=Math.min(duration+this.tail,Math.max(-prelude,t))
    if(!low&&!master&&this.pace.late(performance.now(),t))this.resize(this.canvas.width,this.canvas.height)
    this.draw(t,low)
  }
  private draw(t:number,low:boolean){
    const seen=this.paint(t,low),{stage,full,dark}=seen
    if(stage){
      if(!full&&(dark<1||!this.empty))stage.plate.needsUpdate=true
      this.empty=dark>=1
    }
    this.show(seen)
  }
  // Everything behind the paper, on its plate.
  private paint(t:number,low:boolean){
    const {stage}=this,{width:w,height:h}=this.canvas,b=low?card(t/at(1)):t/at(1)
    const paper=stage&&!this.lost,{view:v,frame,shot}=moment(b,w/h,!!paper)
    Object.assign(v,this.view)
    if(paper){stage.ready();stage.pose(b,low)}
    v.thread=undefined;v.beat=undefined;v.arm=undefined
    const next=paper?stage.arrival:undefined
    if(next){
      const k=1-next.plain,l=v.look
      l.plain=next.plain;l.aperture*=k;l.widest*=k;l.bloom*=k;l.edge*=k;l.reach*=next.soft
    }
    if(!paper)this.lay(1)
    const dark=studio(this.behind,this.art,b,{view:v,frame,shot},low,!!paper,next?.full,t,h/w,!!paper&&this.share<1)
    return {t,low,b,v,shot,dark,full:!!next?.full,stage:paper?stage:undefined}
  }
  // The town in front of it, and the words.
  private show({t,low,b,v,shot,stage}:ReturnType<Opus['paint']>){
    const {c}=this,{width:w,height:h}=this.canvas
    c.imageSmoothingQuality='high'
    c.drawImage(stage?stage.render(v,Math.round(t*60)):this.plate,0,0,w,h)
    spoken(c,b,low,!!stage)
    byline(c,t,shot.id==='hill'&&!!stage&&!low)
  }
  dispose(){
    this.decoded?.(-1)
    if(this.made)this.made.dispose()
    else this.gl?.getExtension('WEBGL_lose_context')?.loseContext()
    this.plate.width=this.plate.height=1
  }
}
