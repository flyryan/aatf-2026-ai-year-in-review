import hall from '../../art/briefs/april-hall.json'
import engine from '../../art/briefs/june-engine.json'
import emissary from '../../art/briefs/september-emissary.json'
import stacks from '../../art/briefs/october-stacks.json'
import skunky from '../../art/briefs/overture-head.json'
import hallArt from '../../public/april/hall.webp?url'
import engineArt from '../../public/june/engine.webp?url'
import emissaryArt from '../../public/september/emissary.webp?url'
import stacksArt from '../../public/october/stacks.webp?url'

const film='https://2026.aatf.ai/#t=',file='https://github.com/flyryan/aatf-2026-ai-year-in-review/blob/main/art/briefs/'
const pairs=[
  {name:'april-hall',cut:false,brief:hall,art:hallArt,alt:'An empty blue table tennis table in a dark hall, without a net.',shot:'rally',at:262.3,clock:'4:22',left:['Animation layers will supply all foreground pieces and the net.','NO NET. Empty table'],
    title:'An empty table',then:'Code strings the net, draws the hand on the paddle and keeps the ball in play.'},
  {name:'june-engine',cut:true,brief:engine,art:engineArt,alt:'A teal steam engine seen from the side, with blank wheels and a blank name panel.',shot:'train',at:535,clock:'8:55',left:['We will add rotating spokes and driving rods later.','A long vacant brass-trimmed side panel where the name will go'],
    title:'An engine with blank wheels',then:'Code turns the spokes, drives the rods and letters the name plate.'},
  {name:'september-emissary',cut:true,brief:emissary,art:emissaryArt,alt:'A small brass firefly with a glowing glass bulb for a body, and no wings.',shot:'emissary',at:751.6,clock:'12:31',left:['wings will be attached by animator'],
    title:'A firefly without wings',then:'The animator was code. It hinges the glass wings on the brass and beats them.'},
  {name:'october-stacks',cut:false,brief:stacks,art:stacksArt,alt:'A round library with three balconies under a glass dome, and nothing in the air.',shot:'stacks',at:941.1,clock:'15:41',left:['NO white sheets, no paper in the air','Center clear for later animation.'],
    title:'A library with nothing in the air',then:'Code flies in 722 sheets of paper, one for each manuscript OpenAI released.'},
]
function marked(text:string,left:string[]){
  const out=document.createDocumentFragment()
  const at=left.map(w=>{const i=text.indexOf(w);if(i<0)throw Error('Not in the prompt: '+w);return [i,i+w.length]}).sort((a,b)=>a[0]-b[0])
  let from=0
  for(const [a,b] of at){const m=document.createElement('mark');m.textContent=text.slice(a,b);out.append(text.slice(from,a),m);from=b}
  out.append(text.slice(from));return out
}
export function prompts(){
  document.getElementById('face-prompt')!.append(marked(skunky.prompt,['Completely REMOVE BOTH EARS','Remove both of his EYEBROWS and both PUPILS','Remove mouth and tongue']))
  document.getElementById('pairs')!.append(...pairs.map(p=>{
    const row=document.createElement('article')
    row.innerHTML=`<header><h3>${p.title}</h3><p>${p.left.map(w=>`<q>${w}</q>`).join(' ')}</p></header>
      <figure><img src="${p.art}" alt="${p.alt}"${p.cut?'':' class="full"'} loading="lazy" decoding="async"><figcaption>The painting that came back.</figcaption></figure>
      <figure><a href="${film+p.at}"><img src="./pictures/${p.shot}.webp" width="1280" height="720" alt="The finished shot in the film." loading="lazy" decoding="async"></a><figcaption>${p.then} <a href="${film+p.at}">See it at ${p.clock}</a></figcaption></figure>
      <details><summary>Read the whole prompt</summary><blockquote></blockquote><a class="small" href="${file+p.name}.json">The prompt file</a></details>`
    row.querySelector('blockquote')!.append(marked(p.brief.prompt,p.left));return row
  }))
}
