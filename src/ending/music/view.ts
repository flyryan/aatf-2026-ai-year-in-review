import type {Frame,View} from '../station.ts'
import {type Key,ease,mix,track,upright} from '../swirl/moves.ts'
import {cues,summit} from './place.ts'
const {first,second,third,thin,end}=cues
// t, position, target, lens
const across:readonly Key[]=[
  [0,          0,1.6,0,       0,2.35,-11,   40],
  [first-1,    0,1.62,-.1,    0,2.15,-11,   40],
  [first,      0,1.65,-.3,    0,1.75,-11,   40],
  [second,     0,1.7,-.7,     0,1.75,-11,   40],
  [second+1.2, -.1,1.7,-.9,   0,1.75,-11,   40],
  [third-.02,  .4,1.62,-1.4,   .2,1.72,-11,  40],
  // Down at the wheels, then up and out with the tune
  [third,      2.6,-.55,-5.9,  3.0,.55,-11,  40],
  [third+.75,  2.0,-.65,-5.2,  2.7,.72,-11,  41],
  [third+1.6,  -.6,.2,1.6,     -.4,1.6,-11,  44],
  [summit,     -3.0,2.5,8.8,   -2.5,1.85,-11,47],
  [summit+2,   -4.0,3.4,11.4,  -2.9,1.4,-11, 48],
  [thin,       -2.2,3.5,10.8,  -.8,1.35,-11, 48],
  [end,        3.0,2.5,2.0,    3.6,1.5,-16,  42]
]
// Upright, the train runs into the depth of the picture.
const tall:readonly Key[]=[
  [0,          0,1.6,5.4,     0,3.4,-11,    56],
  [first-.8,   0,1.7,4.6,     0,3.1,-11,    56],
  [first,      0,1.8,3.9,     0,3.08,-11,   56],
  [second,     0,1.8,3.7,     0,3.08,-11,   56],
  [third-.02,  0,1.75,3.6,     0,3.05,-11,   56],
  [third,      1.9,-.6,-3.7,   2.1,.95,-11,  56],
  [third+.75,  1.6,-.7,-3.0,   1.8,1.2,-11,  56],
  [third+1.6,  1.2,.3,2.4,     .6,2.4,-11,   58],
  [summit,     1.6,2.8,8.2,    -.2,2.5,-11,  60],
  [summit+2,   2.0,4.0,10.6,   -.4,2.2,-11,  60],
  [thin,       2.6,4.3,10.6,   .2,2.1,-11,   60],
  [end,        3.2,2.6,4.0,    3.6,2.0,-16,  58]
]
// The hard cut is one in the camera as well.
const cut=(keys:readonly Key[])=>{const i=keys.findIndex(k=>k[0]===third),a=track(keys.slice(0,i)),b=track(keys.slice(i));return (t:number)=>t<third?a(t):b(t)}
const a=cut(across),b=cut(tall)
export function arrival(f:Frame):View{
  const p=upright(f),u=a(f.t),v=b(f.t),m=u.map((x,i)=>mix(x,v[i],p))
  // The hit of the third version goes through the camera as well.
  const since=f.t-third,hit=since>0?Math.exp(-since*5)*.5:0
  return {position:[m[0],m[1],m[2]-hit*.6],target:[m[3],m[4],m[5]],fov:m[6]-hit*3,focus:11,blur:.0+.12*ease(third,third+1,f.t),
    roll:since>0?.012*Math.exp(-since*3)*Math.sin(since*30):0}
}
