import {PerspectiveCamera,Vector3} from 'three'
import {type C,type Point,ease,mix,pulse} from '../overture/paint.ts'
import {drawGlider} from '../january/glider.ts'
import {passenger} from './deck.ts'
import {alpha,star} from './stage.ts'
import type {Art} from './art.ts'
import {cameraAt,dart,paperInView,wing} from './crossing.ts'
import {CanvasRiver} from './canvas-river.ts'
import {Riverside} from './riverside.ts'
import type {PaintBreak} from '../overture/stream.ts'
import {slowly} from '../overture/shaders.ts'
import {again,emptied,graphics} from '../overture/kept.ts'

const camera=new PerspectiveCamera()
const tip=new Vector3()

function courier(c:C,w:number,h:number,t:number){
  if(t< -2.44||t>8.38)return
  const {focus,center,water}=cameraAt(camera,w,h,t)
  const pose=paperInView(camera,t)
  if(!pose)return
  const {position,orientation,z}=pose
  const shade=1-.38*(1-ease(8.67,17.8,Math.abs(z)))
  c.save();c.translate(center*w,water*h);c.scale(focus/814,focus/814);c.translate(-508,-247)
  drawGlider(c,{position,orientation,span:wing,alpha:1,red:true,id:0},shade)
  c.restore()
  // The two tips are fixed to the folded sheet. Reproject their recent
  // world positions through today's camera, never through the older lens.
  alpha(c,ease(.02,1.08,t)*(1-ease(6.17,7.33,t)),()=>{
    const count=16
    const tail=Array.from({length:count+1},(_,i)=>dart(t-.037*i/count))
    for(const side of [-1,1]){
      const line:Point[]=[]
      for(let i=0;i<=count;i++){
        const pose=tail[i]
        tip.set(-.536,.105,side*.438).multiplyScalar(wing).applyQuaternion(pose.rotation).add(pose.position)
        tip.project(camera)
        line.push([(tip.x+1)*w*.5,(1-tip.y)*h*.5])
      }
      c.globalCompositeOperation='screen'
      const [x,y]=line[0],end=line[count],u=focus/815
      const path=new Path2D()
      for(const p of line)path.lineTo(...p)
      for(const [width,opacity] of [[7.6,.24],[2.7,.38],[1.04,.94]]){
        const ink=c.createLinearGradient(x,y,...end)
        ink.addColorStop(0,'#fff8be')
        ink.addColorStop(.44,'#ffbe507a')
        ink.addColorStop(1,'#ff883500')
        alpha(c,opacity,()=>{c.strokeStyle=ink;c.lineWidth=u*width;c.stroke(path)})
      }
      star(c,x,y,u*(2.28+3*pulse(t,2.36,.21)),.18)
    }
  })
}

let world:Riverside|undefined
let software:CanvasRiver|undefined
let ready:Promise<void>|undefined
export function releaseThames(){
  world?.dispose();world=ready=undefined
  software=undefined
}
emptied(releaseThames)
function open(a:Art){
  if(world||software)return
  const canvas=document.createElement('canvas')
  const gl=graphics(canvas,{antialias:true,preserveDrawingBuffer:true})
  if(gl)try{
    const here=world=new Riverside(canvas,gl,a)
    canvas.addEventListener('webglcontextlost',()=>{
      if(world===here){releaseThames();software=new CanvasRiver()}
    },{once:true})
    return
  }catch(e){world?.dispose();world=undefined;console.warn('Using the canvas river',e)}
  software=new CanvasRiver()
  again(releaseThames)
}
// Three scenes ask for this. The first one does the work.
export function prepareThames(a:Art,pause?:PaintBreak){
  open(a)
  const here=world
  return ready??=here&&slowly(here.warm(),pause,()=>world===here)
}
export function londonView(c:C,w:number,h:number,t:number,a:Art,low:boolean){
  open(a)
  if(world)c.drawImage(world.render(w,h,t),0,0)
  else software!.render(c,w,h,t,a)
  courier(c,w,h,t)
  if(t<1.21)passenger(c,w,h,t,a.balustrade,low)
}
