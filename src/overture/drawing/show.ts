// The paused picture, drawn once more from the first stroke while somebody watches. A script of its
// own: nobody has it before asking (offer.ts).
//
// The film draws the moment a last time while every call is written down (tape.ts), and a second
// canvas over the film plays them (reel.ts). The film itself stands below it all the while. Before
// anything is shown, the end of the drawing is held against the film's own picture. Where a browser
// doesn't get there, nobody sees any of it.
import type {Remote} from '../player.ts'
import {type Tape,CardDraw,Paint,record} from './tape.ts'
import {type Facts,Reel} from './reel.ts'

const long=9000,rests=2600
const number=(n:number)=>n.toLocaleString('en-US')
const some=(n:number,one:string,more=one+'s')=>number(n)+' '+(n===1?one:more)
const frame=()=>new Promise(requestAnimationFrame)

export type Refusal='few'|'fails'|'new'
export interface Drawing{
  // `stopped` is for graphics that are gone: the film sees to its picture itself.
  shut(stopped?:boolean):void,
  key(e:KeyboardEvent):boolean}
interface Host{
  theater:HTMLElement,film:Remote,still:boolean
  // The canvas that shows the film now.
  shown():HTMLCanvasElement
  // Somebody left, or something else took the screen before it was ready.
  gone():boolean
  closed(byHand:boolean):void
}

// How long the film takes for this picture here, until the card has finished it.
function takes({film,shown}:Host){
  const dot=document.createElement('canvas');dot.width=dot.height=1
  const c=dot.getContext('2d',{willReadFrequently:false})!,times:number[]=[]
  const done=()=>{c.drawImage(shown(),0,0,1,1);c.getImageData(0,0,1,1)}
  done()
  for(let i=0;i<7;i++){const at=performance.now();film.again();done();times.push(performance.now()-at)}
  dot.width=dot.height=0
  return times.sort((a,b)=>a-b)[3]
}
// The same picture, but for a few dots at the edges of shapes that a card may round differently. A
// stroke that is missing is further off than that.
function same(a:HTMLCanvasElement,b:HTMLCanvasElement){
  if(a.width!==b.width||a.height!==b.height)return false
  const read=(c:HTMLCanvasElement,y:number,h:number)=>{
    const el=document.createElement('canvas');el.width=c.width;el.height=h
    const q=el.getContext('2d',{alpha:false,willReadFrequently:true})!
    q.drawImage(c,0,-y)
    const {data}=q.getImageData(0,0,c.width,h);el.width=el.height=0
    return data
  }
  let off=0
  // In strips, for a tablet has little room for two whole pictures more.
  for(let y=0;y<a.height;y+=256){
    const h=Math.min(256,a.height-y),p=read(a,y,h),q=read(b,y,h)
    for(let i=0;i<p.length;i++)if(Math.abs(p[i]-q[i])>24)off++
  }
  return off<a.width*a.height/20000
}
const working=(tape:Tape)=>tape.calls.reduce((n,c)=>n+Number(c.kind===Paint||c.kind===CardDraw),0)

export async function show(host:Host):Promise<Drawing|Refusal|undefined>{
  const {film,shown}=host,root=shown()
  const cover=document.createElement('canvas'),view=document.createElement('canvas')
  let reel:Reel|undefined,tape:Tape|undefined,over=false,fresh=false
  // Everything goes, and the film draws its moment as it always does.
  const free=(stopped=false)=>{
    if(over)return
    over=true
    // On the card the last thing drawn may be half a picture, so its whole one comes first.
    try{if(!stopped&&reel?.borrowed)reel.show(1)}catch{/* The film draws next. */}
    reel?.free()
    try{if(!stopped)film.again()}finally{cover.remove();view.remove();cover.width=cover.height=view.width=view.height=0}
  }
  const fail=(why?:Refusal)=>{free();return fresh?'new':why}
  // Something the picture still waited for has come, and the film draws it in a moment.
  const news=()=>{fresh=true;free()}
  window.addEventListener('backdropready',news,true)
  try{
    // A second time, as the player does: the first picture in Chrome can lack a hair.
    if(!film.again())return fail('fails')
    let ms:number|undefined=takes(host),drew=false
    tape=record(root,()=>{drew=film.again()})
    if(!drew)return fail('fails')
    if(working(tape)<4&&!tape.sheets[tape.root]?.gl){
      // Some scenes keep a finished picture and only lay it down. In another size they draw it anew.
      // The graphics card keeps none. The last picture of the credits is one surface there, and
      // another size would only have it prepared again, each time somebody tries.
      const {width,height}=root
      ms=undefined
      film.again(width+2,height)
      tape=record(root,()=>{film.again(width,height)})
    }
    if(tape.root<0||shown()!==root)return fail('fails')
    cover.width=root.width;cover.height=root.height
    cover.getContext('2d',{alpha:false})!.drawImage(root,0,0)
    // Exactly where the film's own canvas lies.
    const place=getComputedStyle(root)
    for(const el of [view,cover]){
      el.className='drawn';el.setAttribute('aria-hidden','true')
      Object.assign(el.style,{left:root.offsetLeft+'px',top:root.offsetTop+'px',width:root.offsetWidth+'px',height:root.offsetHeight+'px',objectFit:place.objectFit})
      const edge=place.getPropertyValue('-webkit-box-reflect')
      if(edge&&edge!=='none')el.style.setProperty('-webkit-box-reflect',edge)
    }
    root.after(view,cover)
    reel=new Reel(tape,view)
    if(reel.seen.length<5)return fail('few')
    await frame()
    if(fresh||host.gone())return fail()
    for(const _ of reel.measure()){await frame();if(fresh||host.gone())return fail()}
    reel.show(1)
    if(!same(view,cover))return fail('fails')
    return open(host,reel,view,cover,root,ms,free)
  }catch(e){
    console.warn('This picture can’t be shown being drawn',e)
    return fail('fails')
  }finally{window.removeEventListener('backdropready',news,true)}
}

const changes=['resize','fullscreenchange','backdropready']
const icons={
  play:'<path d="M8 5.2V18.8L19 12Z" fill="currentColor"/>',
  pause:'<path d="M7 5H10.4V19H7ZM13.6 5H17V19H13.6Z" fill="currentColor"/>',
  again:'<path d="M5.2 12A6.9 6.9 0 1 0 7.6 6.8M7.9 2.9V7.2H12.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
}
function line(f:Facts,ms?:number){
  const list:string[]=[]
  if(f.pictures)list.push(some(f.pictures,'painted piece'))
  if(f.card)list.push(some(f.card,'step')+' on the graphics card',some(Math.round(f.triangles),'triangle'))
  if(ms!==undefined)list.push('The film draws it in '+(ms<1?'less than 1':ms<10&&ms%1?ms.toFixed(1):Math.round(ms))+' ms on this device')
  return list
}

function open(host:Host,reel:Reel,view:HTMLCanvasElement,cover:HTMLCanvasElement,root:HTMLCanvasElement,ms:number|undefined,free:(stopped?:boolean)=>void):Drawing{
  const {theater,film,still}=host,{steps}=reel.facts
  const box=document.createElement('div')
  box.id='drawing';box.setAttribute('role','group');box.setAttribute('aria-label','This picture being drawn')
  box.innerHTML='<input type="range" min="0" max="1000" step="1" aria-label="How far it is drawn"><div><button id="draws"></button><output aria-hidden="true"></output><button id="undraw">Back to the film</button></div><p role="status"></p>'
  const rail=box.querySelector('input')!,button=box.querySelector('button')!,count=box.querySelector('output')!,facts=box.querySelector('p')!
  const leave=box.querySelector<HTMLButtonElement>('#undraw')!
  let at=still?1:0,drawn=-1,going=false,was=0,next=0,rest=0,touched=still,done=false
  function icon(){
    const name=going?'pause':at>=1?'again':'play',label=going?'Pause':at>=1?'Draw it again':'Go on drawing'
    if(button.dataset.is===name)return
    button.dataset.is=name;button.setAttribute('aria-label',label);button.title=label
    button.innerHTML='<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'
  }
  function paint(){
    if(at===drawn)return
    drawn=at
    try{reel.show(at)}catch(e){console.warn(e);shut();return}
    const n=number(at>=1?steps:reel.begun(at))
    rail.value=String(Math.round(at*1000));rail.style.setProperty('--amount',at*100+'%')
    count.textContent=n+' of '+some(steps,'step')
    // While it runs, a screen reader isn't told every step.
    if(!going||at>=1)rail.setAttribute('aria-valuetext',count.textContent)
  }
  function tick(now:number){
    next=0
    if(going){
      // A picture that took long doesn't make the drawing jump.
      at=Math.min(1,at+Math.min(100,now-was)/long);was=now
      if(at>=1){going=false;if(!touched)rest=window.setTimeout(()=>{if(!box.contains(document.activeElement)||!document.activeElement!.matches(':focus-visible'))shut()},rests)}
    }
    paint();if(done)return
    icon()
    if(going)next=requestAnimationFrame(tick)
  }
  const ask=()=>{next||=requestAnimationFrame(tick)}
  function run(on:boolean){
    clearTimeout(rest)
    if(on&&at>=1)at=0
    going=on;was=performance.now();ask()
  }
  // By hand. From then on it stays until somebody leaves.
  function to(q:number){touched=true;clearTimeout(rest);going=false;at=Math.max(0,Math.min(1,q));ask()}
  const toggle=()=>{touched=true;run(!going)}
  function shut(byHand=false,stopped=false){
    if(done)return
    done=true
    cancelAnimationFrame(next);clearTimeout(rest)
    for(const e of changes)window.removeEventListener(e,away,true)
    document.removeEventListener('visibilitychange',hidden)
    root.removeEventListener('webglcontextlost',stop)
    plays.disconnect()
    document.body.classList.remove('drawing')
    free(stopped)
    film.stay(false)
    host.closed(byHand||box.contains(document.activeElement))
    box.remove()
  }
  const away=()=>shut(),stop=()=>shut(false,true),hidden=()=>{if(document.hidden)shut()}
  rail.oninput=()=>to(Number(rail.value)/1000)
  button.onclick=toggle;view.onclick=cover.onclick=toggle
  leave.onclick=()=>shut(true)
  // The page behind it has another size now, or its graphics are gone. The film sees to that itself.
  // Ahead of the film's own listeners.
  for(const e of changes)window.addEventListener(e,away,true)
  document.addEventListener('visibilitychange',hidden)
  root.addEventListener('webglcontextlost',stop)
  view.addEventListener('contextlost',stop)
  // A headset's button, say, can start the film from outside.
  const plays=new MutationObserver(()=>{if(film.playing())shut()})
  plays.observe(document.body,{attributeFilter:['data-state']})
  facts.innerHTML=line(reel.facts,ms).map(s=>'<span>'+s+'</span>').join(' ')
  film.stay(true)
  document.body.classList.add('drawing')
  theater.append(box)
  paint();icon()
  button.focus({preventScroll:true})
  // The finished picture goes, and what is below it is empty.
  if(still){cover.remove();cover.width=cover.height=0}
  else{
    void cover.offsetWidth
    cover.classList.add('goes')
    setTimeout(()=>{cover.remove();cover.width=cover.height=0;if(!done&&!touched)run(true)},650)
  }
  return {
    shut:(stopped=false)=>shut(false,stopped),
    key(e){
      if(e.altKey||e.metaKey||e.ctrlKey)return false
      const step={ArrowRight:.02,ArrowUp:.02,ArrowLeft:-.02,ArrowDown:-.02,PageUp:.1,PageDown:-.1}[e.key]
      const press=document.activeElement instanceof HTMLButtonElement&&document.activeElement.matches(':focus-visible')
      if(step)to(at+step)
      else if(e.key==='Home'||e.key==='End')to(Number(e.key==='End'))
      else if(e.key==='Escape'||e.key.toLowerCase()==='d'){if(!e.repeat)shut(true)}
      else if(e.key===' '||e.key.toLowerCase()==='k'){if(press&&e.key===' ')return true;if(!e.repeat)toggle()}
      // Tab, Enter and the volume are what they always are. Any other key belongs to the film.
      else{if(e.key.length===1&&e.key.toLowerCase()!=='m')shut();return false}
      e.preventDefault()
      return true
    }
  }
}
