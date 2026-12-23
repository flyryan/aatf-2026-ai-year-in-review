import './enter.css'

type Room=typeof import('./open.ts')
// The site keeps the companion in a file of its own and names it in the page.
// Everywhere else it is already part of the script, unread until it opens.
const apart=document.querySelector<HTMLMetaElement>('meta[name="film-town"]')?.content
let room:Promise<Room>|undefined,tries=0
function fetchRoom(){
  return room??=(import.meta.env.VITE_TOWN_APART
    ?import(/* @vite-ignore */ new URL(apart!,location.href).href+(tries?'?retry='+tries:'')) as Promise<Room>
    :import('./open.ts')).catch(e=>{room=undefined;tries++;throw e})
}

export function paperTown(){
  const dialog=document.getElementById('town') as HTMLDialogElement
  const host=dialog.querySelector<HTMLElement>('[data-room]')!
  const wait=dialog.querySelector<HTMLElement>('[role=status]')!
  const back=dialog.querySelector<HTMLButtonElement>('button')!
  const root=host.attachShadow({mode:'open'})
  const film=document.getElementById('play') as HTMLButtonElement
  let resume=false,release:(()=>void)|undefined,visit=0,opener:HTMLElement|undefined
  back.onclick=()=>dialog.close()

  async function open(){
    if(dialog.open)return
    const id=++visit
    // Only a link can arrive while the film is running. The buttons are in
    // Sources, which has paused it already, and on the last frame.
    resume=document.body.dataset.state==='playing'
    if(resume)film.click()
    wait.textContent='Unfolding the town'
    back.hidden=false
    dialog.showModal()
    back.focus({preventScroll:true})
    try{
      const {mount}=await fetchRoom()
      if(id!==visit||!dialog.open)return
      release=mount(root,()=>dialog.close())
      wait.textContent=''
      back.hidden=true
    }catch(e){
      if(id!==visit||!dialog.open)return
      console.error(e)
      wait.textContent='The town couldn’t load. Close this and try again.'
    }
  }
  dialog.addEventListener('close',()=>{
    visit++
    release?.()
    release=undefined
    root.replaceChildren()
    if(asked())history.replaceState(null,'',location.pathname+location.search)
    if(resume&&!document.hidden)film.click()
    resume=false
    // Safari never focuses a button that is clicked, so it has nothing to go back to.
    opener?.focus({preventScroll:true})
    opener=undefined
  })

  for(const button of document.querySelectorAll<HTMLButtonElement>('[data-town]')){
    button.onclick=()=>{opener=button;void open()}
    // A head start while the pointer is on its way down.
    const warm=()=>{fetchRoom().catch(()=>{})}
    button.addEventListener('pointerenter',warm,{once:true})
    button.addEventListener('focus',warm,{once:true})
  }
  const asked=()=>new URLSearchParams(location.hash.slice(1)).has('town')
  const follow=()=>{if(asked())void open()}
  window.addEventListener('hashchange',follow)
  follow()
}
