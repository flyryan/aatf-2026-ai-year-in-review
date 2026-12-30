import {resource,soundtrack,streaming,need,openAt,prefetch,insist,makeDo,retype} from './stream.ts'
import {afresh,heed,onceMore,shown} from './kept.ts'
import {safari} from './paint.ts'
import type {Footage} from './footage.ts'
import {screenKeeper} from './awake.ts'
import {wholePage} from './whole-page.ts'
import {sideOf,taps} from './taps.ts'
import {fewer} from './shape.ts'
import {leadsTo} from './link.ts'

interface Film {
  resize(w:number,h:number):void
  prepare():void
  prepareNext?(time:number):void
  // The picture belongs to somebody else now: the opening, which has its own.
  leave?():void
  frameAt(time:number,reduced:boolean):void
  excerpt?:{at:number,clip:Footage}
}
// What the other controls (controls.ts) may do to the film, and what they hear from it.
export interface Remote {
  length:number
  time():number
  seek(t:number):void
  playing():boolean
  speed(rate:number):void
  // The controls come back, and they stay for as long as something hangs on them.
  show():void
  stay(on:boolean):void
  message(text:string):void
  pause():void
  play():void
  // The paused moment once more, in the size of the window or in another. Says whether it was drawn.
  // Whoever asks for another size asks again without one, and so does the film before it moves.
  again(w?:number,h?:number):boolean
}
export interface Controls {
  second(time:number):void
  stopped?():void
  moved(from:number,to:number):void
}
interface Options {
  controls?(film:Remote):Controls
  load(el:HTMLCanvasElement):Promise<Film>
  length:number
  cues:[number,string][]
  playLabel:string
  startAt?:number
  score:string
  excerpt?:{at:number,clip:Footage}
  // `describe` adds lines to the cues that nobody had when the film began.
  ready?(jump:(offset:number)=>void,describe:(cues:readonly (readonly [number,string])[])=>void):void
  // What to call the place that is loading, where no month does.
  part?(time:number):string|undefined
  notes?(panel:HTMLDialogElement,time:number):void
}

export function player(options:Options){
  const {length,cues}=options
  // It may come with the film, later than the page.
  const insert=()=>options.excerpt??film?.excerpt
  const grab=(id:string)=>document.getElementById(id)!
  const button=(id:string)=>grab(id) as HTMLButtonElement
  const el=grab('screen') as HTMLCanvasElement
  const notes=grab('notes') as HTMLDialogElement
  const rail=grab('position') as HTMLInputElement
  const glyph={
    play:'M6 4L20 12L6 20Z', pause:'M8 5V19 M16 5V19',
    sound:'M3 9H7L12 5V19L7 15H3Z M15.5 8.5Q19 12 15.5 15.5 M18 5Q25 12 18 19',
    mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M16 15L22 9',
    // A ball that hops: what moves.
    reduce:'M2 20C3 11 8.5 11 10 20C10.8 14.5 12.6 12.4 14.6 11.6 M21.5 8A3.5 3.5 0 1 1 14.5 8A3.5 3.5 0 1 1 21.5 8',
    expand:'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15',
    shrink:'M9 4V9H4 M20 9H15V4 M15 20V15H20 M4 15H9V20',
    close:'M5 5L19 19 M5 19L19 5',
    again:'M3 10L3 4M3 10L9 10 M3 10A9 9 0 1 1 4 17',
  }
  function icon(id:string,name:keyof typeof glyph,label:string,key=''){
    const b=button(id)
    b.setAttribute('aria-label',label)
    b.title=label+(key?' ('+key+')':'')
    b.innerHTML=sketch(name)
  }
  const sketch=(name:keyof typeof glyph)=>'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.85)+'" stroke-linejoin="round" stroke-linecap="round" d="'+glyph[name]+'"/></svg>'
  const motionPreference=matchMedia('(prefers-reduced-motion:reduce)')
  let reduced=motionPreference.matches
  let muted=false,playing=false,poster=true,time=0,epoch=0,frame=0,last=-1,hiddenAt=0
  let cue=-1,toast=0,resumeAfter=false,arming=false
  let film:Film|undefined
  let starting=true,buffering=false,request=0,notice=0,waitingAudio=0
  let dragging=false,scrub=0,preview:number|undefined
  let controls:Controls|undefined,staying=false
  const lookAhead=48
  const still=document.getElementById('still')
  const game=document.querySelector<HTMLButtonElement>('#challenge')
  let coverReady=true
  const progress=document.createElement('progress')
  progress.className='loading-progress'
  progress.setAttribute('aria-label','Loading film')
  const invitation=document.querySelector<HTMLElement>('.invitation')!
  function meter(done:number,total:number){
    progress.max=total;progress.value=done
  }
  function clearLoad(){
    window.clearTimeout(notice)
    if(progress.parentElement===grab('status'))grab('status').textContent=''
    progress.remove()
    el.removeAttribute('aria-busy')
    if(game)game.disabled=false
    buffering=false
  }
  function message(s:string,ms=2200){
    clearTimeout(toast)
    grab('status').textContent=s
    toast=window.setTimeout(()=>{grab('status').textContent=''},ms)
  }
  const swipeUp='Swipe up to fill the screen'
  // A picture that stands still says why. Of what else is written there, only
  // the hint about the swipe makes room.
  function buffers(){
    const status=grab('status')
    if(status.textContent&&status.textContent!==swipeUp)return
    clearTimeout(toast)
    status.textContent='Buffering audio'
  }

  // The hosted page names the sound itself, so that its first bytes are on their way
  // while the script still runs.
  const named=soundtrack?document.querySelector<HTMLAudioElement>('#soundtrack'):null,audio=named??new Audio()
  if(!named){
    audio.preload=soundtrack?'metadata':'auto'
    audio.src=soundtrack||resource(options.score)
  }
  // A play() that comes while the sound is still on its way back from its very end can be lost
  // in WebKit: it says that it plays, and stays at 0. There the sound goes back as soon as the
  // film has ended, while it stands. Chrome would fetch three megabytes for that, for nobody.
  const back=()=>safari&&time===length
  audio.addEventListener('loadedmetadata',()=>{
    if(time>0&&!back())audio.currentTime=time
  })
  function clearAudio(){
    clearTimeout(waitingAudio)
    if(grab('status').textContent==='Buffering audio')grab('status').textContent=''
  }
  if(streaming){
    // The native media clock can also wait for a new byte range after
    // seeking. Only indicate a wait the viewer can actually notice.
    audio.addEventListener('waiting',()=>{
      clearAudio()
      waitingAudio=window.setTimeout(()=>{
        if(!buffering&&!silent&&playing&&!audio.paused&&audio.readyState<3)buffers()
      },500)
    })
    for(const event of ['playing','pause','ended'])audio.addEventListener(event,clearAudio)
  }
  // A call, unplugged headphones or a headset button can stop the sound, and
  // start it again. The picture goes with it. Loading a scene is no such stop.
  for(const event of ['pause','play'])audio.addEventListener(event,()=>{
    if(poster||buffering||audio.ended||audio.error||audio.paused!==playing)return
    if(playing||!document.querySelector('dialog[open]'))toggle()
    if(!playing)audio.pause()
  })
  // How fast the sound runs, and with it the picture.
  const rate=()=>audio.playbackRate||1
  const keepAwake=screenKeeper()
  let fillPage:(()=>void)|undefined
  wholePage(el,{resize,able(fill){
    fillPage=fill
    button('expand').hidden=false
  },changed(whole,swipe){
    fullscreenIcon(whole)
    if(swipe)message(swipeUp,6000)
    else if(grab('status').textContent===swipeUp)grab('status').textContent=''
  }})
  // The picture follows the sound and never runs ahead of it. A sound can
  // break off with an error, stop without a word, or say that it plays and
  // never move again, as WebKit's does after a lost connection. Then the
  // picture holds and the sound is fetched afresh. If the server answers and
  // it still won't play, the film goes on in silence, says so and keeps
  // asking. A sound that comes back joins in at the picture's place.
  const waits=streaming?[1000,2000,0]:[0],unknown=soundtrack?0:Infinity
  let speed=unknown,gone=false,line:AbortController|undefined
  let silent=false,hushed=false,tries=0,broke=0,since=0,retry=0,asked=0,alive=0,was=0,ticked=0
  for(const event of ['progress','loadedmetadata','seeked','playing'])audio.addEventListener(event,()=>{alive=performance.now();gone=false})
  // Data that still trickles in counts as life.
  const stuck=(now:number)=>now-alive>5000*2**(tries%waits.length)
  const lost=(now:number)=>audio.paused||!!audio.error||stuck(now)
  function refused(e:DOMException){
    // Anything else shows as an error on the sound, and the clock sees to it.
    if(e.name!=='NotAllowedError'||!playing||silent)return
    if(linked&&!sung){hush();return}
    pause()
    message('Press Play to continue with sound.')
  }
  // A film that a link has started (early.js) may have to be silent until somebody does something
  // on this page. It goes on without its sound then, and says so. The first press brings the sound
  // in at the picture's place. One that would have paused the film or muted it does nothing else.
  let linked=false,hushing=false
  const quiet=document.createElement('div')
  quiet.id='quiet';quiet.setAttribute('role','status')
  function hush(){
    hushing=silent=true
    quiet.innerHTML='<span class="sr">The film plays without sound.</span><button>'+sketch('mute')+'Turn on sound</button>'
    for(const event of ['click','keydown'])window.addEventListener(event,wake,{capture:true})
    syncIcons()
  }
  function unhush(){
    if(!hushing)return
    hushing=silent=false
    // Whoever pressed the button goes on from the film.
    const theater=el.parentElement!
    if(quiet.contains(document.activeElement)){theater.tabIndex=-1;theater.focus({preventScroll:true})}
    quiet.replaceChildren()
    for(const event of ['click','keydown'])window.removeEventListener(event,wake,{capture:true})
    syncIcons()
  }
  function wake(e:Event){
    const at=e.target as Element
    let own=at===el||!!at.closest?.('#play,#sound,#quiet')
    if(e.type==='keydown'){
      const {key,altKey,metaKey,ctrlKey}=e as KeyboardEvent
      // These belong to the browser, or lead to a button, which then hears a click of its own.
      if(altKey||metaKey||ctrlKey||['Tab','Escape','Shift','Alt','Meta','Control','CapsLock'].includes(key)||at.closest?.('button,a')&&[' ','Enter'].includes(key))return
      own=[' ','k','m'].includes(key.toLowerCase())
    }
    // A film that has stopped meanwhile hears the press too, and starts again with its sound.
    if(playing&&own){e.preventDefault();e.stopImmediatePropagation()}
    unhush()
    if(muted)mute()
    if(playing&&audio.readyState>0)audio.currentTime=time
    sing()
    // Where the picture stands still, the sound only had to be woken within the press.
    if(buffering||!playing)audio.pause()
  }
  function sing(afresh=false){
    alive=performance.now();gone=false
    // A broken sound refuses to play until it has been loaded again.
    if(afresh||audio.error)audio.load()
    audio.play().catch(refused)
  }
  // Is there a connection? Without one there is no point in giving up: the
  // pictures need it too. The first time this also finds out how many bytes
  // come in a millisecond, from no more than a second of them.
  async function reachable(){
    if(!soundtrack)return true
    line?.abort()
    const {signal}=line=new AbortController()
    try{
      if(speed){await fetch(soundtrack,{method:'HEAD',cache:'no-store',signal});return true}
      const reply=await fetch(soundtrack,{headers:{Range:'bytes=0-299999'},cache:'no-store',signal})
      const reader=reply.body!.getReader(),from=performance.now()
      let got=0,took=0
      while(took<1000){
        const {done,value}=await reader.read()
        took=performance.now()-from
        if(done){got=Infinity;break}
        got+=value.length
      }
      reader.cancel().catch(()=>{})
      speed=got/took
      return true
    }catch{return false}
  }
  // WebKit gives no sign while a slow line fills its buffer: 45 seconds at 200
  // kbit a second. A lost connection looks just the same. So a sound that only
  // stands still gets the time that two megabytes take, two minutes at most.
  // Fetched afresh too early, it would start from nothing again and again.
  const slow=(now:number)=>!audio.paused&&!audio.error&&!gone&&now-alive<Math.min(120000,2e6/speed)
  function recover(now:number){
    if(!since){since=now;broke=time}
    const halted=audio.paused&&!audio.error
    // A stop from outside has its own listener, which gets the first word.
    if(halted&&now-since<250)return
    if(now<retry)return
    if(!silent&&streaming)buffers()
    // Until the answer is here.
    retry=now+10000
    const id=++asked
    reachable().then(there=>{
      const now=performance.now()
      if(id!==asked||!playing||buffering||!lost(now))return
      if(!there){gone=true;retry=now+2000;return}
      if(slow(now)){retry=now+2000;return}
      if(!silent&&tries===waits.length){
        silent=true
        hushed=!muted;muted=true;audio.muted=true;syncIcons()
        message('Sound unavailable. Playback will continue silently.')
        return
      }
      if(!silent)retry=now+waits[tries++]
      sing(!halted)
    })
  }
  function heard(){
    if(silent){
      silent=false
      if(hushed){muted=false;audio.muted=false}
      hushed=false;syncIcons()
    }
    // It has to get past the place where it broke, or this could go on forever.
    if(since&&Math.abs(audio.currentTime-broke)>1){since=tries=retry=0;speed=unknown}
  }
  window.addEventListener('online',()=>{retry=0;gone=true})
  // A tap may turn out to be half of a jump. The sound fades then instead of breaking
  // off, and comes in softly at the new place. An iPhone keeps its volume to itself:
  // there it plays on for that third of a second.
  let level=1,fading=0,held=false
  function fade(to:number){
    cancelAnimationFrame(fading)
    if(level===to)return
    let before=performance.now()
    const step=(now:number)=>{
      if(!to||!audio.seeking)level=Math.max(0,Math.min(1,level+(to?1:-1)*(now-before)/150))
      before=now
      audio.volume=level
      if(level!==to)fading=requestAnimationFrame(step)
    }
    fading=requestAnimationFrame(step)
  }
  function mute(){
    muted=!muted;audio.muted=muted;hushed=false
    icon('sound',muted?'mute':'sound',muted?'Enable sound':'Mute','M')
  }
  function syncIcons(){
    const off=muted||hushing
    icon('sound',off?'mute':'sound',off?'Enable sound':'Mute','M')
    icon('play',playing?'pause':'play',playing?'Pause':'Play','Space')
    button('reduce').setAttribute('aria-pressed',String(reduced))
  }
  function showControls(){
    document.body.classList.remove('away')
    hiddenAt=performance.now()+1770
  }
  function state(){
    const ended=!poster&&time>=length
    const focused=document.activeElement
    document.body.dataset.state=poster?'poster':playing?'playing':ended?'end':'paused'
    grab('poster').hidden=!poster
    grab('bar').hidden=poster
    button('play').hidden=ended
    button('again').hidden=ended
    button('replay').hidden=!ended
    syncIcons()
    if(ended&&(focused===button('play')||focused===button('again')))button('replay').focus()
    if(!ended&&focused===button('replay'))button('play').focus()
    if(!playing)showControls()
    keepAwake(playing)
    if(ended)controls?.second(time)
    if(!playing&&!poster)controls?.stopped?.()
  }
  const label=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')
  function position(at:number){
    rail.value=String(at);rail.style.setProperty('--amount',at/length*100+'%')
    const sec=Math.floor(at)
    if(last!==sec){
      if(!controls)rail.setAttribute('aria-valuetext',sec+' seconds of '+length)
      grab('elapsed').textContent=label(sec)+' / '+label(length)
      last=sec
      controls?.second(at)
    }
  }
  // A picture that can't be drawn only costs its own frame. Close whatever
  // it left open, or its clip and camera would stay on every frame after it.
  const faults=new Set<string>()
  function attempt(draw:()=>void){
    try{draw()}catch(error){
      const c=el.getContext('2d')
      for(let i=0;c&&i<64;i++)c.restore()
      if(faults.has(String(error)))return
      faults.add(String(error))
      console.error('Skipped a frame at '+label(time),error)
    }
  }
  const draw=(t:number)=>{
    const c=el.getContext('2d')
    if(c)afresh(c)
    film!.frameAt(t,reduced)
  }
  // In the first picture that uses an image, Chrome can leave thin lines: the graphics card ends
  // there what it paints together, and the edge of that stays a little see-through. The next
  // picture has none. Where the film stands still there is no next one, so the same moment is
  // painted once more, as soon as the first picture has been on the screen.
  let second=0,drawn=false
  const captured=new URLSearchParams(location.search).has('capture')
  function settle(){
    cancelAnimationFrame(second)
    if(playing||captured||poster&&!reduced)return
    second=requestAnimationFrame(()=>{
      second=requestAnimationFrame(()=>{if(drawn&&!playing)render(true)})
    })
  }
  function render(last=false){
    if(!film||starting||preview!==undefined)return
    if(poster){
      // Each picture of the cover lets go of the ending. Not while somebody waits for it.
      if(!coverReady||buffering)return
      still?.classList.remove('waiting')
      attempt(()=>draw(reduced?-1:-1-performance.now()/1000))
      drawn=true
      if(!last)settle()
      return
    }
    position(time)
    if(buffering)return
    still?.classList.remove('waiting')
    attempt(()=>{
      const excerpt=insert()
      if(excerpt&&!last){
        if(reduced)excerpt.clip.pause()
        else excerpt.clip.sync(time-excerpt.at,playing,render,rate())
      }
      retype(()=>document.body.classList.contains('away'))
      draw(time)
    })
    drawn=true
    if(!last)settle()
    // A link can ask for a hair less than a cut. The picture rounds up too.
    let idx=cues.length-1
    while(idx>0&&cues[idx][0]>time+5e-4)idx--
    if(idx!==cue) {
      cue=idx
      el.setAttribute('aria-label',cues[idx][1])
      // Work and Jet have no non-breaking hyphen, and nobody sees this line.
      grab('caption').textContent=cues[idx][1].replaceAll('‑','-')
    }
  }
  function fitting(){
    const {clientWidth:w,clientHeight:h}=el
    const dpi=Math.min(2,devicePixelRatio,2160/Math.max(w,h),Math.sqrt(2550000/w/h))
    // The canvas is upright or wide just as the page is: the files that come ahead go by the page.
    return fewer(w,h,dpi)
  }
  function resize(){
    if(!film||buffering)return
    const [width,height]=fitting()
    if(starting||other||el.width!==width||el.height!==height)film.resize(width,height)
    other=''
    render()
  }
  // A picture of the paused moment was drawn in another size (`again`). The film goes on in its own.
  let other=''
  function settled(){if(other){other='';film!.resize(...fitting())}}
  function pause(){
    playing=held=false;audio.pause();clearAudio()
    if(back()&&audio.readyState>0&&audio.currentTime)audio.currentTime=0
    since=tries=retry=0;speed=unknown;asked++
    insert()?.clip.pause()
    cancelAnimationFrame(frame)
    settle()
    state()
  }
  function seek(t:number){
    onceMore();settled()
    const atEnd=time===length,was=time
    time=Math.max(0,Math.min(t,length))
    epoch=alive=performance.now();epoch-=time*1000/rate()
    retry=0
    if(!back()&&audio.readyState>0&&Math.abs(audio.currentTime-time)>.001)audio.currentTime=time
    if(time===length)pause()
    else if(atEnd)state()
    controls?.moved(was,time)
    const interrupted=buffering
    if(waitForArt())return
    render()
    if(interrupted&&playing)run()
    if(!playing)preroll()
  }
  // On a settled pause, give the next cut a head start. Never download
  // the intervening scenes on a long swipe or animate a paused frame.
  let primeTimer=0
  function preroll(){
    if(!streaming||poster||!time||time>=length)return
    clearTimeout(primeTimer)
    primeTimer=window.setTimeout(()=>{
      if(!playing&&!buffering&&!dragging&&!document.hidden)prefetch(time,lookAhead)
    },160)
  }
  function tick(now:number){
    if(!poster&&!playing)return
    // Ask for the next frame before drawing this one. A pause, a wait for
    // art and the end of the film all cancel it.
    frame=requestAnimationFrame(tick)
    if(poster){
      // The first scenes come while the cover stands, or Play would run into them.
      if(streaming&&coverReady)prefetch(0)
      if(!reduced&&!document.hidden&&now-last>1000/30){render();last=now}
    }else{
      // The music is the clock. Seeking to a wall clock on every late frame
      // can continually restart WebKit's decoder before it produces any audio.
      const step=audio.currentTime-was,ready=!audio.paused&&!audio.error&&!audio.seeking&&audio.readyState>=2
      // After a sleep or a frozen page the sound has not been silent, only unwatched.
      if(step||now-ticked>1000){was=audio.currentTime;alive=now}
      ticked=now
      if(!audio.ended&&!hushing&&lost(now))recover(now)
      if(audio.ended){
        time=length
      }else if(!silent||ready&&step>0&&step<1){
        if(ready){
          heard()
          // It can come back by itself, without telling anybody.
          if(step>0&&step<1&&since)clearAudio()
          // Loaded afresh, it may start behind the picture.
          if(time-audio.currentTime>1)audio.currentTime=time
          else time=Math.min(length,Math.max(time,audio.currentTime))
        }
        epoch=now-time*1000/rate()
      }else{
        // Continue from the last displayed frame if sound is unavailable.
        time=Math.min(length,Math.max(time,(now-epoch)/1000*rate()))
      }
      // Without graphics the film ends before its sound does, in the middle of the music. That goes
      // out softly then, where a page may set the volume, and is back when somebody plays on.
      if(audio.duration>length+1){
        const out=Math.min(1,(length-time)*2)*level
        if(out<level||audio.volume<level)audio.volume=out
      }
      if(streaming){
        if(waitForArt())return
        prefetch(time,lookAhead*Math.max(1,rate()))
      }
      render()
      attempt(()=>film?.prepareNext?.(time))
      if(time>=length){pause();return}
      if(now>hiddenAt&&!staying)document.body.classList.add('away')
    }
  }
  // On a cold seek, hold the last complete frame and the music at the
  // requested position. The latest jump owns the resume, even if an older
  // request finishes later. Pause, drag and backgrounding still win.
  function waitForArt(gesture=false,launch=false){
    if(!streaming)return false
    const id=++request
    const waited=buffering,task=(launch?openAt:need)(time,(done,total)=>{if(id===request)meter(done,total)},reduced)
    if(buffering)clearLoad()
    if(!task)return false
    buffering=true;drawn=false
    if(game)game.disabled=true
    grab('status').textContent=''
    cancelAnimationFrame(frame)
    cancelAnimationFrame(second)
    if(gesture&&audio.paused){
      // Authorize this same media element inside the tap on iOS. Pause
      // in the same event before it can advance or emit any audio.
      if(audio.error)audio.load()
      audio.play().catch(()=>{})
    }
    audio.pause()
    insert()?.clip.pause()
    el.setAttribute('aria-busy','true')
    render()
    // Whoever comes back while the film still waits has waited enough.
    if(waited)void insist()
    notice=window.setTimeout(()=>{
      clearTimeout(toast)
      const what=options.part?.(time)||[...document.querySelectorAll<HTMLButtonElement>('#chapters button')]
        .findLast(b=>Number(b.dataset.jump)<=time)?.textContent||'film'
      grab('status').textContent='Loading '+what
      grab('status').append(progress)
    },230)
    task.then(()=>{
      if(id!==request)return
      clearLoad()
      resize()
      if(playing)run()
      else preroll()
    },()=>{
      if(id!==request)return
      clearLoad()
      if(gesture&&makeDo()&&waitForArt(false,launch))return
      if(game)game.disabled=true
      pause()
      message('Couldn’t load this scene. Press Play to retry.')
    })
    return true
  }
  function run(){
    if(held)return
    sing();fade(1)
    epoch=performance.now()-time*1000/rate()
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(tick)
  }
  let replayAt=options.startAt??0
  function play(fromStart=false,offset=0){
    if(!film||starting||notes.open)return
    onceMore();settled()
    cancelAnimationFrame(frame)
    const launch=poster,was=time
    poster=held=false
    if(fromStart)replayAt=offset>0?(options.startAt??0):0
    if(time>=length||fromStart)time=offset
    if(audio.readyState>0&&(audio.ended||Math.abs(audio.currentTime-time)>.04))audio.currentTime=time
    playing=true
    state()
    if(!launch&&fromStart)controls?.moved(was,time)
    if((launch||fromStart)&&!staying)document.body.classList.add('away')
    else showControls()
    if(waitForArt(true,launch||fromStart))return
    render()
    run()
  }

  // A link asks for the film, not a press on this page. In a tab behind the others it waits to be seen.
  function follow(){
    if(document.hidden){document.addEventListener('visibilitychange',follow,{once:true});return}
    linked=true
    grab('status').before(quiet)
    if(poster)play(true,options.startAt)
    else if(!playing)play()
  }

  function toggle(){
    if(playing)pause()
    else if(poster||time>=length)play(true,replayAt)
    else play()
  }
  // The first of two taps: the picture stands, and nothing says so yet.
  function hold(){
    held=true
    cancelAnimationFrame(frame)
    insert()?.clip.pause()
    fade(0)
  }
  function skip(seconds:number,on:boolean){
    const ended=time===length
    held=false
    seek(time+seconds)
    if(time===length)return 'end'
    // Back from the end the film goes on: nobody had stopped it there.
    if(on||ended){
      if(!playing)play()
      else if(!buffering)run()
    }else if(playing)pause()
    if(!time)return 'start'
  }
  const sign=document.createElement('div')
  sign.id='skip';sign.setAttribute('aria-hidden','true')
  function mark(side:number,text?:string){
    document.body.classList.toggle('skipping',!!side)
    if(!side)return
    sign.className=(side<0?'back':'on')+(reduced?' still':'')
    sign.innerHTML='<svg width="38" height="24" viewBox="0 0 38 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M'+(side<0?'17 4L9 12L17 20':'21 4L29 12L21 20')+'"/><path d="M'+(side<0?'30 4L22 12L30 20':'8 4L16 12L8 20')+'"/></svg><b></b>'
    sign.lastElementChild!.textContent=text!
    if(!sign.isConnected)el.parentElement!.append(sign)
  }
  function toggleFullscreen(){
    if(fillPage)fillPage()
    else if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>message('Fullscreen unavailable in this browser.'))
  }
  function fullscreenIcon(active:boolean){
    icon('expand',active?'shrink':'expand',active?'Exit fullscreen':'Fullscreen','F')
  }
  function showNotes(){
    if(poster||notes.open)return
    resumeAfter=playing
    pause()
    notes.showModal()
    options.notes?.(notes,time)
  }
  function setReducedMotion(value:boolean){
    if(value===reduced)return
    reduced=value;syncIcons()
    message(reduced?'Reduced motion':'Full motion')
    refresh()
  }
  // The same moment once more, after something that it is made of has changed.
  function refresh(){
    const interrupted=buffering
    if(!poster&&!starting&&waitForArt())return
    render()
    if(interrupted&&playing)run()
  }

  icon('close','close','Close sources','Esc')
  fullscreenIcon(false)
  icon('reduce','reduce','Reduce motion')
  icon('again','again','Play from the start','R')
  syncIcons()
  button('expand').hidden=!document.fullscreenEnabled&&!fillPage
  button('expand').onclick=toggleFullscreen
  button('sound').onclick=mute
  button('again').onclick=()=>play(true)
  button('replay').onclick=()=>play(true,replayAt)
  button('play').onclick=toggle
  button('info').onclick=showNotes
  button('close').onclick=()=>notes.close()
  button('reduce').onclick=()=>setReducedMotion(!reduced)
  motionPreference.addEventListener('change',e=>setReducedMotion(e.matches))
  notes.addEventListener('close',()=>{if(resumeAfter&&!document.hidden)play();resumeAfter=false})
  notes.addEventListener('click',e=>{
    const b=notes.getBoundingClientRect()
    if(e.target===notes&&(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom))notes.close()
  })
  // A screen reader's click comes without a finger, and Safari's doesn't tell.
  const tap=taps({playing:()=>playing,toggle,free:()=>sung,hold,skip,mark})
  let sung=false,finger=false
  audio.addEventListener('playing',()=>{sung=true;unhush()})
  el.addEventListener('pointerdown',e=>{finger=e.pointerType==='touch'})
  // A finger that turns into a scroll or a system gesture never becomes a click.
  el.addEventListener('pointercancel',()=>{finger=false})
  el.addEventListener('click',e=>{
    if(poster)return
    if(!finger){toggle();return}
    finger=false
    const {left,width}=el.getBoundingClientRect()
    tap(sideOf(e.clientX-left,width),e.timeStamp)
  })
  el.addEventListener('backdropready',()=>{if(!playing)render()})
  // Safari's graphics process had stopped. The scene prepares again as after a
  // jump, and a paused film, which would stay dark, is shown anew.
  shown(refresh)
  window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')showControls()})
  window.addEventListener('focusin',showControls)
  window.addEventListener('resize',resize)
  // On a cold direct link, WebKit can size the film before CSS arrives.
  // The stylesheet changes the canvas box without resizing the window.
  if(streaming)document.querySelectorAll('link[rel="stylesheet"]').forEach(link=>{
    link.addEventListener('load',resize,{once:true})
  })
  document.addEventListener('fullscreenchange',()=>{
    fullscreenIcon(!!document.fullscreenElement)
    resize()
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&playing)pause()
  })
  // A single swipe can cross a dozen scenes. Move the time display with
  // the finger, then fetch only where it settles or lifts.
  function commitPreview(){
    clearTimeout(scrub)
    const value=preview
    preview=undefined
    if(value!==undefined)seek(value)
  }
  rail.addEventListener('input',()=>{
    const value=Number(rail.value)
    if(!dragging||!streaming){seek(value);return}
    preview=value
    position(value)
    clearTimeout(scrub)
    scrub=window.setTimeout(commitPreview,95)
  })
  rail.addEventListener('pointerdown',()=>{dragging=true;arming=playing;if(arming)pause()})
  function finishSeek(){
    dragging=false
    commitPreview()
    if(arming&&time<length&&!document.hidden)play()
    arming=false
  }
  window.addEventListener('pointerup',()=>{if(dragging)requestAnimationFrame(finishSeek)})
  window.addEventListener('pointercancel',()=>{arming=false;if(dragging)finishSeek()})
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
    if(e.target===rail&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      seek(time+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1))
      e.preventDefault();return
    }
    if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&(e.key===' '||e.key==='Enter'))return
    switch(e.key.toLowerCase()){
      case ' ':case 'k':toggle();break
      case 'm':mute();break
      case 'f':toggleFullscreen();break
      case 'r':play(true);break
      case 's':showNotes();break
      case 'arrowright':if(!poster)seek(time+5);showControls();break
      case 'arrowleft':if(!poster)seek(time-5);showControls();break
      case 'home':if(!poster)seek(0);break
      case 'end':if(!poster)seek(length);break
      default:return
    }
    e.preventDefault()
  })

  controls=options.controls?.({
    length,seek,message,show:showControls,
    time:()=>preview??time,playing:()=>playing,
    // A sound that is loaded afresh goes back to its default.
    speed(rate){audio.defaultPlaybackRate=audio.playbackRate=rate;epoch=performance.now()-time*1000/rate;document.body.dataset.rate=String(rate)},
    stay(on){staying=on;showControls()},
    pause(){if(playing)pause()},
    play(){if(!playing&&!poster&&time<length)play()},
    again(w,h){
      if(!film||starting||playing||poster||buffering||preview!==undefined)return false
      if(!w||!h)settled()
      else if(other!==w+'x'+h){other=w+'x'+h;film.resize(w,h)}
      attempt(()=>draw(time))
      return true
    }
  })

  function jump(offset:number){
    resumeAfter=false
    if(notes.open)notes.close()
    play(true,offset)
  }
  function warmCover(still:HTMLElement){
    // The static cover is already visible and the chapter buttons work.
    // Give the viewer a chance to choose a chapter before spending their
    // bandwidth on the opening. Some phones defer metadata until Play.
    still.classList.add('waiting')
    coverReady=false
    async function warm(){
      audio.removeEventListener('loadedmetadata',schedule)
      if(!poster)return
      try{
        await openAt(0,()=>{},reduced)
        if(!poster)return
        await need(-1,()=>{})
        coverReady=true
        if(poster)render()
      }catch{/* Keep the still. Play retries any missing art. */}
    }
    let timer=window.setTimeout(warm,3000)
    function schedule(){
      clearTimeout(timer)
      timer=window.setTimeout(warm,750)
    }
    if(audio.readyState)schedule()
    else audio.addEventListener('loadedmetadata',schedule,{once:true})
  }
  async function start(){
    const at=leadsTo()
    const direct=at!==null&&Number.isFinite(Number(at))
    if(streaming)invitation.append(progress)
    film=await options.load(el)
    // Only now: the film has asked for its canvas the way it needs it.
    const own=el.getContext('2d');if(own)heed(own)
    resize()
    if(streaming&&still&&!direct)warmCover(still)
    else if(streaming){
      // Let the soundtrack seek in parallel with the art for a deep link.
      if(direct){
        time=Math.max(0,Math.min(length,Number(at)))
        if(audio.readyState>0&&Math.abs(audio.currentTime-time)>.001)audio.currentTime=time
        // Without a cover the film waits here, and an answer that has fallen silent never ends that.
        // The first press on Play waits along (early.js). Whoever presses again has waited enough.
        const start=button('start'),first=start.onclick
        if(first){
          start.disabled=false
          start.onclick=e=>{
            if(start.dataset.pressed==='')void insist()
            else{first.call(start,e);start.disabled=false}
          }
        }
      }
      // What a link misses, Play asks for once more.
      await Promise.resolve(openAt(time,meter,reduced)).catch(e=>{if(!direct)throw e})
      if(direct&&time>0)prefetch(time,lookAhead)
      if(!direct)await need(-1,()=>{})
    }else film.prepare()
    starting=false
    if(!direct)render()
    document.body.classList.remove('loading')
    button('start').disabled=false
    button('start').onclick=()=>play(true,options.startAt)
    invitation.textContent=options.playLabel
    options.ready?.(jump,more=>{
      cues.push(...more.map(([t,text]):[number,string]=>[t,text]));cues.sort(([a],[b])=>a-b)
      cue=-1
    })
    // Play was pressed before the film could start (early.js). Whoever has left the page since
    // finds it ready when they come back.
    const by=button('start').dataset.pressed,pressed=by!==undefined&&!document.hidden
    if(direct){
      // To open a link is no jump: there is no way back from it.
      poster=false;time=Math.max(0,Math.min(length,Number(at)));seek(time);state()
      if(by==='link')follow()
      else if(pressed)play()
    }else if(pressed&&by!=='link')play(true,options.startAt)
    else{
      frame=requestAnimationFrame(tick)
      if(by==='link')follow()
    }
    if(captured){
      cancelAnimationFrame(frame)
      const capture=(t:number,w?:number,h?:number,low=false)=>{
        if(w&&h&&(el.width!==w||el.height!==h))film!.resize(w,h)
        const excerpt=insert()
        if(!low&&excerpt?.clip.visible(t-excerpt.at)){
          return excerpt.clip.capture(t-excerpt.at).then(()=>film!.frameAt(t,false))
        }
        film!.frameAt(t,low)
      }
      Object.assign(window,{capture})
    }
  }
  start().catch(err=>{
    console.error(err)
    document.body.classList.add('lost')
    document.querySelector('.invitation')!.textContent='Reload film'
    button('start').disabled=false
    button('start').onclick=()=>location.reload()
    grab('status').textContent='The film couldn’t load. Try reloading the page.'
  })
}
