import {CanvasTexture,InstancedMesh,LinearFilter,Matrix4,Mesh,MirroredRepeatWrapping,Quaternion,Raycaster,Sphere,Triangle,Vector2,Vector3,
  type BufferAttribute,type Intersection,type Object3D} from 'three'
import {mix,sat} from '../stage/math.ts'
import {load,type Art} from '../opus/art.ts'
import {decode} from '../overture/stream.ts'
import {at,duration} from '../opus/cues.ts'
import {ramp} from '../opus/clock.ts'
import {Stage,onPage,type Parts,type View} from '../opus/stage.ts'
import {Lens,range,type Look} from '../opus/lens.ts'
import {type Paper} from '../opus/paper.ts'
import {lots} from '../opus/town.ts'
import {card,moment,spoken,studio} from '../opus/film.ts'
import {left,sheet} from '../opus/words.ts'
import {Pace} from '../opus/pace.ts'
import {lead} from './copy.ts'
import type {BuildingId,Clear,Known,OpenTown,Options,PaperSize,Picked,Tool,Town,WordId} from './api.ts'
import {Clocks,home} from './clocks.ts'
import {Orbit,fov} from './orbit.ts'
import {FilmSet} from './set.ts'
import {Glass,larger} from './glass.ts'
import {EmptyLine} from './line.ts'
import {Garden} from './garden.ts'
import {understand,type Known as Found} from './known.ts'
import {Folding,printable} from './sheets.ts'
import {loadWriters,type Tile,type Writers} from './who.ts'

const beats=duration/at(1),tiles:Tile[]=['hill','home','roof','tree','water','moon']
const ease=(k:number)=>{const x=sat(k);return x*x*(3-2*x)}
// There and back again, on the part of the empty line that nobody writes on.
const shuttle=(b:number)=>9.3-5.3*Math.cos(Math.max(0,b-137.4)*Math.PI/13)
type Lifted={id:BuildingId,sheet:Folding,k:number,from:number,back?:number}
type Size={width:number,height:number,ratio:number,clear:Clear}

// The town on its desk, for someone to walk round. It is the film's own stage:
// the same paper and the same clock, with a camera and hands of its own.
class Room implements Town{
  readonly flat=false
  private readonly stage:Stage
  private readonly eyes=new Orbit()
  private clocks=new Clocks()
  private readonly garden:Garden
  private readonly line:EmptyLine
  private readonly plate=document.createElement('canvas')
  private readonly paint:CanvasRenderingContext2D
  private readonly film:CanvasRenderingContext2D
  private readonly studio:CanvasTexture
  private set?:FilmSet
  private small?:Lens
  private glass?:Glass
  private pace=new Pace
  private size!:Size
  private resized=true
  private ratio=1

  private mode:'free'|'play'|'hold'='free'
  private beat=()=>home
  private goal=home
  // The beat on show, and the two clocks that never stop: one for whatever is
  // folding and one for whatever only sways.
  private plot=home
  private time=0
  private sway=home
  private dip=1
  private using:Tool='build'
  private quiet:boolean
  private dirty=9
  private drift=0
  private touched=-1e9

  private lens0={x:0,y:0,set:false}
  private spot={x:0,y:0,show:0}
  private arrived=false
  // How far away the sheet in our hands is.
  private sharp=0

  private lifted?:Lifted
  private landing:Lifted[]=[]
  private asked=new Set<string>()
  private river?:number
  private waiting=0

  private next=0
  private last=0
  private wake=false
  private over=false
  constructor(private canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,private art:Art,private who:Writers,private options:Options){
    this.quiet=this.clocks.still=options.reduced
    this.plate.width=960;this.plate.height=540
    this.paint=this.plate.getContext('2d',{alpha:false})!
    this.film=options.film.getContext('2d',{alpha:false})!
    this.stage=new Stage(canvas,gl,art,this.plate,sheet(),false,undefined,true)
    this.garden=new Garden(this.stage)
    this.line=new EmptyLine(this.stage.verse)
    this.studio=dim(art.studio)
    canvas.addEventListener('webglcontextlost',this.drop)
    this.size={width:canvas.clientWidth||960,height:canvas.clientHeight||540,ratio:Math.min(2,devicePixelRatio),
      clear:{left:0,top:0,width:canvas.clientWidth||960,height:canvas.clientHeight||540}}
  }
  // Everything the first frame needs, a piece at a time, so that the desk
  // around it answers in the meantime.
  async begin(){
    const {stage}=this,rest=()=>new Promise(r=>setTimeout(r))
    while(!this.over&&stage.grow())await rest()
    const warm=stage.warm()
    while(!this.over&&!warm.next().done)await rest()
    if(this.over)return
    // The land and the strips on it move, and are never off the picture for long.
    for(const m of [stage.sheets[0],...stage.strips])m.geometry.boundingSphere=new Sphere(new Vector3(0,2,0),32)
    stage.desk.scale.set(3,5,1)
    this.last=performance.now();this.eyes.settle()
    this.draw(this.last)
    this.awake(true)
  }
  private drop=()=>{
    if(this.over)return
    this.awake(false);this.over=true
    this.options.lost()
  }

  // ---- what the desk asks for
  resize(width:number,height:number,ratio:number,clear:Clear){this.size={width,height,ratio,clear};this.resized=true;this.dirty=3}
  tool(name:Tool){
    this.dirty=3
    if(name===this.using)return
    if(name==='set'){this.eyes.home();this.eyes.aim(.92,.34);this.arrived=false;this.set?.forget()}
    else if(this.using==='set')this.eyes.home()
    if(name==='read')this.lens()
    this.using=name
  }
  toggle(word:WordId,on:boolean){this.clocks.toggle(word,on,this.time);this.dirty=3}
  typed(text:string):Known[]{
    const known=understand(text),done=known.filter(k=>k.to<text.length),letter=Math.abs(text.length-this.line.text.length)<2
    this.line.write(text)
    clearTimeout(this.waiting)
    // The word they are still in the middle of may turn into another one, so
    // what it replaces waits too. Not when a whole new line was pasted in.
    if(done.length===known.length)this.wish(known)
    else{
      this.wish(done,letter)
      this.waiting=window.setTimeout(()=>this.wish(known),this.quiet?0:420)
    }
    this.dirty=3
    return known
  }
  private wish(known:Found[],keep=false){
    this.garden.want(known,this.time,keep)
    const ids=new Set<string>(known.map(k=>k.id))
    for(const id of ids)if(!this.asked.has(id)){
      if(id==='river')this.river=this.time
      else if(this.clocks.knows(id))this.clocks.again(id,this.time)
    }
    if(keep)for(const id of ids)this.asked.add(id)
    else this.asked=ids
    this.dirty=3
  }
  orbit(turn:number,tilt:number){this.eyes.turn(turn,tilt);this.touch()}
  private touch(){this.touched=performance.now();this.dirty=3}
  zoom(by:number,x?:number,y?:number){
    let to:Vector3|undefined
    if(x!==undefined&&y!==undefined&&this.using!=='set'){
      // Where that ray meets the town, or the page if it misses.
      const {origin:o,direction:d}=this.ray(x,y).ray,high=1.2,k=d.y<-.02?(high-o.y)/d.y:0
      if(k>0)to=o.clone().addScaledVector(d,k)
    }
    this.eyes.zoom(by,to);this.touch()
  }
  lens(x?:number,y?:number){
    const [a,b]=this.onscreen(slope)
    this.lens0={x:x??a,y:y??b,set:x!==undefined};this.dirty=3
  }
  pick(x?:number,y?:number):Picked|undefined{
    const {clear:c}=this.size,X=x??(this.using==='read'?this.lens0.x:c.left+c.width/2),Y=y??(this.using==='read'?this.lens0.y:c.top+c.height/2)
    if(this.using==='set')return
    if(this.using==='read'){
      const line=this.written(X,Y)?.line
      return line&&{kind:'line',line}
    }
    for(const hit of this.hits(X,Y)){
      const id=this.using==='fold'?this.building(hit.object):this.word(hit)
      if(!id)return
      return this.using==='fold'?{kind:'building',id:id as BuildingId}:{kind:'word',id:id as WordId}
    }
  }
  fold(id:BuildingId|undefined,k:number){
    this.dirty=3
    if(this.lifted&&this.lifted.id!==id){
      const l=this.lifted
      l.from=l.k;l.back=performance.now();this.landing.push(l);this.lifted=undefined
    }
    if(!id)return
    if(!this.lifted){
      const i=this.landing.findIndex(l=>l.id===id)
      if(i>=0){this.lifted=this.landing.splice(i,1)[0];this.lifted.back=undefined}
      else this.lifted={id,sheet:this.lift(id),k,from:k}
    }
    this.lifted.k=k
  }
  print(id:BuildingId,paper:PaperSize){return printable(id,paper,this.options.url)}
  play(beat:()=>number){this.mode='play';this.beat=beat;this.clocks.play(this.now());this.dirty=3}
  seek(beat:number){
    if(this.mode!=='hold'){this.mode='hold';this.clocks.play(beat)}
    this.goal=beat;this.dirty=3
  }
  stop(){
    if(this.mode==='free')return
    this.mode='free';this.clocks.finish(this.time);this.sway=home;this.dirty=3
  }
  reset(){
    this.mode='free';this.sway=home
    this.clocks=new Clocks();this.clocks.still=this.quiet
    clearTimeout(this.waiting);this.line.write('');this.asked.clear();this.river=undefined
    this.garden.want([],this.time)
    this.fold(undefined,1)
    this.eyes.home();if(this.using==='set')this.eyes.aim(.92,.34)
    this.lens()
  }
  still(on:boolean){this.quiet=this.clocks.still=on;this.dirty=3}
  awake(on:boolean){
    cancelAnimationFrame(this.next);this.wake=on&&!this.over
    if(!this.wake)return
    this.last=performance.now();this.dirty=3
    const tick=(ms:number)=>{
      if(!this.wake)return
      this.next=requestAnimationFrame(tick)
      this.draw(ms)
    }
    this.next=requestAnimationFrame(tick)
  }
  dispose(){
    this.awake(false);this.over=true
    clearTimeout(this.waiting)
    this.canvas.removeEventListener('webglcontextlost',this.drop)
    for(const l of [...this.landing,...this.lifted?[this.lifted]:[]])l.sheet.dispose()
    this.garden.clear();this.glass?.dispose();this.small?.dispose();this.studio.dispose()
    this.stage.dispose()
    this.plate.width=this.plate.height=1
  }

  // ---- one frame
  private now(){return this.mode==='play'?Math.min(beats,Math.max(-lead,this.beat())):this.mode==='hold'?this.goal:home}
  private draw(ms:number){
    const {quiet,stage,mode}=this,dt=Math.min(.1,Math.max(0,(ms-this.last)/1000)),step=dt/at(1)
    this.last=ms
    const to=this.now(),was=this.plot
    // A hand on the slider moves in whole beats. The town takes them smoothly.
    this.plot=mode==='hold'&&!quiet&&Math.abs(to-was)<14&&Math.abs(to-was)>.004?was+(to-was)*(1-Math.exp(-dt*13)):to
    if(mode==='play')this.options.frame(this.plot)
    const b=quiet&&mode!=='free'?card(this.plot):this.plot
    if(quiet&&!this.dirty&&(mode==='free'||b===card(was)))return
    if(this.dirty)this.dirty--
    if(!quiet){
      this.time+=step
      this.sway=mode==='free'?this.sway+step:this.plot
      if(Math.abs(this.plot-was)>5)this.dip=1
      this.dip=Math.max(0,this.dip-dt/.5)
      if(this.pace.late(ms,ms/1000))this.resized=true
    }else{this.dip=0;this.sway=home}
    if(this.resized)this.fit()

    const text=this.line.text,parts=this.parts(b,mode==='free',text)
    // The film's own house leaves its light on the snow and its smoke in the
    // air. They go while it rises, and are back before it lands.
    const up=[this.lifted,...this.landing].find(l=>l?.id==='home')
    if(up)parts.tuck=Math.max(parts.tuck??0,ease((.7-up.k)*2))
    stage.ready();stage.pose(b,quiet,parts,this.sway)
    this.write(b,mode==='free',text)
    this.garden.pose(b,this.time,mode==='free',quiet)
    this.show(b,dt,ms,parts.tree)
  }
  private parts(b:number,free:boolean,text:string):Parts{
    const p=this.clocks.parts(b,this.time),{garden}=this
    if(free){
      p.line=200
      p.train=garden.train===undefined?0:this.quiet?152:135.9+this.time-garden.train
      p.run=shuttle
      if(this.river!==undefined){
        const w=37.5+this.time-this.river
        if(w>41.2||this.quiet)this.river=undefined
        else p.river=w
      }
    }else if(text){
      p.run=shuttle
      if(garden.train===undefined)p.train=0
    }
    return p
  }
  // The poem, the line after it, and the cursor.
  private write(b:number,free:boolean,text:string){
    const {verseRows:v,caret}=this.stage,{end}=this.line
    if(free){
      v.set(text?99:14,0,0,1)
      caret.visible=this.quiet||this.sway%2<1.25
      caret.position.x=text?onPage(0,end).x+.16:-16.4
    }else if(text&&b>=134){
      const x=mix(left,end,sat((b-134)/2))
      v.set(15,x,0,1);caret.position.x=onPage(0,x).x+.16
    }
  }
  private fit(){
    const {width,height,ratio,clear}=this.size
    this.resized=false
    this.ratio=ratio*this.pace.scale
    const w=Math.max(2,Math.round(width*this.ratio)),h=Math.max(2,Math.round(height*this.ratio))
    if(this.canvas.width!==w||this.canvas.height!==h)this.stage.resize(w,h,false)
    this.eyes.resize(width,height,clear)
    // Nobody has seen it anywhere else yet.
    if(this.dip===1)this.eyes.settle()
    if(!this.lens0.set)this.lens()
  }
  private show(b:number,dt:number,ms:number,tree?:number){
    const {stage,quiet,eyes:orbit,using}=this,{u}=stage,count=Math.round(ms*.06)
    const open=1-ease(this.dip),dark=ramp(75.7,78.5,b)*(1-ramp(115.9,118.4,b))
    // The set first: what the paper camera sees is the film.
    const onSet=using==='set',film=onSet&&this.roll(b,dt,open,count,tree)
    // Then ours.
    orbit.step(dt,quiet,!onSet)
    const idle=!quiet&&(using==='build'||onSet)&&ms-this.touched>2500
    this.drift+=((idle?1:0)-this.drift)*(1-Math.exp(-dt*.8))
    const {eye,at}=orbit.view(quiet?0:.05*Math.sin(this.time*.055)*this.drift),far=eye.distanceTo(at)
    const piece=orbit.window(this.ratio)
    piece[4]=this.canvas.width;piece[5]=this.canvas.height
    const up=this.sheets(eye,at,far,ms)
    u.haze.value.w*=Math.min(1,34/far)
    // From this far away the writing needs more light than the film gives it.
    u.hush.value*=1+1.6*dark;u.voice.value*=1+.8*dark
    const {uniforms}=stage.backdrop.material
    uniforms.plate.value=this.studio
    const {yaw,pitch}=orbit.angles
    // The painted desk is dark, and it starts exactly where ours ends.
    const level=.5-Math.tan(pitch)/Math.tan(fov*Math.PI/360)*-.5+piece[3]/piece[1]
    uniforms.part.value.set(.7*this.canvas.width/this.canvas.height/1.78,.7,.15+yaw*.22,.32-.7*level)
    const {thrown}=stage
    thrown.dim.value=1-.93*dark
    thrown.shown.value+=((onSet?1:0)-thrown.shown.value)*(quiet?1:1-Math.exp(-dt*6))
    const under=using==='read'?this.written(this.spot.x,this.spot.y):undefined
    this.mark(under)
    const look:Look={focus:mix(far,this.sharp,Math.min(1,up*5)),aperture:mix(.011,.05,up),widest:mix(.0026,.011,up),near:1.1,
      bloom:.55+.5*dark,colour:1.04,edge:.32,open,tint:new Vector3(1,1,1),reach:.42}
    const v:View={eye,at,fov,roll:0,look,plate:95,wood:true,piece,dim:1-.93*dark,again:film,
      // On a phone the whole set only fits from very far away.
      range:Math.max(range,far+130)}
    stage.render(v,count)
    if(this.set)this.set.root.visible=false
    this.read(v,dt,count)
  }
  // The film itself, for the corner of the desk and for the painting.
  private roll(b:number,dt:number,open:number,count:number,tree?:number){
    const {stage,quiet,film:c}=this,{canvas:to}=c,set=this.set??=this.build()
    const w=Math.min(to.width,this.canvas.width),h=Math.min(to.height,this.canvas.height,Math.round(w*9/16))
    if(w<16||h<9)return false
    const lens=this.small??=new Lens(stage.renderer,false)
    if(lens.stage.width!==w||lens.stage.height!==h)lens.resize(w,h)
    const shown={...moment(b,16/9),tree},v=shown.view
    studio(this.paint,this.art,b,shown,quiet,true)
    stage.plate.needsUpdate=true
    const {uniforms}=stage.backdrop.material
    uniforms.plate.value=stage.plate;uniforms.part.value.set(1,1,0,0)
    v.look.open*=open
    stage.renderer.setViewport(0,0,w,h)
    stage.render(v,count,lens)
    stage.renderer.setViewport(0,0,this.canvas.width,this.canvas.height)
    c.imageSmoothingQuality='high'
    c.drawImage(this.canvas,0,this.canvas.height-h,w,h,0,0,to.width,to.height)
    spoken(c,b,quiet)
    stage.thrown.film.value.multiplyMatrices(stage.camera.projectionMatrix,stage.camera.matrixWorldInverse)
    // A cut moves the paper camera at once. We take our time.
    this.eyes.look(set.pose(v,dt,quiet,this.mode==='play',this.eyes.far),new Vector3(2,2,0),quiet||!this.arrived?1:1-Math.exp(-dt*1.6))
    this.arrived=true
    // The arm that he holds out over the town only looks right from the film's
    // camera. On the painting that we walk round it is painted.
    if(v.arm){studio(this.paint,this.art,b,{...shown,flat:true},quiet,true);stage.plate.needsUpdate=true}
    set.root.visible=true
    return true
  }
  private build(){
    const s=new FilmSet(this.stage.inks,this.stage.plate)
    this.stage.scene.add(s.root)
    return s
  }
  // Whatever has been lifted off, in front of us and square to our eyes.
  private sheets(eye:Vector3,at:Vector3,far:number,ms:number){
    const all=[...this.landing,...this.lifted?[this.lifted]:[]]
    if(!all.length)return 0
    const back=eye.clone().sub(at).normalize(),right=new Vector3(0,1,0).cross(back).normalize(),up=back.clone().cross(right)
    const turn=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,back,up.clone().negate()))
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),.1))
    const near=far*.45,[wide,high]=this.eyes.shows(near)
    let most=0
    for(const l of all){
      if(l.back!==undefined){
        const t=this.quiet?1:(ms-l.back)/800
        if(t>=1){l.sheet.dispose();this.landing.splice(this.landing.indexOf(l),1);continue}
        l.k=mix(l.from,1,ease(t))
      }
      const {width,height}=l.sheet.size,s=.9*Math.min(2*wide/width,2*high/height)
      l.sheet.settle={position:eye.clone().addScaledVector(back,-near),quaternion:turn,scale:new Vector3(s,s,s)}
      l.sheet.pose(l.k)
      const b=this.house(l.id)
      ;('root' in b?b:b.house).root.visible=false
      const lifted=ease((1-l.k)*1.5)
      // The eye stays on the walls, all the way up from the town.
      if(lifted>=most){
        const wall=l.sheet.root.children[l.sheet.net.pieces.findIndex(p=>p.id==='house')]
        this.sharp=eye.clone().sub(new Vector3().setFromMatrixPosition(wall.matrixWorld)).dot(back);most=lifted
      }
    }
    return most
  }
  private house(id:BuildingId){
    const s=this.stage
    return id==='home'?s.home:id==='school'?s.school:id==='bakery'?s.bakery:s.cottages[+id.slice(7)]
  }
  private lift(id:BuildingId){
    const s=this.stage,sheet=new Folding(s.inks,id),b=this.house(id)
    const [x,z,turn]=id==='home'?lots.home:id==='school'?lots.school:id==='bakery'?lots.bakery:lots.row[+id.slice(7)]
    sheet.root.position.set(x,s.height(x,z)-(id==='home'?.1:.04),z);sheet.root.rotation.y=turn
    sheet.match(b)
    s.scene.add(sheet.root)
    return sheet
  }
  // The reading glass, over a second and larger look at the same place.
  private read(v:View,dt:number,count:number){
    const {spot:s,lens0:l,quiet,stage,size:{clear}}=this,on=this.using==='read',q=quiet?1:1-Math.exp(-dt*22)
    // Until somebody moves it, it stays on the front of the hill.
    if(!l.set)[l.x,l.y]=this.onscreen(slope)
    if(on&&s.show<.01){s.x=l.x;s.y=l.y}
    s.show+=((on?1:0)-s.show)*(quiet?1:1-Math.exp(-dt*11))
    s.x+=(l.x-s.x)*q;s.y+=(l.y-s.y)*q
    if(s.show<.01)return
    const glass=this.glass??=new Glass(stage.renderer),{u}=stage,[W,H,x0,y0]=v.piece!
    const r=Math.round(Math.max(78,Math.min(178,Math.min(clear.width,clear.height)*.25))*this.ratio),x=s.x*this.ratio,y=s.y*this.ratio
    glass.resize(2*r)
    const was=[u.bare.value,u.hush.value,u.voice.value],from=u.bareFrom.value.clone()
    u.bare.value=1;u.hush.value=2.5;u.voice.value=0;u.bareFrom.value.set(0,0,0,1e3)
    const z=larger
    stage.render({...v,bare:true,again:true,piece:[W*z,H*z,(x0+x)*z-r,(y0+y)*z-r,2*r,2*r],
      look:{...v.look,aperture:0,widest:0,bloom:.3,edge:0}},count,glass.lens,glass.picture)
    ;[u.bare.value,u.hush.value,u.voice.value]=was;u.bareFrom.value.copy(from)
    glass.draw(x,y,r*(.86+.14*s.show),this.canvas.width,this.canvas.height,s.show)
  }

  // ---- what is under a point
  private ray(x:number,y:number){
    const {eye,at}=this.eyes.view(this.quiet?0:.05*Math.sin(this.time*.055)*this.drift),{width:w,height:h}=this.size
    const [,,x0,y0]=this.eyes.window(1),k=Math.tan(fov*Math.PI/360)
    const ahead=at.clone().sub(eye).normalize(),right=ahead.clone().cross(new Vector3(0,1,0)).normalize(),up=right.clone().cross(ahead)
    const X=(x+x0)/w*2-1,Y=1-(y+y0)/h*2
    return new Raycaster(eye,ahead.addScaledVector(right,X*k*w/h).addScaledVector(up,Y*k).normalize(),.1,Math.max(range,eye.distanceTo(at)+130))
  }
  // And the other way: where a place in the town is on the screen.
  private onscreen(p:Vector3):[number,number]{
    const {eye,at}=this.eyes.view(),{width:w,height:h}=this.size,[,,x0,y0]=this.eyes.window(1),k=Math.tan(fov*Math.PI/360)
    const ahead=at.clone().sub(eye).normalize(),right=ahead.clone().cross(new Vector3(0,1,0)).normalize(),up=right.clone().cross(ahead)
    const d=p.clone().sub(eye),z=d.dot(ahead)*k
    return [(d.dot(right)/z*h/w+1)/2*w-x0,(1-d.dot(up)/z)/2*h-y0]
  }
  private *hits(x:number,y:number):Generator<Intersection>{
    const all:Mesh[]=[]
    this.stage.scene.traverseVisible(o=>{
      if(o instanceof Mesh&&!(o instanceof InstancedMesh)&&o.geometry.getAttribute('place')&&(o.material as Paper).uniforms?.tile)all.push(o)
    })
    for(const hit of this.ray(x,y).intersectObjects(all,false)){
      const {uniforms:m}=(hit.object as Mesh).material as Paper,p=this.place(hit)
      if(p&&p.x<=m.reveal.value&&p.x>=m.worn.value)yield hit
    }
  }
  // The place attribute at that very point, which is where the writing is read.
  private place(hit:Intersection){
    const {face,object,point}=hit
    if(!face)return
    const g=(object as Mesh).geometry,pos=g.getAttribute('position') as BufferAttribute,at=g.getAttribute('place') as BufferAttribute
    const [a,b,c]=[face.a,face.b,face.c].map(i=>new Vector3().fromBufferAttribute(pos,i)),k=new Vector3()
    if(!Triangle.getBarycoord(object.worldToLocal(point.clone()),a,b,c,k))return
    const [p,q,r]=[face.a,face.b,face.c].map(i=>new Vector2().fromBufferAttribute(at,i))
    return p.multiplyScalar(k.x).addScaledVector(q,k.y).addScaledVector(r,k.z)
  }
  private written(x:number,y:number){
    for(const hit of this.hits(x,y)){
      const {uniforms:m}=(hit.object as Mesh).material as Paper,tile=tiles[m.tile.value],{point:o}=hit
      if(!tile)continue
      // On the page the lines fade out round the foot of the hill.
      if(hit.object===this.stage.sheets[0]&&Math.hypot((o.x-7)*.72,o.z+3)>6.2)return
      const p=this.place(hit)!,s=m.scale.value,X=p.x*s.x+s.z,Y=p.y*s.y+s.w,U=X-Math.floor(X),V=1-(Y-Math.floor(Y)),line=this.who.at(tile,U,V)
      return line&&{line,tile,at:o,box:this.who.box(tile,line.id,U,V)}
    }
  }
  private mark(found:ReturnType<Room['written']>){
    const {chosen,leaning,chosenAt}=this.stage.u as unknown as Record<'chosen'|'leaning'|'chosenAt',{value:{set(...n:number[]):void}}>,box=found?.box
    if(!found||!box){leaning.value.set(1,0,-9);return}
    chosen.value.set(box.x,box.y,box.w/2,box.h/2);chosenAt.value.set(found.at.x,found.at.y,found.at.z);leaning.value.set(Math.cos(box.rot),Math.sin(box.rot),tiles.indexOf(found.tile))
  }
  private belongs(o:Object3D,to:Object3D){for(let p:Object3D|null=o;p;p=p.parent)if(p===to)return true;return false}
  private building(o:Object3D):BuildingId|undefined{
    const ids:BuildingId[]=['home','school','bakery','cottage0','cottage1','cottage2','cottage3','cottage4','cottage5']
    return ids.find(id=>{const b=this.house(id);return this.belongs(o,('root' in b?b:b.house).root)})
  }
  private word({object:o,point:p}:Intersection):WordId|undefined{
    const s=this.stage,on=(to:Object3D)=>this.belongs(o,to)
    if(o===s.sheets[0])return s.height(p.x,p.z)>.35?'hill':undefined
    return on(s.home.root)?'house':on(s.school.house.root)?'school':on(s.bakery.house.root)?'shop':on(s.bridge.root)?'bridge':
      on(s.tree.root)?'tree':on(s.moon)?'moon':o===s.strips[0]?'road':undefined
  }
}

const slope=new Vector3(6.4,2.1,.4)
// The studio, out of focus and with the lights down.
function dim(image:HTMLImageElement){
  const tiny=document.createElement('canvas'),c=tiny.getContext('2d')!
  tiny.width=48;tiny.height=27
  c.imageSmoothingQuality='high';c.drawImage(image,0,0,48,27)
  c.globalCompositeOperation='multiply';c.fillStyle='#7484a8';c.fillRect(0,0,48,27)
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d')!
  canvas.width=384;canvas.height=216
  g.imageSmoothingQuality='high';g.drawImage(tiny,0,0,384,216)
  // Its desk is ours, so the painted one goes dark.
  const fade=g.createLinearGradient(0,112,0,150);fade.addColorStop(0,'#03060b00');fade.addColorStop(1,'#03060b')
  g.fillStyle=fade;g.fillRect(0,0,384,216)
  const t=new CanvasTexture(canvas)
  t.wrapS=MirroredRepeatWrapping;t.generateMipmaps=false;t.minFilter=LinearFilter
  return t
}

// The hosted film fetches a picture when its scene comes up. The town has no
// scenes, so it asks for its own: all but the phone's studio, the street and
// the opening's loose arm.
const spare=['studio-phone','stock','skyline','crest','trendai','arm']
async function pictures(){
  const art=await load()
  await Promise.all(Object.keys(art).filter(k=>!spare.includes(k)).map(k=>decode(art[k])))
  return art
}

export const open:OpenTown=async(canvas,options)=>{
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
  if(!gl)throw Error('No WebGL 2')
  const [art,who]=await Promise.all([pictures(),loadWriters(options.url('opus/room/who.json'))])
  const room=new Room(canvas,gl,art,who,options)
  await room.begin()
  return room
}
