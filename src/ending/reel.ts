import {December} from '../december/reel.ts'
import times from '../previously/times.json' with {type:'json'}
import {start,landing,duration,type StationId} from './timing.ts'
import type {LandingFilm,LandingKit,MakeLanding,Step} from './station.ts'
import {loadCels,decode} from '../overture/stream.ts'
import {Credits} from './credits.ts'

const master=typeof location!=='undefined'&&new URLSearchParams(location.search).has('capture')
const found=import.meta.glob<{make:MakeLanding}>('./landing/index.ts')
const picture=async(path:string)=>{
  const cut=path.lastIndexOf('/'),dot=path.lastIndexOf('.'),name=path.slice(cut+1,dot)
  const cel=await loadCels(path.slice(0,cut),[name],path.slice(dot+1) as 'webp')
  await decode(cel[name])
  return cel[name]
}
// A canvas of the ending lies exactly on the film's own, and lets every touch
// through. So the film below is free to draw itself small for a tube, a pane or
// a window, and the credits go to the screen without another copy.
function sheet(screen:HTMLCanvasElement,name:string){
  const c=document.createElement('canvas')
  c.id=name;c.setAttribute('aria-hidden','true');c.hidden=true
  c.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  screen.after(c)
  return c
}

export class Ending{
  private readonly page:HTMLCanvasElement
  private stage?:HTMLCanvasElement
  private first?:LandingFilm
  private warming?:Generator<Step>
  private making=false
  private credits?:Credits
  private w=1
  private h=1
  // The size the film below was last set to.
  private small=''
  static async load(screen:HTMLCanvasElement){
    const film=new Ending(screen,await December.load(screen))
    if(master)await film.everything()
    return film
  }
  constructor(private readonly screen:HTMLCanvasElement,private readonly december:December){
    this.page=sheet(screen,'landing')
  }
  get playset(){return this.december.playset}
  // The film at any second of the live player's clock, drawn now on its own
  // canvas, which nobody sees while the ending is on.
  readonly film=(seconds:number,w:number,h:number)=>{
    this.fit(w,h)
    this.december.frameAt(seconds-times.lead)
    return this.screen
  }
  private fit(w:number,h:number){
    if(this.small===w+'x'+h)return
    this.small=w+'x'+h;this.december.resize(w,h)
  }
  private get reel(){
    if(!this.credits){
      this.stage=sheet(this.screen,'credits');this.page.after(this.stage)
      this.credits=new Credits(this.stage,{film:this.film,arrived:()=>this.screen.dispatchEvent(new Event('backdropready'))},master)
      this.credits.resize(this.w,this.h)
    }
    return this.credits
  }
  private open(){
    if(this.first||this.making)return
    this.making=true
    const load=found['./landing/index.ts']
    if(load)return load().then(({make})=>{
      this.page.width=this.w;this.page.height=this.h
      const kit:LandingKit={canvas:this.page,picture,film:this.film}
      this.first=make(kit);this.first.resize(this.w,this.h);this.warming=this.first.prepare()
    },e=>console.error('Landing',e))
  }
  private async everything(){
    await this.open()
    if(this.warming)for(const step of this.warming)if(step==='wait')await new Promise<void>(go=>setTimeout(go,4))
    this.warming=undefined
    if(!new URLSearchParams(location.search).has('landing'))await this.reel.everything()
  }
  resize(w:number,h:number){
    this.w=w;this.h=h
    this.fit(w,h)
    this.page.width=w;this.page.height=h
    this.first?.resize(w,h);this.credits?.resize(w,h)
  }
  prepare(){this.december.prepare()}
  prepareNext(time:number){
    const t=time-start
    if(t<0)this.december.prepareNext(time)
    if(t<-14){this.release();return}
    void this.open()
    if(this.warming){if(this.warming.next().done)this.warming=undefined;return}
    // The film's own last scenes come first. The landing has time to spare.
    if(t>1)this.reel.step(t-landing)
  }
  frameAt(time:number,low=false){
    const t=time-start
    this.page.hidden=!(t>=0&&t<landing)
    if(this.stage)this.stage.hidden=t<landing
    if(t<0){this.fit(this.w,this.h);this.december.frameAt(time,low);return}
    if(t<landing){this.first?.frameAt(t,low);return}
    this.reel.frameAt(Math.min(t,duration)-landing,low);this.stage!.hidden=false
  }
  // Which canvas holds the picture now.
  get shown(){return this.stage&&!this.stage.hidden?this.stage:this.page.hidden?this.screen:this.page}
  private release(){
    this.credits?.dispose();this.stage?.remove();this.credits=this.stage=undefined
    this.first?.dispose();this.first=this.warming=undefined;this.making=false
  }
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
    this.stage=sheet(screen,'credits');this.stage.hidden=false
    this.credits=new Credits(this.stage,{film:(s,w,h)=>this.film(s,w,h),arrived:()=>screen.dispatchEvent(new Event('backdropready'))},master,id)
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
