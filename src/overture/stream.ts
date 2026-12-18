// The hosted build carries the URL of a seekable soundtrack. Standalone
// files, dev previews and frame exports still have the whole film up front.
export const soundtrack=typeof document==='undefined'?null:document.querySelector<HTMLMetaElement>('meta[name="film-audio"]')?.content
export const streaming=!!soundtrack&&!new URLSearchParams(location.search).has('capture')

export function resource(path:string){
  const files=(window as Window & {overtureFiles?:Record<string,string>}).overtureFiles
  return files?.[path]||'./'+path
}

const sources=new WeakMap<HTMLImageElement,string>()
const requests=new WeakMap<HTMLImageElement,Promise<void>>()
let retry=0
function decode(image:HTMLImageElement){
  let task=requests.get(image)
  if(!task){
    const src=sources.get(image)!
    // WebKit can reuse the failed response if we assign exactly the same
    // URL. Only a rejected request gets a fresh URL on the next visit.
    image.src=streaming&&image.src?src+'?retry='+ ++retry:src
    task=image.decode()
    requests.set(image,task)
    task.catch(()=>requests.delete(image))
  }
  return task
}

// Register stable image objects. Later shots often reuse a plate from a
// different month. Waiting on the plate never loads the rest of that month.
export async function loadCels<T extends string>(chapter:string,names:readonly T[]){
  const result={} as Record<T,HTMLImageElement>
  await Promise.all(names.map(async name=>{
    const image=result[name]=new Image()
    sources.set(image,resource(name==='crest'?'brand/aatf.webp':chapter+'/'+name+'.webp'))
    if(!streaming)await decode(image)
  }))
  return result
}

type Prepare=()=>void|Promise<void>
type Progress=(loaded:number,total:number)=>void
type Scene={
  start:number,warmAt:number,images:HTMLImageElement[],prepare?:Prepare,pending?:Promise<void>,
  ready?:boolean,prefetched?:boolean,progress?:Progress,loaded:number
}
const scenes:Scene[]=[]
let fonts:Promise<unknown>
export function lettering(loading:Promise<unknown>){fonts=loading}

// Start at the first frame of an overlap, listing both shots' art. A scene
// can share its preparation step with other scenes (e.g. April's butterfly).
export function scene(start:number,images:readonly (HTMLImageElement|ImageBitmap)[],prepare?:Prepare,warmAt=start-14){
  if(!streaming)return prepare?.()
  const plates=images.filter((im):im is HTMLImageElement=>im instanceof HTMLImageElement&&sources.has(im))
  scenes.push({start,warmAt,images:[...new Set(plates)],prepare,loaded:0})
  scenes.sort((a,b)=>a.start-b.start)
}

// The two-move game is available after the final frame, including a
// direct visit to the end before the viewer has passed through March.
export function finale(images:HTMLImageElement[]){
  const last=scenes.at(-1)
  if(last)last.images=[...new Set([...last.images,...images])]
}

function load(shot:Scene,progress?:Progress){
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
    shot.pending=Promise.all([...tasks,fonts]).then(()=>shot.prepare?.()).then(()=>{
      shot.ready=true
      shot.progress?.(total,total)
      shot.progress=undefined
    }).catch(error=>{
      failed=true
      shot.pending=undefined
      shot.progress=undefined
      throw error
    })
  }
  progress?.(shot.loaded,total)
  return shot.pending
}

// No promises or new work on ordinary video frames.
export function need(time:number,progress:Progress){
  const shot=scenes.findLast(s=>s.start<=time)
  return shot&&!shot.ready?load(shot,progress):undefined
}

export function prefetch(time:number){
  for(const shot of scenes){
    if(time<shot.warmAt||shot.start<=time||shot.pending||shot.prefetched)continue
    shot.prefetched=true
    // An explicit visit will retry if the connection was interrupted.
    load(shot).catch(()=>{})
  }
}
