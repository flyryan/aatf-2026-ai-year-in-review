import {address,streaming} from '../overture/stream.ts'
import {still} from './timeline.ts'
import at from './times.json' with {type:'json'}
import article from './article.json' with {type:'json'}

// What the hosted page fetches while the cover stands, in the order in which it is needed: the
// first pictures behind Play, the head of the sound, and then the script with the months.
const named=typeof document==='undefined'?undefined:document.querySelector<HTMLMetaElement>('meta[name="film-months"]')?.content
export const script=named&&new URL(named,location.href).href
const linked=streaming&&!!Number(new URLSearchParams(location.hash.slice(1)).get('t'))

const rest=(ms=60)=>new Promise(go=>setTimeout(go,ms))
const playing=()=>document.body.dataset.state==='playing'
const waiting=()=>document.getElementById('screen')!.getAttribute('aria-busy')==='true'
const now=()=>Number((document.getElementById('position') as HTMLInputElement).value)
// Somebody has jumped behind the prologue, or the film has got there.
const wanted=()=>linked||waiting()&&now()>=at.lead

// An image element would only ask once the page is free again.
function picture(name:string){
  const link=document.createElement('link')
  link.rel='preload';link.as='image';link.fetchPriority='low';link.href=address('previously/'+name+'.jpg')
  document.head.append(link)
  return new Promise<unknown>(done=>{link.onload=link.onerror=done})
}
// The start of the sound, with its table. Some phones only fetch it when Play is pressed.
const head=()=>new Promise<unknown>(done=>{
  const sound=document.querySelector<HTMLAudioElement>('#soundtrack')
  if(!sound||sound.readyState||sound.error)return done(0)
  for(const word of ['loadedmetadata','suspend','error'])sound.addEventListener(word,done,{once:true})
})
const first=streaming&&!linked?Promise.all([picture('happy-new-year'),picture('looking-ahead'),head()]):undefined

const pictures=article.filter(r=>r.kind==='image').length
const lastYear=()=>performance.getEntriesByType('resource').filter(e=>e.name.includes('/previously/')).length>=pictures
async function come(script:string){
  let before=!!first
  void first?.then(()=>{before=false})
  // Whoever has pressed Play already needs all the pictures of last year before the months.
  while(!wanted()&&(before||playing()&&now()<at.endScroll-2&&!lastYear()))await rest()
  // Asked for like this, a script that didn't arrive can be asked for again. A module that
  // failed can stay failed at its address, and the ending needs the months at this very one.
  const reply=await fetch(script,{priority:wanted()?'high':'low'})
  if(!reply.ok)throw Error('The months didn’t come')
  // Piece by piece, because taking three megabytes at once would hold up a picture.
  const pieces=reply.body!.getReader()
  while(!(await pieces.read()).done);
}
// The browser translates it, mostly beside the page, before it runs.
async function translate(script:string){
  const link=document.createElement('link')
  if(!link.relList.supports('modulepreload'))return
  link.rel='modulepreload';link.crossOrigin='';link.href=script
  await new Promise(done=>{link.onload=link.onerror=done;document.head.append(link)})
}
// The film runs and something moves. While the title stands, the pictures of last year are
// drawn ahead (player.ts), so that counts too. Behind the last still picture there is no
// better moment to come, and January has to be there in time.
export const moving=(time:number)=>time<at.startScroll||!still(time)&&time<at.exit
// The script is here, and nobody can see that running it keeps the page busy, for a tenth of
// a second on a computer and a third on a slow phone. So it isn't begun at the very end of a
// still picture either.
const quiet=async()=>{while(playing()&&!waiting()&&(moving(now())||moving(Math.min(now()+.4,at.exit))))await rest()}
export async function unseen(){
  // Single pictures are taken from a page that has everything at once.
  if(!streaming)return
  for(;;)try{await come(script!);break}catch(e){
    if(wanted())throw e
    await rest(2000)
  }
  await quiet();await translate(script!);await quiet()
}
