import type {Parts} from '../opus/stage.ts'
import type {WordId} from './api.ts'

// The film runs on one clock. Here every word has its own, in the poem's
// beats, so that one of them can fold away while the rest of the town stands.
// Nothing here draws, so the tests can run it in Node.

// The finished town: every door open, the snow down, before the last shot.
export const home=123.5
// The beat before a word begins, the beat it is all there, the beat it has
// come to rest, and how many beats it takes to put away.
const marks={
  hill:[9.4,11.3,16.2,2],house:[12.6,20,20,1.2],light:[16.9,17.5,19,.6],road:[32.5,40.4,41,3],bridge:[39.4,41,44,1.8],
  school:[41.6,42.05,47,1.1],shop:[43.6,44.05,50,1.1],tree:[47.7,53.9,57,3],moon:[56.25,60.2,110,3]
} as const
type Piece=keyof typeof marks
const pieces=Object.keys(marks) as Piece[]
const ease=(k:number)=>k<=0?0:k>=1?1:k*k*(3-2*k)
// When the rain starts, how long it hangs before it drops, and when it's down.
const wet=25.2,hang=1.8,gone=hang+1.4
// Never told to stop, it falls until the snow is due.
const enough=64
// Snow opens where the last drops hung, and lies as deep as it gets by 82.
const cold=65.4,deep=84,melting=3

// A clock for the rain. With a pace below nothing, it falls back up.
type Rain={since:number,from:number,stop:number,pace?:number}
const run=(r:Rain,now:number)=>r.from+(now-r.since)*(r.pace??1)

export class Clocks{
  // Reduced motion: every fold is done at once.
  still=false
  private on:Record<WordId,boolean>
  // Since when, and from which beat. None means it goes along with the poem.
  private own:Partial<Record<Piece,{since:number,from:number}>>={}
  private rain?:Rain
  private snow?:{since:number,from:number}
  private thaw=-Infinity
  private playing=false
  private plot=home
  constructor(){
    this.on=Object.fromEntries([...pieces,'rain','stop','snow'].map(w=>[w,true])) as Record<WordId,boolean>
    this.finish(0)
  }
  has(word:WordId){return this.on[word]}
  knows(word:string):word is WordId{return word in this.on}
  private at(w:Piece,now:number){
    const [from,all,rest,long]=marks[w],c=this.own[w]
    if(this.on[w])return c?this.still?rest:c.from+now-c.since:rest
    if(!c||this.still)return from
    return c.from+(from-c.from)*ease((now-c.since)/long)
  }
  toggle(word:WordId,on:boolean,now:number){
    if(this.on[word]===on)return
    if(word==='rain'||word==='stop')return this.shower(word,on,now)
    if(word==='snow'){
      this.on.snow=on
      if(on){this.thaw=-Infinity;this.snow={since:now,from:this.still?deep:cold}}
      else this.thaw=now
      return
    }
    const [from,all]=marks[word],was=this.at(word,now)
    this.on[word]=on
    // It turns round where it is. A house always drops in from above.
    this.own[word]={since:now,from:on?word==='house'?from:Math.max(from,was):Math.min(all,was)}
  }
  // Fold a word up once more, because somebody wrote it.
  again(word:WordId,now:number){
    if(!this.on[word]||this.playing||this.still)return
    if(word==='rain'||word==='stop')this.rain={since:now,from:wet,stop:this.on.stop?30:Infinity}
    else if(word==='snow')this.snow={since:now,from:cold}
    else this.own[word]={since:now,from:marks[word][0]}
  }
  private shower(word:'rain'|'stop',on:boolean,now:number){
    // The poem decides, until somebody else does.
    const early=this.playing&&this.plot<wet
    const r:Rain=this.rain??{since:now,from:this.on.rain?this.plot:0,stop:this.on.stop?30:Infinity}
    const clock=run(r,now),falling=clock>wet&&clock<r.stop,hanging=clock>=r.stop&&clock<r.stop+hang
    this.on[word]=on
    if(early){this.rain=undefined;return}
    const never:Rain={since:now,from:-1e6,stop:30},{rain,stop}=this.on
    // It has long come down. Taken away now, it lifts off the page, hangs, and
    // falls up into the dark.
    const back:Rain={since:now,from:wet+1.5+gone,stop:wet+1.5,pace:-2}
    if(word==='rain')this.rain=on?{since:now,from:wet,stop:stop?30:Infinity}:
      // Whatever is in the air comes down.
      falling||hanging?{since:now,from:clock+(falling?hang:0),stop:falling?clock:r.stop}:stop?back:never
    else if(!rain)this.rain=never
    else if(on)this.rain=falling?{since:now,from:clock,stop:clock}:never
    else this.rain=falling||hanging?{since:now,from:Math.min(clock,r.stop),stop:Infinity}:{since:now,from:wet,stop:Infinity}
    if(this.still&&this.rain.stop!==Infinity)this.rain=never
  }
  play(plot:number){this.playing=true;this.plot=plot;this.own={};this.rain=this.snow=undefined;this.thaw=-Infinity}
  // The poem is over, or was stopped: the town as the words left it.
  finish(now:number){
    this.playing=false;this.plot=home;this.own={};this.thaw=-Infinity
    this.snow={since:now,from:deep}
    this.rain=this.on.rain&&!this.on.stop?{since:now,from:wet+4,stop:Infinity}:{since:now,from:-1e6,stop:30}
  }
  // How the stage should stand at this beat of the poem. now is in beats too,
  // and never stops.
  parts(plot:number,now:number):Parts{
    this.plot=plot
    const out:Parts={}
    for(const w of pieces){
      const [from,all,rest,long]=marks[w],c=this.own[w],b=this.at(w,now)
      if(this.on[w]){
        // Once it stands, or the poem has yet to reach it, the poem has it.
        if(c&&(b>=rest||b>=plot)){delete this.own[w];continue}
        if(c)out[w]=b
      }else if(w==='house'){
        // It has no fold of its own to run backwards.
        out.tuck=c&&!this.still?ease((now-c.since)/long):1
      }else out[w]=Math.min(plot,Math.min(all,b))
    }
    const r=this.rain
    if(r&&this.playing&&plot>=enough&&r.stop===Infinity)r.stop=run(r,now)
    if(r)Object.assign(out,{rain:run(r,now),stop:r.stop})
    else if(!this.on.rain)Object.assign(out,{rain:-1e6,stop:30})
    else if(!this.on.stop)Object.assign(out,{rain:plot,stop:enough})
    // The first fall is over. Later ones start again from the top.
    if(r&&r.stop!==Infinity&&r.from>0&&(r.pace?run(r,now)<wet:run(r,now)>r.stop+gone))this.rain={since:now,from:-1e6,stop:30}
    if(this.snow){
      const b=this.snow.from+now-this.snow.since
      if(this.playing&&b>=plot)this.snow=undefined
      else out.snow=b
    }
    if(!this.on.snow){
      out.melt=this.still?0:1-ease((now-this.thaw)/melting)
      if(out.melt<=0)out.snow=0
    }
    return out
  }
}
