// "Read the story": the way from what is on the screen to what is behind it. Sources already
// opens at the story that plays. Here its button says so while there is one, and the story
// stands out from its neighbours, with a clear way into the edition that reported it.
import type {Story} from '../places.ts'

// "AATF · Oct 27 (2)" as somebody would say it, without the name of the paper: "October 27 (2)".
export function edition(label:string,months:readonly {name:string}[]){
  const [,short,rest]=/^AATF · ([A-Z][a-z]{2})\b(.*)$/.exec(label.trim())??[]
  const month=short&&months.find(m=>m.name.startsWith(short))?.name
  return month?month+rest.replace(' · ',', '):undefined
}

const arrow='<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18L18 6M9 6h9v9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>'
// The references of one story with its editions on a line of their own. Every link is the page's.
function sorted(all:HTMLElement,months:readonly {name:string}[]){
  const links=[...all.querySelectorAll('a')].map(a=>{const copy=a.cloneNode(true) as HTMLAnchorElement;return {copy,day:edition(a.textContent!,months)}})
  const papers=links.filter(l=>l.day),others=links.filter(l=>!l.day),lines:HTMLElement[]=[]
  if(!papers.length)return
  if(others.length){
    const line=document.createElement('p');line.className='references'
    others.forEach(({copy},i)=>line.append(...i?[' · ']:[],copy))
    lines.push(line)
  }
  const line=document.createElement('p');line.className='edition'
  if(papers.length>1)line.append('Read it in AI News Daily: ')
  papers.forEach(({copy,day},i)=>{
    if(papers.length>1)copy.textContent=day!
    else{
      // The day and the arrow go to the next line together, or not at all.
      const last=document.createElement('span')
      last.textContent=day!;last.insertAdjacentHTML('beforeend',arrow)
      copy.replaceChildren('Read it in AI News Daily, ',last)
    }
    line.append(...i?[' · ']:[],copy)
  })
  lines.push(line)
  return lines
}

export function reading(info:HTMLButtonElement,notes:HTMLDialogElement,reader:HTMLElement,months:readonly {name:string}[],now:()=>Story|undefined){
  // The two companions stood between the head and every story. At the top of the list they are
  // still the first thing for whoever begins there.
  reader.prepend(...notes.querySelectorAll('[data-listen],[data-town]'))

  let undo:(()=>void)|undefined
  function mark(){
    undo?.()
    const story=now()
    if(!story?.when)return
    const from=[...reader.querySelectorAll<HTMLElement>('section>[data-jump]')].find(b=>Math.abs(Number(b.dataset.jump)-story.at)<1e-3)
    const shot=from?.closest('section'),title=shot?.querySelector('h3')
    if(!shot||!title)return
    const old=shot.querySelector<HTMLElement>('.references'),lines=old&&sorted(old,months)
    if(lines)old.replaceWith(...lines)
    shot.classList.add('here');shot.setAttribute('aria-current','true')
    // Whoever hears the page, or goes on by keyboard, begins at the story and not at the way out.
    shot.tabIndex=-1;shot.setAttribute('role','group')
    title.id||='storyNow';shot.setAttribute('aria-labelledby',title.id)
    shot.focus({preventScroll:true})
    undo=()=>{
      undo=undefined
      if(lines){lines[0].before(old);for(const line of lines)line.remove()}
      shot.classList.remove('here')
      for(const name of ['aria-current','tabindex','role','aria-labelledby'])shot.removeAttribute(name)
      if(title.id==='storyNow')title.removeAttribute('id')
    }
  }
  // The player opens the panel and scrolls it to its place. This follows in the same turn, before
  // anything is painted. Closed, the panel is as it was: what stands above a story keeps its height.
  new MutationObserver(()=>{if(notes.open)mark();else undo?.()}).observe(notes,{attributeFilter:['open']})

  let reads:boolean|undefined
  return (story:Story|undefined)=>{
    const next=!!story?.when
    if(next===reads)return
    reads=next
    info.innerHTML=next?'<span class="long">Read the story</span><span class="brief">Story</span>':'Sources'
    info.title=(next?'Read the story':'Sources')+' (S)'
    if(next)info.setAttribute('aria-label','Read the story and its sources')
    else info.removeAttribute('aria-label')
  }
}
