import {player} from '../overture/player.ts'
import {start,duration,landing,at,lasts,type StationId} from './timing.ts'
import {Ending,Alone} from './reel.ts'
import {Credits} from './credits.ts'

// This page is a workbench. Its clock starts where December ends:
//   ending.html               the landing and the credits, 0 to the end
//   ending.html?only=snow     one station with its own clock (−1.6 to its end)
//   ending.html?film          the whole film with the ending behind it
//   …&capture                 window.capture(t,w,h,low) and window.shown()
//   …&steps                   times every step of the preparation, for speed.mjs
const asked=new URLSearchParams(location.search),only=asked.get('only') as StationId|null,whole=asked.has('film')
if(asked.has('steps')){
  const all:{id:string,script:number,card:number,where:string}[]=[],step=Credits.prototype.step,pixel=new Uint8Array(4)
  Object.assign(window,{steps:all})
  Credits.prototype.step=function(time){
    const sent=(window as unknown as {sent:Record<string,{ms:number}>}).sent,g=this.renderer.getContext()
    for(const k in sent)delete sent[k]
    const a=performance.now(),r=step.call(this,time),b=performance.now()
    const where=Object.entries(sent).filter(([,o])=>o.ms>1).map(([k,o])=>k+' '+Math.round(o.ms)).join(', ')
    if(r!=='wait'){g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,pixel);all.push({id:only??'all',script:b-a,card:performance.now()-a,where})}
    return r
  }
}
// The hall by itself, to look at the materials.
if((only as string)==='look')Object.assign(at,{look:0}),Object.assign(lasts,{look:24})
if(only&&!(only in at))throw Error('No such station: '+only)
const length=only?lasts[only]:whole?start+duration:duration,first=whole?0:start
const rail=document.getElementById('position') as HTMLInputElement
rail.max=String(length)
let ending:Ending|undefined
// Comes by itself like every station.
const after=import.meta.glob<{after(film:Ending,o:{length:number,credits:number}):void}>('./after/index.ts')['./after/index.ts']
const cues:[number,string][]=[[0,only??'The ending of the 2026 AI Year in Review.']]
player({
  length,cues,score:whole?'ending/review.m4a':'ending/score.m4a',playLabel:only?'Play '+only:'Play the ending',startAt:whole?start-6:0,
  // The links over the credits and the end screen. A station alone has none.
  ready(){
    if(ending&&after)after().then(m=>m.after(ending!,{length,credits:whole?start+landing:landing}),e=>console.error('The end screen',e))
  },
  async load(canvas){
    if(only){
      const film=new Alone(canvas,only,at[only])
      await film.load(lasts[only])
      Object.assign(window,{shown:()=>film.shown,film})
      return film
    }
    const film=ending=await Ending.load(canvas,cues,-first)
    Object.assign(window,{shown:()=>film.shown,credits:landing,film})
    return {
      resize:(w,h)=>film.resize(w,h),prepare:()=>film.prepare(),prepareNext:t=>film.prepareNext(t+first),
      frameAt:(t,low=false)=>film.frameAt(Math.max(0,t)+first,low)
    }
  }
})
