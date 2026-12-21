import {lab} from './lab.ts'
import {dates} from './calendar.ts'
import {order} from './delivery.ts'
import {den} from './den.ts'
import {proof} from './proof.ts'
import {orbit} from './orbit.ts'
import {type Shot,foley,ease,dissolve} from './stage.ts'
import {night,whirl,flight} from './whirl.ts'
import {kepler} from './star.ts'
import {horizon} from './horizon.ts'

export const assets:Record<string,string[]>={
  riemann:['sidereal','alba','travertine','olympus','keys','grove','parterre','figurehead','highcloud','oak'],
  october:['desk','sky-catcher'],august:['earth'],
  'november/finale':['evening-room','gamer','links','headland','mill-house','margherita','pizzeria','plinth','lab','switchboard']
}
export const shots:Record<number,string[]>={
  272:['sidereal'],278:['sidereal','desk','oak'],285:['sidereal','oak','desk','switchboard'],
  288:['desk','oak','sidereal','sky-catcher','earth'],295:['sidereal','earth','sky-catcher','plinth'],
  301:['earth','sidereal','plinth'],305:['plinth'],309:['plinth','evening-room','gamer','links','headland','mill-house'],
  314:['plinth','evening-room','gamer','links','headland','mill-house','margherita','pizzeria'],
  324:['links','headland','mill-house','margherita','pizzeria','plinth'],328:['margherita','pizzeria','plinth','lab'],334:['lab','plinth']
}
export function leaveCity(c:CanvasRenderingContext2D,w:number,h:number,t:number,draw:()=>void){
  const {dx,dy,zoom}=flight(w,h,t)
  c.save()
  c.translate(dx,dy)
  c.scale(zoom,zoom)
  draw()
  c.restore()
}
export const drawFinale:Shot=(c,w,h,t,a,low)=>{
  if(t<284.18)dissolve(c,ease(272.23,foley.night,t),()=>night(c,w,h,t,a))
  if(t<278.48)dissolve(c,1-ease(277.93,278.48,t),()=>whirl(c,w,h,t))
  if(t>277.42&&t<288.44)horizon(c,w,h,t,a,low)
  if(t>287.61&&t<295.09)kepler(c,w,h,t,a)
  if(t>294.19&&t<301.65)orbit(c,w,h,t,a,low)
  if(t>301.1&&t<314.26)proof(c,w,h,t,a)
  if(t>313.65&&t<324.47)dissolve(c,ease(313.65,314.25,t),()=>den(c,w,h,t,a))
  if(t>323.71&&t<328.46)order(c,w,h,t,a)
  if(t>327.81&&t<334.64)dissolve(c,ease(327.81,328.45,t),()=>dates(c,w,h,t,a))
  if(t>333.68)lab(c,w,h,t,a)
}
