import {start,landing,at,stations,ends,type Ends,length} from './timing.ts'
import {busy,fetched,scene,settle,streaming} from '../overture/stream.ts'
import {leadsTo} from '../overture/link.ts'
import {laid} from '../overture/wear.ts'
import {hurry} from '../overture/rate.ts'
import {rewind} from '../previously/timeline.ts'
import times from '../previously/times.json' with {type:'json'}
import {length as december,start as decembers,at as news} from '../december/timing.ts'
import type {December} from '../december/reel.ts'
import type {Ending} from './reel.ts'

// The released film runs on into the ending. This is all of it that the film
// carries from the start: a clock, and the place where the rest is waiting.
const tag=(name:string)=>document.querySelector<HTMLMetaElement>('meta[name="'+name+'"]')?.content
const rail=typeof document==='undefined'?{} as HTMLInputElement:document.getElementById('position') as HTMLInputElement
const kind=typeof document==='undefined'?undefined:tag('film-ends') as Ends|undefined
// The landing and the hall need WebGL 2. Without it the film ends with December,
// as it did before, instead of running on in the dark.
function graphics(){
  const test=document.createElement('canvas').getContext('webgl2')
  test?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!test
}
// The browser can lose its graphics process before the credits have their canvas. For a
// moment it gives none away then, and gives one again to the next who asks, perhaps only after a
// second. So whoever has failed waits until there are graphics, and asks once more. A second
// failure is told, and so is the first one if the graphics stay away.
export async function patient<T>(ask:()=>Promise<T>,there=graphics,pause=250,tries=40){
  try{return await ask()}catch(e){
    if(!await back(there,pause,tries))throw e
    return ask()
  }
}
// Whether there are graphics, now or after a while.
export async function back(there=graphics,pause=250,tries=40){
  while(!there()){if(!tries--)return false;await new Promise(go=>setTimeout(go,pause))}
  return true
}
const lead=rewind?times.lead:0
// Where its pieces begin, for the list of the film.
export const pieces={ending:start,landing,whole:length,station:at}
// The place in the link that the page was opened with. Its clock says 0 until it is there.
export const linked=(hash:string)=>Number(leadsTo(hash))||0
export let extra=0
// Two versions of the ending's sound: after the landing alone the last note rings out.
export let sound='december/review.m4a'
let capture=false
function decide(there:boolean){
  if(!kind)return
  // It goes by what was built, with graphics or without: a film in one file carries only this one.
  sound=kind==='landing'?'ending/landing.m4a':'ending/review.m4a'
  if(!there){rail.max=String(december+lead);return}
  extra=ends[kind]
  capture=new URLSearchParams(location.search).has('capture')
}
// How long the film is has to be known before the player starts. Nearly always it is known at
// once, and this stays empty. Without graphics it asks for one second more, and as long as
// `patient` does when the link leads into the ending: there, December's end is no answer.
export const deciding=!kind||graphics()?decide(true):back(graphics,250,linked(location.hash)>=start+lead?40:4).then(decide)
// The last minutes. From here on, and never before, the rest is on its way.
const near=75
// Running the script and putting on its styles keeps the page busy, each for about two pictures on
// an iPad and longer after a long play. 75 s before the ending that was in the middle of Claude's
// film. While the researcher looks at her last answer next to nothing moves for a fifth of a second
// (a quarter of 1 in 255 on average at most, on every shape of screen). So both happen there if
// they have come by then. Everything else waits as before, and so does whoever wasn't there then.
export const calm=[decembers+news.oversight+6.25,decembers+news.oversight+6.45] as const
// They are asked for this long before, but never while something of the film itself is on its way.
const errand=20

type Attach=typeof import('./attach.ts')
let attached:Promise<Attach>|undefined,tries=0
const sheet=(href:string)=>new Promise<void>((done,failed)=>{
  const link=document.createElement('link')
  link.rel='stylesheet';link.onload=()=>done();link.onerror=()=>{link.remove();failed(Error('The ending’s styles'))}
  link.href=href;document.head.append(link)
})
let dressed:Promise<void>|undefined
// The script and its styles come first and count afterwards, so that whoever presses while the film
// waits can have them asked for again.
const waiting=()=>document.getElementById('screen')?.getAttribute('aria-busy')==='true'
// The styles are made from what has come, and a link asks for them only where that can't be done.
let ready:ReturnType<typeof laid>
const styles=async(style:string)=>{
  const come:Uint8Array[]=[]
  await fetched(style,waiting,come)
  ready=laid(await new Blob(come as BlobPart[]).text())
}
const dress=(style:string,here=false)=>dressed??=(here?Promise.resolve():styles(style)).then(()=>ready?ready():sheet(style)).catch(e=>{dressed=undefined;throw e})
// Both on their way to that moment.
let early:'come'|'here'|'run'|undefined
function run(t:number){
  const [from,to]=calm,name=import.meta.env.VITE_ENDING_APART&&!attached&&!tries&&tag('film-ending'),style=tag('film-ending-style')
  if(!name||early==='run'||t<from-errand*hurry()||t>=to)return
  const script=new URL(name,location.href).href
  if(!early){
    if(busy())return
    early='come'
    Promise.all([fetched(script,waiting),style&&styles(style)]).then(()=>{early='here'},()=>{/* They are asked for again when they are needed. */})
  }else if(early==='here'&&t>=from){
    early='run'
    // Nothing of them is used yet. What breaks here breaks again below, and is told there.
    import(/* @vite-ignore */ script).then(()=>{if(style)return dress(style,true)}).catch(()=>{})
  }
}
const apart=(url:string)=>fetched(url,waiting).then(()=>import(/* @vite-ignore */ url) as Promise<Attach>)
function fetchRest(){
  const style=tag('film-ending-style')
  if(style)dress(style)
  // A module that failed stays failed at its address. A new visit asks anew.
  const script=tries?'?retry='+tries:''
  return attached??=Promise.all([import.meta.env.VITE_ENDING_LEFT_OUT?Promise.reject(Error('This film ends with December')):import.meta.env.VITE_ENDING_APART
    ?apart(new URL(tag('film-ending')!,location.href).href+script)
    :import('./attach.ts'),dressed]).then(([rest])=>rest).catch(e=>{attached=undefined;tries++;throw e})
}

// Where a part of the ending that starts at `from` has to stand, when the player's clock says
// `now`. Nowhere any more once somebody has jumped back to before it: two parts that both wait
// would clear away each other's stations without end. While the page is `opening` for a link,
// `now` is the place in that link, and every part waits for this one place: else the station
// before it would be built first, for nobody. Later 0 is the start of the film, and somebody
// may well jump there. It counts in hundredths, so a jump to the very start of a part may
// come out a hair before it.
export const wants=(now:number,from:number,opening=false)=>!opening&&now-lead<from-.02?undefined:Math.max(from,now-lead)

type Lines=readonly (readonly [number,string])[]
let tell:((lines:Lines)=>void)|undefined,told:Lines=[]
// December, and behind it the ending as soon as it is there.
export function joined(screen:HTMLCanvasElement,first:December){
  if(!extra)return {film:first,ready(){}}
  let ending:Ending|undefined,making:Promise<Ending>|undefined,size:[number,number]|undefined,last=0,again=0,low=false
  const open=()=>making??=fetchRest().then(async({attach})=>{
    const film=await attach(screen,first,kind as 'landing'|'credits',{length:start+extra+lead,from:start+landing+lead,capture:!!capture,
      describe:lines=>{told=lines.map(([t,text])=>[start+t+lead,text]);tell?.(told)}})
    if(size)film.resize(...size)
    film.low=low
    return ending=film
  }).catch(e=>{making=undefined;throw e})
  // A scene of its own for the landing and for every station. Whoever plays the
  // film gets there with everything ready: the frames build it. After a jump the
  // player holds sound and picture until it stands, as for every scene before it.
  const part=(from:number)=>scene(from,[],async()=>{
    // The monitor shows December's last picture, also to somebody who jumps here.
    const [film]=await Promise.all([open(),from===start&&settle(start+lead-.01)])
    // The player's own clock knows best where somebody has jumped.
    await patient(()=>film.arrive(()=>{
      const opening=document.body.classList.contains('loading')
      return wants(opening?linked(location.hash):Number(rail.value),from,opening)
    }))
  },Infinity,from,(t,reduced)=>{
    low=reduced
    if(ending)ending.low=low
    return !!ending?.stands(t-lead)
  })
  if(streaming){
    part(start)
    if(kind==='credits')for(const [id] of stations)part(start+landing+at[id])
  }
  // Shortly before the ending the film may stand still. It asks for no pictures then, and nothing
  // would get on that they carry along. So the ending goes on by itself, as soon as no picture has
  // come for a moment.
  let still:ReturnType<typeof setTimeout>|undefined
  const rests=()=>{
    clearTimeout(still)
    if(!streaming||last>=start||last<start-near*hurry())return
    still=setTimeout(()=>{
      // A jump is still on its way somewhere, and the line belongs to it.
      if(waiting())rests()
      else if(!document.hidden)open().then(film=>film.rest(last)).catch(e=>console.error('The ending',e))
    },400)
  }
  if(streaming)document.addEventListener?.('visibilitychange',rests)
  const film={
    resize(w:number,h:number){size=[w,h];(ending??first).resize(w,h)},
    prepare(){first.prepare()},
    prepareNext(t:number){
      if(!making)run(t)
      if(!making&&t>start-near*hurry()&&performance.now()>again)open().catch(e=>{again=performance.now()+8000;console.error('The ending',e)})
      ;(ending??first).prepareNext(t)
    },
    leave(){last=0;ending?.leave()},
    frameAt(t:number,low=false){
      last=t;rests()
      if(ending){ending.frameAt(t,low);return}
      if(t<start){first.frameAt(t,low);return}
      // Not streamed, and somebody has jumped here: the last picture stays.
      open().then(()=>{if(last>=start)screen.dispatchEvent(new Event('backdropready'))},e=>console.error('The ending',e))
    }
  }
  return {film,ready:capture?open():undefined}
}
// What the player calls the place it is loading.
export const part=(t:number)=>extra&&t>=start+landing+lead&&kind==='credits'?'the credits':extra&&t>=start+lead?'the ending':undefined
// The page may be ready for the descriptions before they are there, or after.
export const listen=(how:(lines:Lines)=>void)=>{tell=how;how(told)}
