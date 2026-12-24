import {sheet} from '../../overture/paint.ts'
import {type Page,dot,dotSize,dots} from '../landing/page.ts'
import {lies} from '../landing/hand.ts'
import {placement} from '../landing/room.ts'

// What lies on the desk this morning, in the thousand units of the room.
export type Box=readonly [x:number,y:number,w:number,h:number]

// The page and beside it the red pencil, just as he laid it down in the night, with
// the little shade under them. Their long shadows come from the sun, so the shader
// has them.
export const deskBox:Box=[-70,462,500,240]
export const onDesk=(phone:boolean)=>placement(phone,1.78)
export function desk(page:Page,phone:boolean){
  const [x,y,w,h]=deskBox,q=4,c=sheet(w*q,h*q),m=onDesk(phone),{sheet:book,shade}=page.cover(phone)
  c.imageSmoothingQuality='high'
  c.scale(q,q);c.translate(-x,-y);c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
  c.globalAlpha=.5;c.drawImage(shade,4-60,6-60,shade.width*2,shade.height*2);c.globalAlpha=1
  c.drawImage(book,-12,-12,book.width/3,book.height/3)
  for(const [i,[X,Y]] of dots(phone).entries())dot(c,X,Y,dotSize(phone),i,1)
  lies(c,phone)
  return c.canvas
}
