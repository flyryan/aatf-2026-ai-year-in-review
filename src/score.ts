import type {Frame} from './stage/frame.ts'
import {smooth} from './stage/math.ts'
import {film, type Event} from './score-cues.ts'
import {loops, render, room, sampleRate, type Sound} from './score-sounds.ts'

const level=.114
const ahead=.21

// One context, one reusable sample per instrument, and no timers keeping the
// page alive. The context is not even constructed before a user gesture.
class Bank {
  ctx:AudioContext
  samples = new Map<Sound,AudioBuffer>()
  impulse?:AudioBuffer
  constructor(ctx:AudioContext){this.ctx=ctx}
  sample(s:Sound) {
    let buffer=this.samples.get(s)
    if(!buffer){
      const pcm=render(s)
      buffer=this.ctx.createBuffer(1,pcm.length,sampleRate)
      buffer.getChannelData(0).set(pcm)
      this.samples.set(s,buffer)
    }
    return buffer
  }
  hall(){
    if(!this.impulse){
      const rate=this.ctx.sampleRate
      this.impulse=this.ctx.createBuffer(2,Math.floor(1.26*rate),rate)
      for(let i=0;i<2;i++)room(this.impulse.getChannelData(i),i,rate)
    }
    return this.impulse
  }
}

// Re-enter a sustained note at its actual position when seeking or changing
// speed. Only event spacing and envelopes follow the playhead. Concert pitch
// and physical resonances stay the same at all four playback speeds.
class Part {
  private notes:Event[]
  private bank:Bank
  private mix:AudioNode
  private bus!:GainNode
  private rain!:GainNode
  private sources=new Set<AudioBufferSourceNode>()
  private zero=NaN
  private speed=0
  private cursor=0
  private position=-Infinity
  private weather=0
  private volume=1
  constructor(bank:Bank,notes:Event[],mix:AudioNode){
    this.notes=notes
    this.bank=bank
    this.mix=mix
  }
  private open(rain:number,volume:number){
    const c=this.bank.ctx
    this.bus=c.createGain()
    this.bus.gain.value=this.volume=volume
    this.bus.connect(this.mix)
    this.rain=c.createGain()
    this.rain.gain.value=this.weather=rain
    this.rain.connect(this.bus)
  }
  private play(e:Event,now:number) {
    const c=this.bank.ctx
    const pitch=2**(e.pitch/12)
    const looping=loops.has(e.sound)
    const onset=this.zero+e.at/this.speed
    const duration=e.length/this.speed
    let age=Math.max(0,now-onset)
    if(age>=duration)return
    // Preserve the attack of a short impact if the first frame arrived late.
    if(!looping && age<.044)age=0
    const buffer=this.bank.sample(e.sound)
    if(!looping && age*pitch>=buffer.duration)return
    const at=Math.max(now,onset), end=at+duration-age
    const s=c.createBufferSource(), g=c.createGain()
    s.buffer=buffer
    s.loop=looping
    s.playbackRate.value=pitch
    const a=Math.min(e.attack/this.speed,duration*.67)
    const r=Math.min(e.release/this.speed,duration-a)
    const hold=duration-r
    const amp=g.gain
    amp.setValueAtTime(0,at)
    if(age<a)amp.linearRampToValueAtTime(e.gain,at+a-age)
    else {
      const fade=Math.min(.013,(duration-age)*.5)
      amp.linearRampToValueAtTime(e.gain*Math.min(1,(duration-age-fade)/r),at+fade)
    }
    if(age+.013<hold)amp.setValueAtTime(e.gain,at+hold-age)
    amp.linearRampToValueAtTime(0,end)
    const target=e.sound==='rain'?this.rain:this.bus
    s.connect(g)
    if(e.pan && c.createStereoPanner) {
      const p=c.createStereoPanner()
      p.pan.value=e.pan
      g.connect(p).connect(target)
    }else g.connect(target)
    s.onended=()=>this.sources.delete(s)
    this.sources.add(s)
    s.start(at,age*pitch%buffer.duration)
    s.stop(end)
  }
  sync(t:number,speed:number,rain=0,volume=1){
    const now=this.bank.ctx.currentTime
    const origin=now-t/speed
    // A paused playhead must not trigger the same impact twice.
    if(t===this.position && speed===this.speed && rain===this.weather && volume===this.volume)return
    // Hold a stable audio clock across small RAF variations. Reconstruct only
    // on a discontinuity, and pull very slow clock drift back into alignment.
    if(speed!==this.speed||t<this.position-.01||Math.abs(origin-this.zero)>.095) {
      if(this.sources.size)this.clear()
      this.open(rain,volume)
      this.zero=origin
      this.speed=speed
      this.cursor=0
      while(this.cursor<this.notes.length && this.notes[this.cursor].at+this.notes[this.cursor].length<t)
        this.cursor++
    }else this.zero+=(origin-this.zero)*.07
    this.position=t
    if(rain!==this.weather) {
      this.rain.gain.setTargetAtTime(rain,now,.048)
      this.weather=rain
    }
    if(volume!==this.volume){
      this.bus.gain.setTargetAtTime(volume,now,.066)
      this.volume=volume
    }
    const until=t+ahead*speed
    while(this.cursor<this.notes.length&&this.notes[this.cursor].at<=until) {
      this.play(this.notes[this.cursor++],now)
    }
  }
  clear(){
    if(!this.speed)return
    const now=this.bank.ctx.currentTime
    // The output bus fades on stop. For a single part's transport reset,
    // fade its old bus separately to avoid muting the incoming notes.
    this.bus.gain.setTargetAtTime(0,now,.004)
    for(const s of this.sources)s.stop(now+.03)
    this.sources.clear()
    this.speed=0
  }
}

// Each playback has its own short room tail so stopping mutes the space too.
class Session {
  film:Part
  private output:GainNode
  constructor(bank:Bank){
    const c=bank.ctx
    const mix=c.createBiquadFilter()
    mix.type='highpass'; mix.frequency.value=30; mix.Q.value=-2
    const dry=this.output=c.createGain()
    dry.gain.value=level
    mix.connect(dry).connect(c.destination)
    if(c.createConvolver){
      const hall=c.createConvolver(),send=c.createGain()
      const cut=c.createBiquadFilter()
      cut.type='highpass'; cut.frequency.value=155; cut.Q.value=-3
      hall.normalize=false
      hall.buffer=bank.hall()
      send.gain.value=.017*Math.sqrt(48000/c.sampleRate)
      mix.connect(cut).connect(hall).connect(send).connect(dry)
    }
    this.film=new Part(bank,film,mix)
  }
  stop(){
    this.output.gain.setTargetAtTime(0,this.output.context.currentTime,.004)
    this.film.clear()
  }
}

export class Score {
  private bank?:Bank
  private session?:Session
  private lastClick=-Infinity
  private silent=false
  unlock(){
    try {
      const Audio=window.AudioContext??(window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
      if(!Audio)return
      if(!this.bank||this.bank.ctx.state==='closed'){
        this.session=undefined
        this.lastClick=-Infinity
        this.bank=new Bank(new Audio())
      }
      this.silent=false
      const c=this.bank.ctx
      if(c.state!=='running')void c.resume().catch(()=>{})
    } catch { /* Audio can be disabled by the host. The story stays playable. */ }
  }
  sync(f:Frame,rate:number){
    if(!this.bank||this.silent||rate<=0)return
    // Allow the initial attack to queue during a pending resume, but don't
    // accumulate more audio if the system keeps the context interrupted.
    if(this.session&&this.bank.ctx.state!=='running')return
    try{
      const session=this.session??=new Session(this.bank)
      const rain=f.chapter.key==='october'?(f.input.rain??smooth(6,10,f.local)):0
      session.film.sync(f.time,rate,rain)
    } catch {
      // A host without Web Audio support gets the silent experience without
      // retrying on every frame. An explicit unlock may retry after recovery.
      this.silent=true
      this.stop()
    }
  }
  stop(){
    this.session?.stop()
    this.session=undefined
  }
  click(){
    if(!this.bank)return
    const c=this.bank.ctx
    if(c.state==='closed'||c.currentTime-this.lastClick<.045)return
    try{
      const s=c.createBufferSource(),g=c.createGain()
      s.buffer=this.bank.sample('clack')
      s.playbackRate.value=1.22
      g.gain.value=level*.51
      s.connect(g).connect(c.destination)
      this.lastClick=c.currentTime
      s.start()
    } catch { /* Silent fallback, as for playback. */ }
  }
}
