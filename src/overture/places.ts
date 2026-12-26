// Where the film's months and stories begin. Sources in the page already has all of it: the
// name of every month, and each story with its headline, its date and its second. Nothing is
// written down twice.
export interface Place{at:number,name:string}
// `film` names a film of its own that begins with a story. `part` is a piece of the film that
// has a name and no story.
export interface Story{at:number,title:string,when:string,text:string,film?:string,part?:boolean}
export interface Part{at:number,name?:string,film?:string}

// A link can ask for a hair less than a cut. The picture rounds up there, and so does this.
const hair=5e-4
export const indexAt=(list:readonly {at:number}[],t:number)=>Math.max(0,list.findLastIndex(p=>p.at<=t+hair))
export const clock=(t:number)=>Math.floor(t/60+1e-9)+':'+String(Math.floor(t+1e-6)%60).padStart(2,'0')
export const spoken=(t:number)=>{
  const s=Math.floor(t+1e-6),of=(n:number,unit:string)=>n+' '+unit+(n===1?'':'s')
  return s<60?of(s,'second'):of(Math.floor(s/60),'minute')+(s%60?' '+of(s%60,'second'):'')
}

export const months=(menu:HTMLSelectElement|null):Place[]=>
  [...menu?.options??[]].map(o=>({at:Number(o.value),name:o.textContent!.trim()}))
export function stories(reader:HTMLElement|null):Story[]{
  return [...reader?.querySelectorAll<HTMLElement>('[data-jump]')??[]].map(button=>{
    // "1:24 · Jan 6 & 12" with a headline below it, or "31:41 · Ending" alone.
    const label=button.textContent!.split('·').slice(1).join('·').trim(),shot=button.closest('section'),head=shot?.querySelector('h3')
    return {at:Number(button.dataset.jump),title:head?.textContent!.trim()??label,when:head?label:'',
      text:head?[...shot!.querySelectorAll('p:not(.references)')].map(p=>p.textContent!.trim()).join(' '):''}
  }).sort((a,b)=>a.at-b.at)
}

// Puts the film's other pieces among its stories. One that starts with a story belongs to it.
export function withParts(list:readonly Story[],parts:readonly Part[]):Story[]{
  const all=list.map(s=>({...s}))
  for(const {at,name='',film} of parts){
    const there=all.find(s=>Math.abs(s.at-at)<=hair)
    if(!there)all.push({at,title:name||film!,when:'',text:'',film,part:true})
    else if(film)there.film=film
    else if(!there.when)Object.assign(there,{title:name,part:true})
  }
  return all.sort((a,b)=>a.at-b.at)
}
// How long something runs, for whatever is longer than a story usually is.
export const lasting=(s:number)=>{
  const all=Math.round(s),m=Math.floor(all/60),rest=all%60
  return [m?m+' min':'',rest?rest+' s':''].filter(Boolean).join(' ')
}

// The next place, or the one before. Whoever has only just come to a place wants the one
// before it, and everybody else wants its beginning again.
export const settled=2
export function neighbour(list:readonly {at:number}[],t:number,way:1|-1){
  if(way>0)return list.find(p=>p.at>t+.05)
  const here=indexAt(list,t)
  return list[t-list[here].at<settled?Math.max(0,here-1):here]
}

// Where the thumb stands at a share of the film, moved by some pixels.
const across=(share:number,thumb:number,shift=0)=>'calc('+(+(share*100).toFixed(4))+'% + '+(+(thumb/2-share*thumb+shift).toFixed(3))+'px)'
// The scrubber's thumb stops half its width before either end, and the months stand where it
// stands. One gradient for the whole rail: the browser paints it with the rail, and nothing
// is laid out for it.
export function notches(at:readonly number[],length:number,thumb=14,gap=3){
  const colour='var(--notch)',stops=at.filter(t=>t>0&&t<length).map(t=>{
    const x=(shift:number)=>across(t/length,thumb,shift)
    return `transparent ${x(-gap/2)},${colour} ${x(-gap/2)} ${x(gap/2)},transparent ${x(gap/2)}`
  })
  return stops.length?'linear-gradient(to right,'+stops.join(',')+')':'none'
}

// A dot over the rail where a film of its own begins.
export const dots=(at:readonly number[],length:number,thumb=14)=>
  at.map(t=>`radial-gradient(circle at ${across(t/length,thumb)} var(--dots),var(--ivory) 2px,transparent 2.75px)`).join(',')||'none'

// The place somebody left, from what the device kept. Another release can be longer or shorter,
// and anything can stand in a browser's storage: only a second between the two counts.
export const place=(kept:string|null,from:number,until:number)=>{
  const t=kept===null||!/^\d+(\.\d+)?$/.test(kept)?NaN:Number(kept)
  return t>=from&&t<until?t:undefined
}

export const speeds=[.75,1,1.25,1.5,2] as const
export const rated=(speed:number)=>speed+'×'
export const faster=(speed:number,way:1|-1)=>{
  const i=speeds.findIndex(s=>s===speed)
  return speeds[Math.max(0,Math.min(speeds.length-1,(i<0?1:i)+way))]
}

// Finding a story. Every word has to be there, in any order. Accents, quotes and dashes don't
// matter, so "erdos" finds Erdős. A headline counts before what is said below it.
export const plain=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
  .replace(/[’‘]/g,"'").replace(/[‐‑‒–—−]/g,'-').replace(/ł/g,'l').replace(/ø/g,'o').replace(/ß/g,'ss')
export interface Found{story:Story,excerpt?:string}
export function find(list:readonly Story[],asked:string,month:(t:number)=>string):Found[]{
  const words=plain(asked).split(/\s+/).filter(Boolean)
  if(!words.length)return []
  const first:Found[]=[],second:Found[]=[]
  for(const story of list){
    const head=plain([story.title,story.when,story.film??'',month(story.at)].join(' '))
    if(words.every(w=>head.includes(w))){first.push({story});continue}
    const all=head+' '+plain(story.text)
    if(words.every(w=>all.includes(w)))second.push({story,excerpt:excerpt(story.text,words.find(w=>!head.includes(w))!)})
  }
  return [...first,...second]
}
// The few words around the first place where it stands.
export function excerpt(text:string,word:string,before=28,after=62){
  const words=text.split(/\s+/),at=words.findIndex((_,i)=>plain(words.slice(i,i+3).join(' ')).includes(word))
  if(at<0)return ''
  let i=at,j=at+1
  while(i>0&&words.slice(i-1,at).join(' ').length<=before)i--
  while(j<words.length&&words.slice(at,j+1).join(' ').length<=after)j++
  return (i?'… ':'')+words.slice(i,j).join(' ')+(j<words.length?' …':'')
}

// A way back leads to the last place where the film really played, for `enough` seconds in one
// piece. Whatever somebody only passed on a search is none. The film's opening and its end are no
// place that anybody has to find again: the last of its parts, or, in a release that ends with
// the year, whatever comes after `end`.
export const losable=(parts:readonly Part[],end:number)=>Math.max(end,parts.at(-1)?.at??0)
// A month's name says enough. What follows the year has names of its own in the list.
export const called=(list:readonly Story[],t:number,end:number,month:(t:number)=>string)=>t<end?month(t):list[indexAt(list,t)].title
export const far=60,enough=3
export function wayBack(from:number,until:number){
  let origin:number|undefined
  return {
    played(t:number){origin=t},
    after(jump:number){return origin!==undefined&&origin>=from&&origin<until&&Math.abs(jump-origin)>=far?origin:undefined}
  }
}
