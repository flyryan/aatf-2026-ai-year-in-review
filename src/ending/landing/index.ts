import {type C,type Paints,ease,mix,sheet} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import {guard} from '../../overture/kept.ts'
import type {Step} from '../../overture/shaders.ts'
import type {MakeLanding,LandingFilm,LandingKit} from '../station.ts'
import times from '../../previously/times.json' with {type:'json'}
import {alone,landing as lasts,start} from '../timing.ts'
import {cues,lamp,says} from './times.ts'
import {Page,above,dot,dotSize,dots,forgetDots,prepareDots,size,specks} from './page.ts'
import {drawHand,hand} from './hand.ts'
import {brace,forgetPaws,shadows} from './grasp.ts'
import {Room,type RoomArt,placement,resting,wide} from './room.ts'
import {Glass} from './glass.ts'
import {Rake} from './rake.ts'
import {Macro,ember,forgetWax,last,prepareWax,wax} from './macro.ts'
import {now} from './slice.ts'
import {dust,forgetHead,hum,leaning,turnHead,warmth} from './mood.ts'
import {Window,type WindowArt} from './window.ts'
import {Unpacked} from './unpack.ts'
import {Bend} from './bend.ts'
import {glow,open} from './alone.ts'

export const files={
  room:'ending/landing/room.webp',tall:'ending/landing/near.webp',near:'ending/landing/near.webp',empty:'may/empty-keys.webp',photo:'previously/happy-new-year.jpg',
  desk:'overture/desk.webp',stock:'overture/stock.webp',crest:'brand/aatf.webp',
  night:'ending/landing/window.webp',him:'ending/landing/him.webp',lit:'ending/landing/key.webp',eyes:'ending/landing/eyes.webp',lids:'ending/landing/lids.webp',
  eyeMap:'ending/landing/eye-map.webp',panes:'ending/landing/panes.webp',parts:'ending/landing/parts.webp',shadow:'ending/landing/shadow.webp',arm:'ending/landing/tap-arm.webp',behind:'ending/landing/tap-back.webp'
} as const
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
  private rooms!:Record<'wide'|'tall',Room>
  private glass!:Glass
  private rake!:Rake
  private macro!:Macro
  private bend!:Bend
  private window!:Window
  private ready=false
  private phone?:boolean
  private unpacked=new Unpacked()
  private filling?:Generator<Step>
  private watching?:ReturnType<typeof setTimeout>
  private gone=false
  private again?:Generator<Step>
  private seen={t:-1,at:-1e9}
  private resting?:ReturnType<typeof setTimeout>
  constructor(private kit:LandingKit){this.c=kit.canvas.getContext('2d',{alpha:false})!;here=this;listen()}
  // Safari stopped its graphics process: everything painted ahead is empty. The
  // frames themselves rebuild it, a few steps in each.
  lost(){this.unpacked.close();this.ready=false}
  back(){
    if(this.gone||!this.page)return
    this.glass.dispose();forgetPaws();forgetHead();forgetWax();forgetDots();this.phone=undefined
    this.again=this.prepare()
  }
  // Whoever stops in the middle gets everything back.
  *prepare():Generator<Step>{yield* this.building=this.build()}
  private building?:Generator<Step>
  private *build():Generator<Step>{
    const glass=this.glass=new Glass()
    this.rake=new Rake(glass);this.macro=new Macro(glass);this.bend=new Bend(glass);this.window=new Window(glass)
    this.rake.compile();yield 'work'
    this.macro.compile();yield 'work'
    this.bend.compile();yield 'work'
    this.window.compile();yield 'work'
    let open=0
    for(const name of Object.keys(files) as Name[]){
      open++
      this.kit.picture(files[name]).then(im=>{this.art[name]=im;open--})
    }
    const type=document.fonts.load('900 36px Gotham').then(()=>document.fonts.load('700 20px Gotham'))
    let set=false;type.then(()=>set=true)
    while(open||!set)yield 'wait'
    const a=this.art
    this.page=new Page(a as unknown as Paints)
    const shared={near:a.near,empty:a.empty,photo:a.photo,arm:a.arm,behind:a.behind}
    this.rooms={wide:new Room({...shared,room:a.room}as RoomArt,this.bend),tall:new Room({...shared,room:a.tall}as RoomArt,this.bend)}
    this.resize(this.kit.canvas.width,this.kit.canvas.height)
    yield 'work'
    yield* this.fit()
    yield* shadows();yield* turnHead(a.shadow)
    yield* this.window.prepare(a as unknown as WindowArt)
    for(const name of ['rake','paper','bent',...this.window.programs])while(!this.glass.ready(name))yield 'wait'
    yield* this.unpacked.open(this.plates(this.phone!),[this.art.arm,this.art.behind])
    yield* this.proof()
    this.ready=true
  }
  private plates(phone:boolean){const a=this.art;return [phone?a.tall:a.room,a.near,a.empty,a.desk,a.arm,a.behind,a.photo]}
  // The credits need the memory. While the landing isn't on, its paintings are
  // packed up again, and come back one strip a frame when somebody returns.
  private watch(){
    if(this.watching)return
    this.watching=setTimeout(()=>{
      this.watching=undefined
      if(this.gone)return
      if(this.kit.canvas.hidden)this.unpacked.close();else this.watch()
    },6000)
    if(this.unpacked.empty)this.filling=this.unpacked.open(this.plates(this.phone!),[this.art.arm,this.art.behind])
  }
  // Every shader draws once where nobody sees it. The first time takes longest.
  private *proof():Generator<Step>{
    const {width:w,height:h}=this.kit.canvas,g=sheet(8,8),phone=w/h<1.01,m=new DOMMatrix()
    this.rake.draw(g,w,h,30.4,m,phone,Math.min(1,1700/Math.max(w,h)));yield 'work'
    this.macro.draw(g,w,h,m,40);yield 'work'
    this.window.draw(g,w,h,38,false);yield 'work'
    this.rooms![phone?'tall':'wide'].newYear(w,h,1.7,false,m);this.bend.hide();yield 'work'
  }
  private *fit():Generator<Step>{
    const phone=this.kit.canvas.width/this.kit.canvas.height<1.01
    if(phone===this.phone)return
    this.phone=phone
    yield* this.page.bind(phone)
    yield* prepareDots(phone);yield* prepareWax(phone)
    yield* this.rake.prepare(phone)
  }
  resize(w:number,h:number){
    if(this.kit.canvas.width!==w)this.kit.canvas.width=w
    if(this.kit.canvas.height!==h)this.kit.canvas.height=h
    this.rooms?.wide.resize(this.c,w,h);this.rooms?.tall.resize(this.c,w,h)
    if(this.ready)now(this.fit())
  }
  frameAt(t:number,low:boolean){
    if(this.again){
      const start=performance.now()
      while(performance.now()-start<10){const step=this.again.next();if(step.done){this.again=undefined;break}if(step.value==='wait')break}
    }
    if(!this.ready)return
    this.bend.live=!low&&this.playing(t)
    this.watch();if(this.filling?.next().done)this.filling=undefined
    t=Math.max(0,this.kit.alone?t:Math.min(lasts,t))
    if(low)t=this.kit.alone&&t>=cues.page.leave?alone:still(t)
    const {width:w,height:h}=this.kit.canvas,c=this.c
    c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over'
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    if(t>=cues.window&&t<cues.lampOn)this.window.draw(c,w,h,t,low)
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
  // Room and page are one place and one camera, as at 0:23.
  private desk(c:C,w:number,h:number,t:number,low:boolean){
    const aspect=w/h,phone=aspect<1.01,[W,H]=size(phone),back=t>=cues.lampOn
    const room=this.rooms[phone?'tall':'wide'],zoom=phone?1.071:1.159
    const fit=Math.min(w/(W*(phone?1.16:1.25)),h/(H*1.27)),degrees=180/Math.PI
    const base=above(w,h),{leave,over:arrived}=cues.page
    let paper:DOMMatrix,close:number
    if(back){
      // His eyes go down to the page, and on to the last dot he made.
      const v=beyond(t,w,h,phone,fit*zoom,this.kit.alone);close=v.k
      paper=new DOMMatrix().translate(w/2,h/2).rotate(v.roll*degrees).scale(v.k).translate(-v.x,-v.y)
    }else{
      const look=over(t,phone,W,H),mid=base.transformPoint({x:look.x,y:look.y});close=fit*zoom*look.z
      paper=new DOMMatrix().translate(w/2,h/2).scale(look.z).rotate(look.roll*degrees).translate(-mid.x,-mid.y).multiply(base)
    }
    const book=placement(phone,aspect),[from,to]=back?[leave,arrived]:[cues.room.leave,cues.room.overhead]
    const pan=low?+(t>=to):ease(from,to,t),angle=low?pan:ease(from+(back?.7:1.05),to,t)
    const eye=back?room.returning(w,h,t):room.leaving(w,h,t)
    const target=book.transformPoint({x:W/2,y:H/2}),overhead=paper.multiply(book.inverse()),there=overhead.transformPoint(target)
    const near=close/Math.hypot(book.a,book.b),k=eye.k*(near/eye.k)**pan
    let camera=new DOMMatrix().translate(w/2,h/2).scale(eye.k).translate(-eye.x,-eye.y)
    if(pan>0){
      const px=mix(w/2+(target.x-eye.x)*eye.k,there.x,pan),py=mix(h/2+(target.y-eye.y)*eye.k,there.y,pan)
      camera=new DOMMatrix().translate(px,py).multiply(new DOMMatrix([mix(k,overhead.a,angle),overhead.b*angle,overhead.c*angle,mix(k,overhead.d,angle),0,0])).translate(-target.x,-target.y)
    }
    if(pan<1)room.draw(c,w,h,t,camera,eye.k,low,this.news)
    if(back||t>cues.room.wide*.45){
      const at=pan<1?camera.multiply(book):paper
      c.save()
      const r=at.multiply(base.inverse())
      c.transform(r.a,r.b,r.c,r.d,r.e,r.f)
      this.book(c,w,h,t,phone,back,low?pan:ease(to-.95,to-.08,t))
      c.restore()
      if(back&&pan>.5)this.closer(c,w,h,t,at,phone,close)
      if(!back&&t>cues.lampOff-.05)this.rake.draw(c,w,h,t,paper.inverse(),phone,Math.min(1,1700/Math.max(w,h)))
    }
    if(!back){const level=lamp(t)*ease(to-.8,to+.4,t);warmth(c,w,h,level)}
    if(!back&&!low){const level=lamp(t)*ease(to-.8,to+.4,t);dust(c,w,h,t,level);if(level>0)hum(c,w,h,t,level)}
    room.vignette(c,w,h,back||t>=cues.room.wide?1:ease(.8,cues.room.wide,t))
  }
  // From here on paper has fibres and wax has ridges.
  private closer(c:C,w:number,h:number,t:number,at:DOMMatrix,phone:boolean,scale:number){
    this.macro.draw(c,w,h,at.inverse(),scale)
    c.save();c.transform(at.a,at.b,at.c,at.d,at.e,at.f)
    wax(c,phone,ease(2.6,4.6,scale*1080/Math.min(w,h)));ember(c,phone,t,this.kit.alone?glow(t):undefined)
    c.restore()
  }
  // For the credits. The last picture is: page, three dots, and what is red.
  // Only the red: the dot and its line on a clear canvas.
  red(c:C,w:number,h:number){
    const phone=w/h<1.01,{x,y,scale}=last(w,h),d=dots(phone)[2]
    c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-d[0],-d[1])
    wax(c,phone,1,true);ember(c,phone,lasts)
    c.restore()
  }
  // The whole room as he sits in it, with or without the book.
  room(c:C,w:number,h:number,book=true){
    const phone=w/h<1.01,t=cues.page.leave,eye=resting(w,h),camera=new DOMMatrix().translate(w/2,h/2).scale(eye.k).translate(-eye.x,-eye.y),room=this.rooms[phone?'tall':'wide']
    room.resize(c,w,h)
    room.draw(c,w,h,t,camera,eye.k,true)
    if(book){
      const r=camera.multiply(placement(phone,w/h)).multiply(above(w,h).inverse())
      c.save();c.transform(r.a,r.b,r.c,r.d,r.e,r.f);this.book(c,w,h,lasts,phone,true,0);c.restore()
    }
    room.vignette(c,w,h,1)
    room.resize(this.c,this.kit.canvas.width,this.kit.canvas.height)
  }
  // The book from straight above in the page's own units, on whatever the
  // canvas is set to. Clear around it, but for its shadow.
  flat(c:C,phone:boolean){
    const [w,h]=phone?[590,1280]:[1600,900],r=above(w,h).inverse()
    c.save();c.transform(r.a,r.b,r.c,r.d,r.e,r.f);this.book(c,w,h,lasts,phone,true,0);c.restore()
  }
  // The book alone, on a clear canvas, exactly where the last picture has it.
  // The credits lift it off the desk.
  paper(c:C,w:number,h:number){
    const phone=w/h<1.01,eye=resting(w,h),camera=new DOMMatrix().translate(w/2,h/2).scale(eye.k).translate(-eye.x,-eye.y)
    const r=camera.multiply(placement(phone,w/h)).multiply(above(w,h).inverse())
    c.save();c.transform(r.a,r.b,r.c,r.d,r.e,r.f)
    this.book(c,w,h,lasts,phone,true,0)
    c.restore()
  }
  // The opening's desk under the opening's camera, and the lamp's warmth over
  // all of it, which has no edge anywhere.
  private wood(c:C,w:number,h:number,phone:boolean,level:number,on:boolean){
    const im=this.art.desk,k=Math.max(w/(im.naturalWidth*.68),h/(im.naturalHeight*.636)),W=im.naturalWidth*k,H=im.naturalHeight*k,x=w*.515,y=h*(phone?.467:.496),zoom=phone?1.071:1.159
    c.save();c.globalAlpha*=level
    c.translate(x,y);c.scale(zoom,zoom);c.rotate(-.064);c.translate(-x,-y)
    c.drawImage(source(im),w/2-W*.47,h/2-H*.645,W,H)
    // Where the film ends with the page, it lies high on a phone and the desk's
    // picture stops above the lower edge. Mirrored there, the grain runs on. The
    // mirror stands just above a knot that the picture's own edge cuts in two.
    if(on){
      const part=.99,tall=H*part
      c.translate(0,2*(h/2-H*.645+tall));c.scale(1,-1);c.drawImage(source(im),0,0,im.naturalWidth,im.naturalHeight*part,w/2-W*.47,h/2-H*.645,W,tall)
    }
    c.restore()
  }
  private book(c:C,w:number,h:number,t:number,phone:boolean,back:boolean,wood:number){
    const r=dotSize(phone),hold=back?0:ease(cues.room.overhead-.4,cues.room.overhead+.7,t)*(1-ease(cues.lampOff-.75,cues.lampOff-.1,t))
    if(wood>0)this.wood(c,w,h,phone,wood,back&&phone&&!!this.kit.alone)
    const b=above(w,h),[W,H]=size(phone),place=dots(phone)
    c.save();c.transform(b.a,b.b,b.c,b.d,b.e,b.f)
    this.page.lie(c,phone,Math.atan2(b.b,b.a))
    for(const [i,[x,y]] of place.entries())dot(c,x,y,r,i,back?1:ease(cues.dots[i],cues.dots[i]+.16,t))
    if(back)this.page.dim(c,phone,1-lamp(t))
    if(!back&&t>cues.room.leave)specks(c,t,phone,cues.room.leave-2)
    if(hold>0){
      // The right paw keeps the page flat, as it did a year ago.
      const release=1-hold
      c.save();c.translate(W,0);c.scale(-1,1);c.translate(-release*W*.75,release*H*.23)
      brace(c,-10-214*release,H*.87+release*153,phone?.383:.505,-release*.27,release)
      c.restore()
    }
    if(!back&&t>=cues.room.leave+1.2){
      const at=hand(t,phone)
      if(at&&t>(phone?10.3:0))drawHand(c,at,phone)
      leaning(c,this.art.shadow,t,phone)
    }
    c.restore()
  }
  dispose(){
    this.building?.return(undefined);this.filling?.return(undefined)
    this.glass?.dispose()
    this.gone=true;if(here===this)here=undefined
    clearTimeout(this.watching);clearTimeout(this.resting);this.unpacked.close()
    for(const c of [this.kit.canvas])c.width=c.width
  }
}
// Where the camera over the desk looks, in the page's own units.
function over(t:number,phone:boolean,W:number,H:number){
  const keys:readonly [number,number,number,number,number][]=phone?
    [[10.8,W/2-6,H/2+44,.94,0],[13.4,W/2-6,H/2+50,.955,0],[16.9,W/2-10,H/2+52,.965,.002],[18.4,W/2-10,H/2+60,1.02,.008],[19.5,W/2-10,H/2+60,1.03,.008],[21.6,W/2-12,H/2+58,1.06,.011],[26,W/2-10,H/2+58,1.07,.012],[28,W/2-2,H/2+50,1.09,.004],[31,W/2-2,H/2+50,1.095,.003],[35.2,W/2+2,H/2+58,1.12,-.004]]:
    [[10.8,W/2-96,H/2-6,.855,0],[13.4,W/2-94,H/2-2,.875,0],[16.9,W/2-98,H/2+2,.885,.003],[18.4,W/2-84,H/2+14,.94,.008],[19.5,W/2-82,H/2+17,.95,.009],[21.6,W/2-56,H/2+30,1.04,.013],[26,W/2-44,H/2+34,1.07,.014],[28,W/2-24,H/2+38,1.10,.006],[31,W/2-20,H/2+39,1.105,.004],[35.2,W/2-8,H/2+48,1.15,-.004]]
  if(t<=keys[0][0]){const [,x,y,z,roll]=keys[0];return {x,y,z,roll}}
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i]
    if(t<=b[0]){const u=ease(a[0],b[0],t);return {x:mix(a[1],b[1],u),y:mix(a[2],b[2],u),z:mix(a[3],b[3],u),roll:mix(a[4],b[4],u)}}
  }
  const [,x,y,z,roll]=keys[keys.length-1]
  return {x,y,z,roll}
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
// With reduced motion the landing is thirteen pictures.
export const stills=[[0,0],[2.4,6],[7.2,11.4],[12.8,14.1],[15.6,18.3],[20,25.2],[26.4,27.1],[28,29.2],[30.6,33.2],[35.2,40.5],[42.4,45],[46.4,47.3],[49.6,52.8]] as const
const still=(t:number)=>stills.findLast(([at])=>t>=at)![1]
export const make:MakeLanding=kit=>new Film(kit)
export {lamp,last,wide}
