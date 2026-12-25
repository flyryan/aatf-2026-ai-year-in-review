import {Astra} from '../feature.ts'
import {cues,duration} from '../cues.ts'
import {program,movement,melody,timecode} from './program.ts'
import {Transport,type Listen,rate} from './transport.ts'
import {Roll} from './roll.ts'
import {shown} from '../../overture/kept.ts'

// The listening print and the film's credits share a single instrument.
// The credits own their audio graph only while the dialog is open.
export function openScore(root:Document|ShadowRoot,points:Parameters<typeof melody>[0],
  bytes:(key:'band'|'effects')=>Promise<ArrayBuffer>){
  const stop=new AbortController(),{signal}=stop
  const find=(id:string)=>root.getElementById(id)!
  const button=(id:string)=>find(id) as HTMLButtonElement
  const message=find('message')
  const picture=button('picture')
  const canvas=find('screen') as HTMLCanvasElement
  const slider=find('position') as HTMLInputElement
  const list=find('passages')
  const notes=root.querySelector('dialog')!
  const input=[...root.querySelectorAll<HTMLInputElement>('input[name=part]')]
  const play=button('play')
  const repeat=button('loop')
  const focus=button('expand')
  const motion=matchMedia('(prefers-reduced-motion:reduce)')
  const tune=melody(points)

  const links=program.map(({name,short,start})=>{
    const el=document.createElement('button')
    el.setAttribute('aria-label',name+' at '+timecode(start))
    el.innerHTML='<time>'+timecode(start)+'</time><span>'+name+'</span><b>'+short+'</b>'+
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 11v3m4-8v13M12 3v18m5-14v10m4-7v4"/></svg>'
    el.disabled=true
    list.appendChild(el)
    return el
  })

  find('info').onclick=()=>notes.showModal()
  find('close').onclick=()=>notes.close()

  async function load(){
    const audio=new AudioContext({sampleRate:rate})
    const release=()=>{if(audio.state!=='closed')void audio.close()}
    signal.addEventListener('abort',release,{once:true})
    let pictureTrack:Astra|undefined
    const filmReady=Astra.load(canvas).then(film=>{
      if(signal.aborted)film.dispose()
      else pictureTrack=film
      return film
    })
    signal.addEventListener('abort',()=>pictureTrack?.dispose(),{once:true})
    const [film,music,city]=await Promise.all([
      filmReady,
      bytes('band').then(data=>audio.decodeAudioData(data)),
      bytes('effects').then(data=>audio.decodeAudioData(data)),
      document.fonts.load('900 24px Gotham'),
      document.fonts.load('600 18px Jet'),
    ])
    if(signal.aborted)return
    const board=new Transport(audio,[music,city])
    const roll=new Roll(find('staves') as HTMLCanvasElement,tune)
    let part:Listen='all',line='',passage=-1,frame=0,lastTenth=-1,caption=-1
    let pending=false,dragging=false,returnToMusic=false

    function controls(){
      const run=board.playing
      const label=run?'Pause':'Play'
      play.title=label+' (Space)'
      play.setAttribute('aria-label',label)
      picture.setAttribute('aria-label',label+' film')
      play.querySelector('use')!.setAttribute('href',run?'#pause':'#triangle')
      const inLoop=board.repeated!==-1
      repeat.setAttribute('aria-pressed',String(inLoop))
      const restart=button('restart')
      const again=inLoop?'Restart passage':'Restart'
      restart.title=again+' (R)'
      restart.setAttribute('aria-label',again)
    }
    function show(t:number){
      const i=movement(t)
      if(i!==passage){
        passage=i
        for(const [j,link] of links.entries()){
          if(j===i)link.setAttribute('aria-current','true')
          else link.removeAttribute('aria-current')
        }
      }
      if(line!==program[i][part]){
        line=program[i][part]
        find('note').textContent=line
      }
      const tenth=Math.floor(t*10+.00001)
      if(lastTenth!==tenth){
        lastTenth=tenth
        find('clock').textContent=timecode(t)
        slider.setAttribute('aria-valuetext',tenth/10+' seconds. '+program[i].name)
      }
      const idx=cues.findLastIndex(([start])=>t>=start)
      if(idx!==caption){caption=idx;canvas.setAttribute('aria-label',cues[idx][1])}
      slider.value=String(t)
      roll.draw(t,part,board.repeated,motion.matches)
      film.frameAt(t,motion.matches)
    }
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h)return
      const dpi=Math.min(2,devicePixelRatio,2160/Math.max(w,h),Math.sqrt(2550000/w/h))
      const width=Math.round(w*dpi),height=Math.round(h*dpi)
      if(width!==canvas.width||height!==canvas.height)film.resize(width,height)
      roll.resize()
      show(board.time())
    }
    function tick(){
      const t=board.time()
      if(t===duration&&board.playing){board.pause();controls()}
      show(t)
      if(board.playing)frame=requestAnimationFrame(tick)
    }
    function draw(){
      cancelAnimationFrame(frame)
      controls();tick()
    }
    function run(){
      board.play().catch(e=>{
        if(signal.aborted)return
        console.error(e)
        play.focus()
        message.textContent='Press Play to resume the listening session.'
        controls()
      })
      message.textContent=''
      draw()
    }
    function pause(){board.pause();draw()}
    function toggle(){if(board.playing)pause();else run()}
    function seek(t:number){board.seek(t);draw()}
    function loop(){board.toggleRepeat();draw()}
    function startOver(){board.seek(program[board.repeated]?.start??0);run()}
    function select(index:number){
      input[index].checked=true
      part=input[index].value as Listen
      board.listen(part);draw()
    }
    function fullscreen(){
      if(!document.fullscreenEnabled)return
      if(root.fullscreenElement)void document.exitFullscreen()
      else void picture.parentElement!.requestFullscreen()
    }

    for(const [i,link] of links.entries())link.onclick=()=>{
      if(picture.getBoundingClientRect().top<0)picture.scrollIntoView({block:'start'})
      board.seek(program[i].start);run()
    }
    find('info').onclick=()=>{
      returnToMusic=board.playing
      if(returnToMusic)pause()
      notes.showModal()
    }
    notes.onclose=()=>{
      if(returnToMusic&&!document.hidden)run()
      returnToMusic=false
    }
    input.forEach((option,i)=>option.onchange=()=>select(i))
    picture.onclick=play.onclick=toggle
    repeat.onclick=loop
    button('restart').onclick=startOver
    focus.hidden=!document.fullscreenEnabled
    focus.onclick=fullscreen
    document.addEventListener('fullscreenchange',()=>{
      const label=root.fullscreenElement?'Exit fullscreen':'View picture fullscreen'
      focus.title=label+' (F)'
      focus.setAttribute('aria-label',label)
      resize()
    },{signal})
    slider.onpointerdown=()=>{
      dragging=true;pending=board.playing
      if(pending)pause()
    }
    slider.oninput=()=>seek(slider.valueAsNumber)
    function finish(){
      if(!dragging)return
      dragging=false
      if(pending&&!document.hidden)run()
      pending=false
    }
    window.addEventListener('pointerup',finish,{signal})
    window.addEventListener('pointercancel',()=>{pending=false;finish()},{signal})
    window.addEventListener('keydown',event=>{
      if(event.defaultPrevented||notes.open||event.altKey||event.metaKey||event.ctrlKey)return
      if(event.repeat&&!event.key.startsWith('Arrow'))return
      const target=event.composedPath()[0]
      const key=event.key.toLowerCase()
      if(target instanceof HTMLInputElement&&target.type==='radio'&&(key.startsWith('arrow')||key===' '))return
      if(target instanceof HTMLButtonElement&&target.matches(':focus-visible')&&key===' ')return
      switch(key){
        case 'k':case ' ':toggle();break
        case 'r':startOver();break
        case 'f':fullscreen();break
        case 'l':loop();break
        case '1':case '2':case '3':select(Number(key)-1);break
        case 'home':seek(0);break
        case 'end':if(board.repeated!==-1)loop();seek(duration);break
        case 'arrowleft':case 'arrowright':seek(board.time()+(key==='arrowleft'?-1:1)*(event.shiftKey?4:.4));break
        default:return
      }
      event.preventDefault()
    },{signal})
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&board.playing)pause()},{signal})
    const observer=new ResizeObserver(resize)
    observer.observe(canvas)
    observer.observe(find('staves'))
    motion.addEventListener('change',()=>show(board.time()),{signal})
    const rest=shown(resize)
    signal.addEventListener('abort',()=>{
      rest()
      observer.disconnect()
      cancelAnimationFrame(frame)
      board.pause()
    },{once:true})
    resize();film.prepare()
    for(const node of root.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLFieldSetElement>('[disabled]'))node.disabled=false
    controls()
    message.textContent=''
  }
  load().catch(e=>{
    if(signal.aborted)return
    stop.abort()
    message.textContent=root===document?'The score could not open. Reload the file to try again.':'Close and reopen the listening room to try again.'
    console.error(e)
  })
  return ()=>stop.abort()
}
