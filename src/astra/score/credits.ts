import {resource,soundtrack} from '../../overture/stream.ts'
import points from '../../../art/astra/solos.json' with {type:'json'}
import credits from '../../../art/astra/credit.txt?raw'
import markup from './panel.html?raw'
import style from '../../../tools/astra/score.css?raw'
import {openScore} from './view.ts'
import {outfit} from '../../overture/wear.ts'

// Keep this stage separate from the film. They share art and typefaces
// but have different clocks, keyboard shortcuts and fullscreen controls.
export function listeningRoom(){
  const dialog=document.getElementById('making') as HTMLDialogElement
  const host=dialog.querySelector<HTMLElement>('[data-room]')!
  const root=host.attachShadow({mode:'open'})
  const dress=outfit(style.slice(style.indexOf(':root')).replaceAll(':root',':host').replace('body{',':host{')+`
    #back{min-width:44px;border-radius:50%;font:400 32px/1 Work;color:var(--milk)}
    #back:hover{color:var(--day)}
    @media(max-width:760px),(max-height:510px){
      header{gap:.25em}
      #signature{display:none}
      #back{min-width:36px}
      h1{font-size:clamp(17px,5.5vw,26px)}
    }
    @media(max-height:510px) and (min-aspect-ratio:6/5){
      h1{font-size:1.05em}
      #back{min-width:24px}
    }
  `)
  let release:(()=>void)|undefined
  function open(){
    if(dialog.open)return
    const credit=credits.trim().replace(/https:\/\/[^ ,.]+(?:\.[^ ,.]+)*/g,url=>
      '<a target="_blank" rel="noreferrer" href="'+url+'">'+url+'</a>')
    root.innerHTML=markup.replace('<!-- recording -->',()=>credit)
      .replace('</header>','<button id="back" aria-label="Close listening room" title="Back to the film">×</button></header>')
    dress(root)
    // Score.css says the same. Where the styles come late, the canvas would grow with every look at its size.
    Object.assign(root.getElementById('staves')!.style,{width:'100%',height:'100%'})
    const close=root.getElementById('back')!
    close.onclick=()=>dialog.close()
    dialog.showModal()
    dialog.scrollTop=0
    close.focus({preventScroll:true})
    const controller=new AbortController()
    const stop=openScore(root,points as [number,number,number][],async key=>{
      const file='astra/'+(key==='band'?'Music':'Places')+(soundtrack?'.m4a':'.flac')
      const response=await fetch(resource(file),{signal:controller.signal})
      if(!response.ok)throw Error('Could not load '+file)
      return response.arrayBuffer()
    })
    release=()=>{controller.abort();stop()}
  }
  // The page is there before the months, and this room comes with them.
  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-listen]')){button.onclick=open;button.disabled=false}
  dialog.onclose=()=>{
    release?.()
    release=undefined
    root.replaceChildren()
  }
}
