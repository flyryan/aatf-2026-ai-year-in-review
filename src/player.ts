import {Gallery} from './gallery.ts'
import {clocksAt} from './content/story.ts'
import { $, $$, art, clock, icon, toast } from './ui.ts'
import { duration,covered,months,chapters,starts,locate,lastDate } from './content/story.ts'
import { Director } from './stage/director.ts'
import { Narrator } from './narrator.ts'
import { type Page,type Inputs } from './stage/frame.ts'
import { sat } from './stage/math.ts'
import { Drawer,titles,type Panel,type Preferences } from './drawers.ts'
import { Score } from './score.ts'

const initial=():Inputs=>({x:0,y:0,tap:-1,rain:null,adaptor:null,tilt:null})
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const prefs:Preferences={sound:true,motion:!reduce.matches,rate:1,manual:false}
const wrap=$('#show')
const narration=new Narrator()
const drawer=new Drawer()
const audio=new Score()
const gallery=new Gallery(()=>open('archive'),()=>{dirty=true})
const film=new Director(()=>dirty=true)
let page:Page='home',time=0,running=false,dirty=true
let input=initial(),pointer={x:0,y:0},chapter=-1,last=0,lastDraw=0,lastHidden=0
let resume=false,dragging=false,dragResume=false,jumped=-1,activeHash=''
let motionChosen=false,slow=0,speedSamples=0
const root=document.documentElement
const button=(id:string)=>$<HTMLButtonElement>('[data-do="'+id+'"]')
function size(){dirty=true}
function syncSound(){
 const dt=$('#sound')
 const name=prefs.sound?'Sound on':'Sound off'
 dt.setAttribute('aria-pressed',String(prefs.sound));dt.setAttribute('aria-label',name)
 dt.title=name+' (M)'
 $('#sound span:last-child').textContent=name
}
function showControls(){
 lastHidden=performance.now()
 wrap.classList.remove('compact')
}
function toggle(play:boolean){
 running=play&&page==='story'
 if(!running||!prefs.sound)audio.stop()
 else audio.unlock()
 narration.button(running)
 if(!running)showControls()
 last=0;dirty=true
}
function close(continuePlayback=true){
 const should=resume&&continuePlayback
 resume=false;drawer.el.close()
 if(should&&!document.hidden)toggle(true)
 dirty=true
}
function open(id:Panel){
 if(!drawer.el.open){resume=running;toggle(false)}
 drawer.show(id,page==='home'?-1:locate(time).index,prefs)
}
function go(to:number,play=running,direct=true){
 if(drawer.el.open)close(false)
 time=Math.max(0,Math.min(duration,to))
 page=time>=duration?'end':'story'
 input=initial();chapter=locate(time).index
 jumped=direct?chapter:-1
 audio.stop()
 showControls()
 toggle(play)
}
function start(){
 if(drawer.el.open)close(false)
 if(prefs.sound)audio.unlock()
 go(0,true,false)
}
function home(){
 if(drawer.el.open)close(false)
 page='home';time=0;input=initial();chapter=-1
 toggle(false);showControls()
}
function step(dir:number){
 const next=page==='home'?1:page==='end'?12:locate(time).index+dir
 if(next<0){home();return}
 go(starts[next]??duration,running||page==='home')
}
function playPause(){
 if(page==='story'){
   if(!running&&locate(time).local<1.1)jumped=locate(time).index
   toggle(!running)
 }else start()
}
function reset(){
 dirty=true
 const id=location.hash.slice(1)
 const index=chapters.findIndex(c=>c.key===id)
 if(index>=0){go(starts[index],false);return}
 if(id==='fermat'){go(starts[11]+clocksAt,false);return}
 if(id==='end'){go(duration);return}
 if(id==='covers'){gallery.open(prefs.motion);return}
 if(id in titles&&Object.hasOwn(titles,id)){open(id as Panel);return}
 home()
}
function address(){
 const key=page==='home'?'':page==='end'?'end':chapter===11&&time>=starts[11]+clocksAt?'fermat':chapters[chapter].key
 if(key!==activeHash&&!dragging){
   activeHash=key
   const hash=key?'#'+key:''
   try{history.replaceState(null,'',location.pathname+location.search+hash)}catch{/* file viewers may restrict history */}
 }
}

function frame(now:number){
 requestAnimationFrame(frame)
 if(document.hidden||drawer.el.open||gallery.el.open)return
 const ambient=page==='home'&&prefs.motion
 const animated=running||input.tap>=0||ambient
 if(!dirty&&!animated)return
 if(ambient&&!dirty&&now-lastDraw<32)return
 const elapsed=last?Math.max(0,(now-last)/1000):0
 last=now
 if(running&&page==='story'){
   if(elapsed>.029&&elapsed<.18)slow++
   if(++speedSamples>96){
     if(slow>51&&film.quality>.82){
        film.quality=Math.min(film.quality,devicePixelRatio)*.79
        film.width=0
     }
     slow=speedSamples=0
   }
   let next=time+Math.min(elapsed,.2)*prefs.rate
   const nextChapter=starts[chapter+1]
   if(nextChapter&&next>=nextChapter&&prefs.manual){
     next=nextChapter
     toggle(false)
   }
   time=Math.min(next,duration)
   if(time>=duration){
     page='end';toggle(false)
   }
   const index=locate(time).index
   if(chapter!==index){input=initial();chapter=index}
 }
 if(input.tap>=0){input.tap+=Math.min(elapsed,.06);if(input.tap>2.45)input.tap=-1}
 const mx=prefs.motion?pointer.x:0,my=prefs.motion?pointer.y:0
 input.x+=(mx-input.x)*.11;input.y+=(my-input.y)*.11
 if(document.fullscreenElement&&running&&now-lastHidden>3100)wrap.classList.add('compact')
 const point=locate(time)
 if(!prefs.motion&&running&&!dirty&&point.elapsed>.075&&now-lastDraw<90)return
 const f=film.frame(page,time,prefs.motion,running,input,now/1000)
 narration.draw(f,dragging,jumped===chapter&&point.local<1.1,!film.failed)
 if(running&&prefs.sound)audio.sync(f,prefs.rate)
 address()
 lastDraw=now;dirty=false
}

async function full(){
 try{
   if(!document.fullscreenElement)await root.requestFullscreen()
   else await document.exitFullscreen()
 }catch{toast('Fullscreen is unavailable in this browser.')}
}
function updateFull(){
 const mode=Boolean(document.fullscreenElement),el=button('full')
 el.innerHTML=icon(mode?'exit':'full')
 el.setAttribute('aria-label',mode?'Exit fullscreen':'Enter fullscreen')
 el.title=(mode?'Exit fullscreen':'Fullscreen')+' (F)'
 showControls();dirty=true
}
function applyPreference(id:string,el:HTMLElement){
 if(id==='rate')prefs.rate=Number(el.dataset.rate)
 if(id==='motion'){
    motionChosen=true;prefs.motion=!prefs.motion
    input.tap=-1
    document.body.classList.toggle('still',!prefs.motion)
 }
 if(id==='manual')prefs.manual=!prefs.manual
 if(id==='sound'){
   prefs.sound=!prefs.sound;syncSound()
   if(!prefs.sound)audio.stop()
   else {audio.unlock();if(running)audio.click()}
 }
 if(drawer.el.open&&drawer.el.dataset.panel==='options'){
    for(const item of $$<HTMLButtonElement>('[data-rate]'))item.setAttribute('aria-pressed',String(Number(item.dataset.rate)===prefs.rate))
    for(const k of ['motion','manual','sound'] as const)$('[data-do="'+k+'"]',drawer.panel).setAttribute('aria-checked',String(k==='motion'?!prefs[k]:prefs[k]))
 }
 dirty=true
}
function tap(){
 input.tap=0
 if(prefs.sound){audio.unlock();audio.click()}
 dirty=true
}
function action(id:string,el:HTMLElement){
 showControls()
 if(id==='close')close()
 else if(id==='globe'){toggle(false);gallery.open(prefs.motion,page==='end'?covered-1:0)}
 else if(id==='start')start()
 else if(id==='home')home()
 else if(id==='play')playPause()
 else if(id==='next')step(1)
 else if(id==='prev')step(-1)
 else if(id==='full')void full()
 else if(Object.hasOwn(titles,id))open(id as Panel)
 else if(id==='jump')go(starts[Number(el.dataset.ch)],true,false)
 else if(id==='race')go(starts[11]+clocksAt,true)
 else if(id==='tap')tap()
 else if(id==='standard'||id==='adapter'){
    input.adaptor=id==='adapter'
    if(prefs.sound){audio.unlock();audio.click()}
 }else applyPreference(id,el)
 dirty=true
}
document.addEventListener('click',e=>{
 if(gallery.el.open)return
 const target=e.target as HTMLElement
 const el=target.closest<HTMLElement>('[data-do]')
 if(el){action(el.dataset.do!,el);return}
 if(drawer.el.open){
    if(target===drawer.el){
       const r=drawer.el.getBoundingClientRect()
       if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
    }
    return
 }
 if(target.closest('a,input,button,label,header,#transport,#interaction'))return
 if(page==='home'&&target===wrap)start()
 else if(page==='story'&&target===wrap){
    if(chapter===3&&prefs.motion)tap()
    else playPause()
 }
})
drawer.el.addEventListener('cancel',e=>{e.preventDefault();close()})
// WebKit and Chromium otherwise use Escape to clear a focused search field.
drawer.el.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!e.isComposing){
  e.preventDefault()
  e.stopPropagation()
  close()
 }
})
$('.skip').onclick=e=>{e.preventDefault();open('transcript')}
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||drawer.el.open||gallery.el.open||e.metaKey||e.altKey||e.ctrlKey)return
 const el=e.target as HTMLElement
 if(el.matches('input,select,textarea'))return
 showControls()
 const k=e.key.toLowerCase()
 if(k===' '&&el.matches('button:focus-visible,a:focus-visible')&&document.activeElement===el)return
 if(k===' '||k==='k')playPause()
 else if(k==='arrowleft')step(-1)
 else if(k==='arrowright')step(1)
 else if(k==='home')home()
 else if(k==='end')go(duration,false)
 else if(k==='s')open('sources')
 else if(k==='m')applyPreference('sound',button('sound'))
 else if(k==='c')open('chapters')
 else if(k==='f'&&document.fullscreenEnabled)void full()
 else return
 e.preventDefault()
})

const scrub=narration.slider
scrub.addEventListener('pointerdown',e=>{
 dragging=true;dragResume=running
 scrub.setPointerCapture(e.pointerId)
 toggle(false)
})
function release(){
 if(!dragging)return
 dragging=false
 if(dragResume)toggle(true)
 dirty=true
 narration.scrub.classList.remove('preview')
}
scrub.addEventListener('pointerup',release)
scrub.addEventListener('pointercancel',release)
scrub.addEventListener('lostpointercapture',release)
scrub.addEventListener('input',()=>{
 // Keep the control in the DOM until the gesture has ended.
 go(Math.min(duration-(dragging?.001:0),Number(scrub.value)),running)
})
scrub.addEventListener('change',()=>{
 if(Number(scrub.value)>=duration&&!dragging)go(duration,false)
})
scrub.addEventListener('pointermove',e=>{
 const box=scrub.getBoundingClientRect()
 const x=e.clientX-box.x,t=sat(x/box.width)*duration
 const tip=$('#tip')
 tip.textContent=months[locate(t).index]+' · '+clock(t)
 tip.style.left=Math.max(72,Math.min(box.width-72,x))+'px'
 narration.scrub.classList.add('preview')
})
scrub.addEventListener('pointerleave',()=>narration.scrub.classList.remove('preview'))
document.addEventListener('input',e=>{
 const el=e.target as HTMLInputElement
 if(el.id==='tilt'||el.id==='rain'){
   input[el.id]=Number(el.value)/100
   dirty=true
 }
})
wrap.addEventListener('pointermove',e=>{
 showControls()
 if(e.pointerType==='mouse'){
   pointer={x:e.clientX/innerWidth*2-1,y:e.clientY/innerHeight*2-1}
 }
})
wrap.addEventListener('pointerdown',showControls)
wrap.addEventListener('pointerleave',()=>pointer={x:0,y:0})
document.addEventListener('fullscreenchange',updateFull)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){dragResume=resume=false;toggle(false)}
 dirty=true
})
window.addEventListener('hashchange',reset)
window.addEventListener('resize',size)
reduce.addEventListener('change',e=>{if(!motionChosen)prefs.motion=!e.matches;dirty=true})
root.style.setProperty('--cover','url('+art('cover')+')')
root.style.setProperty('--portrait','url('+art('portrait')+')')
root.style.setProperty('--atlas','url('+art('atlas')+')')
$$('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon!))
$('#runtime').textContent=clock(duration)
$('.count').textContent=covered+' days'
$('#epilogue').textContent=covered+' days of AI News Daily, from January 1 through '+lastDate+'. Pick a day and see what else happened.'
button('full').hidden=!document.fullscreenEnabled
syncSound()
film.prefetch(0)
reset()
requestAnimationFrame(frame)
void document.fonts.ready.then(size)
