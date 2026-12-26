// A small picture of the film above the scrubber, at the time a click would
// give. It only listens: the player seeks exactly as it does without it.
import {address,busy} from './stream.ts'
import {rewind} from '../previously/timeline.ts'
import times from '../previously/times.json' with {type:'json'}
import book from '../../art/peek/pictures.json' with {type:'json'}
import {emptied} from './kept.ts'

// Every picture stands for the film from its own time to the next one's.
// Each sheet of them covers one stretch, so that a visit needs only its own.
export const {length,across,width,height,gap,sheets}=book
export const file=(sheet:number)=>'peek/'+String(sheet).padStart(2,'0')+'.avif'
export const files=sheets.map((_,i)=>file(i))
export function pictureAt(t:number){
  // A link can ask for a hair less than a cut. The film rounds up there too.
  const last=(list:number[])=>Math.max(0,list.findLastIndex(from=>from<=t+5e-4))
  const sheet=last(sheets.map(s=>s.from[0]))
  return {sheet,cell:last(sheets[sheet].from)}
}
// Where a picture lies on its sheet, inside its margin.
export const corner=(cell:number)=>[
  cell%across*(width+2*gap)+gap,Math.floor(cell/across)*(height+2*gap)+gap] as const

// A range input keeps the whole thumb inside its box. The value belongs to
// the thumb's centre, which stops half a thumb short of either end.
export const thumb=14
type Rail={left:number,width:number,max:number}
type Box=Rail&{top:number,height:number}
export const timeAt=(x:number,{left,width,max}:Rail)=>
  Math.round(100*max*Math.min(1,Math.max(0,(x-left-thumb/2)/(width-thumb))))/100
export const centre=(t:number,{left,width,max}:Rail)=>left+thumb/2+(width-thumb)*t/max
// A press on the thumb itself picks it up without moving it. Browsers place
// it on a grid of 64ths of a pixel, and look for it under the whole pixel the
// pointer is in, not only the point.
export function onThumb(x:number,y:number,t:number,{left,top,width,height,max}:Box){
  const middle=left+thumb/2+Math.floor(64*(width-thumb)*t/max)/64
  const reach=(from:number,to:number)=>Math.max(from-to,to-from-1,0)
  return Math.hypot(reach(Math.floor(x),middle),reach(Math.floor(y),top+height/2))<thumb/2
}
export const label=(t:number)=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')
// Slide along with the pointer, but never past either margin.
export const place=(x:number,size:number,from:number,to:number)=>
  Math.max(from,Math.min(x-size/2,to-size))

// At most two sheets stay decoded, 12 to 33 MB each. The rest are quick to
// fetch again, because the browser keeps the files.
const kept=new Map<number,ImageBitmap>()
let wanted=-1,loading=false,rest=0
// While somebody drags along the rail the film stands still, and they look at this picture. Then it
// doesn't wait for the scenes that the film fetches meanwhile.
let held=false
const late=()=>busy()&&!held
const pause=(ms:number)=>new Promise(go=>setTimeout(go,ms))
// Decode away from the thread that draws the film. WebKit only does that for
// an image element, and the others only for a file. The wrong one of the two
// holds up the film for 30 to 60 ms.
async function load(url:string,signal:AbortSignal){
  if(navigator.vendor.startsWith('Apple')){
    const image=new Image()
    // An image that lost its file may never answer, so letting go does.
    const stopped=new Promise<never>((_,end)=>{
      signal.onabort=()=>{image.removeAttribute('src');end(signal.reason)}
    })
    image.fetchPriority=held?'high':'low'
    image.src=url
    await Promise.race([image.decode(),stopped])
    // The element may forget its pixels before the first draw. A bitmap won't.
    return createImageBitmap(image)
  }
  const reply=await fetch(url,{signal,priority:held?'high':'low'})
  if(!reply.ok)throw Error(url.slice(0,80)+' '+reply.status)
  return createImageBitmap(await reply.blob())
}
async function open(sheet:number,late:()=>boolean=busy){
  // Never compete with the film for the connection. If it needs a scene
  // while a sheet is on its way, the sheet lets go and asks again later.
  // Safari still finishes that one file, and then has it in its cache.
  const stop=new AbortController()
  const watch=window.setInterval(()=>{if(late())stop.abort()},80)
  try{
    return await load(address(file(sheet)),stop.signal)
  }catch(error){
    if(stop.signal.aborted)return
    throw error
  }finally{clearInterval(watch)}
}
async function fetchWanted(arrived:()=>void){
  if(loading||performance.now()<rest)return
  loading=true
  while(wanted>=0&&!kept.has(wanted)){
    const sheet=wanted
    try{
      const picture=late()?undefined:await open(sheet,late)
      if(!picture){await pause(120);continue}
      kept.set(sheet,picture)
      const [oldest]=kept.keys()
      if(kept.size>2){kept.get(oldest)!.close();kept.delete(oldest)}
      if(sheet===wanted)arrived()
    }catch{
      // The time stands alone. A move of the pointer asks again in a while.
      rest=performance.now()+8000
      break
    }
  }
  loading=false
}

// The same pictures for a list of stories. One sheet after the other, each for all that lie on it,
// and always after the film's own files. A sheet that isn't kept for the scrubber goes at once.
type Wish={at:number,canvas:HTMLCanvasElement}
const wishes=new Map<number,Wish[]>()
let filling=false
// After a stop of the graphics the list asks again for what it shows.
emptied(()=>wishes.clear())
// The last that were asked for come first: somebody has just scrolled there. After a leap to
// another month (`leap`) a sheet from where they were lets go of the line at once.
let leapt=0
export function small(list:readonly Wish[],leap=false){
  if(leap)leapt++
  const lead=rewind?0:times.lead
  // From the bottom up, so that the top row's sheet is the very first.
  for(const wish of [...list].reverse()){
    const {sheet}=pictureAt(wish.at+lead),all=[...wishes.get(sheet)??[],wish]
    wishes.delete(sheet);wishes.set(sheet,all)
  }
  if(!filling)void fill(lead)
}
async function fill(lead:number){
  filling=true
  while(wishes.size){
    const [sheet,list]=[...wishes].at(-1)!,then=leapt
    try{
      const here=kept.get(sheet),picture=here??(busy()?undefined:await open(sheet,()=>busy()||leapt!==then))
      if(!picture){if(leapt===then)await pause(120);continue}
      // More rows may have asked for it meanwhile.
      const rows=wishes.get(sheet)??list
      wishes.delete(sheet)
      for(const {at,canvas} of rows){
        // One in a picture of the film, so that none of them comes late.
        await new Promise(requestAnimationFrame)
        if(here&&!kept.has(sheet)){small([{at,canvas}]);continue}
        const {cell}=pictureAt(at+lead),c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})!
        c.imageSmoothingQuality='high'
        c.drawImage(picture,...corner(cell),width,height,0,0,canvas.width,canvas.height)
        canvas.classList.add('there')
      }
      if(!here)picture.close()
    }catch{
      // The list works without them. Whoever scrolls on asks again.
      wishes.delete(sheet)
    }
  }
  filling=false
}

export function peek(what?:(t:number)=>{when:string,title:string}|undefined){
  const rail=document.getElementById('position') as HTMLInputElement
  const bar=document.getElementById('bar')!
  const card=document.createElement('div'),canvas=document.createElement('canvas'),time=document.createElement('span'),title=document.createElement('p')
  card.id='peek';card.hidden=true
  card.setAttribute('aria-hidden','true')
  canvas.width=width;canvas.height=height
  card.append(title,canvas,time)
  bar.append(card)
  // Copied on the processor. The graphics card never has to hold a whole sheet.
  const c=canvas.getContext('2d',{alpha:false,willReadFrequently:true})!
  const lead=rewind?0:times.lead
  emptied(()=>{for(const picture of kept.values())picture.close();kept.clear();drawn=''})
  // Where the mouse let go of the rail. From there on the film shows the place itself.
  let at=0,drawn='',left:number|undefined,press:{type:string,x:number,moved:boolean}|undefined

  function box(){
    const {left,top,width,height}=rail.getBoundingClientRect()
    return {left,top,width,height,max:Number(rail.max)}
  }
  function show(t:number,raised=false){
    at=t
    const {sheet,cell}=pictureAt(t+lead),picture=kept.get(sheet)
    wanted=sheet
    if(picture){
      // Most recently used last, so that the other one goes first.
      kept.delete(sheet);kept.set(sheet,picture)
      if(drawn!==sheet+'.'+cell){
        c.drawImage(picture,...corner(cell),width,height,0,0,width,height)
        drawn=sheet+'.'+cell
      }
    }else{
      if(drawn!=='none'){c.fillStyle='#12303f';c.fillRect(0,0,width,height);drawn='none'}
      fetchWanted(()=>{if(!card.hidden)show(at,raised)})
    }
    const story=what?.(t),says=label(t)+(story?' · '+story.when:''),head=story?.title??''
    if(time.textContent!==says)time.textContent=says
    if(title.textContent!==head)title.textContent=head
    card.hidden=false
    card.classList.toggle('raised',raised)
    const line=box(),frame=bar.getBoundingClientRect(),edge=getComputedStyle(bar)
    const middle=centre(t,line),size=card.offsetWidth
    const from=frame.left+parseFloat(edge.paddingLeft),to=frame.right-parseFloat(edge.paddingRight),x=place(middle,size,from,to)
    card.style.setProperty('--x',x-frame.left+'px')
    // Where the picture has to stop, the time goes on to the corner under it.
    card.style.setProperty('--time',place(middle,time.offsetWidth,x,x+size)-x+'px')
    // A headline may be wider than the picture.
    if(head)card.style.setProperty('--title',place(middle,title.offsetWidth,from,to)-x+'px')
    card.style.setProperty('--rail',frame.bottom-line.top+'px')
  }
  function hide(){card.hidden=true;wanted=-1}
  function hover(e:PointerEvent){
    const line=box(),now=rail.valueAsNumber
    // Chrome counts a click in 64ths of a pixel.
    const x=Math.floor(64*e.clientX)/64
    show(onThumb(x,e.clientY,now,line)?now:timeAt(x,line))
  }

  rail.addEventListener('pointermove',e=>{
    // A menu can swallow the end of a press.
    if(press&&!e.buttons){press=undefined;held=false}
    if(!press){
      if(e.pointerType==='touch'||left!==undefined&&Math.abs(e.clientX-left)<8)return
      left=undefined;hover(e)
      return
    }
    if(press.moved||Math.abs(e.clientX-press.x)<4)return
    // A tap only seeks. Once a finger drags, the picture rises clear of it.
    press.moved=true
    show(rail.valueAsNumber,press.type!=='mouse')
  })
  rail.addEventListener('pointerleave',()=>{left=undefined;if(!press)hide()})
  rail.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button)return
    press={type:e.pointerType,x:e.clientX,moved:false}
    held=true
    if(e.pointerType!=='mouse')hide()
  })
  rail.addEventListener('input',()=>{
    if(press&&(press.moved||press.type==='mouse'))show(rail.valueAsNumber,press.type!=='mouse')
  })
  function lift(e:PointerEvent){
    if(!press||!e.isPrimary)return
    press=undefined;held=false
    // A resting mouse leaves the place free for the way back (controls.ts). Once it moves on along
    // the rail, the picture is there again.
    left=e.pointerType==='mouse'?e.clientX:undefined
    hide()
  }
  window.addEventListener('pointerup',lift)
  window.addEventListener('pointercancel',lift)
  window.addEventListener('resize',hide)
}
