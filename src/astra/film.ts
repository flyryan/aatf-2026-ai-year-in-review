import {player} from '../overture/player.ts'
import {Astra} from './feature.ts'
import {duration,cues} from './cues.ts'
import {soundAt} from './sounds.ts'

const cc=document.getElementById('cc')!
const sounds=document.getElementById('sounds')!
const line=sounds.querySelector('span')!
let at=-1
function update(){
  if(sounds.hidden)return
  const text=soundAt(at)
  if(text!==line.textContent){
    sounds.toggleAttribute('data-intro',at<8.2)
    line.textContent=text
  }
}
function toggle(){
  sounds.hidden=!sounds.hidden
  cc.setAttribute('aria-pressed',String(!sounds.hidden))
  update()
}
cc.addEventListener('click',toggle)
window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.repeat||e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return
  if(e.key.toLowerCase()==='c'){toggle();e.preventDefault()}
})

// Keep the captions outside the painted frame. A screen reader already
// has live scene descriptions, and exports carry a selectable track.
player({length:duration,cues,score:'astra/score.m4a',playLabel:'Play film',async load(el){
  const film=await Astra.load(el)
  return {
    prepare:()=>film.prepare(),
    prepareNext:t=>film.prepareNext(t),
    resize:(w,h)=>film.resize(w,h),
    frameAt(t,reduced){
      film.frameAt(t,reduced)
      at=t
      update()
    }
  }
}})
