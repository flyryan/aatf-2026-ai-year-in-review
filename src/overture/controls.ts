// What the player offers beside Play and its scrubber: the months on the rail, the name of the
// one that plays, a list of every story, the speed, more keys, and a way back after a jump.
// The site fetches all of it once the cover stands (later.ts).
import style from './controls.css?inline'
import {wear} from './wear.ts'
import {guide as make,keys} from './guide/open.ts'
import {called,clock,dots,enough,far,faster,find,indexAt,lasting,losable,months,neighbour,notches,place,plain,rated,recall,remember,speeds,spoken,stories,wayBack,withParts,type Part,type Story} from './places.ts'
import {reading} from './moment/story.ts'
import {moment} from './moment/index.ts'
import {session} from './moment/keys.ts'
import {drawing} from './drawing/offer.ts'
import {leadsTo} from './link.ts'
import type {Remote,Controls} from './player.ts'
import type {small} from './peek.ts'
import type {emptied} from './kept.ts'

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

// What the film's own script lends it, so that nothing comes twice.
export interface Own{small:typeof small,emptied:typeof emptied}

export function controls(parts:readonly Part[],{small,emptied}:Own){
  wear(style)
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

  // ---- the way into the story that plays
  const reads=reading(by('info'),by('notes'),by('reader'),year,()=>{
    if(!film)return
    const list=told();return list[indexAt(list,film.time())]
  })

  // ---- one thing at a time lies over the film
  let over:{el:HTMLElement,from:HTMLElement,close():void}|undefined
  const spit=()=>{for(const event of ['click','pointerdown','pointercancel'])window.removeEventListener(event,event==='click'?swallow:spit,true)}
  const swallow=(e:Event)=>{if(e.target===screen){e.preventDefault();e.stopImmediatePropagation()}spit()}
  // A press beside it closes it, and does nothing else to the film. The bar stays in reach.
  function beside(e:PointerEvent){
    const at=e.target as Node
    if(!over||over.el.contains(at)||over.from.contains(at)||over.el===guide?.el&&(bar.contains(at)||by('modes').contains(at)))return
    pressed=at
    // No click follows a swipe or a press of the other button. The next press is a new one.
    if(at===screen){
      window.addEventListener('click',swallow,true)
      for(const event of ['pointerdown','pointercancel'])window.addEventListener(event,spit,true)
    }
    shut(false)
    pressed=undefined
  }
  let pressed:Node|undefined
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
  let guide:ReturnType<typeof make>|undefined
  function chapters(search=false){
    if(!film||page.dataset.state==='poster')return
    if(over&&over.el===guide?.el){
      if(search)guide.search()
      else shut()
      return
    }
    if(!guide){
      guide=make({months:year,stories:told(),length,lasting,time:film.time,emptied,play(t){rest(guide!.el);shut(false);jump!(t)},close:shut,picture:small,clock,indexAt,find,plain})
      theater.append(guide.el)
    }
    cover(guide.el,now,guide.close)
    guide.open(search)
  }
  now.onclick=()=>chapters()
  by('info').addEventListener('click',()=>shut(false),true)

  // ---- a small menu that stands over its button, or under it at the top of the page
  // `closed` hears whether the film may go on. Whoever closed the menu with Play has decided that.
  function drop(menu:HTMLElement,from:HTMLButtonElement,rows:HTMLButtonElement[],first=rows[0],closed=(_:boolean)=>{}){
    if(over?.el===menu){shut();return}
    cover(menu,from,()=>{menu.hidden=true;closed(!pressed||!by('play').contains(pressed))})
    menu.hidden=false
    const at=from.getBoundingClientRect(),room=theater.getBoundingClientRect(),up=at.top-room.top>room.height/2
    menu.style.right=Math.max(8,room.right-at.right)+'px'
    menu.style.top=up?'auto':at.bottom-room.top+8+'px'
    menu.style.bottom=up?room.bottom-at.top+8+'px':'auto'
    menu.onkeydown=e=>{
      const i=rows.indexOf(document.activeElement as HTMLButtonElement),to={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:rows.length-1}[e.key]
      if(to!==undefined)rows.at(to%rows.length)!.focus()
      else if(e.key==='Enter'||e.key===' ')rows[i]?.click()
      else if(e.key==='Escape')shut()
      else if(e.key==='Tab'){shut();return}
      else return
      e.preventDefault();e.stopPropagation()
    }
    first.focus({preventScroll:true})
  }

  // ---- this moment, for somebody else or to keep
  moment({after:by('info'),theater,screen,film:()=>film,drop,shut,
    story(t){const list=told();return list[indexAt(list,t)]}})

  // ---- the speed
  let speed=1
  const pace=document.createElement('button'),menu=document.createElement('div')
  pace.id='speed';pace.title='Speed (< and >)'
  pace.setAttribute('aria-haspopup','menu');pace.setAttribute('aria-expanded','false')
  menu.id='speeds';menu.className='menu';menu.hidden=true
  menu.setAttribute('role','menu');menu.setAttribute('aria-label','Speed')
  // The pitch stays, so what changes is how long the film takes. That stands beside each.
  menu.innerHTML=speeds.map(s=>`<button role="menuitemradio" tabindex="-1" data-speed="${s}">${rated(s)}<span>${Math.round(length/s/60)} min</span></button>`).join('')
  // Speed and motion are two things, so the sound stands between them (december.html).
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
  pace.onclick=()=>drop(menu,pace,choices,choices.find(b=>b.getAttribute('aria-checked')==='true'))
  menu.onclick=e=>{
    const chosen=(e.target as Element).closest<HTMLElement>('[data-speed]')
    if(chosen){setSpeed(Number(chosen.dataset.speed));shut()}
  }

  // ---- a way back, and on
  const way=document.createElement('div'),go=document.createElement('button')
  way.id='way';way.hidden=true;way.setAttribute('role','status')
  way.append(go);theater.append(way)
  const drawn=drawing(theater,()=>film,()=>shut(false),emptied)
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
  // opened the page leaves no place behind. It is kept every few seconds, at every stop, after a
  // jump and when somebody leaves.
  let run=0,watched=0,been=false,heard=-1,ended=false,settling=0
  const leave=()=>{
    const t=film?.time()??0
    if(!been)return
    if(t>=last)remember(0,length,0)
    else if(t>=first)remember(t,length,indexAt(year,t))
  }
  window.addEventListener('pagehide',leave)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()})

  const what=(t:number)=>{
    const list=told(),story=list[indexAt(list,t)]
    return {when:story.when||month(t),title:story.film??(story.when||story.part?story.title:'')}
  }
  const step=(list:readonly {at:number}[],way:1|-1)=>{const to=neighbour(list,film!.time(),way);if(to)film!.seek(to.at);film!.show()}
  // ---- the keyboard's own Play and its neighbours, the lock screen
  const tells=session({story:way=>step(told(),way),by(s){film!.seek(film!.time()+s);film!.show()},to(t){film!.seek(t);film!.show()}})

  // ---- keys that the player itself leaves alone
  function key(e:KeyboardEvent){
    if(drawn.key(e))return
    if(!film||e.defaultPrevented||page.dataset.state==='poster'||document.querySelector('dialog[open]')||e.altKey||e.metaKey||e.ctrlKey)return
    // Held down, these would open and close over and over.
    if(e.repeat&&['c','/','?'].includes(e.key.toLowerCase())){e.preventDefault();return}
    const at=film.time()
    switch(e.key.toLowerCase()){
      case 'c':chapters();break
      case '/':chapters(true);break
      case '?':keys(theater);break
      case 'n':step(e.shiftKey?year:told(),1);break
      case 'p':step(e.shiftKey?year:told(),-1);break
      case 'j':film.seek(at-10);film.show();break
      case 'l':film.seek(at+10);film.show();break
      case 'd':drawn.open();break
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
  }

  return {
    // What stands at a second of the film, for the picture above the scrubber.
    at:what,
    // later.ts listens for keys and links from the start of the page.
    key,shut(){shut(false);drawn.shut()},
    ready(play:(t:number)=>void){jump=play},
    join(remote:Remote):Controls{
      film=remote
      return {
        // Once a second, and only what has changed.
        second(t){
          name(t)
          const list=told();reads(list[indexAt(list,t)])
          drawn.second(t)
          const {when,title}=what(t);tells(title,when)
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
            if(Math.floor(t)%5===0)leave()
          }else run=0
          watched=t
          if(over&&over.el===guide?.el)guide.second(t)
          if(!asked&&page.dataset.state==='playing'){
            // Only somebody who starts at the beginning is asked, and only once.
            asked=true
            const before=place(recall(),first,last)
            if(t<first&&before!==undefined&&leadsTo()===null)offer('Continue from',before,12)
          }
          const finished=page.dataset.state==='end'
          if(!way.hidden&&(Math.abs(t-since)>=60||finished))withdraw()
          // The last picture has buttons of its own, and nothing lies over them.
          if(finished&&!ended){if(guide)rest(guide.el);rest(menu);shut(false)}
          ended=finished
        },
        stopped:leave,
        moved(from,to){
          clearTimeout(settling);settling=window.setTimeout(leave,300)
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
