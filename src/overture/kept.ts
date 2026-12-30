// Safari can stop its graphics process, most likely when memory is short. Every
// kept canvas and bitmap is empty from then on. Only the picture files still
// draw. A 2D canvas doesn't tell, and reading one makes the page wait for the
// next process. WebGL has events for both, so a canvas of one pixel listens.
let ear:HTMLCanvasElement|undefined,voice:WebGLRenderingContext|null=null
// In this order: everything kept is forgotten, and only then somebody paints.
const clears:(()=>void)[]=[],shows=new Set<()=>void>()
const leaves:(()=>void)[]=[],returns:(()=>void)[]=[]
const attempt=(step:()=>void)=>{try{step()}catch(e){console.error('After the graphics came back',e)}}
function listen(){
  if(ear)return
  const mine=ear=document.createElement('canvas')
  mine.width=mine.height=1
  // Without this the context never comes back.
  mine.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    if(mine!==ear)return
    away=true;leaves.forEach(attempt);lost()
    const others=[...lent]
    later(500,()=>{if(others.some(works))replace(false);else later(3500,()=>replace(true))})
  })
  mine.addEventListener('webglcontextrestored',()=>{if(mine===ear){missing.clear();back()}})
  voice=mine.getContext('webgl',{antialias:false,depth:false}) as WebGLRenderingContext|null
}
// Time counts only while somebody looks, and starts again when they come back: an iPad stops the page
// in the background, and the graphics may have stopped meanwhile. The browser has to be able to say so first.
let quiet=()=>{}
function later(ms:number,then:()=>void){
  quiet()
  let timer:ReturnType<typeof setTimeout>|undefined
  const start=()=>{clearTimeout(timer);if(!document.hidden)timer=setTimeout(()=>{quiet();then()},ms)}
  quiet=()=>{clearTimeout(timer);document.removeEventListener?.('visibilitychange',start);quiet=()=>{}}
  document.addEventListener?.('visibilitychange',start);start()
}
function back(){quiet();onceMore();away=false;tries=0;paint()}
function paint(){enough();stops++;clears.forEach(attempt);redraw()}
// After a second stop within seconds Chrome gives no WebGL back to a page, and the canvas that
// listens never hears of it. Drawings work again all the same, so the film's own canvas is asked as
// well. It is back half a second after a stop, WebGL after a whole one. So WebGL gets some time to
// tell first, and then all of it happens once, as ever. Safari has neither the events nor
// isContextLost: there only WebGL tells.
let own:CanvasRenderingContext2D|undefined,look:ReturnType<typeof setInterval>|undefined,soon:ReturnType<typeof setTimeout>|undefined
function lost(){
  clearTimeout(soon);soon=undefined
  if(own&&'isContextLost' in own)look??=setInterval(()=>{if(!soon&&!document.hidden&&!own!.isContextLost())paint()},2000)
}
function enough(){clearInterval(look);clearTimeout(soon);look=soon=undefined}
export function heed(c:CanvasRenderingContext2D){
  if(!c.canvas?.addEventListener)return
  own=c
  c.canvas.addEventListener('contextlost',lost)
  c.canvas.addEventListener('contextrestored',()=>{if(look)soon??=setTimeout(paint,1500)})
}
// A page may only have so many 3D canvases, sixteen in WebKit. For one more, the one that was used
// least recently is taken away for good. If that is the ear, and another canvas from before still
// works, nothing has stopped and nothing is empty: a new ear is enough. If none works and the ear
// stays silent for four seconds, it counts as a stop, as soon as there is 3D at all.
const lent=new Set<WeakRef<WebGL2RenderingContext>>()
const works=(one:WeakRef<WebGL2RenderingContext>)=>{const gl=one.deref();if(!gl)return false;gl.getError?.();return !gl.isContextLost()}
function replace(stopped:boolean){
  const [old,said]=[ear,voice]
  ear=undefined;listen()
  if(!voice){ear=old;voice=said;return}
  if(stopped)back()
  else{enough();away=false;returns.forEach(attempt)}
  tell()
}
// Whoever's canvas was taken hears of it once it is sure that the browser won't give it back by itself.
const missing=new Map<WebGL2RenderingContext,()=>void>()
function tell(){
  voice?.getError?.()
  if(away||!voice||voice.isContextLost())return
  const all=[...missing].filter(([gl])=>gl.isContextLost());missing.clear()
  for(const [,taken] of all)attempt(taken)
  if(all.length)redraw()
}
export function guard(lost:()=>void,back:()=>void){
  listen()
  leaves.push(lost);returns.push(back);clears.push(back)
}
// Whoever keeps a canvas, a bitmap or a texture of one for longer than a picture
// says here how to forget it, and paints it again at the next use or when its
// scene is prepared again. That holds for a canvas that every picture paints anew,
// too: see `afresh`. tests/kept-list.mjs finds everyone who doesn't.
// An object gives itself along and is only known as long as somebody else holds it,
// for some are built again and again. Nothing listens yet: modules call this while
// they load.
// Whoever names parts of the film as well is only used there, and lets go outside of them (tidy).
export function emptied(clear:()=>void,...only:Part[]):void
export function emptied<T extends object>(clear:(me:T)=>void,me:T,...only:Part[]):void
export function emptied<T extends object>(clear:(me:T)=>void,me?:T|Part,...only:Part[]){
  let forget=clear as ()=>void
  if(typeof me==='string')only=[me,...only]
  else if(me){
    const known=new WeakRef(me)
    forget=()=>{const still=known.deref();if(still)clear(still)}
  }
  clears.push(forget)
  if(only.length)passing.push({forget,only})
}
// What is only made smaller when its part of the film is over. After a stop somebody else sees to it.
export function passed<T extends object>(rest:(me:T)=>void,me:T,...only:Part[]){
  const known=new WeakRef(me)
  passing.push({forget:()=>{const still=known.deref();if(still)rest(still)},only,rests:true})
}
// An iPad closes a page that holds too much. Everything painted for one chapter used to stay until
// the end, a gigabyte in all. So a piece goes some seconds after the last part that uses it, and
// isn't there long before the first one: a scene prepares it from 18 seconds before. On the clock of
// the score, where the look back has the time before 0. tests/parts.mjs holds the times against the chapters' own.
const parts={'look back':-99,opening:0,january:52,february:92,march:131,april:169,may:238,june:374,july:498,august:580,
  september:673,october:873,november:1172,december:1540,ending:1909.6} as const
export type Part=keyof typeof parts
export const borders=Object.entries(parts) as [Part,number][]
const passing:{forget:()=>void,only:readonly Part[],rests?:boolean}[]=[],after=3,before=20
// `from` is where the scene on the screen begins: it may still show what is older than `now`.
export const around=(from:number,now:number)=>new Set(borders.filter(([,start],i)=>now>start-before&&from<(borders[i+1]?.[1]??Infinity)+after).map(([part])=>part))
// Gives back the parts from which something has gone. The others are as ready as they were.
export function tidy(there:ReadonlySet<Part>){
  const poorer=new Set<Part>()
  for(const {forget,only,rests} of passing)if(!only.some(part=>there.has(part))){
    attempt(forget)
    if(!rests)for(const part of only)poorer.add(part)
  }
  return poorer
}
// A canvas that nobody has any more is still there until the browser cleans up, and that can take a
// while. One without dots takes no room.
export function gone(...all:(HTMLCanvasElement|CanvasRenderingContext2D|ImageBitmap|undefined)[]){
  for(const one of all){
    if(!one)continue
    if('close' in one)one.close()
    else{const el='canvas' in one?one.canvas:one;el.width=el.height=0}
  }
}
// Whoever shows a picture that may stand still shows it anew after a stop, or it
// stays dark. Gives back how to end that.
export function shown(show:()=>void){
  listen()
  shows.add(show)
  return ()=>{shows.delete(show)}
}
// A 3D canvas comes back in its own time, maybe later. Its picture is shown then.
export const redraw=()=>shows.forEach(attempt)
// Right after a stop the browser may refuse a new WebGL canvas, and no event says when it would
// give one. So whoever wants one asks here, and whoever has to do without says in `again` how to
// start over. That happens after one, two and four seconds, and once more after a jump or when
// somebody comes back to the page. Without a stop the answer is final: the device has no more.
const pauses=[1000,2000,4000],due=new Set<()=>void>(),renews:(()=>void)[]=[]
let refused=false,away=false,tries=0,timer:ReturnType<typeof setTimeout>|undefined
// `taken` is for whoever keeps such a canvas while other scenes play: if it alone is taken away, it never
// comes back, and the owner has to do without it until he asks for another.
export function graphics(canvas:HTMLCanvasElement,options:WebGLContextAttributes,taken?:()=>void){
  // The ear never draws. So it says something here, or it would be the next to go.
  voice?.clear?.(voice.COLOR_BUFFER_BIT)
  const gl=canvas.getContext('webgl2',options)
  if(!gl&&(stops||away))refused=true
  if(gl&&canvas.addEventListener){
    for(const one of lent)if(!one.deref())lent.delete(one)
    // A restored canvas can be taken again on a later jump. Keep one weak reference across stops.
    const one=new WeakRef(gl);lent.add(one)
    let pending:ReturnType<typeof setTimeout>|undefined
    canvas.addEventListener('webglcontextlost',()=>{
      if(!lent.delete(one))return
      if(taken){missing.set(gl,taken);pending=setTimeout(tell,600)}
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      clearTimeout(pending);missing.delete(gl);lent.add(one)
    })
  }
  return gl
}
// Says whether anybody was refused at all. If not, nothing is kept and nothing runs.
export function again(start:()=>void){
  if(!refused)return false
  if(!due.size)document.addEventListener('visibilitychange',seen)
  due.add(start)
  if(!timer&&tries<pauses.length)timer=setTimeout(()=>{timer=undefined;tries++;seen()},pauses[tries])
  return true
}
// Whether that will happen by itself: until then a scene that can't be shown is waited for.
export const waiting=()=>!!timer
function calm(){
  refused=false;due.clear();clearTimeout(timer);timer=undefined
  if(typeof document!=='undefined')document.removeEventListener?.('visibilitychange',seen)
}
export function onceMore(){
  if(!refused)return
  const all=[...due,...renews];calm();all.forEach(attempt)
}
function seen(){if(!document.hidden&&refused){onceMore();redraw()}}
// The scenes are prepared anew after a stop, and also when one of them gets another try.
export function renewed(prepare:()=>void){clears.push(prepare);renews.push(prepare)}
// A canvas that lives through the stop draws shadows and shrunk pictures differently from
// then on, as if Safari had lost a part of its settings. Only another width cures it, not
// the same one again (seen in WebKit 26). That empties it and puts all settings back, so
// they are set once more. Whoever paints on such a canvas calls it right before each whole
// picture: it does something once after a stop, and nobody sees the canvas empty.
const settings=['globalAlpha','globalCompositeOperation','filter','imageSmoothingEnabled','imageSmoothingQuality','fillStyle','strokeStyle',
  'lineWidth','lineCap','lineJoin','miterLimit','lineDashOffset','shadowBlur','shadowColor','shadowOffsetX','shadowOffsetY',
  'font','textAlign','textBaseline','direction','letterSpacing','wordSpacing','fontKerning','fontStretch','fontVariantCaps','textRendering'] as const
let stops=0
const fresh=new WeakMap<HTMLCanvasElement,number>()
export function afresh(c:CanvasRenderingContext2D){
  const {canvas}=c
  if((fresh.get(canvas)??0)===stops)return
  fresh.set(canvas,stops)
  const {width}=canvas,all=c as unknown as Record<string,unknown>,were=settings.map(k=>all[k]),at=c.getTransform(),dash=c.getLineDash()
  canvas.width=width===1?2:1;canvas.width=width
  settings.forEach((k,i)=>{if(all[k]!==were[i])all[k]=were[i]})
  c.setTransform(at);c.setLineDash(dash)
}
// Small pictures that are painted once and kept, each under its name. After such
// a stop they are painted again.
export function painted(make:(name:string)=>HTMLCanvasElement){
  const all=new Map<string,HTMLCanvasElement>();let listening=false
  return (name='')=>{
    let el=all.get(name)
    if(!el){
      all.set(name,el=make(name))
      // Where a canvas has no events there is nothing to hear.
      if(!listening&&'addEventListener' in el){listening=true;guard(()=>{},()=>all.clear())}
    }
    return el
  }
}
