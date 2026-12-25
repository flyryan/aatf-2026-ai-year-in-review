// Safari can stop its graphics process, most likely when memory is short. Every
// kept canvas and bitmap is empty from then on. Only the picture files still
// draw. A 2D canvas doesn't tell, and reading one makes the page wait for the
// next process. WebGL has events for both, so a canvas of one pixel listens.
let ear:HTMLCanvasElement|undefined
// In this order: everything kept is forgotten, and only then somebody paints.
const clears:(()=>void)[]=[],shows=new Set<()=>void>()
const attempt=(step:()=>void)=>{try{step()}catch(e){console.error('After the graphics came back',e)}}
function listen(){
  if(ear)return
  ear=document.createElement('canvas')
  ear.width=ear.height=1
  // Without this the context never comes back.
  ear.addEventListener('webglcontextlost',e=>{e.preventDefault();gone=true})
  ear.addEventListener('webglcontextrestored',()=>{onceMore();stops++;gone=false;tries=0;clears.forEach(attempt);redraw()})
  ear.getContext('webgl',{antialias:false,depth:false})
}
export function guard(lost:()=>void,back:()=>void){
  listen()
  ear!.addEventListener('webglcontextlost',lost)
  clears.push(back)
}
// Whoever keeps a canvas, a bitmap or a texture of one for longer than a picture
// says here how to forget it, and paints it again at the next use or when its
// scene is prepared again. That holds for a canvas that every picture paints anew,
// too: see `afresh`. tests/kept-list.mjs finds everyone who doesn't.
// An object gives itself along and is only known as long as somebody else holds it,
// for some are built again and again. Nothing listens yet: modules call this while
// they load.
export function emptied(clear:()=>void):void
export function emptied<T extends object>(clear:(me:T)=>void,me:T):void
export function emptied<T extends object>(clear:(me:T)=>void,me?:T){
  if(!me){clears.push(clear as ()=>void);return}
  const known=new WeakRef(me)
  clears.push(()=>{const still=known.deref();if(still)clear(still)})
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
let refused=false,gone=false,tries=0,timer:ReturnType<typeof setTimeout>|undefined
export function graphics(canvas:HTMLCanvasElement,options:WebGLContextAttributes){
  const gl=canvas.getContext('webgl2',options)
  if(!gl&&(stops||gone))refused=true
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
