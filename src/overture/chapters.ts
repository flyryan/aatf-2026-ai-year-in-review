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
    reader.scrollTop=shot?Math.max(0,shot.offsetTop-14):0
  }
  function ready(jump:(t:number)=>void){
    const full=document.querySelector<HTMLButtonElement>('#full')
    if(full){full.disabled=false;full.onclick=()=>jump(0)}
    menu.onchange=()=>openNotes(Number(menu.value))
    for(const button of document.querySelectorAll<HTMLButtonElement>('#reader [data-jump],#chapters [data-jump]')){
      button.disabled=false
      button.onclick=()=>jump(Number(button.dataset.jump))
    }
  }
  return {ready,notes(_panel:HTMLDialogElement,t:number){openNotes(t)}}
}
