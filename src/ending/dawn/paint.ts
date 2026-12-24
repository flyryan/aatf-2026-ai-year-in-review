import {sheet,spot,type,paint} from '../../overture/paint.ts'
import {pencil} from '../../overture/hands.ts'
import {glass} from '../../may/winter.ts'
import {Page,dot,dotSize,dots} from '../landing/page.ts'
import {placement} from '../landing/room.ts'

// What lies on the desk this morning, and what the old monitor shows. All of
// it is in the thousand units of the room, and painted once.
export type Box=readonly [x:number,y:number,w:number,h:number]

// The page, its shadow and the red pencil he put down beside it.
export const deskBox:Box=[-70,462,500,240]
export const onDesk=(phone:boolean)=>placement(phone,1.78)
export function desk(page:Page,phone:boolean){
  const [x,y,w,h]=deskBox,q=4,c=sheet(w*q,h*q),m=onDesk(phone)
  c.imageSmoothingQuality='high'
  c.scale(q,q);c.translate(-x,-y);c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
  page.lie(c,phone,0)
  for(const [i,[X,Y]] of dots(phone).entries())dot(c,X,Y,dotSize(phone),i,1)
  // The pencil is as long as it was in his paw.
  const tip=m.transformPoint({x:phone?430:672,y:phone?524:498})
  c.setTransform(q,0,0,q,-x*q,-y*q);c.translate(tip.x,tip.y);c.rotate(-.235)
  spot(c,59,5.5,64,6.5,'#1c0c06b0','#1c0c0668','#1c0c0600')
  pencil(c,0,0,0,112,true)
  return c.canvas
}

// The new edition: its badge, its name, the date, and a place for a picture
// in which nothing stands yet. Flat; the shader bends it into the tube.
export const tubeBox:Box=[258,96,282,248]
export const empty:Box=[289,191,220,126]
export function edition(crest:HTMLImageElement){
  const [x,y,w,h]=tubeBox,q=4,c=sheet(w*q,h*q)
  c.imageSmoothingQuality='high'
  c.scale(q,q);c.translate(-x,-y)
  c.fillStyle='#f4f1ea';c.fillRect(x,y,w,h)
  c.drawImage(crest,289,129,43,43)
  type(c,'AI News Daily',341,150,24.5,'#1f2127')
  type(c,'January 1, 2027',341.5,167.5,12.6,'#5b5d63','700 Gotham')
  c.fillStyle='#1f2127';c.fillRect(289,180.5,220,1.1)
  const [a,b,W,H]=empty
  c.fillStyle='#d9dbe0';c.fillRect(a,b,W,H)
  return c.canvas
}
// Red: the glass. The painting is the film's room, so it is the film's glass.
export function tube(){
  const [x,y,w,h]=tubeBox,q=3,c=sheet(w*q,h*q)
  c.fillStyle='#000';c.fillRect(0,0,w*q,h*q)
  c.scale(q,q);c.translate(-x,-y);paint(c,glass,'#fff',0)
  return c.canvas
}
