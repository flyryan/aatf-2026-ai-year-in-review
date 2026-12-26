// Stands in for the other controls (controls.ts) until their script is there. Nobody needs them
// before the film can start, so the cover doesn't wait for them. Whoever presses one of their keys
// earlier has it fetched at once, and the key does its work a moment later.
import {busy,streaming} from './stream.ts'
import type {Controls,Remote} from './player.ts'

export interface Late{
  at(t:number):{when:string,title:string}
  key(e:KeyboardEvent):void
  link():void
  ready(jump:(t:number)=>void):void
  join(film:Remote):Controls
}
const keys=[...'c/?npjl,.<>']
const rest=(ms:number)=>new Promise(go=>setTimeout(go,ms))

// `bring` hears how often it has failed before.
export function later(bring:(failed:number)=>Promise<Late>,apart=streaming){
  const page=document.body,rail=document.getElementById('position')!
  let late:Late|undefined,coming:Promise<void>|undefined,failed=0
  let film:Remote|undefined,own:Controls|undefined,jump:((t:number)=>void)|undefined
  const pressed:((made:Late)=>void)[]=[]
  const poster=()=>page.dataset.state==='poster'
  // A link that is opened later is told from a step back by this mark (controls.ts).
  if(location.hash)try{history.replaceState({...history.state,film:true},'')}catch{/* Then a step back is taken for a link. */}

  const come=()=>coming??=bring(failed).then(made=>{
    late=made
    if(jump)late.ready(jump)
    if(film){own=late.join(film);own.second(film.time())}
    for(const act of pressed.splice(0))act(made)
  }).catch(e=>{coming=undefined;failed++;throw e})
  const ask=(act:(made:Late)=>void)=>{
    pressed.push(act)
    come().catch(e=>{
      console.error(e)
      if(pressed.splice(0).length)film?.message('The controls couldn’t load. Try again.')
    })
  }
  function key(e:KeyboardEvent){
    if(late){late.key(e);return}
    if(!film||poster()||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||!keys.includes(e.key.toLowerCase())||document.querySelector('dialog[open]'))return
    e.preventDefault()
    const again=new KeyboardEvent('keydown',{key:e.key,shiftKey:e.shiftKey,repeat:e.repeat,cancelable:true})
    ask(made=>made.key(again))
  }
  const link=()=>{if(late)late.link();else ask(made=>made.link())}
  // Before the player listens itself: S closes what is open here, and then the player opens Sources.
  window.addEventListener('keydown',key);window.addEventListener('hashchange',link)

  // The cover first, then the pictures behind Play. Whoever presses Play or came with a link sees
  // the bar next, and has them at once.
  const linked=!!Number(new URLSearchParams(location.hash.slice(1)).get('t'))
  const early=()=>!film||!linked&&poster()&&(page.classList.contains('loading')||busy())
  ;(async()=>{
    while(!late){
      while(apart&&early())await rest(60)
      try{await come()}catch{await rest(8000)}
    }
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
        moved(from,to){own?.moved(from,to)}
      }
    }
  }
}
