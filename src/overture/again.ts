// The second choice on the cover: on from where somebody left the film on this device. It is made
// here with its styles, so that everybody else's cover has nothing of it.
import {clock,place,recall} from './left.ts'

export function again(dress:()=>void){
  const row=document.getElementById('chapters'),start=document.getElementById('start')
  // A link to a moment passes the cover by.
  if(!row||!start||new URLSearchParams(location.hash.slice(1)).has('t'))return
  // The cover's own row has the months and where each begins.
  const all=[...row.querySelectorAll<HTMLButtonElement>('[data-jump]')],end=all.find(b=>'ending' in b.dataset)
  const months=all.filter(b=>b!==end).map(b=>({at:Number(b.dataset.jump),name:b.textContent!.trim()}))
  if(!months.length)return
  const t=place(recall(),months[0].at,end?Number(end.dataset.jump):Infinity)
  if(t===undefined)return
  const {name}=months.findLast(m=>m.at<=t+5e-4)!,button=document.createElement('button')
  button.id='resume';button.dataset.jump=String(t);button.disabled=true
  button.setAttribute('aria-label','Continue from '+clock(t)+' · '+name)
  button.innerHTML='<span><span>Continue<i> from</i></span> <span>'+clock(t)+'<b> · '+name.slice(0,3)+'<i>'+name.slice(3)+'</i></b></span></span>'
  // Without its styles it would stand anywhere, and the film offers the same once it plays.
  try{dress()}catch{return}
  start.after(button)
  document.body.classList.add('returning')
}
