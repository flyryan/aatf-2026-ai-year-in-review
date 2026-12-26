import {guard} from './kept.ts'
import {sheet,type C} from './paint.ts'
import {asked,google,held,listed} from './plates.ts'

// Chrome unpacks a picture file when it is first drawn on a canvas, on the page's own
// thread and in the middle of that frame: 10 to 30 milliseconds for a painting on a fast
// computer, three to six times that on a slow one. decode() beforehand only helps an <img>
// on the page. So a scene used to stop at its first frame until all of its art was unpacked.
//
// Here a picture is unpacked during the seconds before it is drawn, on a thread of the
// browser's own, and drawn into a single dot, which takes it to the graphics card. The
// scenes know nothing about it: they go on drawing their files, and drawImage takes the
// unpacked picture for them. What isn't there in time is drawn from the file, as ever.
export type Stretch={image:HTMLImageElement,from:number,to:number}
type Near={bitmap?:ImageBitmap,made?:Promise<void>,sent?:number,file?:boolean,smaller:Map<number,HTMLCanvasElement>}
// It is let go when one press of the arrow key no longer leads back to it.
const ahead=3,back=5
type Draw=(this:C,image:CanvasImageSource,...at:number[])=>void
let draw:Draw
const near=new Map<HTMLImageElement,Near>()
// The number of the frame in which a picture was last drawn. What was drawn since the frame
// `since` is on the screen now. That is not always the last one: on the cover and in a
// pause the player asks for the next scene more often than it draws.
const drawn=new WeakMap<HTMLImageElement,number>()
let frame=0,since=0,painted=false,blank=false,last=NaN,line=Promise.resolve(),dot:C|undefined,installed=false,away=false

// At half its size or less, Chrome draws a file from a copy of half its size, a quarter and
// so on: the next larger one. A bitmap that is on the card already has no such copies, and
// its fine lines would crawl. They are made here when they are first needed. Drawn straight
// from the whole picture, with the smoothing the scene asks for, they are Chrome's to the dot.
// With better smoothing they never come out quite the same, least of all where a side is an odd
// number. A bitmap that isn't on the card yet is another matter: Chrome does with it what it does
// with a file, only without the unpacking. The list says which pictures need that. One that was
// large before is drawn from the whole picture anyway (below).
// Without a graphics card it doesn't listen to the scene: each copy is made from the next larger
// one, and all of it with low smoothing. The page's icon tells which of the two this browser
// does: at 64 dots across it takes no time, where a painting would hold up a frame. Only sides
// that divide by eight give a clear answer. With others the edges of the small copies differ by
// more than the two ways do, and one wrong answer would hold for the whole visit. A page without
// an icon asks its first picture of that kind.
let bare:boolean|undefined,learnt:Promise<void>|undefined
export const fine=new WeakSet<HTMLImageElement>()
// Whether this browser draws without a graphics card, as far as is known by now. What takes a
// card one millisecond then takes the processor a hundred, and code of our own is quicker.
export const cardless=()=>!!bare
const clear=(image:HTMLImageElement)=>!(image.naturalWidth%8||image.naturalHeight%8)
async function learn(){
  const address=document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.href
  if(!address)return
  const icon=new Image();icon.src=address
  const [reply]=await Promise.all([fetch(address),icon.decode()]),whole=await createImageBitmap(await reply.blob())
  if(clear(icon))bare=ask(icon,whole)
  whole.close()
}
function ask(image:HTMLImageElement,whole:ImageBitmap){
  const w=part(whole.width,3),h=part(whole.height,3)
  const print=(from:CanvasImageSource,quality:ImageSmoothingQuality)=>{
    const c=sheet(w,h);c.imageSmoothingQuality=quality
    draw.call(c,from,0,0,w,h)
    return c.getImageData(0,0,w,h).data
  }
  const file=print(image,'low'),off=(quality:ImageSmoothingQuality)=>print(whole,quality).reduce((sum,v,i)=>sum+Math.abs(v-file[i]),0)
  return off('high')<off('low')
}
const part=(size:number,n:number)=>size+(1<<n)-1>>n
export function level(width:number,height:number,x:number,y:number){
  let n=0
  while(part(Math.min(width,height),n)>1&&Math.max(x,y)*(2<<n)<=1)n++
  return n
}
function copy(own:Near,n:number,fine:boolean):ImageBitmap|HTMLCanvasElement{
  const whole=own.bitmap!,k=fine?-n:n
  if(!n)return whole
  let canvas=own.smaller.get(k)
  if(!canvas){
    const to=sheet(part(whole.width,n),part(whole.height,n))
    canvas=to.canvas
    to.imageSmoothingQuality=fine?'high':'low'
    to.drawImage(bare&&n>1?copy(own,n-1,false):whole,0,0,canvas.width,canvas.height)
    own.smaller.set(k,canvas)
  }
  return canvas
}
// On a canvas kept in main memory, Chrome 159 leaves the filter out for a picture file and
// applies it for anything else, and it makes the small copies differently there. What a scene
// prints on such a sheet, or through a filter, comes from the file, so that it looks as before.
const sheets=new WeakMap<C,boolean>()
function fileOnly(c:C){
  let own=sheets.get(c)
  if(own===undefined)sheets.set(c,own=!!c.getContextAttributes().willReadFrequently)
  return own||c.filter!=='none'
}
// Which of the copies a picture needs where it is drawn, or -1 if none of it is on the canvas,
// nor its shadow. Chrome leaves that out before it looks at the picture, so it makes no copy for
// it either.
function size(c:C,w:number,h:number,at:number[]){
  const m=c.getTransform(),crop=at.length>4
  const [x,y,wide,high]=crop?at.slice(4):at.length>2?at:[at[0],at[1],w,h]
  // A shadow is moved and softened in the dots of the canvas. It has faded three deviations out.
  const lies=(dx:number,dy:number,soft:number)=>[[m.a,m.c,m.e+dx,c.canvas.width],[m.b,m.d,m.f+dy,c.canvas.height]].every(([a,b,from,to])=>{
    const p=a*x+b*y+from,u=a*wide,v=b*high
    return p+Math.max(0,u)+Math.max(0,v)>-soft&&p+Math.min(0,u)+Math.min(0,v)<to+soft
  })
  if(!lies(0,0,0)&&!((c.shadowBlur||c.shadowOffsetX||c.shadowOffsetY)&&lies(c.shadowOffsetX,c.shadowOffsetY,c.shadowBlur*1.5)))return -1
  return level(w,h,Math.abs(wide/(crop?at[2]:w))*Math.hypot(m.a,m.b),Math.abs(high/(crop?at[3]:h))*Math.hypot(m.c,m.d))
}
// With a graphics card Chrome goes on using the largest copy it has had to
// make, also one from a print long before the scene. Every 30 seconds, from the first picture on,
// it throws out what it hasn't drawn for 30 (measured in Chrome 159), so an unused copy lasts
// between 30 and 60. The bitmaps on the list of a month (plates.ts) have a memory of their own.
let largest=new WeakMap<object,{n:number,at:number}>(),began:number|undefined
const sweep=3e4
function before(what:object){
  const was=largest.get(what),now=performance.now()
  const swept=now-(now-(began??now))%sweep
  return was&&swept-was.at<sweep?was.n:Infinity
}
function remembered(what:object,n:number){
  largest.set(what,{n:n=Math.min(n,before(what)),at:performance.now()})
  return n
}
// Takes the bitmap to the card, whole or as Chrome's own copy of half its size, a quarter and so on.
function send(own:Near,n:number,quality:ImageSmoothingQuality='low'){
  const {width:w,height:h}=own.bitmap!
  own.sent=n;dot??=sheet(1,1);dot.imageSmoothingQuality=quality
  dot.drawImage(own.bitmap!,0,0,w/(1<<n),h/(1<<n))
}
function take(c:C,image:HTMLImageElement,own:Near,at:number[]){
  const {width:w,height:h}=own.bitmap!,list=asked.has(image)?listed(image):undefined
  // Without a card there are small copies of files only.
  if(bare&&list){draw.call(c,own.bitmap!,...at);return}
  const quality=c.imageSmoothingQuality,better=!bare&&quality!=='low',needed=size(c,w,h,at)
  let n=needed
  if(n<0){draw.call(c,own.bitmap!,...at);return}
  if(!bare)n=remembered(list??image,n)
  if(!bare&&fine.has(image)){
    // The file was drawn larger not long ago, but this bitmap wasn't.
    if(n<needed&&n<(own.sent??Infinity))send(own,n,quality)
    own.sent=Math.min(n,own.sent??n)
    draw.call(c,own.bitmap!,...at);return
  }
  const from=copy(own,n,better)
  if(bare)c.imageSmoothingQuality='low'
  if(!n)draw.call(c,from,...at)
  else if(at.length>4){
    const u=from.width/w,v=from.height/h
    draw.call(c,from,at[0]*u,at[1]*v,at[2]*u,at[3]*v,at[4],at[5],at[6],at[7])
  }else draw.call(c,from,at[0],at[1],at[2]??w,at[3]??h)
  if(bare)c.imageSmoothingQuality=quality
}
function install(){
  if(installed)return
  installed=true
  guard(()=>{away=true;for(const image of [...near.keys()])drop(image);lent.clear();largest=new WeakMap();began=dot=undefined},()=>{away=false})
  const own=CanvasRenderingContext2D.prototype
  draw=own.drawImage as Draw
  own.drawImage=function(this:C,image:CanvasImageSource,...at:number[]){
    if(!(image instanceof HTMLImageElement)||fileOnly(this)){draw.call(this,image,...at);return}
    drawn.set(image,frame);painted=true;began??=performance.now()
    const now=near.get(image)
    if(now?.bitmap)take(this,image,now,at)
    else{
      // A shot keeps what it began with. The colours of the two can differ by a hair,
      // and on a still painting that would show as a flicker.
      if(now)now.file=true
      // One that hasn't arrived yet has no size, and draws nothing.
      const n=image.naturalWidth?size(this,image.naturalWidth,image.naturalHeight,at):-1
      if(n>=0)remembered(image,n)
      draw.call(this,image,...at)
    }
  } as typeof own.drawImage
}
function drop(image:HTMLImageElement){
  const own=near.get(image)
  near.delete(image)
  own?.bitmap?.close()
  for(const c of own?.smaller.values()??[])c.width=c.height=1
}

function fetchNear(image:HTMLImageElement,before:Promise<unknown>=Promise.resolve()){
  const own:Near={smaller:new Map}
  near.set(image,own)
  const wanted=()=>near.get(image)===own&&!own.file
  return own.made=before.then(async()=>{
    if(!wanted())return
    // Made from the file: one made from the <img> can lose what is in it (plates.ts).
    const reply=await fetch(image.currentSrc||image.src)
    if(!reply.ok)return
    const bitmap=await createImageBitmap(await reply.blob())
    if(!wanted()){bitmap.close();return}
    await (learnt??=learn().catch(()=>{}))
    if(!wanted()){bitmap.close();return}
    if(clear(image))bare??=ask(image,bitmap)
    own.bitmap=bitmap
  }).catch(()=>{/* It is drawn from its file. */})
}
const shown=(image:HTMLImageElement)=>drawn.get(image)!>=since
const usable=(image:HTMLImageElement)=>!held(image)&&image.complete&&image.naturalWidth>0

// For a pattern at a scale from a quarter to a half, which doesn't go through drawImage. Chrome 159
// unpacks the file and halves it when the pattern is painted, on the page's own thread. This is
// the same half, made beside it, or the file if that can't be had. Whoever asks closes it.
export async function halved(image:HTMLImageElement):Promise<HTMLImageElement|ImageBitmap>{
  if(!google||!usable(image))return image
  try{
    const reply=await fetch(image.currentSrc||image.src)
    return reply.ok?await createImageBitmap(await reply.blob(),{resizeWidth:image.naturalWidth/2,resizeHeight:image.naturalHeight/2,resizeQuality:'medium'}):image
  }catch{return image}
}

// For what draws before its scene is there: a drawer printed seconds ahead, or the first
// frame after a jump. Its art is unpacked and kept until the work calls what it gets here.
// After a jump that happens side by side, because the viewer is waiting.
const lent=new Set<readonly HTMLImageElement[]>()
export async function lay(images:readonly HTMLImageElement[],jump=false){
  if(!google||away)return ()=>{}
  install()
  // A jump ends every other shot, and there can be many of them while somebody drags.
  if(jump)for(const image of [...near.keys()])if(!images.includes(image))drop(image)
  lent.add(images)
  await Promise.all(images.map(image=>{
    const own=near.get(image)
    if(own)return own.made
    if(!usable(image)||!jump&&shown(image))return
    return jump?fetchNear(image):line=fetchNear(image,line)
  }))
  return ()=>{lent.delete(images)}
}

// Called before every frame, with the stretches of the film in which each picture is drawn.
export function approach(time:number,stretches:readonly Stretch[]){
  if(!google)return
  install()
  if(time!==last){
    // The first new moment after a pause comes before anything is drawn. Two of them
    // without a picture mean that there is none in this scene.
    if(painted||blank)since=frame
    blank=!painted
  }
  const jumped=!(Math.abs(time-last)<.5)
  if(jumped)lent.clear()
  const soon=new Set<HTMLImageElement>(),now=new Set<HTMLImageElement>()
  for(const {image,from,to} of stretches){
    if(from>time){if(from<=time+ahead)soon.add(image)}
    else if(time<=to+back)now.add(image)
  }
  for(const images of lent)for(const image of images)soon.add(image)
  for(const [image,own] of near){
    // Whatever the list says, nothing on the screen is let go. A jump ends every shot.
    const over=!soon.has(image)&&!now.has(image)&&(jumped||!shown(image))
    // One that was drawn from its file and is gone gets another chance in the next shot.
    if(over||own.file&&!shown(image))drop(image)
  }
  // What is on the screen from its file is unpacked already, and stays as it is.
  if(!away)for(const image of soon)if(!near.has(image)&&!shown(image)&&usable(image))line=fetchNear(image,line)
  // One a frame goes to the card.
  for(const [image,own] of near)if(own.bitmap&&own.sent===undefined&&(bare||!fine.has(image)||!listed(image)&&!before(image))){send(own,0);break}
  frame++;painted=false;last=time;asked.clear()
}
