// A phone's way to jump, as its own video players have it: two quick taps on one side
// of the picture go ten seconds back or on, and every further tap goes ten more.
export const step=10
// Two taps this close belong together, and a jump takes more of them for a while longer.
export const pair=300,more=700
export type Side=-1|0|1
// The outer thirds. A tap in the middle only ever pauses and plays.
export const sideOf=(x:number,width:number):Side=>x<width/3?-1:x>width*2/3?1:0

interface Picture{
  playing():boolean
  // Pause or play, as a tap always did.
  toggle():void
  // The sound may start without a finger on the glass, because it has played before.
  free():boolean
  // Stand still and let the sound fade, until it is clear what the tap was:
  // `toggle` makes it a pause, `skip` goes on from here. Nothing shows a pause before that.
  hold():void
  // Go `seconds` on and leave the film playing or paused. Tells where that had to end.
  skip(seconds:number,playing:boolean):'start'|'end'|undefined
  // What the jump shows. While it does, nothing else on the page takes a tap: at the end
  // of the film a button can appear right under the finger.
  mark(side:Side,text?:string):void
}

export function taps(film:Picture,clock:Pick<typeof globalThis,'setTimeout'|'clearTimeout'>=globalThis){
  // `made` is what the first tap has already made of the film, playing or not.
  let first:{side:Side,at:number,made?:boolean}|undefined
  let going:{side:Side,at:number,sum:number}|undefined
  let due:(()=>void)|undefined
  let waiting:ReturnType<typeof setTimeout>|undefined,over:typeof waiting
  // The tap before was one of its own.
  function settle(){
    clock.clearTimeout(waiting)
    const act=due
    due=undefined
    act?.()
  }
  function rest(){
    clock.clearTimeout(over)
    going=undefined
    film.mark(0)
  }
  function skip(at:number,playing=film.playing()){
    const now=going!
    now.at=at;now.sum+=step
    const edge=film.skip(now.side*step,playing)
    film.mark(now.side,edge==='start'?'Start':edge==='end'?'End':(now.side<0?'−':'+')+now.sum+' s')
    clock.clearTimeout(over)
    over=clock.setTimeout(rest,more)
  }
  // `at` is when the finger was there, not when a busy page got round to it.
  return (side:Side,at:number)=>{
    if(side&&going?.side===side&&at-going.at<more){skip(at);return}
    if(going)rest()
    if(side&&first?.side===side&&at-first.at<pair){
      clock.clearTimeout(waiting);due=undefined
      // Whoever pauses or plays between two taps has the last word. Only what the
      // first tap did itself, the second takes back.
      const now=film.playing(),playing=first.made===now?!now:now
      going={side,at,sum:0}
      first=undefined
      skip(at,playing)
      return
    }
    settle()
    first=undefined
    if(!side){film.toggle();return}
    first={side,at}
    const playing=film.playing(),turn=()=>{film.toggle();first!.made=film.playing()}
    // A film that plays stops at once. One that stands still waits for the second
    // tap, or every jump would let a scrap of sound out.
    if(playing)film.hold()
    else if(!film.free()){turn();return}
    due=()=>{if(film.playing()===playing)turn()}
    waiting=clock.setTimeout(settle,pair)
  }
}
