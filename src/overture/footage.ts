import {resource} from './stream.ts'
import {emptied} from './kept.ts'

// A documentary insert follows the film's audio clock. The picture carries
// no audio track. Its synchronized sound is in the ordinary stereo master.
export class Footage {
  private path:string
  private fps:number
  private duration:number
  private loading?:Promise<void>
  private video?:HTMLVideoElement
  private manual=false
  private held?:HTMLCanvasElement
  private redraw?:()=>void

  constructor(path:string,fps:number,frames:number){
    this.path=path
    this.fps=fps
    this.duration=frames/fps
    emptied(me=>{me.held=undefined},this)
  }

  // Hosted films call this with the shot's other art. Never fetch a later
  // interview just to display the cover, or ask a phone to play two voices.
  prepare(){
    if(this.loading)return this.loading
    const v=this.video=document.createElement('video')
    v.muted=true
    v.playsInline=true
    v.preload='auto'
    v.onseeked=()=>{this.redraw?.()}
    this.loading=new Promise<void>(resolve=>{
      // Data Saver can defer a loadeddata event until the first play.
      const timer=window.setTimeout(resolve,5000)
      function finish(){clearTimeout(timer);resolve()}
      v.addEventListener('loadeddata',finish,{once:true})
      v.addEventListener('error',finish,{once:true})
      this.again(v)
      v.src=resource(this.path)
    })
    return this.loading
  }

  // A film that plays from what is already here loses its connection without a sign, and only the
  // clip is missing: it stood still until the page was loaded again. Now it is asked for until it
  // comes, and goes on where the score is. A browser that can't play it would ask for ever, so the
  // pauses grow, up to a minute.
  private again(v:HTMLVideoElement){
    let pause=1000,timer:number|undefined
    const ask=()=>{clearTimeout(timer);timer=undefined;if(v.error||v.readyState<1)v.load()}
    v.addEventListener('error',()=>{
      clearTimeout(timer);timer=window.setTimeout(ask,pause)
      pause=Math.min(pause*2,60_000)
    })
    v.addEventListener('loadeddata',()=>{clearTimeout(timer);pause=1000;this.redraw?.()})
    globalThis.addEventListener?.('online',()=>{pause=1000;ask()})
  }

  frame(still:HTMLImageElement|HTMLCanvasElement,low:boolean){
    const v=this.video
    if(low||!v||v.error)return still
    return v.readyState>=2?v:this.held??still
  }

  pause(){
    if(this.video&&!this.video.paused)this.video.pause()
    this.redraw=undefined
  }

  // Request the middle of an exposure so a fractional seek cannot land
  // on the adjacent frame when the browser quantizes presentation times.
  private exposure(t:number){
    return (Math.floor(Math.max(0,Math.min(t,this.duration-1/this.fps))*this.fps+1e-6)+.5)/this.fps
  }

  sync(t:number,running:boolean,redraw:()=>void,rate=1){
    const v=this.video
    if(!v)return
    if(v.error){this.redraw=running?undefined:redraw;return}
    if(v.playbackRate!==rate)v.playbackRate=rate
    if(!this.visible(t)){this.pause();this.held=undefined;return}
    // WebKit can reach the last sample a tick before the score. Play on
    // an ended element restarts the clip, so hold its final exposure instead.
    const last=this.duration-1/this.fps
    // Seeking inside the current exposure can discard it for one repaint.
    if(t>=last&&v.currentTime>=last){this.pause();return}
    const play=running&&t>=0&&t<this.duration&&!this.manual
    this.redraw=running?undefined:redraw
    if(!play&&!v.paused)v.pause()
    if(v.readyState>=1&&!v.seeking){
      const target=this.exposure(t)
      // The same time on the clock at any speed: a faster film has gone further by the end of a seek.
      if(Math.abs(v.currentTime-target)>(play?.075*Math.max(1,rate):.002)){
        // A seek can take the decoder below HAVE_CURRENT_DATA. In particular,
        // manual playback must never interleave the poster with live frames.
        if(v.readyState>=2&&v.videoWidth&&v.videoHeight){
          const frame=this.held??=document.createElement('canvas')
          if(frame.width!==v.videoWidth||frame.height!==v.videoHeight){
            frame.width=v.videoWidth;frame.height=v.videoHeight
          }
          frame.getContext('2d',{alpha:false})!.drawImage(v,0,0)
        }
        v.currentTime=target
      }
    }
    // In low-power mode muted play can be disallowed. Keep sampling the
    // source at the score position instead of freezing on the poster.
    if(play&&v.paused&&!v.ended)v.play().catch(err=>{
      if(err.name==='NotAllowedError')this.manual=true
    })
  }

  // Frame exports do not play in real time. Wait for the original frame
  // at the requested instant even after an out-of-order seek.
  async capture(t:number){
    await this.prepare()
    const v=this.video!
    this.pause()
    if(v.error||v.readyState<1)throw Error('Cannot decode '+this.path)
    const target=this.exposure(t)
    if(Math.abs(v.currentTime-target)<.0001&&!v.seeking&&v.readyState>=2)return
    await new Promise<void>((resolve,reject)=>{
      const timer=window.setTimeout(fail,5000)
      let sought=false,shown=false,over=false
      function clear(){
        clearTimeout(timer)
        v.removeEventListener('seeked',done)
        v.removeEventListener('error',fail)
      }
      function finish(){over=true;resolve()}
      // A busy browser can report the seek before its picture can be drawn,
      // up to 0.43 s before in our tests. One that never reports the picture
      // holds a capture up for a second and no longer.
      function done(){
        clear();sought=true
        if(shown||!v.requestVideoFrameCallback)finish()
        else window.setTimeout(finish,1000)
      }
      function fail(){clear();over=true;reject(Error('Cannot seek '+v.currentSrc.slice(0,60)))}
      v.addEventListener('seeked',done)
      v.addEventListener('error',fail)
      const look:VideoFrameRequestCallback=(_,{mediaTime})=>{
        if(over)return
        // A frame is reported by its start. The target is its middle.
        shown=Math.abs(mediaTime+.5/this.fps-target)<.5/this.fps
        if(!shown)v.requestVideoFrameCallback(look)
        else if(sought)finish()
      }
      v.requestVideoFrameCallback?.(look)
      v.currentTime=target
    })
  }

  visible(t:number){return t>=-.6&&t<=this.duration+.6}
}
