import sheet from '../../art/opus/room.json' with {type:'json'}
import sonnet from '../../art/opus/sonnet.json' with {type:'json'}

// What the desk around the town plays. tools/opus/room.py took the film's mix
// apart, word by word. Here the kept words are put back together. A whole
// performance is handed to the audio clock at once, so no timer can be late,
// and the picture follows beat().
export type Cue='lift'|'flat'|'back'|'pencil'|'lens'|'pop'|'away'
// Samples at 48 kHz: where on its reel and how long. In the poem, when comes first.
type Clip=number[]
const {slate,bed,pour,words,taps,cues}=sheet as unknown as {slate:number,bed:Clip[],pour:Clip,
  words:Record<string,Clip[]>,taps:Record<string,Clip[]>,cues:Record<string,Clip[]>}
const rate=48000,beat=60/sonnet.bpm,beats=sonnet.syllables
type Reel={tape:AudioBuffer,start:number}
type Voice={name:string,source:AudioBufferSourceNode,level:GainNode}
type Run={zero:number,from:number,out:GainNode,layers:Map<string,GainNode>,sources:AudioBufferSourceNode[]}
// Rain that nobody stops, in beats: it steps back under the music, and hangs in
// the air at 64, before the snow.
const steady=[[30,0],[30.02,1],[32,1],[34,.42],[64,.36],[64.25,0]]

export class RoomSound{
  private readonly url:(file:string)=>string
  private readonly c:AudioContext
  private readonly out:GainNode
  private readonly gone=new AbortController()
  private reels:{taps?:Reel,bed?:Reel,words?:Reel}={}
  private kept=new Set<string>(Object.keys(taps))
  private voices:Voice[]=[]
  private run?:Run
  private rain?:Voice
  private quiet=false
  private at=0
  private turn=0
  constructor(url:(file:string)=>string,context=new AudioContext()){
    this.url=url
    this.c=context
    this.out=context.createGain()
    this.out.connect(context.destination)
    document.addEventListener('visibilitychange',()=>this.weather(),{signal:this.gone.signal})
  }

  async load(){
    const {signal}=this.gone
    const get=async(name:string)=>{
      const r=await fetch(this.url('opus/room/'+name+'.m4a'),{signal})
      if(!r.ok)throw Error('No '+name+'.m4a: '+r.status)
      return r.arrayBuffer()
    }
    const open=async(data:ArrayBuffer):Promise<Reel>=>{
      const tape=await this.c.decodeAudioData(data)
      return {tape,start:clap(tape)}
    }
    try{
      // The small sounds are wanted first, and can play before the rest is here.
      const first=await get('taps')
      const [,bed,words]=await Promise.all([open(first).then(r=>{this.reels.taps=r}),get('bed').then(open),get('words').then(open)])
      if(signal.aborted){this.reels={};return}
      this.reels.bed=bed;this.reels.words=words
      this.weather()
    }catch(e){if(!signal.aborted)throw e}
  }
  async resume(){if(this.c.state!=='running'&&!this.gone.signal.aborted)await this.c.resume()}
  get muted(){return this.quiet}
  set muted(v:boolean){
    this.quiet=v
    // Without a running clock a fade would wait, and be heard later.
    if(this.c.state==='running')this.out.gain.setTargetAtTime(+!v,this.c.currentTime,.012)
    else this.out.gain.value=+!v
  }

  // ---- the poem
  play(kept:ReadonlySet<string>,from:number){
    const {c,reels}=this
    if(this.run)this.end(this.run,.03)
    this.run=undefined
    this.kept=new Set(kept)
    this.at=from
    if(!reels.bed||!reels.words||this.gone.signal.aborted)return
    // Room for every part to be ready, and a start on a whole sample, so that
    // each one is read exactly as it was printed.
    const start=this.tick(c.currentTime+.08),zero=start-from*beat,out=c.createGain()
    out.gain.setValueAtTime(0,start)
    out.gain.linearRampToValueAtTime(1,start+(from>0?.012:.05))
    out.connect(this.out)
    const run:Run=this.run={zero,from,out,layers:new Map(),sources:[]}
    const layer=(name:string)=>{
      const level=c.createGain()
      level.gain.value=this.level(name)
      level.connect(out)
      run.layers.set(name,level)
      return level
    }
    const lay=(reel:Reel,name:string,clips:Clip[])=>{
      const level=layer(name)
      for(const [when,where,long] of clips){
        const late=Math.max(0,from*beat-when/rate),left=long/rate-late
        if(left<.005)continue
        const s=this.source(reel,level)
        s.start(this.tick(zero+when/rate+late),reel.start+where/rate+late,left)
        run.sources.push(s)
      }
    }
    lay(reels.bed,'bed',bed)
    for(const name in words)lay(reels.words,name,words[name])
    const [first]=steady[0],[last]=steady[steady.length-1]
    if(from<last){
      const level=c.createGain(),b=Math.max(from,first)
      level.connect(layer('pour'))
      ride(level.gain,steady,b,zero)
      const s=this.loop(level)
      s.start(this.tick(zero+b*beat),s.loopStart+(b-first)*beat%(s.loopEnd-s.loopStart))
      s.stop(zero+last*beat+.02)
      run.sources.push(s)
    }
    this.weather()
  }
  stop(){
    if(!this.run)return
    // The last chord may finish. Anywhere else, let go at once.
    const long=this.beat()>beats-1?1.6:.06
    this.end(this.run,long)
    this.run=undefined
    this.weather()
  }
  // The beat that is in the air now. It carries on past the last one.
  beat(){
    if(this.run)this.at=Math.max(this.at,(this.heard()-this.run.zero)/beat)
    return this.at
  }
  // What the speaker is playing, which is behind what has been handed to it.
  private heard(){
    const {c}=this,now=c.currentTime,s=c.getOutputTimestamp?.()
    const t=s?.contextTime?s.contextTime+(performance.now()-(s.performanceTime??0))/1000:NaN
    // Trust the timestamp only where it can be true.
    return t>now-.6?Math.min(t,now):now-(c.outputLatency||c.baseLatency||0)
  }
  private end({out,sources}:Run,long:number){
    const now=this.c.currentTime,{gain}=out
    const v=gain.value
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(v,now)
    gain.linearRampToValueAtTime(0,now+long)
    let left=sources.length
    for(const s of sources){
      s.onended=()=>{s.disconnect();if(!--left)out.disconnect()}
      s.stop(now+long+.005)
    }
  }
  // "Stop" is a cut. With it gone the music rings on and the rain doesn't
  // stop. With it, the drops that were left hanging come down.
  private level(name:string){
    const has=(w:string)=>this.kept.has(w)
    return +(name==='bed'||(name==='ring'?!has('stop'):name==='pour'?has('rain')&&!has('stop'):
      name==='drip'?has('rain')&&has('stop'):has(name)))
  }

  // ---- hands on the town
  word(id:string,up:boolean){
    if(up)this.kept.add(id)
    else this.kept.delete(id)
    const {run,rain}=this
    this.mix()
    if(id==='rain')this.hush('drip')
    const clip=id==='rain'&&up&&!run&&!this.kept.has('stop')?cues.pour?.[0]:taps[id]?.[+!up]
    if(clip)this.say('word '+id,clip,run?.35:1)
    // It hangs in the air for 1.8 beats, and then it falls.
    if(id==='stop'&&rain&&!this.rain&&this.kept.has('rain'))this.say('drip',cues.drip[0],1,1.95*beat)
  }
  // Which words the town is showing, when they changed without a tap.
  keep(kept:ReadonlySet<string>){
    this.kept=new Set(kept)
    this.mix()
  }
  // In the middle of a performance a word's part comes in or drops out as well.
  private mix(){
    if(this.run)for(const [name,l] of this.run.layers)l.gain.setTargetAtTime(this.level(name),this.c.currentTime,.02)
    this.weather()
  }
  cue(name:Cue,after=0){
    const all=cues[name]
    if(!all?.length)return
    if(name==='lift'||name==='back')for(const n of ['lift','flat','back'])this.hush(n)
    const i=name==='pencil'||name==='pop'?this.turn++:0
    // No two in a row are the same stroke, or quite the same size of card.
    this.say(name==='pencil'?name+i%3:name,all[i%all.length],1,after,name==='pop'?[1,1.12,.9,1.05,.95][i%5]:1)
  }
  private say(name:string,[where,long]:Clip,volume=1,after=0,speed=1){
    const {c,reels:{taps:reel}}=this
    if(!reel||this.gone.signal.aborted)return
    this.hush(name)
    // Six at once is a handful. The oldest makes room.
    if(this.voices.length>5)this.hush(this.voices[0].name)
    const level=c.createGain(),source=this.source(reel,level),voice={name,source,level}
    level.gain.value=volume
    level.connect(this.out)
    source.playbackRate.value=speed
    source.onended=()=>{
      source.disconnect();level.disconnect()
      this.voices=this.voices.filter(v=>v!==voice)
    }
    this.voices.push(voice)
    source.start(c.currentTime+after,reel.start+where/rate,long/rate)
  }
  private hush(name:string){
    for(const v of this.voices)if(v.name===name)this.fade(v,.03)
    this.voices=this.voices.filter(v=>v.name!==name)
  }
  private fade({source,level}:Voice,long:number){
    const now=this.c.currentTime
    level.gain.cancelScheduledValues(now)
    level.gain.setTargetAtTime(0,now,long/4)
    source.stop(now+long*1.5)
  }
  // While nothing plays, rain that nobody has stopped keeps falling, quietly.
  // Not behind another tab.
  private weather(){
    const {c}=this,on=!!this.reels.words&&!this.run&&!document.hidden&&!!this.level('pour')&&!this.gone.signal.aborted
    if(on&&!this.rain){
      const level=c.createGain(),source=this.loop(level)
      level.gain.setValueAtTime(0,c.currentTime)
      level.gain.setTargetAtTime(.4,c.currentTime,.25)
      level.connect(this.out)
      source.onended=()=>{source.disconnect();level.disconnect()}
      source.start(0,source.loopStart)
      this.rain={name:'rain',source,level}
    }else if(!on&&this.rain){
      this.fade(this.rain,this.kept.has('stop')?.015:.4)
      this.rain=undefined
    }
  }

  private tick(t:number){return Math.round(t*this.c.sampleRate)/this.c.sampleRate}
  private source(reel:Reel,to:AudioNode){
    const s=this.c.createBufferSource()
    s.buffer=reel.tape
    s.connect(to)
    return s
  }
  private loop(to:AudioNode){
    const reel=this.reels.words!,s=this.source(reel,to)
    s.loop=true
    s.loopStart=reel.start+pour[0]/rate
    s.loopEnd=s.loopStart+pour[1]/rate
    return s
  }
  dispose(){
    if(this.gone.signal.aborted)return
    this.gone.abort()
    this.run=this.rain=undefined
    this.voices=[]
    this.reels={}
    this.out.disconnect()
    if(this.c.state!=='closed')void this.c.close().catch(()=>{})
  }
}

// Every reel starts with a click. Browsers don't agree on how much of an AAC
// file's silent start to keep, and the click says where the reel begins.
function clap(tape:AudioBuffer){
  const a=tape.getChannelData(0),n=Math.round(.15*tape.sampleRate)
  let k=0
  for(let i=0;i<n;i++)if(Math.abs(a[i])>Math.abs(a[k]))k=i
  return k/tape.sampleRate-slate/rate
}
// Join a fader's moves at beat b.
function ride(gain:AudioParam,moves:number[][],b:number,zero:number){
  const i=Math.max(1,moves.findIndex(([q])=>q>b)),[p,v]=moves[i-1],[q,w]=moves[i]
  gain.setValueAtTime(v+(w-v)*(b-p)/(q-p),zero+b*beat)
  for(const [q,w] of moves.slice(i))gain.linearRampToValueAtTime(w,zero+q*beat)
}
