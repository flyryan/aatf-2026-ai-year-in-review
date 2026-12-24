import {player} from '../overture/player.ts'
import {start,duration,landing,at,lasts,type StationId} from './timing.ts'
import {Ending,Alone} from './reel.ts'

// This page is a workbench. Its clock starts where December ends:
//   ending.html               the landing and the credits, 0 to the end
//   ending.html?only=snow     one station with its own clock (−1.6 to its end)
//   ending.html?film          the whole film with the ending behind it
//   …&capture                 window.capture(t,w,h,low) and window.shown()
const asked=new URLSearchParams(location.search),only=asked.get('only') as StationId|null,whole=asked.has('film')
// The hall by itself, to look at the materials.
if((only as string)==='look')Object.assign(at,{look:0}),Object.assign(lasts,{look:24})
if(only&&!(only in at))throw Error('No such station: '+only)
const length=only?lasts[only]:whole?start+duration:duration,first=whole?0:start
const rail=document.getElementById('position') as HTMLInputElement
rail.max=String(length)
const cues:[number,string][]=[[0,only??'The ending of the 2026 AI Year in Review.']]
player({
  length,cues,score:whole?'ending/review.m4a':'ending/score.m4a',playLabel:only?'Play '+only:'Play the ending',startAt:whole?start-6:0,
  async load(canvas){
    if(only){
      const film=new Alone(canvas,only,at[only])
      await film.load(lasts[only])
      Object.assign(window,{shown:()=>film.shown,film})
      return film
    }
    const film=await Ending.load(canvas)
    Object.assign(window,{shown:()=>film.shown,credits:landing,film})
    return {
      resize:(w,h)=>film.resize(w,h),prepare:()=>film.prepare(),prepareNext:t=>film.prepareNext(t+first),
      frameAt:(t,low=false)=>film.frameAt(Math.max(0,t)+first,low)
    }
  }
})
