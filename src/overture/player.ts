import {resource,soundtrack,streaming,need,openAt,prefetch} from './stream.ts'
import type {Footage} from './footage.ts'
import {screenKeeper} from './awake.ts'
import {wholePage} from './whole-page.ts'

interface Film {
  resize(w:number,h:number):void
  prepare():void
  prepareNext?(time:number):void
  // The picture belongs to somebody else now: the opening, which has its own.
  leave?():void
  frameAt(time:number,reduced:boolean):void
}
interface Options {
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
  const {length,cues,excerpt}=options
  const grab=(id:string)=>document.getElementById(id)!
  const button=(id:string)=>grab(id) as HTMLButtonElement
  const el=grab('screen') as HTMLCanvasElement
  const notes=grab('notes') as HTMLDialogElement
  const rail=grab('position') as HTMLInputElement
  const glyph={
    play:'M6 4L20 12L6 20Z', pause:'M8 5V19 M16 5V19',
    sound:'M3 9H7L12 5V19L7 15H3Z M15.5 8.5Q19 12 15.5 15.5 M18 5Q25 12 18 19',
    mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M16 15L22 9',
    reduce:'M2 6H11 M4 12H8 M1 18H6 M22 12A6 6 0 1 1 10 12A6 6 0 1 1 22 12 M16 9V12L18 13',
    expand:'M4 9V4H9 M15 4H20V9 M20 15V20H15 M9 20H4V15',
    shrink:'M9 4V9H4 M20 9H15V4 M15 20V15H20 M4 15H9V20',
    close:'M5 5L19 19 M5 19L19 5',
    again:'M3 10L3 4M3 10L9 10 M3 10A9 9 0 1 1 4 17',
  }
  function icon(id:string,name:keyof typeof glyph,label:string,key=''){
    const b=button(id)
    b.setAttribute('aria-label',label)
    b.title=label+(key?' ('+key+')':'')
    b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.85)+'" stroke-linejoin="round" stroke-linecap="round" d="'+glyph[name]+'"/></svg>'
  }
  const motionPreference=matchMedia('(prefers-reduced-motion:reduce)')
  let reduced=motionPreference.matches
  let muted=false,playing=false,poster=true,time=0,epoch=0,frame=0,last=-1,hiddenAt=0
  let cue=-1,toast=0,resumeAfter=false,arming=false
  let film:Film|undefined
  let starting=true,buffering=false,request=0,notice=0,waitingAudio=0
  let dragging=false,scrub=0,preview:number|undefined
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

  const audio=new Audio()
  audio.preload=soundtrack?'metadata':'auto'
  audio.src=soundtrack||resource(options.score)
  audio.addEventListener('loadedmetadata',()=>{
    if(time>0)audio.currentTime=time
  })
  if(streaming){
    // The native media clock can also wait for a new byte range after
    // seeking. Only indicate a wait the viewer can actually notice.
    const status=grab('status')
    const clearAudio=()=>{
      clearTimeout(waitingAudio)
      if(status.textContent==='Buffering audio')status.textContent=''
    }
    audio.addEventListener('waiting',()=>{
      clearAudio()
      waitingAudio=window.setTimeout(()=>{
        if(!buffering&&playing&&!audio.paused&&audio.readyState<3&&!status.textContent){
          status.textContent='Buffering audio'
        }
      },500)
    })
    for(const event of ['playing','pause','ended','error'])audio.addEventListener(event,clearAudio)
  }
  // A call, unplugged headphones or a headset button can stop the sound, and
  // start it again. The picture goes with it. Loading a scene is no such stop.
  for(const event of ['pause','play'])audio.addEventListener(event,()=>{
    if(poster||buffering||audio.ended||audio.error||audio.paused!==playing)return
    if(playing||!document.querySelector('dialog[open]'))toggle()
    if(!playing)audio.pause()
  })
  const keepAwake=screenKeeper()
  const swipeUp='Swipe up to fill the screen'
  let fillPage:(()=>void)|undefined
  wholePage(el,{resize,able(fill){
    fillPage=fill
    button('expand').hidden=false
  },changed(whole,swipe){
    fullscreenIcon(whole)
    if(swipe)message(swipeUp,6000)
    else if(grab('status').textContent===swipeUp)grab('status').textContent=''
  }})
  function mute(){
    muted=!muted;audio.muted=muted
    icon('sound',muted?'mute':'sound',muted?'Enable sound':'Mute','M')
  }
  function syncIcons(){
    icon('sound',muted?'mute':'sound',muted?'Enable sound':'Mute','M')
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
  }
  const label=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')
  function position(at:number){
    rail.value=String(at);rail.style.setProperty('--amount',at/length*100+'%')
    const sec=Math.floor(at)
    if(last!==sec){
      rail.setAttribute('aria-valuetext',sec+' seconds of '+length)
      grab('elapsed').textContent=label(sec)+' / '+label(length)
      last=sec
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
  function render(){
    if(!film||starting||preview!==undefined)return
    if(poster){
      if(!coverReady)return
      still?.classList.remove('waiting')
      attempt(()=>film!.frameAt(reduced?-1:-1-performance.now()/1000,reduced))
      return
    }
    position(time)
    if(buffering)return
    still?.classList.remove('waiting')
    attempt(()=>{
      if(excerpt){
        if(reduced)excerpt.clip.pause()
        else excerpt.clip.sync(time-excerpt.at,playing,render)
      }
      film!.frameAt(time,reduced)
    })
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
  function resize(){
    if(!film||buffering)return
    const {clientWidth:w,clientHeight:h}=el
    const dpi=Math.min(2,devicePixelRatio,2160/Math.max(w,h),Math.sqrt(2550000/w/h))
    const width=Math.round(w*dpi),height=Math.round(h*dpi)
    if(starting||el.width!==width||el.height!==height)film.resize(width,height)
    render()
  }
  function pause(){
    playing=false;audio.pause()
    excerpt?.clip.pause()
    cancelAnimationFrame(frame)
    state()
  }
  function seek(t:number){
    const atEnd=time===length
    time=Math.max(0,Math.min(t,length))
    epoch=performance.now()-time*1000
    if(audio.readyState>0&&Math.abs(audio.currentTime-time)>.001)audio.currentTime=time
    if(time===length)pause()
    else if(atEnd)state()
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
      if(audio.ended){
        time=length
      }else if(!audio.paused&&!audio.error){
        if(!audio.seeking&&audio.readyState>=2)time=Math.min(length,Math.max(time,audio.currentTime))
        epoch=now-time*1000
      }else{
        // Continue from the last displayed frame if sound is unavailable.
        time=Math.min(length,Math.max(time,(now-epoch)/1000))
      }
      if(streaming){
        if(waitForArt())return
        prefetch(time,lookAhead)
      }
      render()
      attempt(()=>film?.prepareNext?.(time))
      if(time>=length){pause();return}
      if(now>hiddenAt)document.body.classList.add('away')
    }
  }
  // On a cold seek, hold the last complete frame and the music at the
  // requested position. The latest jump owns the resume, even if an older
  // request finishes later. Pause, drag and backgrounding still win.
  function waitForArt(gesture=false,launch=false){
    if(!streaming)return false
    const id=++request
    const task=(launch?openAt:need)(time,(done,total)=>{if(id===request)meter(done,total)},reduced)
    if(buffering)clearLoad()
    if(!task)return false
    buffering=true
    if(game)game.disabled=true
    grab('status').textContent=''
    cancelAnimationFrame(frame)
    if(gesture&&audio.paused){
      // Authorize this same media element inside the tap on iOS. Pause
      // in the same event before it can advance or emit any audio.
      audio.play().catch(()=>{})
    }
    audio.pause()
    excerpt?.clip.pause()
    el.setAttribute('aria-busy','true')
    render()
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
      if(game)game.disabled=true
      pause()
      message('Couldn’t load this scene. Press Play to retry.')
    })
    return true
  }
  function run(){
    audio.play().catch(e=>{
      if(e.name==='AbortError'||!playing)return
      if(e.name==='NotAllowedError'){
        pause()
        message('Press Play to continue with sound.')
        return
      }
      muted=true;audio.muted=true;syncIcons()
      message('Sound unavailable. Playback will continue silently.')
    })
    epoch=performance.now()-time*1000
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(tick)
  }
  let replayAt=options.startAt??0
  function play(fromStart=false,offset=0){
    if(!film||starting||notes.open)return
    cancelAnimationFrame(frame)
    const launch=poster
    poster=false
    if(fromStart)replayAt=offset>0?(options.startAt??0):0
    if(time>=length||fromStart)time=offset
    if(audio.readyState>0&&(audio.ended||Math.abs(audio.currentTime-time)>.04))audio.currentTime=time
    playing=true
    state()
    if(launch||fromStart)document.body.classList.add('away')
    else showControls()
    if(waitForArt(true,launch||fromStart))return
    render()
    run()
  }

  function toggle(){
    if(playing)pause()
    else if(poster||time>=length)play(true,replayAt)
    else play()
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
  button('start').onclick=()=>play(true,options.startAt)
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
  el.addEventListener('click',()=>{if(!poster)toggle()})
  el.addEventListener('backdropready',()=>{if(!playing)render()})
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
    const at=new URLSearchParams(location.hash.slice(1)).get('t')
    const direct=at!==null&&Number.isFinite(Number(at))
    if(streaming)invitation.append(progress)
    film=await options.load(el)
    resize()
    if(streaming&&still&&!direct)warmCover(still)
    else if(streaming){
      // Let the soundtrack seek in parallel with the art for a deep link.
      if(direct){
        time=Math.max(0,Math.min(length,Number(at)))
        if(audio.readyState>0&&Math.abs(audio.currentTime-time)>.001)audio.currentTime=time
      }
      await openAt(time,meter,reduced)
      if(direct&&time>0)prefetch(time,lookAhead)
      if(!direct)await need(-1,()=>{})
    }else film.prepare()
    starting=false
    if(!direct)render()
    document.body.classList.remove('loading')
    button('start').disabled=false
    invitation.textContent=options.playLabel
    options.ready?.(jump,more=>{
      cues.push(...more.map(([t,text]):[number,string]=>[t,text]));cues.sort(([a],[b])=>a-b)
      cue=-1
    })
    if(direct){
      poster=false;seek(Number(at));state()
    }else frame=requestAnimationFrame(tick)
    if(new URLSearchParams(location.search).has('capture')){
      cancelAnimationFrame(frame)
      const capture=(t:number,w?:number,h?:number,low=false)=>{
        if(w&&h&&(el.width!==w||el.height!==h))film!.resize(w,h)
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
    document.querySelector('.invitation')!.textContent='Reload film'
    button('start').disabled=false
    button('start').onclick=()=>location.reload()
    grab('status').textContent='The film couldn’t load. Try reloading the page.'
  })
}
