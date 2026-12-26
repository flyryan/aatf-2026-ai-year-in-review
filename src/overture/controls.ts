// What the player offers beside Play and its scrubber: the months on the rail, the name of the
// one that plays, a list of every story, the speed, more keys, and a way back after a jump.
// Whatever is only wanted by some waits in a script of its own (guide/open.ts).
import {called,clock,dots,enough,far,faster,find,indexAt,lasting,losable,months,neighbour,notches,place,plain,rated,speeds,spoken,stories,wayBack,withParts,type Part,type Story} from './places.ts'
import type {Remote,Controls} from './player.ts'
import {small} from './peek.ts'
import {emptied} from './kept.ts'

type Guide=ReturnType<typeof import('./guide/open.ts').guide>
export interface Host{
  months:ReturnType<typeof months>,stories:Story[]
  time():number
  play(t:number):void
  close(back?:boolean):void
  // Draw the film's own small picture of this second, now or as soon as there is time for it.
  picture(canvases:readonly {at:number,canvas:HTMLCanvasElement}[],leap?:boolean):void
  length:number
  emptied:typeof emptied
  lasting:typeof lasting,clock:typeof clock,indexAt:typeof indexAt,find:typeof find,plain:typeof plain
}

// The site keeps the list in a file of its own and names it in the page. Everywhere else it is
// already part of the script.
const apart=typeof document==='undefined'?undefined:document.querySelector<HTMLMetaElement>('meta[name="film-guide"]')?.content
let coming:Promise<typeof import('./guide/open.ts')>|undefined,tries=0
const fetchGuide=()=>coming??=(import.meta.env.VITE_TOWN_APART
  ?import(/* @vite-ignore */ new URL(apart!,location.href).href+(tries?'?retry='+tries:'')) as Promise<typeof import('./guide/open.ts')>
  :import('./guide/open.ts')).catch(e=>{coming=undefined;tries++;throw e})

// Where somebody left the film, for the next visit on the same device. A browser may keep nothing.
const key='aatf-2026-place'
const recall=()=>{try{return localStorage.getItem(key)}catch{return null}}
const remember=(t:number)=>{try{if(t)localStorage.setItem(key,t.toFixed(2));else localStorage.removeItem(key)}catch{/* Then it begins at the beginning. */}}

export function controls(parts:readonly Part[]=[]){
  const by=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T
  const page=document.body,theater=by('theater'),screen=by('screen'),bar=by('bar'),rail=by<HTMLInputElement>('position')
  const year=months(by<HTMLSelectElement>('month')),length=Number(rail.max)
  let all:Story[]|undefined
  const told=()=>all??=withParts(stories(by('reader')),parts)
  const month=(t:number)=>year[indexAt(year,t)].name
  // The first month and what follows the last. The next visit goes on between them.
  const first=year[1].at,last=document.querySelector('[data-ending]')?year.at(-1)!.at:length-5
  let film:Remote|undefined,jump:((t:number)=>void)|undefined

  rail.style.setProperty('--months',notches(year.map(m=>m.at),length))
  rail.style.setProperty('--films',dots(parts.filter(p=>p.film).map(p=>p.at),length))

  // ---- the name of the month, which opens the list
  const now=document.createElement('button')
  now.id='now';now.title='Chapters (C)'
  now.setAttribute('aria-haspopup','dialog');now.setAttribute('aria-expanded','false')
  now.innerHTML='<span></span><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 8L6 4L10 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  by('info').before(now)
  let named=''
  function name(t:number){
    const next=month(t)
    if(next===named)return
    named=next
    // Where the bar is short, the first letters stand for it, as on the cover.
    const short=next==='Opening'?4:3,rest=document.createElement('span')
    rest.className='suffix';rest.textContent=next.slice(short)
    now.firstElementChild!.replaceChildren(next.slice(0,short),rest)
    now.setAttribute('aria-label',next+', chapters')
  }

  // ---- one thing at a time lies over the film
  let over:{el:HTMLElement,from:HTMLElement,close():void}|undefined
  const spit=()=>{for(const event of ['click','pointerdown','pointercancel'])window.removeEventListener(event,event==='click'?swallow:spit,true)}
  const swallow=(e:Event)=>{if(e.target===screen){e.preventDefault();e.stopImmediatePropagation()}spit()}
  // A press beside it closes it, and does nothing else to the film. The bar stays in reach.
  function beside(e:PointerEvent){
    const at=e.target as Node
    if(!over||over.el.contains(at)||over.from.contains(at)||over.el!==menu&&(bar.contains(at)||by('modes').contains(at)))return
    // No click follows a swipe or a press of the other button. The next press is a new one.
    if(at===screen){
      window.addEventListener('click',swallow,true)
      for(const event of ['pointerdown','pointercancel'])window.addEventListener(event,spit,true)
    }
    shut(false)
  }
  function shut(back=true){
    if(!over)return
    const {el,from,close}=over
    over=undefined
    window.removeEventListener('pointerdown',beside,true)
    from.setAttribute('aria-expanded','false')
    // A picture that is clicked takes the focus from the list, and nobody has to give it back.
    if(back&&el.contains(document.activeElement))from.focus({preventScroll:true})
    close()
    film!.stay(false)
  }
  function cover(el:HTMLElement,from:HTMLElement,close:()=>void){
    shut(false)
    over={el,from,close}
    from.setAttribute('aria-expanded','true')
    window.addEventListener('pointerdown',beside,true)
    film!.stay(true)
  }

  // Whoever chose something with the keyboard goes on from the film. On a button of the bar the
  // focus would keep the bar in the picture.
  theater.tabIndex=-1
  const rest=(left:HTMLElement)=>{if(left.contains(document.activeElement))theater.focus({preventScroll:true})}

  // ---- the list of the film
  let guide:Guide|undefined,visit=0
  async function chapters(search=false){
    if(!film||page.dataset.state==='poster')return
    if(over&&over.el===guide?.el){
      if(search)guide.search()
      else shut()
      return
    }
    const id=++visit
    try{
      const {guide:make}=await fetchGuide()
      if(id!==visit||document.querySelector('dialog[open]'))return
      if(!guide){
        guide=make({months:year,stories:told(),length,lasting,time:film.time,emptied,play(t){rest(guide!.el);shut(false);jump!(t)},close:shut,picture:small,clock,indexAt,find,plain})
        theater.append(guide.el)
      }
      cover(guide.el,now,guide.close)
      guide.open(search)
    }catch(e){
      console.error(e)
      if(id===visit)film.message('The chapters couldn’t load. Try again.')
    }
  }
  now.onclick=()=>void chapters()
  // A head start while the pointer or the finger is on its way.
  for(const event of ['pointerenter','pointerdown','focus'])now.addEventListener(event,()=>{fetchGuide().catch(()=>{})},{once:true})
  by('info').addEventListener('click',()=>shut(false),true)

  // ---- the speed
  let speed=1
  const pace=document.createElement('button'),menu=document.createElement('div')
  pace.id='speed';pace.title='Speed (< and >)'
  pace.setAttribute('aria-haspopup','menu');pace.setAttribute('aria-expanded','false')
  menu.id='speeds';menu.hidden=true
  menu.setAttribute('role','menu');menu.setAttribute('aria-label','Speed')
  // The pitch stays, so what changes is how long the film takes. That stands beside each.
  menu.innerHTML=speeds.map(s=>`<button role="menuitemradio" tabindex="-1" data-speed="${s}">${rated(s)}<span>${Math.round(length/s/60)} min</span></button>`).join('')
  // Speed and motion are two things, so the sound stands between them.
  by('sound').before(by('reduce'))
  by('sound').after(pace)
  theater.append(menu)
  const choices=[...menu.children] as HTMLButtonElement[]
  function setSpeed(next:number){
    speed=next
    film?.speed(next)
    pace.textContent=rated(next)
    pace.setAttribute('aria-label','Speed, '+rated(next))
    pace.classList.toggle('on',next!==1)
    for(const b of choices)b.setAttribute('aria-checked',String(Number(b.dataset.speed)===next))
  }
  setSpeed(1)
  pace.onclick=()=>{
    if(over?.el===menu){shut();return}
    cover(menu,pace,()=>{menu.hidden=true})
    menu.hidden=false
    const at=pace.getBoundingClientRect(),room=theater.getBoundingClientRect(),up=at.top-room.top>room.height/2
    menu.style.right=Math.max(8,room.right-at.right)+'px'
    menu.style.top=up?'auto':at.bottom-room.top+8+'px'
    menu.style.bottom=up?room.bottom-at.top+8+'px':'auto'
    choices.find(b=>b.getAttribute('aria-checked')==='true')!.focus({preventScroll:true})
  }
  menu.onclick=e=>{
    const chosen=(e.target as Element).closest<HTMLElement>('[data-speed]')
    if(chosen){setSpeed(Number(chosen.dataset.speed));shut()}
  }
  menu.onkeydown=e=>{
    const i=choices.indexOf(document.activeElement as HTMLButtonElement),to={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:choices.length-1}[e.key]
    if(to!==undefined)choices.at(to%choices.length)!.focus()
    else if(e.key==='Enter'||e.key===' ')choices[i]?.click()
    else if(e.key==='Escape')shut()
    else if(e.key==='Tab'){shut();return}
    else return
    e.preventDefault();e.stopPropagation()
  }

  // ---- a way back, and on
  const way=document.createElement('div'),go=document.createElement('button')
  way.id='way';way.hidden=true;way.setAttribute('role','status')
  way.append(go);theater.append(way)
  const lost=wayBack(first,losable(parts,last))
  let target=0,since=0,fading=0,quiet=false,asked=false
  function offer(words:string,t:number,seconds:number){
    target=t;since=film!.time()
    go.textContent=words+' '+clock(t)+' · '+called(told(),t,last,month)
    way.hidden=false
    // It stands over the clean picture for a moment. After that it comes and goes with the controls.
    page.classList.add('offer')
    clearTimeout(fading)
    fading=window.setTimeout(()=>page.classList.remove('offer'),seconds*1000)
  }
  const withdraw=()=>{way.hidden=true;clearTimeout(fading);page.classList.remove('offer')}
  go.onclick=()=>{
    const t=target
    rest(way);withdraw()
    quiet=true;film!.seek(t);quiet=false
    film!.show()
  }

  // Somebody was here once the film has played for ten seconds in one piece. A link that only
  // opened the page leaves no place behind.
  let run=0,watched=0,been=false,heard=-1,ended=false
  const leave=()=>{
    const t=film?.time()??0
    if(!been)return
    if(t>=last)remember(0)
    else if(t>=first)remember(t)
  }
  window.addEventListener('pagehide',leave)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})

  // ---- keys that the player itself leaves alone
  window.addEventListener('keydown',e=>{
    if(!film||e.defaultPrevented||page.dataset.state==='poster'||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
    // Held down, these would open and close over and over.
    if(e.repeat&&['c','/','?'].includes(e.key.toLowerCase())){e.preventDefault();return}
    const at=film.time(),step=(list:readonly {at:number}[],way:1|-1)=>{const to=neighbour(list,at,way);if(to)film!.seek(to.at);film!.show()}
    switch(e.key.toLowerCase()){
      case 'c':void chapters();break
      case '/':void chapters(true);break
      case '?':fetchGuide().then(({keys})=>{if(!document.querySelector('dialog[open]'))keys(theater)},error=>{
        console.error(error);film!.message('The keyboard shortcuts couldn’t load. Try again.')
      });break
      case 'n':step(e.shiftKey?year:told(),1);break
      case 'p':step(e.shiftKey?year:told(),-1);break
      case 'j':film.seek(at-10);film.show();break
      case 'l':film.seek(at+10);film.show();break
      case ',':case '.':if(film.playing())return;film.seek(at+(e.key===','?-1:1)/30);break
      case '<':case '>':{
        const next=faster(speed,e.key==='<'?-1:1)
        setSpeed(next);film.message(rated(next));film.show();break
      }
      case 's':shut(false);return
      case 'escape':if(!over)return;shut();break
      default:return
    }
    e.preventDefault()
  })

  // ---- a link to a moment that is opened where the film already is
  // Going back and forth in the browser never moved the film, and a page has no other way to tell
  // the two apart: an entry of its history that was here before carries a mark.
  const mark=()=>{try{history.replaceState({...history.state,film:true},'')}catch{/* Then a step back is taken for a link. */}}
  if(location.hash)mark()
  window.addEventListener('hashchange',()=>{
    const link=new URLSearchParams(location.hash.slice(1)),t=link.get('t'),known=history.state?.film
    mark()
    if(known||!t?.trim()||!Number.isFinite(Number(t))||link.has('town'))return
    // On the cover, or before the film is there: just what the link does in a new tab.
    if(!film||page.dataset.state==='poster'){location.reload();return}
    for(const box of document.querySelectorAll<HTMLDialogElement>('dialog[open]'))box.close()
    shut(false);film.seek(Number(t));film.show()
  })

  return {
    // What stands at a second of the film, for the picture above the scrubber.
    at(t:number){
      const list=told(),story=list[indexAt(list,t)]
      return {when:story.when||month(t),title:story.film??(story.when||story.part?story.title:'')}
    },
    ready(play:(t:number)=>void){jump=play},
    join(remote:Remote):Controls{
      film=remote
      return {
        // Once a second, and only what has changed.
        second(t){
          name(t)
          // A screen reader says every change of a slider that has the focus. While the film runs
          // it hears of the time once a minute, and at once after every step somebody takes.
          const minute=Math.floor(t/60),playing=page.dataset.state==='playing'
          if(!playing||minute!==heard||Math.abs(t-watched)>3||document.activeElement!==rail){
            heard=minute
            rail.setAttribute('aria-valuetext',spoken(t)+' of '+spoken(length)+', '+named)
          }
          if(playing&&t-watched>0&&t-watched<=3){
            if(++run>=10)been=true
            if(run>=enough)lost.played(t)
          }else run=0
          watched=t
          if(over&&over.el===guide?.el)guide.second(t)
          if(!asked&&page.dataset.state==='playing'){
            // Only somebody who starts at the beginning is asked, and only once.
            asked=true
            const before=place(recall(),first,last)
            if(t<first&&before!==undefined&&!new URLSearchParams(location.hash.slice(1)).has('t'))offer('Continue from',before,12)
          }
          const finished=page.dataset.state==='end'
          if(!way.hidden&&(Math.abs(t-since)>=60||finished))withdraw()
          // The last picture has buttons of its own, and nothing lies over them.
          if(finished&&!ended){if(guide)rest(guide.el);rest(menu);shut(false)}
          ended=finished
        },
        moved(from,to){
          if(quiet||from===to)return
          run=0
          const origin=lost.after(to)
          if(origin!==undefined)offer('Back to',origin,8)
          else if(Math.abs(to-target)<far)withdraw()
        }
      }
    }
  }
}
