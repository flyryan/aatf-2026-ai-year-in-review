// Stands in for the other controls (controls.ts) until their script is there. Nobody needs them
// before the film can start, so the cover doesn't wait for them. Whoever presses one of their keys
// earlier has it fetched at once, and the key does its work a moment later.
import {busy,streaming} from './stream.ts'
import {leadsTo} from './link.ts'
import type {Controls,Remote} from './player.ts'

export interface Late{
  at(t:number):{when:string,title:string}
  key(e:KeyboardEvent):void
  shut():void
  ready(jump:(t:number)=>void):void
  join(film:Remote):Controls
}
const keys=[...'c/?npjl,.<>d']
const rest=(ms:number)=>new Promise(go=>setTimeout(go,ms))
// After so long without an answer, whoever presses again has the script asked for again.
const patience=8000

// `bring` hears how often it was asked before. What it brings makes the controls. Only the first
// answer does, or they would be there twice.
export function later(bring:(before:number)=>Promise<()=>Late>,apart=streaming){
  const page=document.body,rail=document.getElementById('position')!
  let late:Late|undefined,film:Remote|undefined,own:Controls|undefined,jump:((t:number)=>void)|undefined
  let tries=0,asking=false,since=0,pause=patience,next:ReturnType<typeof setTimeout>|undefined
  const pressed:KeyboardEvent[]=[]
  const poster=()=>page.dataset.state==='poster'

  function ask(alone=false){
    clearTimeout(next)
    const mine=tries++
    asking=true;since=performance.now()
    bring(mine).then(make=>{
      if(late)return
      late=make()
      if(jump)late.ready(jump)
      if(film){own=late.join(film);own.second(film.time())}
      for(const e of pressed.splice(0))late.key(e)
    }).catch(e=>{
      console.error(e)
      // One that was asked for later still counts.
      if(late||mine<tries-1)return
      asking=false
      if(pressed.splice(0).length)film?.message('The controls couldn’t load. Try again.')
      // A browser that can't run them would fetch them for ever, so the pauses grow, up to ten minutes.
      if(alone)pause=Math.min(pause*2,600_000)
      next=setTimeout(()=>ask(true),pause)
    })
  }
  // Where it still isn't there after a while, the next one who does something has it asked for again.
  // What was pressed that long ago is forgotten.
  function again(){
    if(late||!tries||performance.now()-since<patience)return
    pressed.length=0;ask()
  }
  function key(e:KeyboardEvent){
    if(late){late.key(e);return}
    if(!film||poster()||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||!keys.includes(e.key.toLowerCase())||document.querySelector('dialog[open]'))return
    e.preventDefault()
    again()
    pressed.push(new KeyboardEvent('keydown',{key:e.key,shiftKey:e.shiftKey,repeat:e.repeat,cancelable:true}))
    if(!asking)ask()
  }
  // Before the player listens itself: S closes what is open here, and then the player opens Sources.
  window.addEventListener('keydown',key)
  // Play, a month on the cover, a tap on the film. A drag along the rail comes in as a jump (below).
  window.addEventListener('click',again,true)
  window.addEventListener('online',()=>{if(tries&&!late)ask()})

  // ---- a link to a moment that is opened where the film already is
  // Going back and forth in the browser never moved the film, and a page has no other way to tell
  // the two apart: an entry of its history that was here before carries a mark.
  const mark=()=>{try{history.replaceState({...history.state,film:true},'')}catch{/* Then a step back is taken for a link. */}}
  if(location.hash)mark()
  window.addEventListener('hashchange',()=>{
    const to=new URLSearchParams(location.hash.slice(1)),t=to.get('t'),known=history.state?.film
    mark()
    // The film that starts by itself, just as in a new tab (early.js).
    if(!known&&/^#play(&|$)/.test(location.hash)){location.reload();return}
    if(known||!t?.trim()||!Number.isFinite(Number(t))||to.has('town'))return
    // On the cover, or before the film is there: just what the link does in a new tab.
    if(!film||poster()){location.reload();return}
    for(const box of document.querySelectorAll<HTMLDialogElement>('dialog[open]'))box.close()
    late?.shut();film.seek(Number(t));film.show()
  })

  // The cover first, then the pictures behind Play. Whoever presses Play or came with a link sees
  // the bar next, and has them at once.
  const linked=!!Number(leadsTo())
  const early=()=>!film||!linked&&poster()&&(page.classList.contains('loading')||busy())
  ;(async()=>{
    while(apart&&!tries&&early())await rest(60)
    if(!tries)ask()
  })()

  return {
    at:(t:number)=>late?.at(t),
    ready(play:(t:number)=>void){jump=play;late?.ready(play)},
    join(remote:Remote):Controls{
      film=remote
      own=late?.join(remote)
      return {
        second(t){
          if(own)own.second(t)
          else rail.setAttribute('aria-valuetext',Math.floor(t)+' seconds of '+remote.length)
        },
        stopped(){own?.stopped?.()},
        moved(from,to){again();own?.moved(from,to)}
      }
    }
  }
}
