// On a low screen all of the panel scrolls, elsewhere only what is under its head
// (january.css). `to` comes to the top of it, `air` pixels lower.
export function scrollNotes(to:HTMLElement|null|undefined,air:number){
  const reader=document.getElementById('reader')!,panel=reader.closest('dialog')!,all=getComputedStyle(reader).overflowY==='visible'
  ;(all?panel:reader).scrollTop=to?Math.max(0,to.offsetTop+(all?reader.offsetTop:0)-air):0
}
// Chapter navigation lives in the same dialog for every multi-month cut.
export function chapterNotes(){
  const menu=document.getElementById('month') as HTMLSelectElement
  const reader=document.getElementById('reader')!
  const sections=[...reader.querySelectorAll<HTMLElement>('[data-sources]')]
  function openNotes(t:number){
    const section=sections.filter(el=>Number(el.dataset.sources)<=t).at(-1)??sections[0]
    for(const el of sections)el.hidden=el!==section
    menu.value=section.dataset.sources!
    const target=[...section.querySelectorAll<HTMLButtonElement>('[data-jump]')].reverse().find(el=>Number(el.dataset.jump)<=t)
    const shot=target?.closest('section')
    scrollNotes(shot,14)
  }
  function ready(jump:(t:number)=>void){
    const full=document.querySelector<HTMLButtonElement>('#full')
    if(full){full.disabled=false;full.onclick=()=>jump(0)}
    menu.onchange=()=>openNotes(Number(menu.value))
    for(const button of document.querySelectorAll<HTMLButtonElement>('#reader [data-jump],#chapters [data-jump],#resume')){
      button.disabled=false
      button.onclick=()=>jump(Number(button.dataset.jump))
    }
  }
  return {ready,notes(_panel:HTMLDialogElement,t:number){openNotes(t)}}
}
