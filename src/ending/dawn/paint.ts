import {sheet} from '../../overture/paint.ts'
import {type Page,dot,dotSize,dots,size} from '../landing/page.ts'
import {lies} from '../landing/hand.ts'
import room from '../../../art/ending/dawn/room.json' with {type:'json'}
import {sheetAt} from './place.ts'

export type Box=readonly [x:number,y:number,w:number,h:number]
// The pad on the desk, a true rectangle in the room: its corners in the picture.
export const onDesk=(phone:boolean)=>sheetAt(...size(phone),room.pad[phone?'tall':'wide'].corners as [number,number][])

// The page, last year's leaf open at its left with its blank back up, and on that the red
// pencil, just as he laid it down in the night: flat, in the page's own units, with the
// little shade under them. The shader lays them on the desk, and their long shadows come
// from the sun.
export const sheetBox=(phone:boolean):Box=>{const [W,H]=size(phone);return [-W-40,-40,2*W+80,H+100]}
export function onSheet(page:Page,pencil:HTMLImageElement,phone:boolean){
  const [x,y,w,h]=sheetBox(phone),q=2,c=sheet(w*q,h*q),[W,H]=size(phone),{sheet:book,shade,under}=page.cover(phone)
  c.imageSmoothingQuality='high'
  c.scale(q,q);c.translate(-x,-y)
  c.globalAlpha=.5;c.drawImage(shade,4-60,6-60,shade.width*2,shade.height*2);c.drawImage(under,-W-12,-10,under.width*2,under.height*2);c.globalAlpha=1
  c.drawImage(book,-12,-12,book.width/3,book.height/3);c.drawImage(page.blank(phone),-W,0,W,H)
  for(const [i,[X,Y]] of dots(phone).entries())dot(c,X,Y,dotSize(phone),i,1)
  lies(c,{'arm-pencil':pencil},phone)
  return c.canvas
}
