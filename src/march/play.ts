import {finale} from '../overture/stream.ts'
import {mountGame} from '../windmill/play.ts'
import style from '../windmill/game.css?inline'
import {type March} from './reel.ts'

const id=(name:string)=>document.getElementById(name)!
export function prepareGame(art:March['playset']){
  finale([art.plaster,art.board])
  const dialog=id('playroom') as HTMLDialogElement
  let game:ReturnType<typeof mountGame>|undefined
  id('challenge').onclick=()=>{
    dialog.showModal()
    if(!game){
      const root=id('puzzle').attachShadow({mode:'open'})
      // The site's content policy disallows inline style elements.
      const css=new CSSStyleSheet()
      css.replaceSync(style)
      root.adoptedStyleSheets=[css]
      game=mountGame(root,art,()=>id('reduce').getAttribute('aria-pressed')==='true')
    }
    game.show(id('sound').getAttribute('aria-label')==='Mute',true)
  }
  id('returnFilm').onclick=()=>dialog.close()
  dialog.addEventListener('keydown',e=>e.stopPropagation())
  dialog.addEventListener('close',()=>{
    game?.hide()
    id('challenge').focus({preventScroll:true})
  })
}
