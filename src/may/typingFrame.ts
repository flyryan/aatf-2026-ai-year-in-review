import {source} from '../overture/plates.ts'
import {type C} from '../overture/paint.ts'

// All positions are in the 1000 × 562.5 reference frame. Extra painting
// above and below lets a tall display reveal the room without stretching it.
const scale=1000/2048
export const ceiling=-528*scale
export function drawRoom(c:C,image:HTMLImageElement){
  c.drawImage(source(image),0,ceiling,1000,image.height*scale)
}

// Camera placement depends on the viewport alone. On an upright picture the
// lamp, whose arm begins at -50, stands below the longest caption of this room.
export function framing(w:number,h:number){
  const portrait=w/h<1.12
  const below=h*.943-8.6*Math.min(.0575*w,.033*h)
  const k=portrait?Math.min(w/687,h/782,below/602):Math.min(.000777*w,.001598*h)
  const left=portrait?Math.min(1000-w/k,541-w/k/2):1000-w/k
  const bottom=portrait?Math.min(1006,544+.283*h/k,below/k-50):562.5+.44*(h/k-562.5)
  return {k,left,bottom,top:bottom-h/k}
}
