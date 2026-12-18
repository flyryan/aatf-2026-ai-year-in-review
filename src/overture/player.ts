import {resource} from './film.ts'

interface Film {
  resize(w:number,h:number):void
  prepare():void
  prepareNext?(time:number):void
  frameAt(time:number,reduced:boolean):void
}
interface Options {
  load(el:HTMLCanvasElement):Promise<Film>
  length:number
  cues:[number,string][]
  playLabel:string
  startAt?:number
  score:string
  ready?(jump:(offset:number)=>void):void
  notes?(panel:HTMLDialogElement,time:number):void
}

export function player(options:Options){
  const {length,cues}=options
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
  function message(s:string){
    clearTimeout(toast)
    grab('status').textContent=s
    toast=window.setTimeout(()=>{grab('status').textContent=''},2200)
  }

  const audio=new Audio(resource(options.score))
  audio.preload='auto'
  audio.addEventListener('loadedmetadata',()=>{
    if(!poster&&time>0)audio.currentTime=time
  })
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
  }
  const label=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')
  function render(){
    if(!film)return
    if(poster){
      film.frameAt(reduced?-1:-1-performance.now()/1000,reduced)
      return
    }
    film.frameAt(time,reduced)
    let idx=cues.length-1
    while(idx>0&&cues[idx][0]>time)idx--
    if(idx!==cue) {
      cue=idx
      el.setAttribute('aria-label',cues[idx][1])
      grab('caption').textContent=cues[idx][1]
    }
    rail.value=String(time);rail.style.setProperty('--amount',time/length*100+'%')
    const sec=Math.floor(time)
    if(last!==sec){
      rail.setAttribute('aria-valuetext',sec+' seconds of '+length)
      grab('elapsed').textContent=label(sec)+' / '+label(length)
      last=sec
    }
  }
  function resize(){
    if(!film)return
    const {clientWidth:w,clientHeight:h}=el
    const dpi=Math.min(2,devicePixelRatio,2160/Math.max(w,h),Math.sqrt(2550000/w/h))
    film.resize(Math.round(w*dpi),Math.round(h*dpi))
    render()
  }
  function pause(){
    playing=false;audio.pause()
    cancelAnimationFrame(frame)
    state()
  }
  function seek(t:number){
    const atEnd=time===length
    time=Math.max(0,Math.min(t,length))
    epoch=performance.now()-time*1000
    if(audio.readyState>0)audio.currentTime=time
    if(time===length)pause()
    else if(atEnd)state()
    render()
  }
  function tick(now:number){
    if(poster){
      if(!reduced&&!document.hidden&&now-last>1000/30){render();last=now}
      frame=requestAnimationFrame(tick)
    }else if(playing){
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
      render()
      film?.prepareNext?.(time)
      if(time>=length){pause();return}
      if(now>hiddenAt)document.body.classList.add('away')
      frame=requestAnimationFrame(tick)
    }
  }
  let replayAt=options.startAt??0
  function play(fromStart=false,offset=0){
    if(!film||notes.open)return
    cancelAnimationFrame(frame)
    const launch=poster
    poster=false
    if(fromStart)replayAt=offset>0?(options.startAt??0):0
    if(time>=length||fromStart)time=offset
    if(audio.readyState>0&&(audio.ended||Math.abs(audio.currentTime-time)>.04))audio.currentTime=time
    audio.play().catch(e=>{
      if(e.name==='AbortError'||!playing)return
      muted=true;audio.muted=true;syncIcons()
      message('Sound unavailable. Playback will continue silently.')
    })
    playing=true
    epoch=performance.now()-time*1000
    state();render()
    if(launch||fromStart)document.body.classList.add('away')
    else showControls()
    frame=requestAnimationFrame(tick)
  }

  function toggle(){
    if(playing)pause()
    else if(poster||time>=length)play(true,replayAt)
    else play()
  }
  function toggleFullscreen(){
    if(document.fullscreenElement)document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(()=>message('Fullscreen unavailable in this browser.'))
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
    render()
  }

  icon('close','close','Close sources','Esc')
  icon('expand','expand','Fullscreen','F')
  icon('reduce','reduce','Reduce motion')
  icon('again','again','Play from the start','R')
  syncIcons()
  button('expand').hidden=!document.fullscreenEnabled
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
  window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')showControls()})
  window.addEventListener('focusin',showControls)
  window.addEventListener('resize',resize)
  document.addEventListener('fullscreenchange',()=>{
    const active=!!document.fullscreenElement
    icon('expand',active?'shrink':'expand',active?'Exit fullscreen':'Fullscreen','F')
    resize()
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&playing)pause()
  })
  rail.addEventListener('input',()=>seek(Number(rail.value)))
  rail.addEventListener('pointerdown',()=>{arming=playing;if(arming)pause()})
  function finishSeek(){
    if(arming&&time<length&&!document.hidden)play()
    arming=false
  }
  window.addEventListener('pointerup',()=>{if(arming)requestAnimationFrame(finishSeek)})
  window.addEventListener('pointercancel',()=>{arming=false})
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||notes.open||e.altKey||e.metaKey||e.ctrlKey)return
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
  async function start(){
    film=await options.load(el)
    resize()
    film.prepare()
    document.body.classList.remove('loading')
    button('start').disabled=false
    document.querySelector('.invitation')!.textContent=options.playLabel
    options.ready?.(jump)
    const at=new URLSearchParams(location.hash.slice(1)).get('t')
    if(at!==null&&Number.isFinite(Number(at))){
      poster=false;seek(Number(at));state()
    }else frame=requestAnimationFrame(tick)
    if(new URLSearchParams(location.search).has('capture')){
      cancelAnimationFrame(frame)
      const capture=(t:number,w?:number,h?:number,low=false)=>{
        if(w&&h&&(el.width!==w||el.height!==h))film!.resize(w,h)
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
