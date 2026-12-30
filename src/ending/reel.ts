import {December} from '../december/reel.ts'
import times from '../previously/times.json' with {type:'json'}
import cues from '../../art/ending/landing/cues.json' with {type:'json'}
import {start,landing,duration,ends,at,stations,type StationId} from './timing.ts'
import type {LandingFilm,LandingKit,Make,MakeLanding,Station,Step} from './station.ts'
import {loadCels} from '../overture/stream.ts'
import {Credits,type Visit} from './credits.ts'
import {ahead,begin,some} from './steps.ts'
import {Surely} from './surely.ts'
import {afresh,again,emptied,redraw,waiting} from '../overture/kept.ts'
import './sheet.css'

// From here on the film is small in the monitor, in seconds after the join.
const shrunk='small' in cues?Number(cues.small):3.4
const master=typeof location!=='undefined'&&new URLSearchParams(location.search).has('capture')
const found=import.meta.glob<{make:MakeLanding}>('./landing/index.ts')
const picture=(surely:Surely)=>async(path:string)=>{
  const cut=path.lastIndexOf('/'),dot=path.lastIndexOf('.'),name=path.slice(cut+1,dot)
  const cel=await loadCels(path.slice(0,cut),[name],path.slice(dot+1) as 'webp')
  await surely.decode(cel[name])
  return cel[name]
}
// The browser's turn between two pieces of work, no longer than it needs. A timer of 0 waits for
// 4 milliseconds, after every 8 of work.
const turn=()=>new Promise<void>(go=>{const {port1,port2}=new MessageChannel();port1.onmessage=()=>{port1.close();go()};port2.postMessage(0)})
// A canvas of the ending lies exactly on the film's own, and lets every touch
// through. So the film below is free to draw itself small for a tube, a pane or
// a window, and the credits go to the screen without another copy.
function sheet(screen:HTMLCanvasElement,name:string){
  const c=document.createElement('canvas')
  c.id=name;c.setAttribute('aria-hidden','true');c.hidden=true
  screen.after(c)
  return c
}

// Until the page says how large it is: some stations choose their picture and
// paint their type for a size when they are built. A render job names it.
const size=(/[?&]size=(\d+)x(\d+)/.exec(location.search)??[0,1280,720]).slice(1).map(Number)
export class Ending{
  private readonly page:HTMLCanvasElement
  private stage?:HTMLCanvasElement
  private first?:LandingFilm
  private warming?:Generator<Step>
  private making=false
  // What the landing loads.
  private surely?:Surely
  private opening?:Promise<void>
  private credits?:Credits
  // They got no graphics, and will ask again.
  private none=false
  // Without motion a moment shows another one: the finished picture of its part.
  low=false
  private w=size[0]
  private h=size[1]
  // Where the film stood when somebody went for a visit. The page may ask for
  // that same frame again, after a change of size for example: the visit goes on.
  // Every visit has a mark of its own. Whoever leaves early and goes again has two of
  // them for a moment, and only the later one may bring the morning back.
  private last=0
  private away?:{at:number}
  private hurrying=false
  // Whether the last moment was in the year.
  private within=false
  // The dark hall is drawn, and the morning is still on its way.
  private dark=false
  // The size the film below was last set to.
  private small=''
  // `cues` is the player's own list for screen readers, on its own clock, `ahead` of
  // the film's. Each scene brings its lines along when it is built.
  static async load(screen:HTMLCanvasElement,cues:[number,string][]=[],ahead=0){
    const film=new Ending(screen,await December.load(screen),'credits',cues,ahead)
    film.small=''
    if(master)await film.everything()
    return film
  }
  // Where the film ends. Without the credits the landing keeps its page.
  private readonly lands:number
  private readonly over:number
  // Parts that can't be built. The film goes on without them.
  private readonly broken=new Set<string>()
  constructor(private readonly screen:HTMLCanvasElement,private readonly december:December,private readonly until:'landing'|'credits'='credits',private readonly cues:[number,string][]=[],private readonly ahead=0){
    this.page=sheet(screen,'landing')
    // Whoever is already watching has the film in its size. To set it again would wipe the
    // picture that he still sees while the ending comes.
    this.small=screen.width+'x'+screen.height
    this.over=ends[until];this.lands=until==='credits'?landing:Infinity
    // The hall may have come back before everything that it shows was painted again.
    emptied(me=>{me.close();me.none=false;me.broken.clear();me.away=undefined},this)
  }
  get playset(){return this.december.playset}
  // The film at any second of the live player's clock, drawn now on its own
  // canvas, which nobody sees while the ending is on.
  readonly film=(seconds:number,w:number,h:number)=>{
    this.fit(w,h);afresh(this.screen.getContext('2d')!)
    this.december.frameAt(seconds-times.lead)
    return this.screen
  }
  private fit(w:number,h:number){
    if(this.small===w+'x'+h)return
    this.small=w+'x'+h;this.december.resize(w,h)
  }
  private get reel(){
    if(!this.credits){
      if(this.none)throw Error('No graphics for the credits yet')
      const stage=this.stage=sheet(this.screen,'hall');this.page.after(stage)
      try{this.credits=new Credits(this.stage,{film:this.film,arrived:()=>this.screen.dispatchEvent(new Event('backdropready')),says:(from,lines)=>this.tell(landing+from,lines),emptied:()=>{if(this.stage===stage)this.renew()}},master)}
      // Without graphics there is no hall. Whoever asks again begins with a new canvas.
      catch(e){this.stage.remove();this.stage=undefined;this.none=again(()=>{this.none=false});throw e}
      this.credits.resize(this.w,this.h)
    }
    return this.credits
  }
  private tell(from:number,lines:Station['says']=[]){
    for(const [t,text] of lines){
      const at=start+from+t+this.ahead
      if(!this.cues.some(c=>c[0]===at))this.cues.push([at,text])
    }
    this.cues.sort((a,b)=>a[0]-b[0])
  }
  private open(){
    if(this.first||this.making)return this.opening
    this.making=true
    const load=found['./landing/index.ts']
    if(load)return this.opening=load().then(({make})=>{
      this.page.width=this.w;this.page.height=this.h
      const kit:LandingKit={canvas:this.page,picture:picture(this.surely=new Surely()),film:this.film,alone:this.until==='landing',soon:()=>this.soon}
      this.first=make(kit);this.first.resize(this.w,this.h);this.warming=this.first.prepare(Math.max(0,this.last-start),this.last-start<-15)
      this.tell(0,this.first.says)
    },e=>console.error('Landing',e))
  }
  async everything(){
    await this.open()
    if(this.warming)for(const step of this.warming)if(step==='wait')await new Promise<void>(go=>setTimeout(go,4))
    this.warming=undefined
    if(this.until==='credits'&&!new URLSearchParams(location.search).has('landing'))await this.reel.everything()
  }
  resize(w:number,h:number){
    this.w=w;this.h=h
    this.fit(w,h)
    this.page.width=w;this.page.height=h
    this.first?.resize(w,h);this.credits?.resize(w,h)
  }
  prepare(){this.december.prepare()}
  prepareNext(time:number){
    const t=time-start;this.played++
    // Once more behind the end of the year: after a jump out of a month, that month puts away
    // what it holds. Only once, because the hall shows moments of the film again.
    if(t<0||this.within)this.december.prepareNext(time)
    this.within=t<0
    if(master)return
    if(t<-ahead()){this.release();return}
    // Behind the landing it rests. Whoever has jumped there would wait again for the credits
    // while the landing's files, twelve megabytes, take the whole line.
    const past=t>=this.lands
    if(!past)void this.open()
    if(this.warming&&!past)some(()=>{const next=this.warming!.next();if(!next.done)return next.value;this.warming=undefined},-t)
    // Somebody was in the landing and went back: its first pictures may be gone by now.
    // What is only seen much later has time, however close the landing is.
    else if(t<0)some(()=>this.first?.step?.(0),(this.first?.grace?.(0)??0)-t)
    else{
      // Whoever has jumped to just before the landing gets the rest of it while it is on.
      const grace=past?undefined:this.first?.grace?.(t)
      if(grace!==undefined)some(()=>this.first!.step!(t),grace)
      // The credits begin once the film has shrunk into the monitor and no longer needs
      // the graphics card for itself. The landing has time to spare.
      if(t>shrunk&&this.until==='credits')some(()=>this.reel.step(t-landing),this.reel.left(t-landing))
    }
  }
  frameAt(time:number,low=false){
    if(this.away?.at===time)return
    this.away=undefined;this.last=time;this.low=low;this.dark=false
    if(!this.there())this.hurry().catch(e=>console.error('Ending',e))
    const t=time-start,here=t>=0&&t<this.lands
    // The page still shows the place it was left at. Until it has the right picture, what
    // was on the screen before the jump stays there.
    if(here&&this.page.hidden&&!this.there())return
    this.page.hidden=!here
    if(this.stage)this.stage.hidden=t<this.lands
    if(t<0){this.fit(this.w,this.h);this.december.frameAt(time,low);return}
    if(t<this.lands){this.first?.frameAt(Math.min(t,this.over),low);return}
    this.reel.frameAt(Math.min(t,duration)-landing,low);this.stage!.hidden=false
  }
  private part(t:number){return t<this.lands?'landing':stations.findLast(([id])=>at[id]<=t-landing)?.[0]??'landing'}
  // Whether what a moment shows is ready to be shown.
  stands(time:number){
    const t=time-start
    if(t<0||master||this.broken.has(this.part(t)))return true
    return t<this.lands?!!this.first&&!this.warming&&(this.first.whole?.(Math.min(t,this.over))??true):!!this.credits?.whole(Math.min(t,duration)-landing,this.low)
  }
  private there(){return this.stands(this.last)}
  // The film stands so shortly before the landing that its frames would build it if it played.
  private get soon(){const t=this.last-start;return t<0&&t>=-ahead()}
  // The player holds the film until a moment stands, or until nobody wants it any more.
  async arrive(when:()=>number|undefined){
    // What was lost on its way is asked for again now.
    const from=when()
    if(from!==undefined)if(from-start<this.lands)this.surely?.again();else this.credits?.again(from-start-landing)
    for(let t=when();t!==undefined&&!this.stands(t);t=when()){
      this.last=t;await this.hurry()
      await new Promise(go=>setTimeout(go,4))
    }
  }
  // How many pictures of a running film have been prepared.
  private played=0
  private rests=0
  // Shortly before the landing the film stands still: somebody has paused it, jumped there or come
  // back to the page. No picture needs the time now, so all that the landing lacks for its beginning
  // is made ready, a little at a time, until the film plays again or is somewhere else. Otherwise
  // whoever goes on five seconds before the landing would have just these five to build it.
  async rest(last:number){
    // The same second may be drawn again, by a window that is being resized. The newest call goes on.
    this.last=last;const {played}=this,mine=++this.rests
    if(master||!this.soon)return
    for(let since=performance.now();this.rests===mine&&this.last===last&&this.played===played&&!document.hidden;){
      if(!this.first){await this.open();if(!this.first)return;continue}
      const step=this.landed(0)
      // What was lost on its way is asked for again by whoever presses Play.
      if(!step||step==='wait'&&this.surely?.missing)return
      if(step==='wait')await new Promise(go=>setTimeout(go,4))
      else if(performance.now()-since>8)await turn()
      else continue
      since=performance.now()
    }
  }
  // One step towards what second t of the landing shows, once its script is here.
  private landed(t:number):Step|undefined{
    if(!this.warming)return this.first!.step?.(t)
    const next=this.warming.next()
    if(!next.done)return next.value
    this.warming=undefined;return 'work'
  }
  // After a jump nobody waits a frame for each step, and a paused film asks for
  // no frame at all. So the work goes on by itself, a little at a time.
  private async hurry(){
    if(this.hurrying)return
    this.hurrying=true
    try{
      for(let since=performance.now();!this.there();){
        const t=this.last-start
        let step:Step|undefined
        if(t>=this.lands)try{step=this.reel.step(Math.min(t,duration)-landing)}catch(e){if(!this.none||!waiting())throw e;step='wait'}
        else if(!this.first)await this.open(),step=this.first&&'work'
        else step=this.landed(Math.min(t,this.over))
        // Lost once more. The player says so, and the next press asks again.
        if(step==='wait'&&(t<this.lands?this.surely?.missing:this.credits?.missing))throw Error('Not all of the ending has come')
        // It can't be built. Somebody has been told already.
        if(!step&&!this.there()){this.broken.add(this.part(t));again(()=>this.broken.clear());return}
        if(step==='wait')await new Promise(go=>setTimeout(go,4))
        else if(performance.now()-since>8)await turn()
        else continue
        since=performance.now()
      }
      this.screen.dispatchEvent(new Event('backdropready'))
    }finally{this.hurrying=false}
  }
  // After the end the last picture stays alive: `seconds` past the end. Says
  // whether the morning is there. After a jump it may still be on its way.
  linger(seconds:number){
    if(this.until==='landing'){this.first?.frameAt(this.over+Math.max(0,seconds),false);return this.there()}
    if(!this.credits)return false
    const there=this.there()
    if(!there)this.hurry().catch(e=>console.error('Ending',e))
    // The hall itself comes first, and tries out its lens on this same canvas. Nobody sees
    // that: the picture from before the jump stays until then.
    const hall=there||this.credits.whole(-begin)
    if(!hall&&this.stage!.hidden)return false
    this.page.hidden=true;this.stage!.hidden=false
    // Then it is dark until the morning, and nothing in it moves. Once is enough: without a
    // graphics card every further picture would hold up the morning for most of a second.
    if(there||!hall||!this.dark)this.credits.frameAt(duration-landing+Math.max(0,seconds))
    this.dark=hall&&!there
    return there
  }
  // A station of its own in the hall that is already there. Afterwards the
  // morning is prepared again: `leave()` is kept once it is there. Any frame of
  // the film ends the visit by itself.
  async visit(make:Make,onStep?:(done:number)=>void):Promise<Visit&{leave():Promise<void>}>{
    this.page.hidden=true;this.reel;this.stage!.hidden=false
    const mine=this.away={at:this.last}
    const v=await this.reel.visit(make,onStep).catch(e=>{
      // Left before the hall was open, or it can't be built: the morning has to come back.
      if(this.away===mine){this.away=undefined;this.frameAt(this.last)}
      throw e
    })
    return {draw:v.draw,leave:async()=>{
      v.leave()
      if(this.away!==mine)return
      // Only until somebody jumps somewhere else.
      this.away=undefined
      await this.arrive(()=>this.last===mine.at?mine.at:undefined)
    }}
  }
  // Which canvas holds the picture now.
  get shown(){return this.stage&&!this.stage.hidden?this.stage:this.page.hidden?this.screen:this.page}
  private close(){this.credits?.dispose();this.stage?.remove();this.credits=this.stage=undefined}
  // The graphics card lost everything and is there again: build what this moment
  // shows once more, as after a jump. A visit ends with it.
  private renew(){
    this.close();this.away=undefined
    if(this.last>=start+this.lands)this.frameAt(this.last)
    // The player holds the sound until this moment stands again.
    redraw()
  }
  private release(){
    this.close();this.surely?.close();this.surely=undefined
    this.first?.dispose();this.first=this.warming=this.opening=undefined;this.making=false
  }
  // Played again from the very start: the opening needs neither the ending's
  // canvases nor what they hold.
  // Whoever takes single pictures keeps everything: his page stands at the opening.
  // A tool keeps all of it for its next picture. The rewind has the canvas to itself.
  // The landing may have left it small.
  leave(){this.fit(this.w,this.h);this.page.hidden=true;if(this.stage)this.stage.hidden=true;if(master)return;this.last=0;this.away=undefined;if(this.first||this.making||this.credits)this.release()}
  dispose(){this.release();this.page.remove()}
}

// One station with its own clock, for whoever builds it. The film below is only
// loaded if the station asks for it.
export class Alone{
  private readonly credits:Credits
  private december?:December
  private asked=false
  private readonly stage:HTMLCanvasElement
  constructor(private readonly screen:HTMLCanvasElement,private readonly id:StationId,private readonly from:number){
    this.stage=sheet(screen,'hall');this.stage.hidden=false
    this.credits=new Credits(this.stage,{film:(s,w,h)=>this.film(s,w,h),arrived:()=>screen.dispatchEvent(new Event('backdropready'))},master,id)
    this.credits.resize(size[0],size[1])
  }
  private small=''
  private film(seconds:number,w:number,h:number){
    this.asked=true
    if(!this.december)return
    if(this.small!==w+'x'+h){this.small=w+'x'+h;this.december.resize(w,h)}
    this.december.frameAt(seconds-times.lead)
    return this.screen
  }
  async load(lasts:number){
    await this.credits.ready(this.from+.01)
    this.credits.resize(320,180)
    for(let i=-1;i<=24&&!this.asked;i++)this.credits.frameAt(this.from+lasts*i/22)
    if(this.asked)this.december=await December.load(this.screen)
  }
  resize(w:number,h:number){this.credits.resize(w,h)}
  prepare(){}
  prepareNext(){}
  frameAt(t:number,low=false){this.credits.frameAt(this.from+t,low)}
  get shown(){return this.stage}
}
