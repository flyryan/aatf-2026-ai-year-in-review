// While the film stands, a button over it: watch this picture being drawn. All that does it
// (show.ts) is a script of its own, which nobody has before pressing the button.
import type {Remote} from '../player.ts'
import type {Drawing} from './show.ts'
import type {emptied} from '../kept.ts'
import {shown} from '../moment/still.ts'
import {wear} from '../wear.ts'
import style from './drawing.css?inline'

// The page names the script. A development server and the single file have it with them. Whoever
// asks again after a failure asks for a new address: Safari keeps the failed one for good.
const apart=document.querySelector<HTMLMetaElement>('meta[name="film-drawing"]')?.content
const bring=(before:number):Promise<typeof import('./show.ts')>=>import.meta.env.VITE_TOWN_APART
  ?import(/* @vite-ignore */ new URL(apart!,location.href).href+(before?'?retry='+before:''))
  :import('./show.ts')

const words='Watch it being drawn'
export function drawing(theater:HTMLElement,film:()=>Remote|undefined,clear:()=>void,graphics:typeof emptied){
  wear(style)
  const button=document.createElement('button'),name=document.createElement('span')
  button.id='draw';name.textContent=words
  button.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20C8.6 20.6 11 18.7 10.6 16C10.3 14 7.7 13.6 6.6 15.4C5.6 17 6.4 18.9 4 20ZM10.2 13.6L18.6 3.9C19.6 2.8 21.4 4.3 20.5 5.5L12.6 15.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  button.append(name)
  // Before the notice, which keeps above it (drawing.css).
  theater.insertBefore(button,theater.querySelector(':scope>#status'))
  let now:Drawing|undefined,turn=0,busy=false,at=-1,failed=0
  const idle=()=>{busy=false;button.removeAttribute('aria-busy');name.textContent=words}
  // It stays away for a picture that has nothing to show, until the film moves.
  function refuse(text:string){at=film()!.time();button.hidden=true;film()!.message(text);if(document.activeElement===document.body)theater.focus({preventScroll:true})}
  function shut(stopped=false){turn++;now?.shut(stopped);if(busy)idle()}
  // Safari's graphics have stopped, most likely because memory is short, and every canvas of the
  // drawing is empty with them. Then the page has no room for a second picture on this visit.
  let full=false
  graphics(()=>{full=true;shut(true)})
  async function open(){
    const f=film()
    if(!f||busy)return
    if(now){shut();return}
    const state=document.body.dataset.state
    if(state==='poster'||state==='end'||document.querySelector('#screen[aria-busy]'))return
    clear()
    if(full){refuse('This picture can’t be shown being drawn. The device is short of memory.');return}
    const mine=++turn,time=f.time(),playing=f.playing()
    busy=true;button.setAttribute('aria-busy','true');name.textContent='One moment'
    if(playing)f.pause()
    // The player draws a moment that has just stopped once more, two frames later.
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)
    const gone=()=>mine!==turn||f.playing()||f.time()!==(playing?stood:time)
    const stood=f.time()
    try{
      const {show}=await bring(failed)
      failed=0
      if(gone())return
      const ask=()=>show({
        theater,film:f,gone,shown,
        still:document.getElementById('reduce')?.getAttribute('aria-pressed')==='true',
        closed(byHand){now=undefined;if(byHand)(button.checkVisibility?.()===false?theater:button).focus({preventScroll:true})}
      })
      let got=await ask()
      for(let i=0;got==='new'&&i<8&&!gone();i++){await new Promise(go=>setTimeout(go,250));got=await ask()}
      if(got==='new'){if(!gone())f.message('This picture isn’t ready yet. Press again in a moment.')}
      else if(got==='few')refuse('This picture is painted in one go. There is nothing to watch.')
      else if(got==='fails')refuse('This picture can’t be shown being drawn on this device.')
      else now=got
    }catch{failed++;if(!gone())f.message('That didn’t load. Press again to retry.')}
    finally{if(mine===turn)idle()}
  }
  button.onclick=()=>{void open()}
  return {
    open(){void open()},
    // Whether the key was for the drawing.
    key:(e:KeyboardEvent)=>!!now?.key(e),
    second(t:number){
      if(button.hidden&&Math.abs(t-at)>1e-3)button.hidden=false
      if(now&&film()!.playing())shut()
    },
    shut:()=>shut()
  }
}
