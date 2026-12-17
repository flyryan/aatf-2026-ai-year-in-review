export const $=<T extends HTMLElement=HTMLElement>(q:string,root:ParentNode=document)=>root.querySelector<T>(q)!
export const $$=<T extends HTMLElement=HTMLElement>(q:string,root:ParentNode=document)=>Array.from(root.querySelectorAll<T>(q))
export const pad=(n:number)=>String(n).padStart(2,'0')
export const clock=(s:number)=>Math.floor(s/60)+':'+pad(Math.floor(s%60))
export const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function art(id:string) {
  return (window as Window & {plates?:Record<string,string>}).plates?.[id] || './art/'+id+'.webp'
}
export const icons:Record<string,string>={
 play:'<path fill="currentColor" stroke="none" d="M5 3q0-2 2-1l15 9q2 1 0 2L7 22q-2 1-2-1Z"/>',
 pause:'<path fill="currentColor" stroke="none" d="M5 3h5v18H5zm9 0h5v18h-5z"/>',
 next:'<path fill="currentColor" stroke="none" d="M4 4v16l12-8zm13 0h3v16h-3z"/>',
 prev:'<path fill="currentColor" stroke="none" d="M20 4v16L8 12zM4 4h3v16H4z"/>',
 grid:'<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"/>',
 full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
 exit:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
 book:'<path d="M12 5Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15"/>',
 out:'<path d="M5 19 19 5M6 5h13v13"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 sheets:'<path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 replay:'<path d="M3 5v6h6M3 11a9 9 0 1 1 3 8"/>',
 tune:'<path d="M2 6h5m5 0h10M2 17h11m5 0h4"/><circle cx="9.5" cy="6" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 arrow:'<path d="m9 4 8 8-8 8"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>'
}
export function icon(id:string){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">'+icons[id]+'</svg>'}
export function thumb(i:number,columns:number,rows:number){
  return "background-image:var(--atlas);background-size:"+columns*100+'% '+rows*100+'%;background-position:'+((i%columns)/(columns-1)*100)+'% '+Math.floor(i/columns)/(rows-1)*100+'%'
}
export function toast(message:string){
 const notice=$('#notice')
 notice.textContent=message;notice.getAnimations().forEach(a=>a.cancel())
 notice.animate([{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.85},{opacity:0}],1800)
}

