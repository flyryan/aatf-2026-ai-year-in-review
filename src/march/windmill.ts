import {type C,type Point,paint,spot} from '../overture/paint.ts'
import {mill,front} from '../january/mill.ts'
import {camera} from '../january/lens.ts'

// Use the tower, conical roof, vanes and shadows from January again.
// The world origin here is the foot of the mill on the island.
const size=(z:number)=>412/(z+13)
const lens={...camera(400,290,0),x:0,y:0,z:-13,size,
  p:(x:number,y:number,z:number):Point=>[x*size(z),(-y+(30-z)*.17)*size(z)]}
export function model(c:C,texture:HTMLImageElement,x:number,y:number,k:number,rotation:number){
  c.save()
  c.translate(x,y);c.scale(k,k)
  spot(c,10,3,61,17,'#331903af','#44200f00')
  paint(c,'M-30 1L-23 -74L-25 -75L0 -99L25 -76L23 -74L30 1Q0 12 -30 1Z','#f6e8bd',1.4,'#5d3e22')
  mill(c,lens,texture,rotation,front)
  c.restore()
}
export const atRest=-.82
export const onCoast={x:719,y:371,k:1.87}
export {tower as onBoard} from '../windmill/geometry.ts'
export function photograph(c:C,photo:HTMLImageElement,tex?:HTMLImageElement){
  c.drawImage(photo,0,0,1000,562.5)
  if(tex)model(c,tex,onCoast.x,onCoast.y,onCoast.k,atRest)
  for(const [x,y,r] of [[170,274,1.1],[235,252,.8],[103,292,.65]]){
    c.save();c.translate(x,y);c.scale(r,r)
    paint(c,'M-17 -6Q-3 -5 1 2Q6 -5 17 -5Q10 -4 1 6Q-4 -2 -17 -6Z','#fffae4',.93,'#847764')
    c.restore()
  }
}
