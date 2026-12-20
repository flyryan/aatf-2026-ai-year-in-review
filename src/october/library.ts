import type {Art,Shot} from './art.ts'
import {type C,ease,paint,spot,pulse,tint} from '../overture/paint.ts'
import {alpha,edge,flecks,lens,source} from '../september/stage.ts'
import {atDesk} from './reader.ts'
import {folders} from './folders.ts'
import {crane,deskCamera} from './cupola.ts'
import {stacks} from './stacks.ts'
import {manuscripts} from './manuscripts.ts'

// The worktable, lamp, reader and rail occupy the same balcony. Leave the
// arch open to the moving bookcases beyond, including between the balusters.
function balcony(c:C,w:number,h:number,t:number,a:Art){
  const f=deskCamera(w,h,t)
  if(f.top+f.width*h/w< -43)return
  c.save()
  lens(c,f)
  c.save()
  c.clip(new Path2D('M0 0H476V326Q491 333 476 366V405L485 413 477 438V447L1000 491V750H0Z'))
  c.drawImage(source(a.desk),0,0,1000,750)
  c.restore()
  paint(c,'M0 -34H484V-7L476 1V14L411 7 0 20Z',tint(c,0,-36,0,19,'#2e171c','#a8844c','#62452b','#392423','#1f1920'),2,'#1e1418')
  edge(c,[0,-24],[481,-24],2,'#b08a55')
  atDesk(c,a,t,true)
  folders(c,t,true)
  const right=f.left+f.width
  if(f.left<125){
    c.fillStyle=tint(c,0,0,125,0,'#071625','#07162500')
    c.fillRect(-1,-34,126,797)
  }
  if(right>945){
    c.fillStyle=tint(c,948,0,1000,0,'#07162500','#071625')
    c.fillRect(948,482,52,268)
  }
  c.fillStyle=tint(c,0,678,0,750,'#07162500','#071625')
  c.fillRect(f.left-2,678,f.width+4,73)
  c.fillStyle='#071625';c.fillRect(f.left-2,750,f.width+4,f.width*h/w)
  flecks(c,t,510,375,613,414,67)
  alpha(c,pulse(t,14.817,.174)*.53,()=>{
    c.globalCompositeOperation='screen'
    spot(c,583,596,216,142,'#ffeb94','#ffae5500')
  })
  c.restore()
}

export const library:Shot=(c,w,h,t,a)=>{
  const cam=crane(w,h,t)
  stacks(c,cam,t,a)
  manuscripts(c,cam,t,t<16.55?()=>balcony(c,w,h,t,a):undefined)
}
