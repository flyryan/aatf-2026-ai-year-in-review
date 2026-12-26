import markup from './panel.html?raw'
import style from './panel.css?inline'
import {resource} from '../overture/stream.ts'
import {beat as length} from '../opus/cues.ts'
import {beats,buildings,lead,poem,reply,said,tools,words} from './copy.ts'
import {still} from './still.ts'
import {story} from './story.ts'
import type {BuildingId,Known,PaperSize,Picked,Tool,Town,WordId} from './api.ts'
import type {RoomSound} from './sound.ts'
import type {Written} from './who.ts'
export type {Town} from './api.ts'

const sheet=new CSSStyleSheet();sheet.replaceSync(style)
const icon=(name:string)=>'<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>'
const reduce=matchMedia('(prefers-reduced-motion:reduce)')

export function mount(root:ShadowRoot,leave:()=>void){
  root.adoptedStyleSheets=[sheet]
  root.innerHTML=markup
  const stop=new AbortController(),{signal}=stop
  const find=<T extends HTMLElement>(id:string)=>root.getElementById(id) as T
  const button=(id:string)=>find<HTMLButtonElement>(id)
  const input=(id:string)=>find<HTMLInputElement>(id)
  const desk=root.querySelector<HTMLElement>('.desk')!
  const paper=root.querySelector<HTMLElement>('.sheet')!,bench=root.querySelector<HTMLElement>('.bench')!
  const canvas=find<HTMLCanvasElement>('stage'),line=input('line'),position=input('beat'),amount=input('amount')
  const card=find('card'),folding=find('folding'),stages=find('stages'),which=find<HTMLSelectElement>('which')
  const slide=(el:HTMLInputElement)=>el.style.setProperty('--amount',(el.valueAsNumber-+el.min)/(+el.max-+el.min)*100+'%')
  const say=(text:string)=>{find('said').textContent=text}

  const kept=new Set<string>(words)
  let town:Town=still({frame}),tool:Tool='build',lifted:BuildingId|undefined
  let sound:RoomSound|undefined,hearing:Promise<void>|undefined,muted=false,loaded=false
  let playing=false,starting=0,from=0,parked=false,again=0

  // ---- the poem
  const spoken:{el:HTMLElement,from:number,to:number}[]=[],switches=new Map<WordId,HTMLButtonElement>()
  for(const {voice,words} of poem){
    const li=document.createElement('li')
    li.className=voice
    words.forEach((w,i)=>{
      const el=document.createElement(w.id?'button':'span')
      el.textContent=w.text
      if(w.id){
        const id=w.id
        el.setAttribute('aria-pressed','true')
        el.onclick=()=>toggle(id)
        switches.set(id,el as HTMLButtonElement)
      }
      spoken.push({el,from:w.from,to:w.to})
      li.append(...(i?[' ']:[]),el,w.tail)
    })
    find('poem').append(li)
  }
  function toggle(id:WordId,on=!kept.has(id)){
    if(on)kept.add(id)
    else kept.delete(id)
    switches.get(id)!.setAttribute('aria-pressed',String(on))
    wake()
    finished()
    town.toggle(id,on)
    sound?.word(id,on)
    say(said[id][+on])
  }

  // ---- the fifteenth line
  let thinking=0,standing=new Set<string>()
  function type(text:string){
    finished()
    if(root.activeElement===line)root.querySelector('.scroll')!.scrollTop=1e4
    const known:Known[]=town.typed(text),answer=reply(text,known.map(k=>k.word))
    const now=new Set(known.map(k=>k.id))
    if([...now].some(id=>!standing.has(id)))sound?.cue('pop')
    if([...standing].some(id=>!now.has(id)))sound?.cue('away')
    standing=now
    button('clear').hidden=!text
    find('reply').textContent=answer
    // Read out once they pause, never on every letter.
    clearTimeout(thinking)
    if(answer)thinking=window.setTimeout(()=>say(answer),900)
  }
  line.oninput=e=>{
    wake()
    if(!(e as InputEvent).inputType?.startsWith('delete'))sound?.cue('pencil')
    type(line.value)
  }
  // Its answer comes up underneath, so bring the end of the sheet with it.
  line.onfocus=()=>root.querySelector('.scroll')!.scrollTo({top:1e4})
  line.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)line.blur()}
  button('clear').onclick=()=>{line.value='';type('');say('The line is empty.');line.focus()}

  // ---- sound and the clock
  function wake(){
    if(hearing){void sound?.resume().catch(()=>{});return hearing}
    return hearing=import('./sound.ts').then(async({RoomSound})=>{
      if(signal.aborted)return
      sound=new RoomSound(resource)
      sound.muted=muted
      void sound.resume().catch(()=>{})
      await sound.load()
      if(signal.aborted)return
      loaded=true
      // Words may have been folded away before there was any sound.
      sound.keep(kept)
    }).catch(e=>{
      // The poem still plays, on the wall clock.
      console.error(e);sound?.dispose();sound=undefined;loaded=false
    })
  }
  function hush(value:boolean){
    muted=value
    if(sound)sound.muted=value
    const el=button('sound'),label=value?'Turn sound on':'Turn sound off'
    el.innerHTML=icon(value?'mute':'sound')
    el.setAttribute('aria-label',label);el.title=label
  }
  button('sound').onclick=()=>{hush(!muted);say(muted?'Sound off.':'Sound on.')}

  // ---- playing the poem
  let shown=-1
  function mark(b:number){
    const whole=Math.min(beats,Math.max(0,Math.floor(b)))
    if(whole!==shown){
      shown=whole
      position.value=String(whole);slide(position)
      position.setAttribute('aria-valuetext','Beat '+whole+' of '+beats)
      find('count').textContent='Beat '+whole+' of '+beats
    }
    for(const w of spoken){
      const now=playing&&b>=w.from&&b<w.to
      if(now!==w.el.classList.contains('now')){
        w.el.classList.toggle('now',now)
        if(now)follow(w.el)
      }
    }
  }
  // Keep the word being read in sight, by moving the sheet and nothing else.
  function follow(el:HTMLElement){
    const box=root.querySelector('.scroll')!,a=box.getBoundingClientRect(),b=el.getBoundingClientRect()
    if(root.activeElement===line||(b.top>=a.top+8&&b.bottom<=a.bottom-8))return
    box.scrollBy({top:b.top-a.top-a.height*.35,behavior:reduce.matches?'auto':'smooth'})
  }
  function frame(b:number){
    if(!playing)return
    if(b>=beats)halt(beats)
    else mark(b)
  }
  function controls(){
    const el=button('play')
    el.innerHTML=icon(playing?'stop':'play')+'<span>'+(playing?'Stop':'Play')+'</span>'
    el.title=(playing?'Stop':'Play the poem')+' (Space)'
    el.setAttribute('aria-busy',String(!!starting&&!playing))
  }
  async function perform(){
    const id=++starting
    controls()
    await Promise.race([wake(),new Promise(r=>setTimeout(r,8000))])
    if(id!==starting||signal.aborted)return
    playing=true;parked=false
    // The poem is over at the last beat, so Play starts it again.
    if(from>=beats)from=0
    const b=from||-lead
    let clock:()=>number
    if(sound&&loaded){sound.play(kept,b);clock=()=>sound!.beat()}
    else{const t=performance.now();clock=()=>b+(performance.now()-t)/1000/length}
    town.play(clock)
    starting=0
    controls()
  }
  // The town holds the beat it stopped on, and the corner shows the film there.
  function halt(at=position.valueAsNumber){
    starting=0
    if(playing){
      playing=false
      sound?.stop();town.stop()
      scrub(at)
    }
    controls()
  }
  function scrub(b:number){parked=true;from=b;mark(b);town.seek(b)}
  // Folding and writing happen on the finished town. At beat 30 there would be
  // no bridge to fold.
  function finished(){
    if(!parked||playing||starting||again)return
    parked=false
    town.stop()
    from=0;mark(0)
  }
  button('play').onclick=()=>{if(playing||starting)halt();else void perform()}
  // Moving the beat while the poem plays picks it up from there.
  position.oninput=()=>{
    const b=position.valueAsNumber,run=playing||again
    if(playing)halt(b)
    else scrub(b)
    clearTimeout(again)
    again=run?window.setTimeout(()=>{again=0;void perform()},180):0
  }

  // ---- the four tools
  const chosen=new Map<Tool,HTMLButtonElement>()
  for(const [i,{id,name}] of tools.entries()){
    const el=document.createElement('button')
    el.innerHTML=icon(id)+'<span>'+name+'</span>'
    el.title=name+' ('+(i+1)+')'
    el.onclick=()=>pick(id)
    find('tools').append(el)
    chosen.set(id,el)
  }
  function pick(id:Tool,aloud=true){
    const change=id!==tool
    tool=id
    desk.dataset.tool=id
    for(const [k,el] of chosen)el.setAttribute('aria-pressed',String(k===id))
    const {name,help}=tools.find(t=>t.id===id)!
    find('help').textContent=help
    if(aloud)say(name+'. '+help)
    if(change){lift(undefined);shut(card);if(id!=='set')finished()}
    if(change&&id==='read')sound?.cue('lens')
    find('corner').hidden=id!=='set'
    folding.hidden=id!=='fold'
    town.tool(id)
    layout()
    // Asking to see the set is asking for the film to run.
    if(change&&id==='set'&&!playing&&!reduce.matches)void perform()
  }

  // ---- who wrote it
  function show(q:Written){
    const quote=find('quote')
    quote.textContent=q.text;quote.lang=q.lang;quote.dir=q.dir
    find('english').textContent=q.english??''
    find('author').textContent=q.author
    find('work').textContent=[q.title,q.year,q.language].join(' · ')
    const link=find<HTMLAnchorElement>('source')
    link.hidden=!q.source.startsWith('https:')
    if(!link.hidden){link.href=q.source;link.textContent='Read it at '+new URL(q.source).hostname.replace(/^www\./,'')}
    card.hidden=false;card.scrollTop=0
    layout()
    say(q.text+'. '+q.author+'.')
  }

  // ---- unfolding
  which.append(new Option('Choose a building',''),...Object.entries(buildings).map(([id,name])=>new Option(name,id)))
  const [first,second]=/^en-(US|CA)$/i.test(navigator.language)?['letter','a4']:['a4','letter']
  root.querySelector<HTMLInputElement>('[value='+first+']')!.checked=true
  root.querySelector<HTMLInputElement>('[value='+second+']')!.checked=false
  let opening=0
  function bend(k:number){
    amount.value=String(Math.round((1-k)*100));slide(amount)
    amount.setAttribute('aria-valuetext',k>.99?'Folded':k<.01?'Flat':Math.round((1-k)*100)+'% unfolded')
    if(lifted)town.fold(lifted,k)
  }
  function lift(id:BuildingId|undefined){
    cancelAnimationFrame(opening)
    if(lifted&&!id){town.fold(undefined,1);sound?.cue('back');say(buildings[lifted]+' is back in the town.')}
    lifted=id
    which.value=id??''
    find('work-bench').hidden=!id
    if(!id)return
    finished()
    say(buildings[id]+' unfolds.')
    wake()
    if(reduce.matches){sound?.cue('flat');return bend(0)}
    sound?.cue('lift');sound?.cue('flat',.5)
    // Off the town first, then open.
    const begin=performance.now()
    bend(1)
    const open=(now:number)=>{
      const k=Math.min(1,Math.max(0,(now-begin-500)/1700)),e=k*k*(3-2*k)
      bend(1-e)
      if(k<1)opening=requestAnimationFrame(open)
    }
    opening=requestAnimationFrame(open)
  }
  which.onchange=()=>lift((which.value||undefined) as BuildingId|undefined)
  amount.oninput=()=>{cancelAnimationFrame(opening);bend(1-amount.valueAsNumber/100)}
  button('return').onclick=()=>{lift(undefined);which.focus()}
  button('print').onclick=async()=>{
    const id=lifted,size=root.querySelector<HTMLInputElement>('input[name=paper]:checked')!.value as PaperSize
    if(!id)return
    const el=button('print')
    el.disabled=true
    try{
      const {printSheet}=await import('./print.ts')
      await printSheet(await town.print(id,size),size)
    }catch(e){console.error(e);say('That sheet couldn’t be printed.');find('help').textContent='That sheet couldn’t be printed. Try again.'}
    el.disabled=false
  }

  // ---- the story
  for(const s of story){
    const li=document.createElement('li'),im=new Image(),h=document.createElement('h3'),t=document.createElement('time'),p=document.createElement('p')
    im.alt=s.alt;im.width=960;im.height=540;im.loading='lazy';im.decoding='async'
    h.textContent=s.title;t.textContent=s.time;p.textContent=s.text
    li.append(im,t,h,p)
    stages.querySelector('ol')!.append(li)
  }
  button('story').onclick=()=>{
    if(!stages.hidden)return shut(stages)
    // Nobody downloads these until they ask for the story.
    stages.querySelectorAll('img').forEach((im,i)=>{if(!im.src)im.src=resource(story[i].image)})
    stages.hidden=false
    button('story').setAttribute('aria-expanded','true')
    layout()
    stages.focus({preventScroll:true})
  }
  function shut(panel:HTMLElement){
    if(panel.hidden)return
    const inside=panel.contains(root.activeElement)
    panel.hidden=true
    if(panel===stages){
      button('story').setAttribute('aria-expanded','false')
      if(inside)button('story').focus()
    }else if(inside)canvas.focus({preventScroll:true})
    layout()
  }
  for(const el of root.querySelectorAll<HTMLButtonElement>('.shut'))el.onclick=()=>shut(el.parentElement!)
  // One step back at a time: a panel, then a lifted building, then the desk.
  function back(){
    if(!stages.hidden)shut(stages)
    else if(!card.hidden)shut(card)
    else if(lifted)lift(undefined)
    else leave()
  }

  button('close').onclick=leave
  button('reset').onclick=()=>{
    clearTimeout(again);again=0
    halt()
    parked=false;from=0;mark(0)
    for(const id of words)if(!kept.has(id)){kept.add(id);switches.get(id)!.setAttribute('aria-pressed','true')}
    sound?.keep(kept)
    line.value='';type('')
    pick('build',false)
    town.reset()
    say('Everything is back where it began.')
  }

  // ---- hands on the town
  const fingers=new Map<number,{x:number,y:number}>()
  let moved=0
  const point=(e:PointerEvent|WheelEvent)=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  const middle=()=>{const p=[...fingers.values()];return {x:p.reduce((s,q)=>s+q.x,0)/p.length,y:p.reduce((s,q)=>s+q.y,0)/p.length,
    far:p.length>1?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0}}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button)return
    if(!fingers.size)moved=0
    fingers.set(e.pointerId,point(e))
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    const p=point(e)
    if(!fingers.has(e.pointerId)){if(tool==='read'&&e.pointerType==='mouse')town.lens(p.x,p.y);return}
    const a=middle()
    fingers.set(e.pointerId,p)
    const b=middle(),dx=b.x-a.x,dy=b.y-a.y
    moved+=Math.hypot(dx,dy)+Math.abs(b.far-a.far)
    // A tap trembles. Six pixels is a drag.
    if(moved<6)return
    const across=Math.min(canvas.clientWidth,900)
    town.orbit(-dx/across*Math.PI,dy/across*Math.PI)
    if(a.far&&b.far)town.zoom(b.far/a.far,b.x,b.y)
    if(tool==='read'&&e.pointerType==='mouse')town.lens(p.x,p.y)
  })
  const release=(e:PointerEvent)=>{
    if(!fingers.delete(e.pointerId)||fingers.size||moved>=6||e.type==='pointercancel')return
    const p=point(e)
    if(tool==='read')town.lens(p.x,p.y)
    take(town.pick(p.x,p.y))
  }
  canvas.addEventListener('pointerup',release)
  canvas.addEventListener('pointercancel',release)
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    const p=point(e),lines=e.deltaMode===1?16:1
    town.zoom(Math.exp(-e.deltaY*lines*(e.ctrlKey?.01:.0016)),p.x,p.y)
  },{passive:false})
  function take(found:Picked|undefined){
    if(!found)return
    if(found.kind==='line')show(found.line)
    else if(found.kind==='word')toggle(found.id)
    else if(found.id!==lifted)lift(found.id)
  }

  // Shortcuts belong to the desk. Anything being typed or slid keeps its keys.
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing)return
    const at=e.composedPath()[0] as HTMLElement
    if(e.key==='Escape'){e.preventDefault();back();return}
    if(e.altKey||e.metaKey||e.ctrlKey||at.matches?.('input:not([type=range]),select'))return
    const press=at.matches?.('button,a')&&(e.key===' '||e.key==='Enter'),arrows=e.key.startsWith('Arrow')
    if(press||(arrows&&at.matches?.('input')))return
    const step=e.shiftKey?.3:.1
    switch(e.key){
      case 'ArrowLeft':town.orbit(-step,0);break
      case 'ArrowRight':town.orbit(step,0);break
      case 'ArrowUp':town.orbit(0,step/2);break
      case 'ArrowDown':town.orbit(0,-step/2);break
      case '+':case '=':town.zoom(1.12);break
      case '-':case '_':town.zoom(1/1.12);break
      case '1':case '2':case '3':case '4':if(!town.flat)pick(tools[+e.key-1].id);break
      case ' ':if(!e.repeat)button('play').click();break
      case 'Enter':if(at!==canvas||e.repeat)return;take(town.pick());break
      default:return
    }
    e.preventDefault()
  },{signal})
  // Chrome's back gesture and WebKit's Escape both arrive here instead.
  const dialog=(root.host as HTMLElement).closest('dialog')
  dialog?.addEventListener('cancel',e=>{
    if(e.target!==dialog||!e.cancelable)return
    e.preventDefault();back()
  },{signal})

  // ---- the sheet on a phone
  const grip=button('grip'),upright=matchMedia('(max-aspect-ratio:1/1)')
  let rest=1,held:{y:number,h:number,far:number}|undefined
  // Out of the way, the usual height, and tall enough for the whole poem.
  const stopsAt=()=>{const h=desk.clientHeight;return [Math.min(150,h*.28),h*(h<700?.44:.46),h*.76]}
  function pull(to:number){
    rest=to
    desk.style.setProperty('--sheet',stopsAt()[to]+'px')
    grip.setAttribute('aria-expanded',String(to>0))
    const label=to?'Show more of the town':'Show the poem'
    grip.setAttribute('aria-label',label);grip.title=label
    layout()
  }
  grip.addEventListener('pointerdown',e=>{
    grip.setPointerCapture(e.pointerId)
    held={y:e.clientY,h:paper.clientHeight,far:0}
  })
  grip.addEventListener('pointermove',e=>{
    if(!held)return
    held.far=Math.max(held.far,Math.abs(e.clientY-held.y))
    const [low,,high]=stopsAt()
    desk.style.setProperty('--sheet',Math.max(low,Math.min(high,held.h+held.y-e.clientY))+'px')
    layout()
  })
  grip.addEventListener('pointerup',()=>{
    if(!held)return
    const far=held.far;held=undefined
    if(far<6)return
    const h=paper.clientHeight,all=stopsAt()
    pull(all.reduce((best,v,i)=>Math.abs(v-h)<Math.abs(all[best]-h)?i:best,0))
    slid=performance.now()
  })
  grip.addEventListener('pointercancel',()=>{held=undefined;pull(rest)})
  let slid=0
  grip.onclick=()=>{if(performance.now()-slid>80)pull(rest?0:1)}

  // ---- where everything is
  let planned=0
  function layout(){
    if(planned)return
    planned=requestAnimationFrame(()=>{
      planned=0
      if(signal.aborted)return
      const w=desk.clientWidth,h=desk.clientHeight
      if(!w||!h)return
      const tall=upright.matches,top=root.querySelector('header')!.getBoundingClientRect().bottom
      const left=tall?0:paper.getBoundingClientRect().right
      const wide=!tall&&w>1180
      const right=!stages.hidden&&wide?stages.getBoundingClientRect().left:w
      desk.style.setProperty('--taken',(!stages.hidden&&wide?w-right:0)+'px')
      const bottom=bench.getBoundingClientRect().top
      town.resize(w,h,Math.min(2,devicePixelRatio,Math.sqrt(1920*1200/(w*h))),
        {left,top,width:Math.max(80,right-left),height:Math.max(80,bottom-top)})
    })
  }
  const watch=new ResizeObserver(()=>{if(upright.matches&&!held)pull(rest);else layout()})
  watch.observe(desk)
  // A phone's keyboard covers the bottom of the window without resizing it.
  const visual=window.visualViewport
  const typing=()=>{
    const covered=root.activeElement===line&&visual?Math.max(0,window.innerHeight-visual.height-visual.offsetTop):0
    desk.style.bottom=covered>80?covered+'px':''
  }
  visual?.addEventListener('resize',typing,{signal})
  visual?.addEventListener('scroll',typing,{signal})
  line.addEventListener('blur',typing)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)halt()
    town.awake(!document.hidden)
  },{signal})
  reduce.addEventListener('change',()=>town.still(reduce.matches),{signal})

  // ---- the picture
  const picture=find<HTMLImageElement>('picture')
  picture.src=resource('opus/room/still.webp')
  function settle(next:Town){
    if(playing)halt()
    town.dispose()
    town=next
    desk.classList.toggle('flat',town.flat)
    desk.classList.toggle('live',!town.flat)
    canvas.tabIndex=town.flat?-1:0
    if(town.flat){
      canvas.setAttribute('role','img')
      canvas.setAttribute('aria-label','The finished paper town on Skunky’s desk, with Skunky holding out the pencil.')
      for(const [,el] of switches)el.replaceWith(...el.childNodes)
      switches.clear()
      // Nobody can bring a word back now, or stop the rain.
      for(const id of words)kept.add(id)
      sound?.keep(kept)
      pick('build',false)
      lift(undefined)
      find('help').textContent='This browser can’t fold the town, so here is a picture of it.'
      return
    }
    town.still(reduce.matches)
    town.tool(tool)
    for(const id of words)if(!kept.has(id))town.toggle(id,false)
    if(line.value)type(line.value)
    // The slider may have moved while the picture was on its way.
    if(parked)town.seek(from)
    layout()
  }
  async function begin(){
    const test=document.createElement('canvas').getContext('webgl2'),able=!!test
    test?.getExtension('WEBGL_lose_context')?.loseContext()
    if(!able)return settle(still({frame}))
    const {open}=await import('./view.ts')
    if(signal.aborted)return
    const next=await open(canvas,{film:find<HTMLCanvasElement>('film'),reduced:reduce.matches,url:resource,frame,
      lost(){if(!signal.aborted)settle(still({frame}))}})
    if(signal.aborted)next.dispose()
    else settle(next)
  }

  hush(document.getElementById('sound')?.getAttribute('aria-label')==='Enable sound')
  controls();mark(0);slide(amount)
  pick('build',false)
  if(upright.matches)pull(1)
  else layout()
  if(navigator.userActivation?.hasBeenActive)void wake()
  button('close').focus({preventScroll:true})
  begin().catch(e=>{
    if(signal.aborted)return
    console.error(e)
    settle(still({frame}))
  })

  return ()=>{
    halt()
    stop.abort()
    watch.disconnect()
    clearTimeout(thinking);clearTimeout(again)
    cancelAnimationFrame(planned);cancelAnimationFrame(opening)
    town.dispose()
    sound?.dispose()
  }
}
