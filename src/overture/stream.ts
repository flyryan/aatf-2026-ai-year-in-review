import {type C,safari,sheet} from './paint.ts'
import {google,held} from './plates.ts'
import {type Stretch,approach,fine,lay} from './near.ts'
import {near,local,hand} from './faces.ts'
import late from './late.json' with {type:'json'}
import {type Part,around,borders,emptied,renewed,tidy} from './kept.ts'

// The hosted build carries the URL of a seekable soundtrack. Standalone
// files, dev previews and frame exports still have the whole film up front.
export const soundtrack=typeof document==='undefined'?null:document.querySelector<HTMLMetaElement>('meta[name="film-audio"]')?.content
export const streaming=!!soundtrack&&!new URLSearchParams(location.search).has('capture')

export function resource(path:string){
  const files=(window as Window & {overtureFiles?:Record<string,string>}).overtureFiles
  return files?.[path]||manifest[path]?.[2]||'./'+path
}

// The same file on a staged site, where the path alone would stay in the cache.
export const address=(path:string)=>resource(path)+(manifest[path]?'?v='+manifest[path][0]:'')

// An edge release pins each image to its immutable URL. Local site builds
// and existing standalone cuts continue to use the two-field entries.
// Whoever takes single pictures of a release needs these addresses too.
const manifest:Record<string,[string,number,string?]>=soundtrack?
  JSON.parse(document.querySelector<HTMLMetaElement>('meta[name="film-cels"]')?.content||'{}'):{}
const sizes=new WeakMap<HTMLImageElement,number>()
const sources=new WeakMap<HTMLImageElement,string>()
const alternatives=new WeakMap<HTMLImageElement,string>()
const requests=new WeakMap<HTMLImageElement,Promise<void>>()
const failed=new WeakSet<HTMLImageElement>()
// The pictures that a scene is waiting for at this moment.
const missing=new Set<HTMLImageElement>()
let retry=0
const anew=(src:string)=>src+(src.includes('?')?'&':'?')+'retry='+ ++retry
// Chrome throws away what decode() unpacks before a canvas can draw it. There the art only
// has to have arrived: near.ts unpacks it.
const arrived=(image:HTMLImageElement)=>google&&streaming?new Promise<void>((go,stop)=>{
  if(image.complete)return image.naturalWidth?go():stop()
  image.addEventListener('load',()=>go(),{once:true});image.addEventListener('error',stop,{once:true})
}):image.decode()
// Another address in the meantime means that a second request was faster (insist).
function either(image:HTMLImageElement):Promise<void>{
  const from=image.src
  return arrived(image).catch(e=>{if(image.src===from)throw e;return either(image)})
}
export function decode(image:HTMLImageElement){
  let task=requests.get(image)
  if(!task){
    const src=sources.get(image)!
    // WebKit can reuse the failed response if we assign exactly the same
    // URL. Only a rejected request gets a fresh URL on the next visit.
    if(!image.src)image.src=src
    else if(streaming&&(failed.has(image)||(image.complete&&!image.naturalWidth)))image.src=anew(src)
    const fallback=alternatives.get(image)
    missing.add(image)
    task=either(image)
    if(fallback)task=task.catch(()=>{
      // A browser without an AVIF decoder can still use the WebP master.
      // Any later retry should target the compatible encoding directly.
      alternatives.delete(image)
      sources.set(image,fallback)
      image.src=fallback
      return either(image)
    })
    requests.set(image,task)
    task.then(()=>{missing.delete(image)},()=>{missing.delete(image);failed.add(image);requests.delete(image)})
  }
  return task
}
// A picture of nobody else's, from its own address. decode() asks for it.
export function single(url:string){const image=new Image();sources.set(image,url);return image}

// An answer can fall silent without an error, and then the film would wait for good. How long
// is too long nobody can say, but whoever presses Play or jumps meanwhile has waited enough
// (player.ts). On a slow line that is only impatience, and everything twice would make it slower
// still. So a short question goes out first. If that is answered and what is missing has not moved,
// its request has fallen silent, and it is asked for once more. The question waits its turn like a
// picture, or it would overtake those that are only slow. It has an address of its own, or Chrome
// would throw away what it has kept of the file.
// Whoever presses again has it asked anew, one at a time: only a new request makes Chrome look
// whether a connection is still alive. If it isn't, Chrome opens another one and repeats everything.
const presses=new Set<()=>void>()
// Chrome only looks after ten seconds of silence, so a question that is younger is left alone.
async function there(url:string,signal:AbortSignal){
  for(;;){
    const ask=new AbortController(),end=()=>ask.abort(),from=performance.now()
    let renewed=false
    const renew=()=>{if(performance.now()-from>=10000){renewed=true;end()}}
    presses.add(renew);signal.addEventListener('abort',end)
    try{return await fetch(url+(url.includes('?')?'&':'?')+'there',{method:'HEAD',cache:'no-store',priority:'low',signal:ask.signal})}
    catch(e){if(!renewed||signal.aborted)throw e}
    finally{presses.delete(renew);signal.removeEventListener('abort',end)}
  }
}
// The second request for a picture goes behind everything else on the line, so it only gets what
// is left over. Safari doesn't know that way and asks for no picture twice.
const spare=(url:string,signal:AbortSignal)=>new Promise<unknown>((done,fail)=>{
  const link=document.createElement('link')
  if(!link.relList.supports('prefetch'))return fail()
  link.rel='prefetch';link.as='image';link.href=url
  link.onload=done;link.onerror=fail
  signal.addEventListener('abort',()=>{link.remove();fail()})
  document.head.append(link)
})
let asking=false
// Whoever presses while the film waits: scripts, typefaces and pictures.
export function insist(){
  for(const tell of [...presses])tell()
  void typefaces();void pictures()
}
async function pictures(){
  if(asking)return
  asking=true
  // One picture after the other, however often somebody presses. A picture tells its size as soon
  // as it begins to come.
  for(const image of missing){
    const from=image.src,src=sources.get(image)!,stop=new AbortController()
    requests.get(image)!.catch(()=>{}).then(()=>stop.abort())
    try{
      await there(src,stop.signal)
      if(image.naturalWidth)continue
      const again=anew(src)
      await spare(again,stop.signal)
      // The answer that is there first counts. This one is in the browser's store now.
      if(missing.has(image)&&image.src===from)image.src=again
    }catch{/* The first request goes on, and the next press asks again. */}
  }
  asking=false
}
// A script that runs later from its own address, and is only fetched here. Piece by piece, because
// taking three megabytes at once would hold up a picture, and to see whether it still moves.
// Whoever needs the file itself gets the pieces, and hears what kind it is.
export async function fetched(url:string,waiting:()=>boolean,into?:Uint8Array[]){
  for(let fresh=false;;){
    const stop=new AbortController()
    let alive=false,silent=false,asking=false
    const press=()=>{
      if(!waiting()||asking)return
      asking=true;alive=false
      there(url,stop.signal).then(()=>{
        asking=false
        if(!alive&&!fresh){silent=true;stop.abort()}
      },()=>{asking=false})
    }
    presses.add(press)
    try{
      const reply=await fetch(url,{priority:waiting()?'high':'low',cache:fresh?'reload':'default',signal:stop.signal})
      if(!reply.ok)throw Error('Didn’t come: '+url)
      const pieces=reply.body!.getReader()
      if(into)into.length=0
      for(let next;!(next=await pieces.read()).done;){alive=true;fresh=false;into?.push(next.value)}
      return reply.headers.get('content-type')??''
    }catch(e){
      if(!silent)throw e
      fresh=true
      // The old request has to be gone from the browser's store before the new one writes there.
      await new Promise(go=>setTimeout(go,60))
    }finally{presses.delete(press)}
  }
}

// Register stable image objects. Later shots often reuse a plate from a
// different month. Waiting on the plate never loads the rest of that month.
const shared=new Map<string,HTMLImageElement>()
export async function loadCels<T extends string>(chapter:string,names:readonly T[],format:'webp'|'jpg'='webp'){
  const result={} as Record<T,HTMLImageElement>
  await Promise.all(names.map(async name=>{
    const original=name==='crest'?'brand/aatf.webp':chapter+'/'+name+'.'+format
    // The prologue borrows the desk from the opening and the CRT from May.
    const reuse=shared.get(original)
    if(reuse){
      result[name]=reuse
      if(!streaming)await decode(reuse)
      return
    }
    const image=result[name]=new Image()
    shared.set(original,image)
    // Every chapter names its art here when the page opens. A file that the site
    // was built without shows up at once, not when its scene comes. The film
    // check (tools/check-film.mjs) stops at any such line.
    if(streaming&&!manifest[original]&&!original.startsWith('brand/'))console.error('Not in this release: '+original)
    const alternate=chapter+'/'+name+'.avif'
    // Single pictures are taken from the masters.
    const path=streaming&&manifest[alternate]?alternate:original
    const entry=manifest[path]
    if(path!==original)alternatives.set(image,resource(original)+'?v='+manifest[original][0])
    sources.set(image,resource(path)+(entry?'?v='+entry[0]:''))
    if(entry)sizes.set(image,entry[1])
    if(!streaming)await decode(image)
  }))
  return result
}

export type PaintBreak=()=>Promise<void>
type Prepare=(pause?:PaintBreak)=>void|Promise<void>
// Work that would hold up a picture, one step between two of them. A jump comes
// without the pause and has all of it at once.
export function spread(steps:Iterator<unknown>,pause?:PaintBreak){
  if(pause)return (async()=>{while(!steps.next().done)await pause()})()
  while(!steps.next().done);
}
type Progress=(loaded:number,total:number)=>void
type Moment={start:number,images:HTMLImageElement[],ready?:boolean,fresh?:HTMLImageElement[]}
type Scene=Moment&{
  stillAt:number,warmAt:number,prepare?:Prepare,pending?:Promise<void>,
  prefetched?:boolean,progress?:Progress,loaded:number
  // A scene that is built while the film plays, and cleared away after it, says
  // for itself whether it is there.
  stands?:(time:number,reduced:boolean)=>boolean
}
const scenes:Scene[]=[]
// Chrome lets go of all the page's typefaces when one rule changes. Asked for at once, the others are
// back before anything is painted, and one on its way isn't fetched twice.
const bare=(family:string)=>family.replace(/["']/g,'')
const named=(f:{family:string,weight:string})=>bare(f.family)+' '+f.weight
function exchange(change:()=>void){
  const had=[...document.fonts].filter(f=>/^load/.test(f.status)).map(named)
  change()
  for(const f of document.fonts)if(f.status==='unloaded'&&had.includes(named(f)))f.load().catch(()=>{})
  for(const tell of [...swaps])tell()
}
// The rules that the page's typefaces come from, of all that stand like this at the moment.
function rules(status:FontFaceLoadStatus){
  const all:{name:string,family:string,weight:string,url:string,face():FontFace|undefined,put(url:string):void,stand(texts:string[]):()=>void}[]=[]
  const names=[...document.fonts].filter(f=>f.status===status).map(named)
  // An extension may have put in a sheet that nobody else can read.
  const own=[...document.styleSheets].filter(sheet=>{try{return sheet.cssRules}catch{return false}})
  if(names.length)for(const sheet of own)for(const rule of sheet.cssRules){
    if(!(rule instanceof CSSFontFaceRule))continue
    const family=bare(rule.style.getPropertyValue('font-family')),weight=rule.style.getPropertyValue('font-weight'),name=named({family,weight})
    const text=rule.cssText,file=/url\(["']?([^"')]+)["']?\)/.exec(text)
    // Others in its place, and a way to take those out again.
    const stand=(texts:string[])=>{
      const i=[...sheet.cssRules].indexOf(rule)
      exchange(()=>{sheet.deleteRule(i);for(const text of texts)sheet.insertRule(text,i)})
      const there=texts.map((_,n)=>sheet.cssRules[i+n])
      return ()=>exchange(()=>{for(const one of there)sheet.deleteRule([...sheet.cssRules].indexOf(one))})
    }
    if(names.includes(name)&&file)all.push({name,family,weight,url:new URL(file[1],sheet.href??document.baseURI).href,face:()=>[...document.fonts].find(f=>named(f)===name),stand,
      put(url){stand([text.replace(file[0],`url("${url}")`)])}})
  }
  return all
}
// All of them have to be there before anything is painted with them. One that was lost on its way
// stays broken for as long as the page is open: the browser never asks for it again. So its rule is
// put in anew, under another address: once at once, and then whenever somebody comes back for it.
// A line that breaks loses several, one after the other, and each of them has its second try.
const swaps=new Set<()=>void>()
export async function lettered(faces:readonly string[]){
  const tried=new Set<string>()
  for(;;){
    let tell=()=>{}
    const swapped=new Promise<boolean>(go=>{tell=()=>go(true)})
    swaps.add(tell)
    try{
      if(!await Promise.race([swapped,Promise.all(faces.map(f=>document.fonts.load(f))).then(()=>false)]))return
    }catch(e){
      if(!streaming)throw e
      const broken=rules('error'),fresh=broken.filter(r=>!tried.has(r.name))
      for(const {name,url,put} of fresh){tried.add(name);put(anew(url))}
      if(fresh.length)continue
      if(plain&&broken.length)await makeshift()
      // Unless somebody else has asked for it again meanwhile, that was all.
      else if(broken.length||!rules('loading').length){if(plain)return;throw e}
    }finally{swaps.delete(tell)}
  }
}
// Some never come: an extension or a company's rule keeps typefaces out. When a press on Play
// hasn't brought one either, the film plays in what the device has (faces.ts).
let plain=false
export const makeDo=()=>!plain&&rules('error').length>0&&(plain=true)
interface Lost{family:string,weight:string,url:string,clear():void,asked?:boolean,ours?:FontFace}
const lost=new Set<Lost>()
// The size, in percent, at which no long line gets wider in the device's hand than in our own.
async function width(family:string,weight:string){
  const face=new FontFace('Device '+family,local(family),{weight})
  try{await face.load()}catch{return 100}
  document.fonts.add(face)
  const c=document.createElement('canvas').getContext('2d')!;c.font=`${weight} 100px "Device ${family}"`
  const most=Math.min(...Object.entries(hand[family]).map(([line,own])=>own*1e4/c.measureText(line).width))
  document.fonts.delete(face)
  return Math.floor(most)
}
async function makeshift(){
  const most=new Map<string,number>()
  await Promise.all(rules('error').map(async({family,weight})=>{if(hand[family])most.set(family,await width(family,weight))}))
  for(const {weight,family,url,stand} of rules('error'))lost.add({family,weight,url,clear:stand(near(family,weight,most.get(family)))})
  const names=[...lost].map(one=>one.family)
  await Promise.all([...document.fonts].filter(f=>names.includes(bare(f.family))).map(f=>f.load().catch(()=>{})))
}
// The film's own typefaces are there, and what is measured with them holds for good.
export const ours=(font:string)=>!lost.size&&document.fonts.check(font)
// Each new scene asks for them again.
let act:Scene|undefined
function newScene(shot?:Scene){
  act=shot
  for(const one of lost)if(!one.asked){
    one.asked=true
    const face=new FontFace(one.family,`url("${anew(one.url)}")`,{weight:one.weight,display:'swap'})
    face.load().then(()=>{one.ours=face},()=>{one.asked=false})
  }
}
// The ones that have come meanwhile begin after a picture in which nobody has written a word, with
// the controls away. So no word ever changes while it stands.
let words=true,watched=false
export function retype(away:()=>boolean){
  if(!lost.size)return
  if(!watched)for(const {prototype:p} of [CanvasRenderingContext2D,...typeof OffscreenCanvasRenderingContext2D==='undefined'?[]:[OffscreenCanvasRenderingContext2D]] as {prototype:CanvasRenderingContext2D}[]){
    const write=p.fillText
    p.fillText=function(...a){words=true;return write.apply(this,a)}
  }
  if(watched&&!words&&away())for(const one of lost)if(one.ours){one.clear();document.fonts.add(one.ours);lost.delete(one)}
  watched=true;words=false
}
// An answer can fall silent without an error, and then the film would wait for good. How long is
// too long nobody can say, and the browser doesn't tell whether a typeface is still arriving. So
// somebody has to press Play or jump twice while the film waits (player.ts). The first time only a
// short question goes out, behind everything else. If the line has answered that, and no typeface
// has come since, the second time fetches the missing ones once more, and whichever is there first
// counts. One that does come shows that the others are on their way as well.
// The question has an address of its own, or Chrome would throw away what it has kept of the file.
const overdue=new Set<string>()
let question:AbortController|undefined,asked=0,fetching=false
async function typefaces(){
  const missing=rules('loading')
  if([...overdue].some(url=>!missing.some(r=>r.url===url)))overdue.clear()
  const again=missing.filter(r=>overdue.has(r.url))
  if(again.length&&!fetching){
    fetching=true
    for(const {url,face,put} of again){
      const stop=new AbortController()
      face()?.loaded.catch(()=>{}).then(()=>stop.abort())
      try{
        const next=anew(url),reply=await fetch(next,{priority:'low',signal:stop.signal})
        await reply.arrayBuffer()
        // It is in the browser's store now.
        if(reply.ok&&face()?.status==='loading')put(next)
      }catch{/* The first request goes on, and the next press tries again. */}
      if(stop.signal.aborted)break
    }
    fetching=false
    return
  }
  // One question at a time. After ten seconds a new one makes sense: only then does Chrome look
  // whether a connection that says nothing is still alive.
  if(!missing.length||(question||fetching)&&performance.now()-asked<10000)return
  question?.abort()
  const mine=question=new AbortController(),[{url}]=missing
  asked=performance.now()
  try{
    await fetch(url+(url.includes('?')?'&':'?')+'there',{method:'HEAD',cache:'no-store',priority:'low',signal:mine.signal})
    for(const r of missing)overdue.add(r.url)
  }catch{/* No answer. The next press asks again. */}
  if(question===mine)question=undefined
}
// The ones that every scene waits for.
let faces:readonly string[]=[],type:Promise<unknown>|undefined
const typed=()=>type??=lettered(faces).catch(e=>{type=undefined;throw e})
export function lettering(names:readonly string[]){
  faces=names;type=undefined
  const loading=typed()
  loading.catch(()=>{})
  return loading
}

// Start at the first frame of an overlap, listing both shots' art. A scene
// can share its preparation step with other scenes (e.g. April's butterfly).
export function scene(start:number,images:readonly (HTMLImageElement|ImageBitmap)[],prepare?:Prepare,warmAt=start-14,stillAt=start,stands?:Scene['stands']){
  if(!streaming)return prepare?.()
  if(joining){
    if(start<0)return
    start+=offset;warmAt+=offset;stillAt+=offset
  }
  const plates=images.filter((im):im is HTMLImageElement=>im instanceof HTMLImageElement&&sources.has(im))
  scenes.push({start,stillAt,warmAt,images:[...new Set(plates)],prepare,loaded:0,stands})
  scenes.sort((a,b)=>a.start-b.start)
}

// The chapters are authored on the original score clock. Move their
// stream deadlines together before registering the prologue's own shots.
let offset=0
export function prependScenes(seconds:number){
  offset+=seconds
  known=0
  for(let i=scenes.length-1;i>=0;i--){
    const shot=scenes[i]
    if(shot.start<0){scenes.splice(i,1);continue} // replace the old cover
    shot.start+=seconds
    shot.stillAt+=seconds
    shot.warmAt+=seconds
  }
}

// The months come in a script of their own, behind the prologue. Until they are there, every
// place from `from` on waits for them. Then they register their scenes, still on their own clock.
let joining=false,behind=Infinity,rest:Promise<unknown>|undefined,bring:(()=>Promise<unknown>)|undefined
export function later(from:number,coming:()=>Promise<unknown>){joining=true;behind=from;bring=coming;fetchRest().catch(()=>{})}
// The list of paintings that appear in the middle of a scene knew none of theirs so far.
const fetchRest=()=>rest??=bring!().then(()=>{joining=false;behind=Infinity;moments=undefined},e=>{rest=undefined;throw e})

// The two-move game is available after the final frame, including a
// direct visit to the end before the viewer has passed through March.
export function finale(images:HTMLImageElement[]){
  const last=scenes.at(-1)
  if(last)last.images=[...new Set([...last.images,...images])]
}

// When each picture is drawn, on the clock of the score, wide or upright. The lists of the
// scenes also name what a scene only has to wait for: Claude's pages, textures, the other
// shape's desk. tools/drawn-pictures.mjs finds the moments, and the list comes with the
// months. Until then every picture is drawn from its file. `fine` are those that a scene draws
// small with better smoothing, without having drawn them large before (near.ts).
type Spans=Record<string,number[][]>
let whole:{ahead:Spans,drawn:Spans,fine:string[]}={ahead:{},drawn:{},fine:[]}
let drawn:Stretch[]=[],printed:Stretch[]=[],known=0
export function drawnWhen(list:typeof whole){whole=list;known=0}
function stretches(){
  // A chapter that comes later brings its pictures with it.
  if(known!==shared.size){
    known=shared.size
    const named=(name:string)=>shared.get(name+'.webp')??shared.get(name)
    const list=(all:Spans)=>Object.entries(all).flatMap(([name,spans])=>{
      const image=named(name)
      return image?spans.map(([from,to])=>({image,from:from+offset,to:to+offset})):[]
    })
    drawn=list(whole.drawn);printed=list(whole.ahead)
    for(const image of whole.fine.map(named))if(image)fine.add(image)
  }
  return drawn
}
// What a scene draws before it can be seen, and after a jump also what its first frame shows.
// A scene can list art whose prints were made for an earlier one. Only a jump makes them again.
function wanted(shot:Scene,time?:number){
  const art:HTMLImageElement[]=[],film=stretches()
  if(shot.prepare)for(const {image,from,to} of printed)
    if(shot.images.includes(image)&&(time!==undefined||to>=shot.warmAt-.5&&from<=shot.start))art.push(image)
  if(time!==undefined)for(const {image,from,to} of film)if(from<=time+.1&&time-.1<=to)art.push(image)
  return [...new Set(art)]
}

function load(shot:Scene,progress?:Progress,time?:number){
  if(progress)shot.progress=progress
  const total=shot.images.length+1
  if(!shot.pending){
    shot.loaded=0
    let failed=false
    const tasks=shot.images.map(image=>decode(image).then(()=>{
      if(failed)return
      shot.loaded++
      shot.progress?.(shot.loaded,total)
    }))
    // Only speculative work can wait. Once the playhead requests this
    // shot, finish the remaining layers without adding time to the seek.
    // After a stop of the graphics (see below) the pieces painted so far are empty. The scene
    // prepares again, and the rest of the old pieces would end up in its place.
    const pause=(began=stops)=>async()=>{
      if(!shot.progress)await new Promise<void>(resume=>setTimeout(resume,16))
      if(stops!==began)throw Error('The graphics have stopped')
    }
    const pending:Promise<void>=shot.pending=Promise.all([...tasks,typed()]).then(async()=>{
      const done=google?await lay(wanted(shot,shot.progress&&time),!!shot.progress):undefined
      try{if(shot.pending===pending)await shot.prepare?.(shot.progress?undefined:pause())}finally{done?.()}
    }).then(()=>{
      // The graphics have stopped meanwhile: see below.
      if(shot.pending!==pending)return
      shot.ready=true
      shot.progress?.(total,total)
      shot.progress=undefined
    }).catch(error=>{
      failed=true
      if(shot.pending!==pending)return
      shot.pending=shot.progress=undefined
      throw error
    })
  }
  progress?.(shot.loaded,total)
  return shot.pending
}

// The browser's graphics process has stopped (kept.ts), and all that the scenes
// have painted beforehand is empty. Each prepares again: the one on the screen
// at once, as after a jump, the ones ahead in their own time.
function unprepare(){
  for(const shot of scenes)if(shot.prepare){
    shot.ready=shot.pending=undefined
    shot.prefetched=false
  }
}
let stops=0
emptied(()=>{stops++;dot=undefined})
renewed(unprepare)

// When a new scene is on the screen, whatever belongs to parts of the film that are far from it goes
// (kept.ts). The scenes of the parts that lost something prepare again when somebody comes back to
// them. One that is still preparing is left alone until the next change.
let shown:Scene|undefined
function leave(time:number){
  const shot=currentShot(time,false)
  if(!shot||shot===shown)return
  shown=shot
  const there=around(shot.start-offset,time-offset)
  const poorer=tidy(there)
  scenes.forEach((other,i)=>{
    if(other===shot||!other.prepare||other.stands||other.pending&&!other.ready)return
    const from=other.start-offset,to=(scenes[i+1]?.start??Infinity)-offset
    const far=borders.some(([part,start]:[Part,number],k)=>start<to&&(borders[k+1]?.[1]??Infinity)>from&&poorer.has(part))
    if(far){other.ready=other.pending=undefined;other.prefetched=false}
  })
}

// Everything a moment needs, for whoever draws it without playing it.
export const settle=(time:number)=>{
  const shot=currentShot(time,false)
  return shot&&!shot.ready?load(shot):undefined
}

// True while any scene is on its way, including one the film fetches ahead.
export const busy=()=>scenes.some(s=>!!s.pending&&!s.ready||s.images.some(image=>image.src&&!image.complete))

// No promises or new work on ordinary video frames.
function currentShot(time:number,reduced:boolean){
  // A reduced-motion still can show the completed picture before the
  // corresponding animated reveal has exposed its first pixel.
  return scenes.findLast(s=>(reduced?s.stillAt:s.start)<=time)
}
const present=(shot:Scene,time:number,reduced:boolean)=>shot.stands!(time,reduced)&&shot.images.every(image=>image.complete&&image.naturalWidth>0)
export function need(time:number,progress:Progress,reduced=false):Promise<unknown>|undefined{
  if(time>=behind)return fetchRest().then(()=>need(time,progress,reduced))
  const shot=currentShot(time,reduced)
  if(lost.size&&shot!==act)newScene(shot)
  if(!shot)return
  if(shot.stands){
    if(present(shot,time,reduced))return
    if(shot.ready)shot.ready=shot.pending=undefined
  }
  return shot.ready?undefined:load(shot,progress,time)
}

// A cold deep link may land a second before a major change of set.
// Estimate the shortfall from this navigation's actual transferred bytes.
// Cache hits and small samples don't tell us the speed of the connection.
export function transferRate(resources:PerformanceResourceTiming[]){
  let begin=Infinity,end=0,bytes=0
  for(const {startTime,responseEnd,transferSize} of resources){
    if(transferSize<1024||responseEnd<=startTime)continue
    begin=Math.min(begin,startTime);end=Math.max(end,responseEnd);bytes+=transferSize
  }
  return bytes>=300000&&end-begin>=250?1000*bytes/(end-begin):Infinity
}
export function reserve(time:number,rate:number,reduced=false,asked:readonly HTMLImageElement[]=[]){
  const current=currentShot(time,reduced)
  // A cached player may have no timing sample and still be missing the
  // pictures on the other side of a cut. For a direct start only, budget
  // for a slow link over the next three seconds. A cache hit finishes
  // immediately. Never wait for later shots or delay the cover this way.
  const unmeasured=time>0&&rate===Infinity
  if(unmeasured)rate=160_000
  if(!current||!Number.isFinite(rate)||rate<=0)return {buffer:[],grace:0}
  const seen=new Set(current.images)
  const queue:HTMLImageElement[]=[]
  // At the beginning the browser is still filling its first audio
  // range. One large painting can share the link with it for seconds.
  const share=time===0?.5:.66
  let total=0,shortfall=0
  for(const shot of scenes){
    if(shot.start<=time)continue
    if(shot.start-time>(unmeasured?3:time?54:7))break
    for(const image of shot.images){
      if(seen.has(image)||image.src&&(image.complete||!asked.includes(image)))continue
      seen.add(image)
      queue.push(image)
      total+=sizes.get(image)??0
    }
    shortfall=Math.max(shortfall,total-rate*share*Math.max(0,shot.stillAt-time-.35))
  }
  const buffer:HTMLImageElement[]=[]
  let bytes=0
  // For the opening, fetch the room first if the small character layers
  // alone won't make up the shortfall. Otherwise leave it for playback.
  if(!time&&queue.some(image=>(sizes.get(image)??0)>total-shortfall)){
    queue.sort((a,b)=>(sizes.get(b)??0)-(sizes.get(a)??0))
  }
  const limit=800*1024
  for(const image of queue){
    const size=sizes.get(image)??0
    if(bytes>=shortfall||bytes+size>limit)break
    buffer.push(image);bytes+=size
  }
  // The next shot can be larger than the first. A fixed timeout for
  // this head start cuts playback into two starts on slower connections.
  // Budget just the missing bytes, never longer than a short opening shot.
  const grace=buffer.length?Math.min(6500,Math.max(2200,Math.ceil(1000*Math.min(bytes,shortfall)/rate))):0
  return {buffer,grace}
}
export function openAt(time:number,progress:Progress,reduced=false):Promise<unknown>|undefined{
  if(time>=behind)return fetchRest().then(()=>openAt(time,progress,reduced))
  const shot=currentShot(time,reduced)
  if(shot&&(shot.stands?present(shot,time,reduced):shot.ready))return need(time,progress,reduced)
  const rate=measured()
  // Somebody can press Play before the page has received enough to tell how fast the
  // connection is. The next pictures are asked for as on a slow one, and once the first
  // are there it shows whether they have to be waited for.
  const early=!time&&rate===Infinity
  const {buffer,grace}=reserve(time,early?160_000:rate,reduced)
  if(!buffer.length)return need(time,progress,reduced)
  return buffered(time,progress,buffer,early?undefined:grace,reduced)
}
const measured=()=>transferRate(performance.getEntriesByType('resource') as PerformanceResourceTiming[])
async function buffered(time:number,progress:Progress,buffer:HTMLImageElement[],grace:number|undefined,reduced:boolean){
  let done=0,total=0,extra=0,active=true
  const current=need(time,(n,m)=>{done=n;total=m;progress(n+extra,m+buffer.length)},reduced)
  const early=new Map(buffer.map(image=>[image,(async()=>{
    try{await decode(image)}catch{/* The next shot can retry a failed speculative download. */}
    extra++
    if(active)progress(done+extra,total+buffer.length)
  })()]))
  // A speculative request must never hold the requested scene hostage.
  let timeout=0
  try{
    await current
    let wanted=buffer
    if(grace===undefined)({buffer:wanted,grace}=reserve(time,measured(),reduced,buffer))
    if(wanted.length)await Promise.race([Promise.all(wanted.map(image=>early.get(image))),new Promise(resolve=>{timeout=window.setTimeout(resolve,grace)})])
  }finally{
    active=false
    clearTimeout(timeout)
  }
}

// A picture that is not on the screen loses its unpacked pixels again after a
// few seconds, and Safari would unpack it in the middle of the frame that draws
// it first, up to 40 ms for a painting. Have that done just before its scene,
// off the page's own thread and one picture after the other. Safari counts such
// a picture as unused, though, and drops it for the next one unless it was drawn
// within the last second, so each goes into a single dot until its scene begins.
// Nothing is held: the pixels are still the browser's own. Pictures that a chapter
// has as bitmaps just then (plates.ts) are left out, and so is a scene with more
// than 45 million pixels, 180 MB unpacked. Those are in Claude's film, where the
// page needs the most memory and hands its paintings over before they are seen.
const early=1.6,most=45e6
const pixels=(shot:Moment)=>shot.images.reduce((sum,image)=>sum+image.naturalWidth*image.naturalHeight,0)
let dot:C|undefined,last=0
async function unpack(shot:Moment,fresh:HTMLImageElement[]){
  for(const image of shot.images){
    if(shot.fresh!==fresh)return
    if(image.complete&&image.naturalWidth&&!held(image))await image.decode().then(()=>{fresh.push(image)},()=>{})
  }
}
// Some paintings are first seen in the middle of their scene, ten seconds after
// its start, and Safari has dropped their pixels again by then. late.json has
// these moments, on the clock of the score. tools/late-pictures.mjs finds them.
let moments:Moment[]|undefined
const midway=()=>(late as (number|string)[][]).map(([start,...names])=>({
  start:start as number+offset,ready:true,images:names.map(name=>shared.get(name+'.webp')!).filter(Boolean)
}))
function refresh(time:number){
  // After a pause the pixels may be gone, and the dots would have to unpack them.
  const now=performance.now(),rested=now-last>800
  last=now
  moments??=midway()
  for(const list of [scenes,moments])for(const shot of list){
    if(rested||shot.start<=time||shot.start>time+early)shot.fresh=undefined
    if(shot.fresh)for(const image of shot.fresh)(dot??=sheet(1,1)).drawImage(image,0,0,1,1)
    else if(shot.ready&&shot.start>time&&shot.start<=time+early&&pixels(shot)<=most)void unpack(shot,shot.fresh=[])
  }
}

// Warm one set at a time in playback order. A distant scene may use
// spare bandwidth, but can't race the next transition. Leave its full
// decode and any canvas construction until the scene's normal warm time.
export function prefetch(time:number,lead=0){
  leave(time)
  if(safari)refresh(time)
  else approach(time,stretches())
  for(const shot of scenes){
    if(shot.start<=time||shot.ready)continue
    if(shot.pending)return
    if(shot.prefetched)continue // A failed warm is retried on an explicit visit.
    if(time>=shot.warmAt){
      shot.prefetched=true
      load(shot).catch(()=>{})
      return
    }
    if(shot.start>time+lead)continue
    let busy=false
    for(const image of shot.images){
      if(!image.src){
        image.fetchPriority='low'
        image.decoding='async'
        image.src=sources.get(image)!
      }
      if(!image.complete)busy=true
    }
    if(busy)return
  }
}
