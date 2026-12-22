import {type C,type Paints,ease,keys,mix,pulse,spot,windowed} from '../overture/paint.ts'
import {framing,backdrop,skunky,blink,type Pose} from './desk.ts'
import {drive,keyTime,printTime} from './presswork.ts'
import {paperSlips} from './printing.ts'

function operation(t:number){
  let hit=0
  for(let i=0;i<16;i++)hit+=pulse(t,keyTime(i),.048)
  const output=[0,1,2].map(i=>pulse(t,printTime(i),.085))
  return {hit,stamp:output[0]+output[1]+output[2]}
}
function performance(t:number,narrow:number,low:boolean):Pose{
  const {stamp}=operation(t-.087)
  const shift=ease(.62,6.36,t)
  const admire=ease(6.15,7.05,t)
  const close=windowed(t,1.82,5.6,6.17,7.5)
  const gaze={
    look:keys(t,[[0,-.93],[1.61,-.87],[1.72,-.68],[3.18,-.66],[3.28,-.5],[4.61,-.48],[4.74,-.33],[6.67,-.22],[7.28,-.8],[7.88,-.79],[8.15,-.57],[8.65,-.53],[8.98,-.22],[9.57,-.18],[9.89,-.57],[11.48,-.39],[12.65,-.6]]),
    down:.28+.13*shift+.53*admire+.075*stamp,
    blink:low?0:blink(t,[1.316,4.52,6.906,10.62]),
    wide:.17+.47*close+.74*admire,glint:.16+.71*shift,
    smile:.15+.44*shift+.38*ease(8.81,9.84,t),
    snap:low?0:.57*stamp+.58*pulse(t,.5,.17)+.48*pulse(t,3.672,.11),
    quirk:.44*close+.6*ease(9.17,9.66,t)
  }
  return {x:727-27*narrow,y:344-16*narrow,k:.733-.052*narrow,gaze,
    angle:-.113+.134*shift-.122*admire-.046*stamp+.035*Math.sin(2.3*t),
    lean:-13*close-3*Math.sin(2.12*t),raise:4*Math.sin(1.87*t)+6*close-8*admire+6*stamp,
    tail:.032+.098*Math.sin(1.38*t)+.05*stamp}
}
// The ball on the end of the press lever, in the calibrated machine drawing.
function layout(w:number,h:number,u:number,reduced:boolean){
  const narrow=1-ease(.85,1.65,w/h)
  const first=1-ease(.32,4.2,u),end=ease(7.44,11.4,u)
  const zoom=reduced?1:1+(.116-.068*narrow)*first+.03*end
  const v=framing(w,h,563,zoom)
  // Leave room for the cost line as the camera settles on the first key.
  v.left-=(1-narrow)*(11+20*first)*(1-ease(3.68,6.38,u))
  return {narrow,v,k:mix(.504,.439,narrow),dx:mix(208,273,narrow),dy:mix(139,153,narrow)}
}
export function lever(w:number,h:number,t:number){
  const {v,k,dx,dy}=layout(w,h,t,false)
  return {x:(dx+720*k-v.left)*v.scale,y:(dy+190*k-v.top)*v.scale,r:25*k*v.scale}
}
export function drawPress(c:C,w:number,h:number,t:number,reduced:boolean,p:Paints,room:HTMLImageElement,machine:HTMLImageElement){
  const u=reduced?(t<6.68?5.23:11.62):t
  const {narrow,v,k,dx,dy}=layout(w,h,u,reduced)
  const scene=performance(u,narrow,reduced)
  c.save()
  backdrop(c,v,room)
  skunky(c,p,92+u,reduced,scene,'M0 0H1000V450L473 350H0Z')
  // The machine lives in a calibrated 1000 × 750 perspective drawing.
  const a=operation(u)
  c.translate(dx,dy)
  c.scale(k,k)
  spot(c,514,622,462,102,'#281000d8','#2f110295','#2b170400')
  c.translate(0,1.33*a.hit+3*a.stamp)
  drive(c,machine,u)
  paperSlips(c,u)
  c.restore()
}
