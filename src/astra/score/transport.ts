import {duration} from '../cues.ts'
import {movement,program} from './program.ts'

export type Listen='all'|'music'|'city'
export const rate=48000
export function location(t:number,loop=-1){
  if(loop===-1)return Math.min(duration,Math.max(0,t))
  const {start,stop}=program[loop]
  return start+Math.max(0,Math.round((t-start)*rate))%Math.round((stop-start)*rate)/rate
}

// Every edge of a repeating passage meets at zero. Only the audition
// buffers are windowed. The two print masters stay untouched.
function phrase(c:AudioContext,track:AudioBuffer,part:number){
  if(part===-1)return track
  const {start,stop}=program[part]
  const sr=track.sampleRate
  const size=Math.round(sr*(stop-start))
  const segment=c.createBuffer(2,size,sr)
  const lift=Math.round(sr*.012)
  for(let side=0;side<2;side++){
    const dest=segment.getChannelData(side)
    track.copyFromChannel(dest,side,Math.round(start*sr))
    for(let i=0;i<lift;i++){
      const gain=.5-.5*Math.cos(Math.PI*i/lift)
      dest[i]*=gain
      dest[size-1-i]*=gain
    }
  }
  return segment
}

export class Transport{
  private readonly board:GainNode[]
  private bank=-1
  private tape:AudioBuffer[]
  private at=0
  private start=0
  private stop?:()=>void
  private request=0
  private wanted=false
  private repeat=-1
  get playing(){return this.wanted}
  get repeated(){return this.repeat}

  private readonly context:AudioContext
  private readonly full:AudioBuffer[]
  constructor(context:AudioContext,full:AudioBuffer[]){
    this.context=context
    this.full=full
    this.board=full.map(()=>{
      const fader=context.createGain()
      fader.connect(context.destination)
      return fader
    })
    this.tape=full
  }

  listen(v:Listen){
    const now=this.context.currentTime
    for(const [i,fader] of this.board.entries()){
      const on=v==='all'||v===(i?'city':'music')
      if(this.stop)fader.gain.setTargetAtTime(on?1:0,now,.012)
      else{
        fader.gain.cancelScheduledValues(now)
        fader.gain.setValueAtTime(on?1:0,now)
      }
    }
  }

  time(){
    if(!this.stop)return this.at
    // The hardware can be several frames behind the audio render thread.
    const clock=this.context.getOutputTimestamp?.().contextTime
    const now=clock&&clock>0?clock:this.context.currentTime
    return location(this.at+Math.max(0,now-this.start),this.repeat)
  }

  private begin(){
    const c=this.context
    this.stop?.()
    if(this.repeat!==this.bank){
      this.bank=this.repeat
      this.tape=this.full.map(track=>phrase(c,track,this.bank))
    }
    const offset=this.at-(program[this.repeat]?.start??0)
    const active=this.tape.map((buffer,i)=>{
      const source=c.createBufferSource()
      const fade=c.createGain()
      source.buffer=buffer
      source.loop=this.repeat!==-1
      source.connect(fade).connect(this.board[i])
      return {source,fade}
    })
    const start=this.start=c.currentTime+.015
    for(const {source,fade} of active){
      fade.gain.setValueAtTime(0,start).linearRampToValueAtTime(1,start+.008)
      source.start(start,offset)
    }
    this.stop=()=>{
      const t=c.currentTime
      for(const {source,fade} of active){
        const gain=fade.gain
        gain.cancelScheduledValues(t)
        gain.setValueAtTime(Math.min(1,Math.max(0,(t-start)/.008)),t)
        gain.linearRampToValueAtTime(0,t+.01)
        source.stop(t+.012)
      }
    }
  }

  async play(){
    if(this.wanted)return
    const id=++this.request
    this.wanted=true
    if(this.at>=duration)this.at=program[this.repeat]?.start??0
    try{await this.context.resume()}catch(err){
      if(id===this.request)this.wanted=false
      throw err
    }
    if(id===this.request)this.begin()
  }
  pause(){
    ++this.request
    this.at=this.time()
    this.stop?.();this.stop=undefined
    this.wanted=false
  }
  seek(time:number){
    this.at=location(time)
    if(this.repeat!==-1){
      this.repeat=movement(this.at)
      if(this.at===duration)this.at=program[this.repeat].start
    }
    if(this.stop)this.begin()
  }
  toggleRepeat(){
    this.at=this.time()
    this.repeat=this.repeat===-1?movement(this.at):-1
    if(this.repeat!==-1&&this.at===duration)this.at=program[this.repeat].start
    if(this.stop)this.begin()
  }
}
