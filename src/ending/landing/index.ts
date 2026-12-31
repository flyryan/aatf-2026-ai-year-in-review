import {type C,type Paints,ease,mix,sheet} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import {afresh,again,guard,waiting} from '../../overture/kept.ts'
import type {Step} from '../../overture/shaders.ts'
import type {MakeLanding,LandingFilm,LandingKit} from '../station.ts'
import times from '../../previously/times.json' with {type:'json'}
import {alone,landing as lasts,start} from '../timing.ts'
import {upright} from '../shape.ts'
import {asleep,cues,lamp,says} from './times.ts'
import {Page,above,dot,dotSize,dots,pageAt,prepareDots,size} from './page.ts'
import {Leaf,goes,high} from './leaf.ts'
import {drawLeft,forgetLeft,grown,hand,other,prepareLeft,setHand,setOther} from './hand.ts'
import {Paws,armFiles} from './arms.ts'
import {type On,Shade,forgetPencil} from './shade.ts'
import {Room,type RoomArt,resting,wide} from './room.ts'
import {Glass} from '../../glass/glass.ts'
import {Rake,breathing} from './rake.ts'
import {Macro,ember,last,prepareWax,wax} from './macro.ts'
import {now} from './slice.ts'
import {hurry} from '../../overture/rate.ts'
import {dust,hum,warmth} from './mood.ts'
import {Window,starVertex,windowFiles} from './window.ts'
import {Long,roomFiles} from './long.ts'
import {Him,himFiles,pages as large} from './him.ts'
import {Cast,follows} from './cast.ts'
import {limbs} from './limbs.ts'
import {leant} from './seat.ts'
import {Unpacked} from './unpack.ts'
import {Supply} from './supply.ts'
import {Bend} from './bend.ts'
import {Eve} from './eve.ts'
import {glow,open} from './alone.ts'
import {Lying} from './fly.ts'
import {board,flat,flight,hanging,invert,mul,standing,type Way,way} from './space.ts'

export const files={
  near:'ending/landing/near.webp',photo:'previously/happy-new-year.jpg',
  desk:'ending/landing/desk.webp',stock:'overture/stock.webp',crest:'brand/aatf.webp',eve:'ending/landing/eve.webp',
  ...roomFiles,...himFiles,...armFiles,...windowFiles
}
type Name=keyof typeof files

// There is one landing at a time, and the page tells it when the graphics go.
let here:Film|undefined,listening=false
// Somebody takes the pictures one by one, and each has to be exact.
const exact=typeof location!=='undefined'&&new URLSearchParams(location.search).has('capture')
function listen(){
  if(listening)return
  listening=true;guard(()=>here?.lost(),()=>here?.back())
}
class Film implements LandingFilm{
  readonly says=says
  private c:C
  private art={} as Record<Name,HTMLImageElement>
  private page!:Page
  private inside!:Room
  private long!:Long
  private him!:Him
  private cast!:Cast
  private lying!:Lying
  private leaf!:Leaf
  private paws!:Paws
  private shade!:Shade
  private tube?:{key:string,c:C,texture:WebGLTexture}
  private glass!:Glass
  // The tube has a canvas of its own. On a shared one its size changed twice a
  // picture, and Safari waited for that at the join.
  private tubes!:Glass
  private rake!:Rake
  private macro!:Macro
  private bend!:Bend
  private eve!:Eve
  private window!:Window
  private ready=false
  private phone?:boolean
  private unpacked=new Unpacked()
  private supply?:Supply
  private low=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)').matches
  private filling?:Generator<Step>
  // The page printed for the other shape: somebody has turned the phone before the landing is on.
  private turning?:Generator<Step>
  // The dots as one sees them from close by: two thirds of all the sums for the page, and only the
  // last two seconds show them. So the landing stands without them, and they come right after.
  // `waxed`: the shape they are there for.
  private waxing?:Generator<Step>
  private waxed?:boolean
  // Only they are left to do, or nothing.
  private easy=false
  grace(t:number){return this.easy&&this.waxed!==this.phone?cues.page.over-1-this.moment(t):undefined}
  private watching?:ReturnType<typeof setTimeout>
  private gone=false
  // What frameAt was last asked for, whether it could draw it or not.
  private last=0
  private failed=false
  private mending?:ReturnType<typeof setTimeout>
  private stumbled=0
  private mended=false
  private seen={t:-1,at:-1e9}
  private resting?:ReturnType<typeof setTimeout>
  constructor(private kit:LandingKit){this.c=kit.canvas.getContext('2d',{alpha:false})!;here=this;listen()}
  // The browser stopped its graphics process: everything painted ahead is empty.
  lost(){this.building?.return(undefined);this.turning?.return(undefined);this.waxing?.return(undefined);this.building=this.turning=this.waxing=this.waxed=undefined;this.stood=NaN;this.pack();this.ready=false}
  private pack(){this.filling?.return(undefined);this.filling=undefined;this.unpacked.close();this.supply?.close()}
  back(){
    // Without a glass it has not begun yet, or could not: then this is another try.
    if(this.gone||!this.glass&&!this.failed)return
    this.failed=false;this.glass?.dispose();this.tubes?.dispose();this.tube=undefined;this.phone=undefined
    this.stumbled=0;this.mended=false;this.building=this.build(Math.max(0,this.last));this.mend(0)
  }
  // While the film plays, its frames build everything again, a few steps in each. A
  // paused film asks for none, so it goes on by itself, for as long as somebody sees it.
  private mend(ms:number){
    clearTimeout(this.mending)
    this.mending=setTimeout(()=>{
      if(this.gone||this.failed||this.kit.canvas.hidden)return
      // It can stand before the last file is here.
      try{
        const step=this.ready?this.next(this.last):this.some(8)
        // The paused picture comes back as soon as it can, and what it still lacks behind that.
        const back=this.ready&&this.supply!.shows(this.moment(this.last))
        if(back&&(!this.mended||this.whole(this.last))){this.mended=true;this.frameAt(this.last,this.low)}
        if(!back||!this.whole(this.last))this.mend(step==='wait'?4:0)
      }catch(e){
        // Nobody else asks for the paused picture. So it is tried again, a few times.
        console.error('Landing',e)
        if(++this.stumbled<4)this.mend(500*this.stumbled)
      }
    },ms)
  }
  private some(ms:number){
    let step:Step='work'
    for(const start=performance.now();!this.ready&&step==='work'&&performance.now()-start<ms;)step=this.advance()
    return step
  }
  // Until the graphics are back there is nothing to do but wait.
  private advance():Step{
    if(!this.building)return 'wait'
    try{
      const {done,value}=this.building.next()
      if(done)this.building=undefined
      return done?'work':value
    }catch(e){
      this.failed=true;this.building=undefined
      // After a stop the browser may refuse new graphics for a moment. kept.ts asks again.
      if(again(()=>this.back())&&waiting())return 'wait'
      throw e
    }
  }
  // Whoever stops in the middle gets everything back.
  // It is built for one second first: the start, or where somebody jumped to.
  *prepare(t=0,early=false):Generator<Step>{
    this.last=t;this.building=this.build(Math.max(0,t),early)
    while(!this.ready&&!this.gone&&(!this.failed||waiting()))yield this.advance()
  }
  private building?:Generator<Step>
  private *build(from:number,early=false):Generator<Step>{
    const glass=this.glass=new Glass()
    this.rake=new Rake(glass);this.macro=new Macro(glass);this.bend=new Bend(this.tubes=new Glass());this.eve=new Eve(this.bend);this.window=new Window(glass);this.long=new Long(glass);this.him=new Him(glass);this.cast=new Cast(glass);this.lying=new Lying(glass);this.leaf=new Leaf(glass);this.paws=new Paws(glass);this.shade=new Shade(glass)
    this.lying.compile();yield 'work'
    this.leaf.compile();this.paws.compile();this.shade.compile();yield 'work'
    this.rake.compile();yield 'work'
    this.macro.compile();yield 'work'
    this.bend.compile();yield 'work'
    this.window.compile();yield 'work'
    this.long.compile(starVertex);yield 'work'
    this.him.compile(early);yield 'work'
    this.cast.compile();yield 'work'
    let open=0
    for(const name of Object.keys(files) as Name[]){
      // Thirty pictures that arrive together stop Safari for a third of a second.
      while(early&&open>1)yield 'wait'
      open++
      this.kit.picture(files[name]).then(im=>{this.art[name]=im;open--})
      // Skunky's four pages of poses and the two pictures of the room are the largest. Two of those together still stop it.
      while(early&&open&&([...large,'lit','night'] as readonly string[]).includes(name))yield 'wait'
    }
    const type=document.fonts.load('900 36px Gotham').then(()=>document.fonts.load('700 20px Gotham'))
    let set=false;type.then(()=>set=true)
    while(open||!set)yield 'wait'
    const a=this.art
    this.page=new Page(a as unknown as Paints)
    this.inside=new Room(a as unknown as RoomArt,this.bend)
    this.resize(this.kit.canvas.width,this.kit.canvas.height)
    yield 'work'
    // The page is printed from two pictures. It needs them only now. The paper stays
    // an <img>: Chrome scales an unpacked one a hair differently.
    const print=new Unpacked();let paper=false
    a.stock.decode().catch(()=>{}).then(()=>{paper=true})
    try{yield* print.open([a.crest]);while(!paper)yield 'wait';yield* this.fit()}finally{print.close()}
    yield* this.lying.prepare(a.desk)
    // May's monitor is cut out of a large painting, unpacked away from the page first.
    // If that fails, it is cut out of the file, and the film waits for it.
    const near=new Unpacked()
    try{
      try{yield* near.open([a.near])}catch{}
      this.inside.cutOut();yield 'work'
    }finally{near.close()}
    for(const name of this.bend.programs)while(!this.tubes.ready(name))yield 'wait'
    for(const name of ['rake','early','paper','lying',...this.leaf.programs,...this.paws.programs,...this.shade.programs,...this.window.programs,...this.long.programs,...this.him.programs,...this.cast.programs])while(!this.glass.ready(name))yield 'wait'
    yield* this.unpacked.open(this.plates())
    const supply=this.supply=new Supply([...this.long.goods(a),...this.him.goods(a),...this.window.goods(a),...this.paws.goods(a),this.eve.goods(a,this.upright)],exact)
    yield* supply.open(this.moment(from))
    // Somebody may have turned the phone since the page was printed, or turns it during the proof.
    yield* this.fit();yield* this.proof();yield* this.fit()
    this.ready=true
  }
  private plates(){return [this.art.desk,this.art.photo]}
  // The credits need the memory. While the landing isn't on, its paintings are
  // packed up again, and come back one strip a frame when somebody returns.
  private watch(){
    if(this.watching||exact)return
    this.watching=setTimeout(()=>{
      this.watching=undefined
      if(this.gone)return
      // Somebody who went back to December comes here again soon, also after a pause. Only a page
      // that nobody sees gives the memory back meanwhile.
      if(!this.kit.canvas.hidden||performance.now()-this.asked<3000||this.kit.soon?.()&&!document.hidden){this.watch();return}
      this.pack()
    },6000)
  }
  private asked=-1e9
  // One small step towards what the second t shows, and then towards what comes after it.
  private next(real:number):Step|undefined{
    const supply=this.supply!,t=this.moment(real),soon=this.low?this.moment(real+1.5):t
    this.easy=false
    if(!supply.whole(t))return supply.step(t,soon)
    if(!this.unpacked.holds(this.plates()))this.filling??=this.unpacked.open(this.plates())
    if(!this.filling&&this.turning){const {done,value}=this.turning.next();if(done)this.turning=undefined;return done?'work':value}
    if(!this.filling){
      const step=supply.step(t,soon),easy=step!=='work'
      this.easy=easy
      return easy?this.wax()??step:step
    }
    const {done,value}=this.filling.next()
    if(done)this.filling=undefined
    return done?'work':value
  }
  // A step towards the dots from close by, while there is one.
  private wax():Step|undefined{
    const phone=this.phone!
    if(this.waxed===phone)return
    this.waxing??=function*(this:Film):Generator<Step>{yield* prepareWax(phone);this.waxed=phone}.call(this)
    if(this.waxing.next().done)this.waxing=undefined
    return 'work'
  }
  // Whether the page is seen from close by in a second, or in as many as somebody watching needs
  // to have the dots by then. Who comes this late, by a jump or a turned phone, gets them at once
  // with the rest, as part of one wait: otherwise there would be a second one right before the end.
  private near(t:number,before=1){return t>=cues.page.over-before}
  private late(t:number){return this.waxed!==this.phone&&this.near(t,20*hurry())}
  // The last moment that stood. None yet, or somebody has jumped since. A film that is held asks
  // for the hundredth its clock shows, which may lie a hair before.
  private stood=NaN
  // The second that is shown at t.
  private moment(t:number){
    t=Math.max(0,this.kit.alone?t:Math.min(lasts,t))
    return !this.low?t:this.kit.alone&&t>=cues.page.leave?alone:still(t)
  }
  // For the player, after a jump: whether all that it shows is there, and one small
  // step towards it. While the film plays, every frame takes such steps by itself.
  whole(real:number){
    const t=this.moment(real),on=real>this.stood-.1&&real-this.stood<1
    const all=this.ready&&this.supply!.whole(t)&&!(on?this.waxed!==this.phone&&this.near(t):this.late(t))
    if(all)this.stood=real;else if(!on)this.stood=NaN
    return all
  }
  step(t:number):Step|undefined{
    this.asked=performance.now();this.watch()
    if(this.failed)return waiting()?'wait':undefined
    return this.ready?this.next(t):this.advance()
  }
  // Every shader draws once where nobody sees it. The first time takes longest, and
  // whoever asks the card for anything meanwhile waits: so a picture lies between two.
  private *proof():Generator<Step>{
    const {width:w,height:h}=this.kit.canvas,g=sheet(8,8),phone=upright(w,h),m=new DOMMatrix(),at=standing(resting(w,h),w,h)
    this.rake.draw(g,w,h,28.4,flat(m),phone,Math.min(1,1700/Math.max(w,h)));yield 'wait'
    this.rake.over(g,w,h,cues.flashes[0].at+.1,flat(m),phone,Math.min(1,1700/Math.max(w,h)));yield 'wait'
    this.macro.draw(g,w,h,m,40);yield 'wait'
    this.window.draw(g,w,h,32,false);yield 'wait'
    this.inside.newYear(w,h,1.7,false,m);this.bend.hide();yield 'wait'
    this.bend.proof(w,h);yield 'wait'
    this.glass.size(w,h)
    this.long.room(w,h,26.9,at,false);yield 'wait'
    this.lying.page(w,h,at,phone,false);yield 'wait'
    for(const what of ['shade','leaf'] as const){this.leaf.draw(g,w,h,(cues.leaf.lift+cues.leaf.settle)/2,phone,above(w,h),what);yield 'wait'}
    this.leaf.free();this.paws.proof();yield 'wait'
    this.him.draw(w,h,24.4,at,false,false);yield 'wait'
    this.him.proof();yield 'wait'
    this.cast.draw(w,h,21.6,at,false,0,limbs(21.6,false),this.long.at);yield 'wait'
  }
  // What is printed for upright or wide only. Whoever turns the phone meanwhile gets the other one too.
  private *fit(atOnce=false):Generator<Step>{
    for(let phone=this.upright;phone!==this.phone;phone=this.upright){
      // Dots that were on their way for the other shape can wait.
      this.phone=phone;this.waxing?.return(undefined);this.waxing=undefined
      yield* this.page.bind(phone)
      this.page.before(phone);yield 'work'
      this.eve.turned(phone)
      yield* this.leaf.bind(this.page,phone)
      yield* prepareDots(phone)
      prepareLeft(this.art,phone);yield 'work'
      yield* this.rake.prepare(phone)
      yield* this.lying.bind(this.page,phone,c=>this.left(c,phone),atOnce)
    }
  }
  private get upright(){return upright(this.kit.canvas.width,this.kit.canvas.height)}
  resize(w:number,h:number){
    if(this.kit.canvas.width!==w)this.kit.canvas.width=w
    if(this.kit.canvas.height!==h)this.kit.canvas.height=h
    this.inside?.resize(this.c,w,h)
    if(!this.ready||this.turning)return
    // While December is still on, its pictures carry that along like everything else.
    this.turning=this.fit(true)
    if(!this.kit.canvas.hidden||!this.kit.soon?.())this.turned()
  }
  // What is left of it, for whoever can't wait.
  private turned(){
    const {turning}=this
    if(!turning)return
    this.turning=undefined;now(turning)
    if(!this.kit.canvas.hidden&&this.late(this.moment(this.last)))while(this.wax());
  }
  frameAt(t:number,low:boolean){
    this.last=t
    if(!this.ready&&!this.failed)this.some(10)
    if(!this.ready)return
    this.turned()
    this.bend.live=!low&&this.playing(t);this.bend.direct=!exact&&!low
    this.watch()
    this.low=low
    const real=t;t=this.moment(t)
    const supply=this.supply!,start=performance.now(),late=!supply.shows(t)
    // The dots from close by come behind the picture, with what the next chapter gets (`grace`).
    for(let step:Step|undefined='work';step==='work'&&(late||!this.grace(real))&&performance.now()-start<(late?10:2);)step=this.next(real)
    // After a jump the picture from before stays until the new one is there.
    if(late&&!supply.shows(t))return
    const {width:w,height:h}=this.kit.canvas,c=this.c
    afresh(c)
    c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over'
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    if(t>=cues.close&&t<cues.back)this.window.draw(c,w,h,t,low)
    else this.desk(c,w,h,t,low)
    c.restore()
  }
  // The last news goes on where the film stopped, on the live player's clock.
  private news=(t:number,w:number,h:number)=>this.kit.film(times.lead+start+t,w,h)
  // Whether this is the next frame of a film that runs. While the film is on the
  // tube, the last frame before a pause is drawn once more, for its own second.
  private playing(t:number){
    const at=performance.now(),{t:before,at:then}=this.seen,runs=!exact&&at-then<100&&t>before&&t-before<.1
    this.seen={t,at}
    if(runs&&t<cues.room.overhead&&!this.resting)this.rest()
    return runs
  }
  private rest(){
    this.resting=setTimeout(()=>{
      this.resting=undefined
      if(this.gone||this.kit.canvas.hidden)return
      if(performance.now()-this.seen.at<90)this.rest();else if(this.bend.live)this.frameAt(this.seen.t,false)
    },100)
  }
  // Room and page are one place and one camera, as at 0:23. In the room it stands still
  // and only the frame moves over what it sees; to the page and back it flies; above the
  // page it hangs, and there the page is drawn as sharp as it was a year ago.
  private desk(c:C,w:number,h:number,t:number,low:boolean){
    const phone=upright(w,h),back=t>=cues.back,base=above(w,h),
      // A picture that stands still shows the page from further up: all three dots are on it, upright too.
      {paper,close}=hangs(low&&t<cues.page.dot?Math.min(t,cues.page.over-.8):t,w,h,this.kit.alone)
    // Down to the page, up again for the lamp, down along the willow's light.
    const {leave,overhead}=cues.room,[rise,risen]=cues.rise,[sink,sunk]=cues.sink
    const [from,to,up]=back?[cues.page.leave,cues.page.over,0]:t<rise?[leave,overhead,0]:t<sink?[rise,risen,1]:[sink,sunk,0]
    const jump=t>=(up?from:to)!==!!up?1:0,goes=low?{size:jump,swing:jump}:way(t,from,to,!!up),night=t>cues.lampOff
    // The desk of the opening takes over while the view tips.
    const wood=ease(.12,.85,goes.swing)
    if(goes.size<1||goes.swing<1)this.scene(c,w,h,t,low,phone,paper,goes,wood)
    else{
      this.wood(c,w,h,phone,paper.multiply(base.inverse()))
      const r=paper.multiply(base.inverse());c.save();c.transform(r.a,r.b,r.c,r.d,r.e,r.f);this.book(c,w,h,t,phone,back,paper,low);c.restore()
      if(back)this.closer(c,w,h,t,paper,phone,close,low?1:ease(cues.page.over,cues.page.over+.7,t))
      if(breathing(t))this.rake.over(c,w,h,t,invert(flat(paper)),phone,Math.min(1,1700/Math.max(w,h)))
      if(night)this.rake.draw(c,w,h,t,invert(flat(paper)),phone,Math.min(1,1700/Math.max(w,h)))
    }
    if(!back){const level=lamp(t)*wood;warmth(c,w,h,level);if(!low){dust(c,w,h,t,level);if(level>0)hum(c,w,h,t,level)}}
    this.inside.vignette(c,w,h,back||t>=cues.room.wide?1:ease(.8,cues.room.wide,t))
  }
  // The room under a camera that stands or flies. All of it comes from the card in one
  // picture; only the tube, as long as the camera stands, has its own way between.
  private scene(c:C,w:number,h:number,t:number,low:boolean,phone:boolean,paper:DOMMatrix,goes:Way,wood:number){
    const {glass,long,him,lying,rake,inside:room}=this,eye=room.eye(w,h,t),stands=standing(eye,w,h),flies=goes.size>0
    const camera=flies?flight(stands,hanging(paper,phone),goes,phone,w,h):stands
    const scale=Math.min(1,2000/Math.max(w,h)),X=Math.round(w*scale),Y=Math.round(h*scale)
    const sheet=above(w,h).inverse().multiply(this.sheet(w,h,phone)),toPage=invert(board(camera,phone))
    const night=t>cues.lampOff,last=t<cues.leaf.settle,on=room.shows(t),caught=flies||t>=cues.rise[0]&&t<cues.keys,bang=breathing(t),bodies=bang?limbs(t,phone):[]
    const send=()=>{c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(glass.canvas,0,0,X,Y,0,0,w,h);c.restore()}
    long.bare=ease(.86,1,goes.swing);long.tube=caught&&on||asleep(t)?this.caught(t,low):undefined;long.shines=caught
    him.lever=long.at.lever1
    glass.size(X,Y)
    if(wood>0){
      // The desk of the opening has its light first, and the painted one goes away over
      // it: no moment is brighter than both.
      const under=mul(invert(flat(sheet)),toPage)
      lying.desk(w,h,under,part);if(bang)rake.breathes(w,h,t,toPage,phone);if(night)rake.pass(w,h,t,toPage,phone)
      long.room(w,h,t,camera,flies,bodies,1-wood,under)
    }else long.room(w,h,t,camera,flies,bodies)
    lying.page(w,h,camera,phone,last,rake.mark(t,phone))
    // The lamp's own light is in the paintings. From the first bang on, page and leaf take
    // the light from outside under every camera.
    if(bang)rake.breathes(w,h,t,toPage,phone,true)
    if(night)rake.pass(w,h,t,toPage,phone,1,true)
    // What he keeps from the lamp. It lies on all of that, and goes out with it.
    if(goes.swing<.3&&t<cues.lampOff+.5){const {deep,moved}=leant(w,h,t,low);this.cast.draw(w,h,t,camera,flies,goes.swing,limbs(t,phone),long.at,flies?follows(camera,deep,moved):undefined)}
    // Seen from above he would be a sheet of paper; then he is out of the picture. On the
    // way back he sits where he will be, and the camera brings his paws in at its edge.
    if(flies&&goes.swing<(t<cues.leaf.takes?.1:!phone&&w/h<1.6?.475:.41))him.draw(w,h,t,camera,true,low)
    send()
    if(flies)return
    const m=new DOMMatrix([eye.k,0,0,eye.k,w/2-eye.x*eye.k,h/2-eye.y*eye.k])
    c.save();c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
    room.sharp(c,t)
    const edges={left:-m.e/eye.k-3,top:-m.f/eye.k-3,right:(w-m.e)/eye.k+3,bottom:(h-m.f)/eye.k+3}
    if(!caught){if(on)room.glass(c,w,h,t,eye.k,edges,low,this.news);room.glow(c,t)}
    c.restore()
    glass.size(X,Y);glass.clear();him.draw(w,h,t,camera,false,low);send()
  }
  // From the first flight to the click the tube stands still, and in the last flight again.
  // Its picture is taken once, as the camera saw it from its first place, and lies on the
  // monitor from then on.
  private caught(t:number,low:boolean){
    const box=[250,86,300,268] as const,k=3,{width:w,height:h}=this.kit.canvas,news=t<cues.keys,key=[news?'news':'year',w,h].join()
    if(this.tube?.key!==key){
      const c=this.tube?.c??sheet(box[2]*k,box[3]*k),{gl}=this.glass,texture=this.tube?.texture??gl.createTexture()!
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height);c.setTransform(k,0,0,k,-box[0]*k,-box[1]*k)
      this.inside.glass(c,w,h,news?cues.room.leave:cues.page.leave,k,{left:box[0],top:box[1],right:box[0]+box[2],bottom:box[1]+box[3]},low,this.news)
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c.canvas);gl.generateMipmap(gl.TEXTURE_2D)
      for(const [n,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR]])gl.texParameteri(gl.TEXTURE_2D,n,v)
      this.tube={key,c,texture}
    }
    return {picture:{texture:this.tube.texture},box}
  }
  // From here on paper has fibres and wax has ridges.
  private closer(c:C,w:number,h:number,t:number,at:DOMMatrix,phone:boolean,scale:number,level:number){
    this.macro.draw(c,w,h,at.inverse(),scale,level)
    c.save();c.transform(at.a,at.b,at.c,at.d,at.e,at.f)
    wax(c,phone,level*ease(2.6,4.6,scale*1080/Math.min(w,h)));if(this.kit.alone)ember(c,phone,glow(t))
    c.restore()
  }
  // For the credits. The last picture is: page, three dots, and what is red.
  // Only the red: the dot and its line on a clear canvas.
  red(c:C,w:number,h:number){
    const phone=upright(w,h),{x,y,scale}=last(w,h),d=dots(phone)[2]
    c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-d[0],-d[1])
    wax(c,phone,1,true)
    c.restore()
  }
  // The opening's desk under the opening's camera, and the lamp's warmth over
  // all of it, which has no edge anywhere.
  // Where the desk's picture lies, with its mirrored part, as a square from 0 to 1.
  private sheet(w:number,h:number,phone:boolean){
    const {W,H,x,y,zoom}=this.lies(w,h,phone)
    return new DOMMatrix().translate(x,y).scale(zoom).rotate(-.064*180/Math.PI).translate(-x+w/2-W*.47,-y+h/2-H*.645).scale(W,H*2*part)
  }
  private lies(w:number,h:number,phone:boolean){
    const im=this.art.desk,k=Math.max(w/(im.naturalWidth*.68),h/(im.naturalHeight*.636))
    return {W:im.naturalWidth*k,H:im.naturalHeight*k,x:w*.515,y:h*(phone?.467:.496),zoom:phone?1.071:1.159}
  }
  private wood(c:C,w:number,h:number,phone:boolean,at:DOMMatrix){
    const im=this.art.desk,{W,H,x,y,zoom}=this.lies(w,h,phone)
    c.save();c.transform(at.a,at.b,at.c,at.d,at.e,at.f)
    c.translate(x,y);c.scale(zoom,zoom);c.rotate(-.064);c.translate(-x,-y)
    c.drawImage(source(im),w/2-W*.47,h/2-H*.645,W,H)
    // Where the page lies high, or the camera is near the pencil, the desk's picture stops
    // above the lower edge. Mirrored there, the grain runs on. The mirror stands just above
    // a knot that the picture's own edge cuts in two.
    const tall=H*part
    c.translate(0,2*(h/2-H*.645+tall));c.scale(1,-1);c.drawImage(source(im),0,0,im.naturalWidth,im.naturalHeight*part,w/2-W*.47,h/2-H*.645,W,tall)
    c.restore()
  }
  // What he leaves on it: three dots, and the pencil on the open leaf.
  private left(c:C,phone:boolean){
    for(const [i,[x,y]] of dots(phone).entries())dot(c,x,y,dotSize(phone),i,1)
    drawLeft(c,this.art,phone)
  }
  private book(c:C,w:number,h:number,t:number,phone:boolean,back:boolean,paper:DOMMatrix,low=false){
    const r=dotSize(phone),b=above(w,h),place=dots(phone),{leaf,paws,shade}=this,open=back||t>=cues.leaf.settle,moves=!low&&goes(t)
    c.save();c.transform(b.a,b.b,b.c,b.d,b.e,b.f)
    this.page.lie(c,phone,Math.atan2(b.b,b.a),open,open?1:moves?ease(cues.leaf.settle-.25,cues.leaf.settle,t):0)
    if(!back)this.rake.bylamp(c,t,phone)
    for(const [i,[x,y]] of place.entries())dot(c,x,y,r,i,back?1:grown(i,t))
    if(back||t>=cues.laid[1])drawLeft(c,this.art,phone)
    if(!back){
      // Until the leaf stands its edge is between them: the thumb before the paper, all the
      // rest behind it. From then on the paw lies on top.
      const right=other(t,phone,pageAt(paper,w,h)),turning=(what:'shade'|'leaf')=>moves?leaf.draw(c,w,h,t,phone,paper,what):what==='leaf'&&!open?this.page.leaf(c,phone):undefined
      if(!moves)leaf.free()
      const left=hand(t,phone),eye=[...pageAt(paper,w,h),high(phone)],keeps=(side:'left'|'right',part:'all'|'thumb',on:On)=>shade.draw(c,w,h,paper,paws.meshes(side,part),paws.box(side),eye,on)
      if(!left&&!right)shade.free()
      turning('shade')
      // First what it throws on the page, then on the leaf, for that is nearer.
      const lift=right&&(right.on||right.thumb)?right.z:0
      if(right){setOther(paws,t,right,phone);keeps('right','all',{lift,leaf:moves?leaf.seen?.shadow:undefined})}
      if(right?.thumb)paws.draw(c,w,h,paper,'right','under')
      turning('leaf')
      if(right){
        const part=right.thumb?'thumb':'all'
        if(moves)keeps('right',part,{lift,ground:lift,sheet:leaf.seen?.paper});else if(right.thumb)keeps('right',part,{lift})
        paws.draw(c,w,h,paper,'right',part)
      }
      if(left){setHand(paws,left,phone);keeps('left','all',{});paws.draw(c,w,h,paper,'left')}
    }
    c.restore()
  }
  dispose(){
    this.building?.return(undefined);this.filling?.return(undefined);this.supply?.close()
    this.glass?.dispose();this.tubes?.dispose()
    this.gone=true;if(here===this){here=undefined;forgetPencil();forgetLeft()}
    clearTimeout(this.watching);clearTimeout(this.resting);clearTimeout(this.mending);this.unpacked.close()
    for(const c of [this.kit.canvas])c.width=c.width
  }
}
// So much of the desk's picture is mirrored below itself.
const part=.99
// Where the page lies in the frame, from straight above, and how large one unit of it is.
export function hangs(t:number,w:number,h:number,alone=false){
  const phone=upright(w,h),[W,H]=size(phone),whole=Math.min(w/(W*(phone?1.16:1.25)),h/(H*1.27))*(phone?1.071:1.159),degrees=180/Math.PI
  if(t>=cues.back){
    // His eyes go down to the page, and on to the last dot he made.
    const v=beyond(t,w,h,phone,whole,alone)
    return {close:v.k,paper:new DOMMatrix().translate(w/2,h/2).rotate(v.roll*degrees).scale(v.k).translate(-v.x,-v.y)}
  }
  const base=above(w,h),look=over(t,w,h,phone,whole),mid=base.transformPoint({x:look.x,y:look.y})
  return {close:whole*look.z,paper:new DOMMatrix().translate(w/2,h/2).scale(look.z).rotate(look.roll*degrees).translate(-mid.x,-mid.y).multiply(base)}
}
// Where the camera over the desk looks, in the page's own units.
function over(t:number,w:number,h:number,phone:boolean,fits:number){
  const [W,H]=size(phone),[paw,ends,low,aside]=phone?[172,325,60,-150]:[200,668,70,-190],[x]=dots(phone)[0],[,to]=cues.near
  const fit=(from:number,until:number,most:number,y:number)=>[(from+until)/2-W/2,y,Math.min(w/fits*.985/(until-from),most)] as const
  // From the leaf's lift to the last dot one slow move, soon under way and long in coming to rest: his whole paw, the
  // print and the three dots. Then with him to the left, where he lays the pencil down.
  // When; how far right of the page's middle and below it; how large; how it leans.
  const side=fit(aside,ends,.96,phone?30:16)
  // It goes with his paw to the edge he takes, so far that the paw is in the picture, and
  // comes back with the leaf.
  const corner=Math.max(0,Math.min(w*(phone?.045:.06)/(fits*.97),W/2+(phone?64:74)-w*.485/(fits*.97)))*ease(cues.room.overhead+.3,cues.leaf.takes,t)*(1-ease(cues.leaf.lift+.1,cues.leaf.upright+.05,t))
  const keys:readonly (readonly [number,number,number,number,number])[]=t<cues.rise[1]?
    [[cues.room.overhead,0,0,.93,0],[cues.leaf.takes,0,0,.97,0],[cues.leaf.lift,0,0,.97,0],[to,...fit(x-paw,ends,1.15,low),.006],[cues.paws.left[1],...side,.002],[cues.rise[0],...side,.002]]:
    [[cues.sink[1],0,26,1,0],[cues.close,0,36,1.09,-.004]]
  const i=Math.max(0,Math.min(keys.length-2,keys.findLastIndex(k=>k[0]<=t))),a=keys[i],b=keys[i+1],s=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))),u=b[0]===to?1-(1-s)**4*(1+4*s):ease(0,1,s),v=a.map((n,m)=>mix(n,b[m],u)),z=v[3],k=fits*z
  return {x:W/2+v[1]+corner-w*.015/k,y:H/2+v[2]+h*(phone?.033:.004)/k,z,roll:v[4]}
}
// The way down: the whole page, then one dot of it, straight from above.
function beyond(t:number,w:number,h:number,phone:boolean,whole:number,alone=false){
  const [W,H]=size(phone),end=last(w,h),d=dots(phone)[2],roll=phone?-.074:-.108
  const a={k:whole*(phone?.93:.90),x:W/2-(phone?4:12),y:H/2+(phone?34:10)},b={k:end.scale,x:d[0]-(end.x-w/2)/end.scale,y:d[1]-(end.y-h/2)/end.scale}
  if(alone)return open(t,w,h,{...a,roll})
  const s=Math.max(0,Math.min(1,(t-cues.page.over+1.5)/(cues.page.dot+.7-cues.page.over+1.5))),u=s*s*s*(s*(s*6-15)+10)
  const k=a.k*(b.k/a.k)**u,far=(1/k-1/a.k)/(1/b.k-1/a.k)
  return {k,x:mix(a.x,b.x,far),y:mix(a.y,b.y,far),roll:mix(roll,end.roll,u)}
}
// With reduced motion the landing is this many pictures. What one hears changes the picture
// when one hears it: the stool, the lamp's click, every bang, the key.
export const stills=[[0,0],[2.4,5],[cues.scoot[0].start,6.75],[6.8,9.4],[11.9,12.35],[13,13.3],[14.4,15.4],[16,17],[17.6,18.4],[19.1,19.5],[19.8,21.1],[21.4,cues.press.touches],
  [cues.lampOff,22.3],[cues.scoot[1].start,23.9],[24,24.8],[cues.flashes[2].whistle,27.6],[cues.flashes[2].at,28.9],[30.8,31.7],[32,32.6],[33.6,34.1],[36,36.6],[38.4,39.95],[cues.keys,40.6],[42.4,43],[44.2,44.5],[cues.page.over,cues.page.over],[48.8,49.6]] as const
const still=(t:number)=>stills.findLast(([at])=>t>=at)![1]
export const make:MakeLanding=kit=>new Film(kit)
export {lamp,last,wide}
