import {lab} from './lab.ts'
import {dates,dated} from './calendar.ts'
import {order} from './delivery.ts'
import {den} from './den.ts'
import {sheets} from './course.ts'
import {proof} from './proof.ts'
import {orbit} from './orbit.ts'
import {type Shot,foley,ease,dissolve} from './stage.ts'
import {night,whirl,flight} from './whirl.ts'
import {kepler} from './star.ts'
import {horizon} from './horizon.ts'
import {deskTime} from '../crossing/office.ts'
import {linkInsert,stageTime} from '../timing.ts'
import {link} from './link.ts'
import {rush} from '../../riemann/smear.ts'
import {type C,windowed,mix,sat,sheet} from './stage.ts'
import {emptied} from '../../overture/kept.ts'

export const assets:Record<string,string[]>={
  riemann:['sidereal','alba','travertine','olympus','keys','grove','parterre','figurehead','highcloud','oak'],
  october:['desk','sky-catcher'],august:['earth'],
  'november/finale':['evening-room','gamer','links','headland','mill-house','pizzeria','plinth','lab','switchboard']
}
export const shots:Record<number,string[]>={
  272:['sidereal'],278:['sidereal','desk','oak','switchboard'],285:['sidereal','oak','desk','switchboard'],
  288:['desk','switchboard','oak','sidereal','sky-catcher','earth'],295:['sidereal','earth','sky-catcher','plinth'],
  301:['earth','sidereal','plinth'],305:['plinth'],309:['plinth','evening-room','gamer','links','headland','mill-house'],
  314:['plinth','evening-room','gamer','links','headland','mill-house','pizzeria'],
  324:['links','headland','mill-house','pizzeria','plinth'],328:['pizzeria','plinth','lab'],334:['lab','plinth']
}
// Roofs and rings race outwards around the tip. A long exposure turns them into
// streaks. Skunky is no part of that: the camera lifts off from him, and he sinks
// straight out of the picture, sharp to the end.
export const liftoff=(t:number)=>sat((t-271.06)/away)**2
const away=1.1
const exposure=[.06,.12] as const,grown=1.3
export function streak(w:number,h:number,t:number){
  const zoom=(t:number)=>flight(w,h,t).zoom
  return Math.log(zoom(t+.01)/zoom(t-.01))/.02*mix(...exposure,ease(1,grown,zoom(t)))
}
export function leaveCity(c:CanvasRenderingContext2D,w:number,h:number,t:number,draw:(part:()=>number)=>void){
  const {x,y,dx,dy,zoom}=flight(w,h,t)
  c.save()
  c.translate(dx,dy)
  c.scale(zoom,zoom)
  draw(()=>{
    rush(c,x,y,streak(w,h,t))
    return liftoff(t)
  })
  c.restore()
}
let layer:C|undefined
// The frames of the finale let go of these themselves. Whoever jumps out of the
// golf course gets no such frame any more.
export function clearCourse(){layer=sheets.meadow=sheets.tube=undefined}
emptied(clearCourse)
// The way out of the link onto the golf course takes three sheets as large as the picture.
// They are made just before, one a picture.
const soon=.8
export function prepareFinale(w:number,h:number,time:number){
  const u=time-linkInsert.start-linkInsert.seconds
  if(u<-soon||u>-.34)return
  const ready=()=>{const c=sheet(w,h);c.clearRect(0,0,1,1);return c}
  if(!sheets.meadow)sheets.meadow=ready()
  else if(!sheets.tube)sheets.tube=ready()
  else layer??=ready()
}
// Feed time continuously through the cutaway so the last two lights
// share the precise position and movement of Ben’s head switches.
export const drawFinale:Shot=(c,w,h,time,a,low)=>{
  const t=stageTime(time)
  const insert=linkInsert,u=time-insert.start
  if(t<284.18)dissolve(c,ease(272.23,foley.night,t),()=>night(c,w,h,t,a))
  if(t<278.48)dissolve(c,1-ease(277.93,278.48,t),()=>whirl(c,w,h,t))
  if(t>277.42&&t<288.44)horizon(c,w,h,t,a,low,deskTime(time,1))
  if(t>287.61&&t<295.09)kepler(c,w,h,t,a)
  if(t>294.19&&t<301.65)orbit(c,w,h,t,a,low)
  if(u>0&&u<insert.seconds+.38){
    const opacity=windowed(u,0,.4,insert.seconds-.34,insert.seconds+.38)
    if(opacity>=1||low){
      if(u<insert.seconds-soon)layer=undefined
      link(c,w,h,u,a,low)
    }else{
      if(u<1)proof(c,w,h,insert.at+u,a)
      else den(c,w,h,insert.at+u-insert.seconds,a)
      if(layer?.canvas.width!==w||layer.canvas.height!==h)layer=sheet(w,h)
      link(layer,w,h,u,a,low)
      dissolve(c,opacity,()=>c.drawImage(layer!.canvas,0,0))
    }
    return
  }
  layer=undefined
  if(t>301.1&&t<=insert.at)proof(c,w,h,t,a)
  if(t>insert.at&&t<324.47)den(c,w,h,t,a)
  else sheets.meadow=sheets.tube=undefined
  if(t>323.71&&t<328.46)order(c,w,h,t,a)
  if(t>dated.from&&t<dated.to)dissolve(c,ease(dated.from,328.45,t),()=>dates(c,w,h,t,a))
  if(t>333.68)lab(c,w,h,t,a)
}
