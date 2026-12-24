
import {type C,type Point,ease,mix,oval} from '../overture/paint.ts'
import {dolly} from '../march/camera.ts'
import {game} from '../windmill/draw.ts'
import {position} from '../windmill/film.ts'
import {center,marbleLens} from '../windmill/geometry.ts'
import {coast,viaduct} from '../august/constellation.ts'
import {at,lens,shot,stage} from './frame.ts'
import {carriageWindow} from './passenger.ts'
import {july} from './timing.ts'
import type {JulyArt} from './art.ts'

// What the marble holds in its middle: the train on its way to the turn.
const bridge:Point=[420,340]
const brass=center(4)
const top=marbleLens(position('july',july.end))

function boardFrame(w:number,h:number,t:number){
  const small=w/h<1.12
  const begin=shot(w,h,...brass,small?135:167,small?.5:.669,small?.617:.535)
  const whole=stage(w,h,660,263,1024,634,.683,.508,.613)
  const camera=dolly(begin,whole,...brass,ease(69.8,71.93,t))
  const middle=stage(w,h,642,253,695,407,.676,.533,.599)
  const near=dolly(camera,middle,...brass,ease(72.94,77.26,t))
  const track=stage(w,h,top.x,top.y,410,255,.673,.524,.617)
  const frame=dolly(near,track,top.x,top.y,ease(76.37,78.77,t))
  // The camera enters the *glass* at the top of the board. The locked
  // blades are never replaced with a moving copy of themselves.
  const end=shot(w,h,top.x,top.y,1.77*top.r*w/Math.hypot(w,h),.5,.5)
  return dolly(frame,end,top.x,top.y,ease(78.28,80.68,t))
}
export const pivot=(w:number,h:number,t:number)=>at(boardFrame(w,h,t),...brass)

export function returnTrip(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const frame=low?(t<79.65?78.44:81.36):t
  // The train, the flight and Skunky's pose run on into August, which
  // begins on 80 of this clock.
  const q=80+(frame-july.end)
  const board=boardFrame(w,h,frame)
  // August's camera, already on its way above the viaduct.
  const land=viaduct(w,h,q-80)
  const [x,y]=at(board,top.x,top.y),r=top.r*w/board.width
  const rim=r*.927
  const inside=rim>Math.hypot(Math.max(x,w-x),Math.max(y,h-y))
  if(!inside)game(c,board,{board:a.game,plaster:a.plaster},'july',frame,low)
  if(q<=76.4)return

  // The bridge appears inside the curved red rim at its projected size.
  // The push through the glass runs out into the rise over the sea.
  const open=ease(76.89,79.5,q)
  const [lx,ly]=at(land,...bridge)
  const scale=land.width+w*255/r*(1-open)**3
  const f=shot(w,h,...bridge,scale,mix(x,lx,open)/w,mix(y,ly,open)/h)
  c.save()
  if(!inside){
    c.beginPath();c.arc(x,y,rim,0,Math.PI*2);c.clip()
    // The red thins out over the whole approach. Only the rim keeps it.
    c.globalAlpha*=ease(76.4,77.4,q)
  }
  c.save();lens(c,f);coast(c,f,q-80,a);c.restore()
  if(q<78.48){
    c.globalAlpha*=1-ease(77.78,78.48,q)
    const shade=c.createRadialGradient(x,y,rim*.45,x,y,rim)
    shade.addColorStop(0,'#ffcc8600');shade.addColorStop(.74,'#ff884726')
    shade.addColorStop(.99,'#952617c4');shade.addColorStop(1,'#602012ee')
    c.fillStyle=shade;c.fillRect(x-r,y-r,2*r,2*r)
    c.globalAlpha*=1-ease(77.36,78.15,q)
    oval(c,x-.35*r,y-.59*r,r*.287,r*.136,'#fffde2c9',-.51)
    oval(c,x+.13*r,y-.67*r,r*.078,r*.078,'#fffde2da')
  }
  c.restore()
  if(q>77.86)carriageWindow(c,w,h,q,low,a.passenger,ease(77.86,79.28,q))
}
