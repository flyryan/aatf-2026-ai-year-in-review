import type {PaperSize} from './api.ts'
import {wear} from '../overture/wear.ts'

// The page prints itself with everything but the sheet taken away. A frame or
// a new window would have to bring its own styles, which the site's policy
// does not allow.
let clear=()=>{}
export async function printSheet(svg:string,paper:PaperSize){
  // A browser that never said it had finished leaves the last sheet behind.
  clear()
  const page=document.createElement('div')
  page.id='town-print'
  page.innerHTML=svg
  const rules=['#town-print{display:none}',`@page{size:${paper==='a4'?'A4':'letter'};margin:0}`,`@media print{
      html,body{margin:0!important;padding:0!important;width:auto!important;height:auto!important;min-height:0!important;overflow:visible!important;background:#fff!important}
      body>*{display:none!important}
      body>#town-print{display:block!important}
      #town-print svg{display:block}
    }`]
  // The browser prints what has arrived, so wait for the handwriting.
  await Promise.all([...new Set([...page.querySelectorAll('image')].map(im=>im.getAttribute('href')??''))].filter(Boolean).map(src=>{
    const im=new Image();im.src=src
    return im.decode()
  }))
  const undress=wear(rules)
  document.body.append(page)
  clear=()=>{
    page.remove()
    undress()
    window.removeEventListener('afterprint',clear)
    clear=()=>{}
  }
  // Safari on a phone returns from print() while its panel is still open.
  window.addEventListener('afterprint',clear)
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  window.print()
}
