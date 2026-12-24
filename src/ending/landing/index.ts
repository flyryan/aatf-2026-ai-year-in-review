import {type C,type Paints,ease,mix,sheet} from '../../overture/paint.ts'
import {source} from '../../overture/plates.ts'
import {guard} from '../../overture/kept.ts'
import type {Step} from '../../overture/shaders.ts'
import type {MakeLanding,LandingFilm,LandingKit} from '../station.ts'
import times from '../../previously/times.json' with {type:'json'}
import {alone,landing as lasts,start} from '../timing.ts'
import {cues,lamp,says} from './times.ts'
import {Page,above,dot,dotSize,dots,forgetDots,prepareDots,size,specks} from './page.ts'
import {drawHand,drawLeft,forgetLeft,hand,prepareLeft} from './hand.ts'
import {brace,forgetPaws,prepareBrace,shadows} from './grasp.ts'
import {Room,type RoomArt,placement,resting,wide} from './room.ts'
import {Glass} from '../../glass/glass.ts'
import {Rake} from './rake.ts'
import {Macro,ember,forgetWax,last,prepareWax,wax} from './macro.ts'
import {now} from './slice.ts'
import {dust,forgetHead,hum,leaning,passing,turnHead,warmth} from './mood.ts'
import {Window,type WindowArt,starVertex} from './window.ts'
import {Long,longFiles} from './long.ts'
import {Unpacked} from './unpack.ts'
import {Bend} from './bend.ts'
import {glow,open} from './alone.ts'

export const files={
  near:'ending/landing/near.webp',tail:'ending/landing/tail.webp',sweep:'ending/landing/sweep.webp',empty:'may/empty-keys.webp',photo:'previously/happy-new-year.jpg',
  desk:'overture/desk.webp',stock:'overture/stock.webp',crest:'brand/aatf.webp',
  city:'ending/landing/window.webp',him:'ending/landing/him.webp',key:'ending/landing/key.webp',eyes:'ending/landing/eyes.webp',lids:'ending/landing/lids.webp',
  eyeMap:'ending/landing/eye-map.webp',cityPanes:'ending/landing/panes.webp',parts:'ending/landing/parts.webp',shadow:'ending/landing/shadow.webp',arm:'ending/landing/tap-arm.webp',behind:'ending/landing/tap-back.webp',
  ...longFiles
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
    this.glass.dispose();forgetPaws();forgetHead();forgetWax();forgetDots();forgetLeft();this.phone=undefined
    this.again=this.prepare()
  }
  // Whoever stops in the middle gets everything back.
  *prepare():Generator<Step>{yield* this.building=this.build()}
  private building?:Generator<Step>
  private *build():Generator<Step>{
    const glass=this.glass=new Glass()
    this.rake=new Rake(glass);this.macro=new Macro(glass);this.bend=new Bend(glass);this.window=new Window(glass);this.long=new Long(glass)
    this.rake.compile();yield 'work'
    this.macro.compile();yield 'work'
    this.bend.compile();yield 'work'
    this.window.compile();yield 'work'
    this.long.compile(starVertex);yield 'work'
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
    this.inside=new Room(a as unknown as RoomArt,this.long,this.bend)
    this.resize(this.kit.canvas.width,this.kit.canvas.height)
    yield 'work'
    // The page is printed from two pictures. It needs them only now. The paper stays
    // an <img>: Chrome scales an unpacked one a hair differently.
    const print=new Unpacked();let paper=false
    a.stock.decode().catch(()=>{}).then(()=>{paper=true})
    try{yield* print.open([a.crest]);while(!paper)yield 'wait';yield* this.fit()}finally{print.close()}
    yield* shadows();prepareBrace();yield 'work';yield* turnHead(a.shadow)
    yield* this.window.prepare({...a,night:a.city,lit:a.key,panes:a.cityPanes} as unknown as WindowArt)
    yield* this.long.prepare(a)
    for(const name of ['rake','paper','bent',...this.window.programs,...this.long.programs])while(!this.glass.ready(name))yield 'wait'
    yield* this.unpacked.open(this.plates(),[this.art.arm,this.art.behind])
    yield* this.proof()
    this.ready=true
  }
  private plates(){const a=this.art;return [a.near,a.tail,a.empty,a.desk,a.arm,a.behind,a.photo,a.sweep]}
  // The credits need the memory. While the landing isn't on, its paintings are
  // packed up again, and come back one strip a frame when somebody returns.
  private watch(){
    if(this.watching)return
    this.watching=setTimeout(()=>{
      this.watching=undefined
      if(this.gone)return
      if(this.kit.canvas.hidden)this.unpacked.close();else this.watch()
    },6000)
    if(this.unpacked.empty)this.filling=this.unpacked.open(this.plates(),[this.art.arm,this.art.behind])
  }
  // Every shader draws once where nobody sees it. The first time takes longest, and
  // whoever asks the card for anything meanwhile waits: so a picture lies between two.
  private *proof():Generator<Step>{
    const {width:w,height:h}=this.kit.canvas,g=sheet(8,8),phone=w/h<1.01,m=new DOMMatrix()
    this.rake.draw(g,w,h,30.4,m,phone,Math.min(1,1700/Math.max(w,h)));yield 'wait'
    this.macro.draw(g,w,h,m,40);yield 'wait'
    this.window.draw(g,w,h,38,false);yield 'wait'
    this.inside.newYear(w,h,1.7,false,m);this.bend.hide();yield 'wait'
    this.bend.proof(w,h);yield 'wait'
    this.long.room(g,w,h,30.4,new DOMMatrix([w/1700,0,0,w/1700,w*.45,0]));yield 'wait'
    this.long.him(g,w,h,30.4,m,false);yield 'wait'
  }
  private *fit():Generator<Step>{
    const phone=this.kit.canvas.width/this.kit.canvas.height<1.01
    if(phone===this.phone)return
    this.phone=phone
    yield* this.page.bind(phone)
    yield* prepareDots(phone);yield* prepareWax(phone)
    prepareLeft(phone);yield 'work'
    yield* this.rake.prepare(phone)
  }
  resize(w:number,h:number){
    if(this.kit.canvas.width!==w)this.kit.canvas.width=w
    if(this.kit.canvas.height!==h)this.kit.canvas.height=h
    this.inside?.resize(this.c,w,h)
    if(this.ready)now(this.fit())
  }
  frameAt(t:number,low:boolean){
    if(this.again){
      const start=performance.now()
      while(performance.now()-start<10){const step=this.again.next();if(step.done){this.again=undefined;break}if(step.value==='wait')break}
    }
    if(!this.ready)return
    this.bend.live=!low&&this.playing(t);this.bend.direct=!exact&&!low
    this.watch();if(this.filling?.next().done)this.filling=undefined
    t=Math.max(0,this.kit.alone?t:Math.min(lasts,t))
    if(low)t=this.kit.alone&&t>=cues.page.leave?alone:still(t)
    const {width:w,height:h}=this.kit.canvas,c=this.c
    c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over'
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    if(t>=cues.window&&t<cues.back)this.window.draw(c,w,h,t,low)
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
    const aspect=w/h,phone=aspect<1.01,[W,H]=size(phone),back=t>=cues.back
    const room=this.inside,zoom=phone?1.071:1.159
    const fit=Math.min(w/(W*(phone?1.16:1.25)),h/(H*1.27)),degrees=180/Math.PI
    const base=above(w,h)
    let paper:DOMMatrix,close:number
    if(back){
      // His eyes go down to the page, and on to the last dot he made.
      const v=beyond(t,w,h,phone,fit*zoom,this.kit.alone);close=v.k
      paper=new DOMMatrix().translate(w/2,h/2).rotate(v.roll*degrees).scale(v.k).translate(-v.x,-v.y)
    }else{
      const look=over(t,phone,W,H),mid=base.transformPoint({x:look.x,y:look.y});close=fit*zoom*look.z
      paper=new DOMMatrix().translate(w/2,h/2).scale(look.z).rotate(look.roll*degrees).translate(-mid.x,-mid.y).multiply(base)
    }
    // Down to the page, up again for the lamp, down along the willow's light.
    const {leave,overhead}=cues.room,[rise,risen]=cues.rise,[sink,sunk]=cues.sink,book=placement(phone,aspect)
    const [from,to,up]=back?[cues.page.leave,cues.page.over,0]:t<rise?[leave,overhead,0]:t<sink?[rise,risen,1]:[sink,sunk,0]
    const step=(a:number,b:number)=>{const u=low?+(t>=(up?from:to)):ease(mix(from,to,up?1-b:a),mix(from,to,up?1-a:b),t);return up?1-u:u}
    const pan=step(0,1),angle=step(back?.25:.5,1)
    const eye=room.eye(w,h,t)
    const target=book.transformPoint({x:W/2,y:H/2}),overhead1=paper.multiply(book.inverse()),there=overhead1.transformPoint(target)
    const near=close/Math.hypot(book.a,book.b),k=eye.k*(near/eye.k)**pan
    let camera=new DOMMatrix().translate(w/2,h/2).scale(eye.k).translate(-eye.x,-eye.y)
    if(pan>0){
      // On the way up it makes room for his head, on the way down it leaves him at once.
      const swing=4*pan*(1-pan)*(back||t<rise?0:t<sink?-1:1)
      const px=mix(w/2+(target.x-eye.x)*eye.k,there.x,pan)+(phone?.17*w*swing:0),py=mix(h/2+(target.y-eye.y)*eye.k,there.y,pan)-(phone?0:.24*h*Math.min(0,swing))
      camera=new DOMMatrix().translate(px,py).multiply(new DOMMatrix([mix(k,overhead1.a,angle),overhead1.b*angle,overhead1.c*angle,mix(k,overhead1.d,angle),0,0])).translate(-target.x,-target.y)
    }
    const at=pan<1?camera.multiply(book):paper,lit=lamp(t),night=lit<.999&&t>cues.lampOff,fine=Math.min(1,1700/Math.max(w,h))
    const wood=step(.52,.95),paws=back?0:step(.51,.58)
    const lay=(what:()=>void)=>{const r=at.multiply(base.inverse());c.save();c.transform(r.a,r.b,r.c,r.d,r.e,r.f);what();c.restore()}
    // Painted room and opening's desk change over while the camera moves. By the
    // lamp the desk comes over the room. In the dark it has its light first, and
    // the room goes away over it: no moment is brighter than both.
    if(night&&wood>0){lay(()=>this.wood(c,w,h,phone,1,true));if(wood<1)this.rake.draw(c,w,h,t,at.inverse(),phone,fine)}
    if(pan<1)room.draw(c,w,h,t,camera,eye.k,low,this.news,night?1-wood:1,at.multiply(base.inverse()).multiply(this.sheet(w,h,phone)))
    if(!night&&wood>0)lay(()=>this.wood(c,w,h,phone,wood,phone))
    if(back||t>cues.room.wide*.45){
      lay(()=>this.book(c,w,h,t,phone,back,paws,low))
      if(back&&pan>.5)this.closer(c,w,h,t,at,phone,close)
      if(night){
        // The same light on the page, inside of its edges.
        this.rake.draw(c,w,h,t,at.inverse(),phone,fine,1,wood<1)
      }else if(!back&&t>cues.laid[1]&&wood>0)this.rake.draw(c,w,h,t,at.inverse(),phone,fine,wood)
    }
    if(!back&&!low&&t>cues.scoot[2].start-.1){c.save();c.transform(at.a,at.b,at.c,at.d,at.e,at.f);passing(c,this.art.sweep,t,phone);c.restore()}
    if(pan<1)room.him(c,w,h,t,camera,low,back||t<leave?1:1-step(.52,.59))
    if(!back){const level=lit*wood;warmth(c,w,h,level);if(!low){dust(c,w,h,t,level);if(level>0)hum(c,w,h,t,level)}}
    room.vignette(c,w,h,back||t>=cues.room.wide?1:ease(.8,cues.room.wide,t))
  }
  // From here on paper has fibres and wax has ridges.
  private closer(c:C,w:number,h:number,t:number,at:DOMMatrix,phone:boolean,scale:number){
    this.macro.draw(c,w,h,at.inverse(),scale)
    c.save();c.transform(at.a,at.b,at.c,at.d,at.e,at.f)
    wax(c,phone,ease(2.6,4.6,scale*1080/Math.min(w,h)));if(this.kit.alone)ember(c,phone,glow(t))
    c.restore()
  }
  // For the credits. The last picture is: page, three dots, and what is red.
  // Only the red: the dot and its line on a clear canvas.
  red(c:C,w:number,h:number){
    const phone=w/h<1.01,{x,y,scale}=last(w,h),d=dots(phone)[2]
    c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-d[0],-d[1])
    wax(c,phone,1,true)
    c.restore()
  }
  // The whole room as he sits in it, with or without the book.
  room(c:C,w:number,h:number,book=true){
    const phone=w/h<1.01,t=cues.page.leave,eye=resting(w,h),camera=new DOMMatrix().translate(w/2,h/2).scale(eye.k).translate(-eye.x,-eye.y),room=this.inside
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
  // Where the desk's picture lies, with its mirrored part, as a square from 0 to 1.
  private sheet(w:number,h:number,phone:boolean){
    const {W,H,x,y,zoom}=this.lies(w,h,phone)
    return new DOMMatrix().translate(x,y).scale(zoom).rotate(-.064*180/Math.PI).translate(-x+w/2-W*.47,-y+h/2-H*.645).scale(W,H*2*part)
  }
  private lies(w:number,h:number,phone:boolean){
    const im=this.art.desk,k=Math.max(w/(im.naturalWidth*.68),h/(im.naturalHeight*.636))
    return {W:im.naturalWidth*k,H:im.naturalHeight*k,x:w*.515,y:h*(phone?.467:.496),zoom:phone?1.071:1.159}
  }
  private wood(c:C,w:number,h:number,phone:boolean,level:number,on:boolean){
    const im=this.art.desk,{W,H,x,y,zoom}=this.lies(w,h,phone)
    c.save();c.globalAlpha*=level
    c.translate(x,y);c.scale(zoom,zoom);c.rotate(-.064);c.translate(-x,-y)
    c.drawImage(source(im),w/2-W*.47,h/2-H*.645,W,H)
    // Where the film ends with the page, it lies high on a phone and the desk's
    // picture stops above the lower edge. Mirrored there, the grain runs on. The
    // mirror stands just above a knot that the picture's own edge cuts in two.
    if(on){
      const tall=H*part
      c.translate(0,2*(h/2-H*.645+tall));c.scale(1,-1);c.drawImage(source(im),0,0,im.naturalWidth,im.naturalHeight*part,w/2-W*.47,h/2-H*.645,W,tall)
    }
    c.restore()
  }
  private book(c:C,w:number,h:number,t:number,phone:boolean,back:boolean,paws:number,low=false){
    const r=dotSize(phone)
    // His left paw lies on the corner next to him. It leaves when the right one
    // goes to the paper, and comes back when that one is at the lamp.
    const hold=back?0:t<18?1-ease(cues.wood[cues.wood.length-1]-.1,cues.paper[0]+.15,t):ease(cues.laid[1]+.3,cues.rise[0],t)*(1-ease(cues.word.first-.35,cues.word.clear+.1,t))
    // In a still it is there or it isn't.
    const shown=low&&hold<.5?0:hold
    const b=above(w,h),place=dots(phone)
    c.save();c.transform(b.a,b.b,b.c,b.d,b.e,b.f)
    this.page.lie(c,phone,Math.atan2(b.b,b.a))
    for(const [i,[x,y]] of place.entries())dot(c,x,y,r,i,back||t>=cues.circles[i][1]?1:t<cues.circles[i][0]?0:.012+.988*(t-cues.circles[i][0])/(cues.circles[i][1]-cues.circles[i][0]))
    if(back||t>=cues.laid[1])drawLeft(c,phone);else if(t>cues.room.leave)specks(c,t,phone,cues.room.leave)
    if(shown>0&&paws>0){
      const away=1-shown,[x,y]=phone?[318,455]:[590,352]
      c.save();c.globalAlpha*=paws;brace(c,x+(phone?150:230)*away,y+(phone?260:250)*away,phone?.43:.505,-1.12+.10*away,away,t>=cues.rise[0])
      c.restore()
    }
    if(!back&&paws>0){
      const at=hand(t,phone)
      if(at){c.save();c.globalAlpha*=paws;drawHand(c,at,phone);c.restore()}
      if(!low||t<cues.rise[0])leaning(c,this.art.shadow,t,phone)
    }
    c.restore()
  }
  dispose(){
    this.building?.return(undefined);this.filling?.return(undefined)
    this.glass?.dispose()
    this.gone=true;if(here===this){here=undefined;forgetPaws();forgetLeft()}
    clearTimeout(this.watching);clearTimeout(this.resting);this.unpacked.close()
    for(const c of [this.kit.canvas])c.width=c.width
  }
}
// So much of the desk's picture is mirrored below itself.
const part=.99
// Where the camera over the desk looks, in the page's own units.
function over(t:number,phone:boolean,W:number,H:number){
  const keys:readonly [number,number,number,number,number][]=phone?
    [[10.8,W/2+92,H/2+40,.735,0],[13.2,W/2+88,H/2+44,.745,0],[14.4,W/2+8,H/2+62,.93,.003],[17.2,W/2-4,H/2+76,1.03,.006],[21.9,W/2-10,H/2+70,1.08,.010],[23.4,W/2+48,H/2+40,.90,.004],[31.4,W/2+4,H/2+48,1.05,0],[35.2,W/2,H/2+56,1.11,-.004]]:
    [[10.8,W/2+110,H/2+4,.86,0],[13.2,W/2+106,H/2+6,.87,0],[14.4,W/2+20,H/2+16,.93,.003],[17.2,W/2-10,H/2+30,1.02,.007],[21.9,W/2-22,H/2+34,1.08,.012],[23.4,W/2+54,H/2+8,.96,.005],[31.4,W/2-10,H/2+36,1.08,.002],[35.2,W/2-8,H/2+46,1.15,-.004]]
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
// With reduced motion the landing is this many pictures.
export const stills=[[0,0],[2.4,6.6],[8.4,9.18],[11.0,12.2],[14.0,15],[17.6,18.5],[19.2,20.1],[20.8,21.95],[23.0,23.2],[24.4,25.5],[25.6,27.4],[28,28.3],[30.4,30.75],[31.4,33.2],[35.2,40.5],[42.4,43.72],[44.4,44.9],[46.6,47.1],[47.2,48.7],[49.6,50.5],[51,56]] as const
const still=(t:number)=>stills.findLast(([at])=>t>=at)![1]
export const make:MakeLanding=kit=>new Film(kit)
export {lamp,last,wide}
