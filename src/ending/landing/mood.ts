import {type C,sheet} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'
import {flicker} from './times.ts'
import {emptied} from '../../overture/kept.ts'

// What nobody draws in a room at night, and what one would miss: dust under the lamp,
// the hum of its light.

let grain:HTMLCanvasElement|undefined
emptied(()=>{grain=undefined})
function mote(){
  if(grain)return grain
  const c=sheet(32,32),g=c.createRadialGradient(16,16,0,16,16,16)
  g.addColorStop(0,'#ffe9b8');g.addColorStop(.25,'#ffe2a6b0');g.addColorStop(.6,'#ffd58a30');g.addColorStop(1,'#ffd58a00')
  c.fillStyle=g;c.fillRect(0,0,32,32)
  return grain=c.canvas
}
// Dust between the lamp and the page. It has all the time in the world.
export function dust(c:C,w:number,h:number,t:number,level:number){
  if(level<=0)return
  const m=mote(),s=Math.min(w,h)
  c.save();c.globalCompositeOperation='screen'
  for(let i=0;i<34;i++){
    const near=rand(i*3.7+.2)**3,k=.35+near*1.5
    const x=((rand(i+.15)*1.2+.004*t*k*(rand(i+4)>.3?1:-.6)+.013*Math.sin(t*.37*k+i*2.1))%1.2+1.2)%1.2-.1
    const y=((rand(i+8.3)*1.2-.0052*t*k+.011*Math.sin(t*.51+i*1.3))%1.2+1.2)%1.2-.1
    // It flashes when a flake turns its flat side to the lamp.
    const turn=.35+.65*Math.max(0,Math.sin(t*(.5+.9*rand(i+2))+i*1.9))**3
    const inLight=Math.exp(-((x-.36)**2/.12+(y-.2)**2/.22)),r=s*(.0026+.0085*near)
    c.globalAlpha=level*turn*(.62-.42*near)*(.25+.75*inLight)
    c.drawImage(m,x*w-r,y*h-r,2*r,2*r)
  }
  c.restore()
}
// The colour of the bulb on everything, strongest up on the left.
export function warmth(c:C,w:number,h:number,level:number){
  if(level<=0)return
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=level
  const s=Math.max(w,h),g=c.createRadialGradient(w*.32,h*.16,0,w*.32,h*.16,s*.62)
  g.addColorStop(0,'#ffcd6519');g.addColorStop(.5,'#ffcd650d');g.addColorStop(1,'#ffcf6500')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.restore()
}
// An old bulb is never quite still.
export function hum(c:C,w:number,h:number,t:number,level:number){
  const a=level*(.006+.016*flicker(t*7.3)+.010*flicker(t*2.1+40))
  c.save();c.fillStyle='rgba(38,14,2,'+a.toFixed(4)+')';c.fillRect(0,0,w,h);c.restore()
}
