import type {Camera,Scene,WebGLRenderer,WebGLRenderTarget} from 'three'

// WebGL work done during the scene before, a piece at a time. A step says
// whether it did something or is waiting for the browser.
export type Step='work'|'wait'
type View=readonly [scene:Scene,camera:Camera,target?:WebGLRenderTarget]

// The browser compiles shaders on threads of its own. Using one before it is
// ready holds up the page, and so does the first question about its inputs.
export function* compile(r:WebGLRenderer,views:readonly View[]):Generator<Step>{
  for(const [scene,camera,target] of views){
    r.setRenderTarget(target??null)
    r.compile(scene,camera)
    r.setRenderTarget(null)
    yield 'work'
  }
  for(const p of [...r.info.programs??[]] as (NonNullable<WebGLRenderer['info']['programs']>[number]&{isReady():boolean})[]){
    while(!p.isReady()&&!r.getContext().isContextLost())yield 'wait'
    p.getUniforms();p.getAttributes()
    yield 'work'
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
