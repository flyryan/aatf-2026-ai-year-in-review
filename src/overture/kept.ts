// Safari can stop its graphics process, most likely when memory is short. Every
// kept canvas and bitmap is empty from then on. Only the picture files still
// draw. A 2D canvas doesn't tell, and reading one makes the page wait for the
// next process. WebGL has events for both, so a canvas of one pixel listens.
let ear:HTMLCanvasElement|undefined
export function guard(lost:()=>void,back:()=>void){
  if(!ear){
    ear=document.createElement('canvas')
    ear.width=ear.height=1
    // Without this the context never comes back.
    ear.addEventListener('webglcontextlost',e=>e.preventDefault())
    ear.getContext('webgl',{antialias:false,depth:false})
  }
  ear.addEventListener('webglcontextlost',lost)
  ear.addEventListener('webglcontextrestored',back)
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
