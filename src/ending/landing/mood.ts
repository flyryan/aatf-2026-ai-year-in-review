import {type C,ease,mix,sheet} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'
import {cues,flicker,lamp} from './times.ts'
import {size} from './page.ts'
import {places,seat} from './seat.ts'
import {soften} from './relief.ts'
import {flat,now,pixels,rest} from './slice.ts'
import type {Step} from '../../overture/shaders.ts'

// What nobody draws in a room at night, and what one would miss: the shadow of
// a head that bends over the page, dust under the lamp, the hum of its light.

// How far he bends over the page, 0 to 1 and a little more when he breathes in.
export function bend(t:number){
  const {start,there,breathIn,breathOut}=cues.lean
  const set=.16*ease(13.7,14.5,t)*(1-ease(15.3,16,t))
  const over=ease(start,there,t)*(1-.62*ease(cues.hover[0]-.45,cues.hover[0]+.5,t))
  const breath=.075*ease(breathIn-.25,breathIn+.45,t)*(1-ease(breathIn+.55,breathOut+.1,t))
  const calm=.012*Math.sin(t*1.75)*over
  const nod=.05*ease(cues.dots[0]-.5,cues.dots[0],t)*(1-ease(cues.dots[2]+.3,cues.dots[2]+1,t))
  return set+over+breath+calm+nod
}
// Ears, quiff and shoulders: nobody else has this shadow.
let head:HTMLCanvasElement|undefined
const silhouette=(him:HTMLImageElement)=>head??now(turnHead(him))
export function *turnHead(him:HTMLImageElement):Generator<Step,HTMLCanvasElement>{
  if(head)return head
  const n=400,c=flat(n,n)
  // His own outline: head, both ears and quiff.
  c.drawImage(him,0,0,n,n)
  c.globalCompositeOperation='source-in';c.fillStyle='#fff';c.fillRect(0,0,n,n)
  // Not his tail, which stands behind him.
  c.globalCompositeOperation='destination-out';c.fillStyle='#000'
  c.fill(new Path2D(`M${n*.80} 0 L${n*.83} ${n*.42} L${n*.72} ${n*.80} L${n} ${n} V0Z`))
  c.globalCompositeOperation='destination-over';c.fillRect(0,0,n,n)
  const w=n,from=yield* pixels(c),data=c.createImageData(n,n),v=new Float32Array(n*n)
  for(let i=0;i<v.length;i++){if((i&8191)===0)yield* rest();v[i]=from[i*4]/255}
  // Close to the paper it would be sharp. A head is not: a soft core in a
  // softer edge.
  yield 'work'
  const near=(yield* soften({w,h:n,v},4)).v,far=(yield* soften({w,h:n,v},12)).v
  for(let i=0;i<v.length;i++){
    if(i%(n*8)===0)yield* rest()
    data.data[i*4]=74;data.data[i*4+1]=33;data.data[i*4+2]=20
    const y=Math.floor(i/n)/n,foot=1-ease(.66,.98,y),x=(i%n)/n,side=ease(0,.09,x)*(1-ease(.91,1,x))
    data.data[i*4+3]=255*(.42*near[i]+.58*far[i])*Math.max(foot,.0)*side
  }
  const out=sheet(n,n);out.putImageData(data,0,0)
  return head=out.canvas
}
// In the page's own units, over the page, the wood and the hand. He leans in
// from the lower right, where he sits.
export function leaning(c:C,him:HTMLImageElement,t:number,phone:boolean){
  const a=bend(t),light=lamp(t)
  if(a<=.004||light<.02)return
  const [W,H]=size(phone),s=phone?400:470,x=(phone?W*.80:W*.83)+7*Math.sin(t*.7)+(phone?44:70)*(1-a),y=H+(phone?60:44)-(phone?285:292)*a
  c.save();c.globalCompositeOperation='multiply'
  c.globalAlpha=.60*light*Math.min(1,.45+a)
  c.translate(x,y);c.rotate((phone?-.16:-.24)+.014*Math.sin(t*.9)-.03*(1-a))
  c.drawImage(silhouette(him),-s/2,0,s,s)
  // It goes on below: his shoulders and the rest of him.
  c.restore()
}

// He leaves for the window: along the lower edge, from right to left, the tip of
// his tail goes by, close to the eye and out of focus. It follows his two hops.
export function passing(c:C,tail:HTMLImageElement,t:number,phone:boolean){
  const {X,tail:sways}=seat(t-.05),gone=(places.page-X)/(places.page-places.window)
  const [W,H]=size(phone),s=phone?1.25:1.08,x=mix(W+(phone?235:290),phone?-190:-270,gone),y=phone?455:H*.555
  c.save();c.translate(x,y+430*s);c.rotate(1.7*sways-.04);c.scale(s,s)
  c.drawImage(tail,-165,-470,330,500);c.restore()
}

let grain:HTMLCanvasElement|undefined
export const forgetHead=()=>{head=grain=undefined}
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
export {mix}
