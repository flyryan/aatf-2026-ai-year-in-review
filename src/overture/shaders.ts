import {Sphere,type BufferGeometry,type Camera,type Material,type Object3D,type Scene,type WebGLRenderer,type WebGLRenderTarget} from 'three'

// WebGL work done during the scene before, a piece at a time. A step says
// whether it did something or is waiting for the browser.
export type Step='work'|'wait'
// A water surface can't be drawn into its own reflection: leave that part out.
export type View=readonly [scene:Scene,camera:Camera,target?:WebGLRenderTarget,without?:Object3D]
type Part=Object3D&{material:Material,geometry:BufferGeometry}
const still=new Sphere()

// Everything a scene can draw, each by itself, without what hangs on it.
// Three.js sorts see-through parts by the middle of their points, which it works
// out once, at the first draw. That is left to the film's own first frame.
function parts([scene,,,without]:View){
  const all:Part[]=[]
  scene.traverse(o=>{if('material' in o&&o!==without)all.push(Object.create(o,{children:{value:[]},visible:{value:true},frustumCulled:{value:false},boundingSphere:{value:still}}))})
  return all
}

// The browser compiles shaders on threads of its own. Using one before it is
// ready holds up the page, and so does the first question about its inputs.
// Hand them over one a step, all before the first question: together they are
// done in half the time.
export function* compile(r:WebGLRenderer,views:readonly View[]):Generator<Step>{
  // Three.js asks the card one question of its own at the first picture. The
  // answer takes as long as the work already waiting there, so ask it now.
  r.capabilities.getMaxAnisotropy()
  for(const view of views){
    const [scene,camera,target]=view
    for(const part of parts(view)){
      const known=r.info.programs?.length
      r.setRenderTarget(target??null)
      r.compile(part,camera,scene)
      r.setRenderTarget(null)
      if(r.info.programs?.length!==known)yield 'work'
    }
  }
  for(const p of [...r.info.programs??[]] as (NonNullable<WebGLRenderer['info']['programs']>[number]&{isReady():boolean})[]){
    while(!p.isReady()&&!r.getContext().isContextLost())yield 'wait'
    p.getUniforms();p.getAttributes()
    yield 'work'
  }
}

// A finished shader can still hold up the page at its first draw. Draw each
// one once by itself, where the film draws it, before a frame needs them all.
export function* proof(r:WebGLRenderer,views:readonly View[],kind:(part:Part)=>unknown=part=>part.material):Generator<Step>{
  for(const view of views){
    const [,camera,target]=view,drawn=new Set<unknown>()
    for(const part of parts(view)){
      const one=kind(part)
      if(drawn.has(one))continue
      drawn.add(one)
      r.setRenderTarget(target??null)
      r.render(part,camera)
      r.setRenderTarget(null)
      yield 'work'
    }
  }
}

// The pause between two pieces of work while the film plays.
export const breath=()=>new Promise<void>(resume=>setTimeout(resume,16))
const turn=()=>new Promise<void>(resume=>setTimeout(resume,4))
// Take the steps with the scene's own pauses. A viewer who jumps here gets no
// pauses, but the browser still needs a turn to finish what it compiles.
export async function slowly(steps:Iterable<Step>,pause:()=>Promise<void>=async()=>{},wanted=()=>true){
  for(const step of steps){
    await (step==='wait'?turn():pause())
    if(!wanted())return
  }
}
