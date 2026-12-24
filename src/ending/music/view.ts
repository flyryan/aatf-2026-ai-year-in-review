import type {Frame,View} from '../station.ts'
import {type Key,ease,mix,track,upright} from '../swirl/moves.ts'
import {arrival as onward} from '../swirl/view.ts'
import {cues,summit} from './place.ts'
const {first,second,third,end}=cues
// Where this station's stage stands in the space it shares with `swirl`. After the
// hard cut nothing else is in the picture, and the river lies as low as the streets
// of the city that comes next.
export const stage=(t:number):[number,number,number]=>[0,t<third?0:-4.4,16]
// t, position, target, lens, all on the stage
const across:readonly Key[]=[
  [-1.6,       0,1.62,3.7,    0,2.55,-11,   40],
  [0,          0,1.6,2.1,     0,2.45,-11,   40],
  [first-1,    0,1.62,-.1,    0,2.15,-11,   40],
  [first,      0,1.65,-.3,    0,1.75,-11,   40],
  [second,     0,1.7,-.7,     0,1.75,-11,   40],
  [second+1.2, -.1,1.7,-.9,   0,1.75,-11,   40],
  [third-.02,  .4,1.62,-1.4,   .2,1.72,-11,  40],
  // Down at the wheels, then up and out with the tune. The nose of the engine
  // goes on to the right in every picture until it has left.
  [third,      .15,-.55,-5.9,  .45,.55,-11,  40],
  [third+.75,  .1,-.65,-5.2,   .5,.72,-11,   41],
  [third+1.6,  -1.2,.2,1.6,    -1,1.6,-11,   44],
  [summit,     -3.2,2.5,8.8,   -2.8,1.85,-11,47],
  [23.6,       -3.4,3.0,10.6,  -2.4,1.6,-11, 48],
  // The train is through. Over the empty track, low over the river, to the city
  [25.2,       -2.2,2.7,7.6,   -1.2,1.4,-14, 47],
  [26.6,       -1.0,1.45,-5.4,  -.5,1.2,-24, 44],
  [27.1,       -.6,.95,-10.8,  -.3,1.0,-30,  42],
  [27.7,       -.2,-1.0,-14.6, -.1,.9,-37,   41],
  [end,        0,-1.2,-15.6,   0,.7,-43,     40]
]
// Upright, the train runs into the depth of the picture.
const tall:readonly Key[]=[
  [-1.6,       0,1.62,8.6,    0,3.3,-11,    56],
  [0,          0,1.6,7,       0,3.2,-11,    56],
  [first-.8,   0,1.7,4.6,     0,3.1,-11,    56],
  [first,      0,1.8,3.9,     0,3.08,-11,   56],
  [second,     0,1.8,3.7,     0,3.08,-11,   56],
  [third-.02,  0,1.75,3.6,     0,3.05,-11,   56],
  [third,      1.4,-.6,-3.7,   1.6,.95,-11,  56],
  [third+.75,  1.5,-.7,-3.0,   1.65,1.2,-11, 56],
  [third+1.6,  1.45,.3,2.4,    1.2,2.4,-11,  58],
  [summit,     1.1,2.8,8.2,    .2,2.5,-11,   60],
  [23.6,       .8,3.6,10.2,    -.6,2.2,-11,  60],
  [25.2,       .5,3.1,7.4,     -.6,1.7,-14,  60],
  [26.6,       .0,1.45,-5.4,   -.2,1.3,-24,  58],
  [27.1,       .0,.95,-10.8,   -.1,1.0,-30,  57],
  [27.7,       .0,-1.0,-14.6,  0,.6,-37,     57],
  [end,        0,-1.2,-15.6,   0,0,-43,      56]
]
// The hard cut is one in the camera as well.
const cut=(keys:readonly Key[])=>{const i=keys.findIndex(k=>k[0]===third),a=track(keys.slice(0,i)),b=track(keys.slice(i));return (t:number)=>t<third?a(t):b(t)}
const a=cut(across),b=cut(tall)
// The camera on the stage
export function arrival(f:Pick<Frame,'t'|'w'|'h'>):View{
  const p=upright(f),u=a(f.t),v=b(f.t),m=u.map((x,i)=>mix(x,v[i],p))
  // The hit of the third version goes through the camera as well.
  const since=f.t-third,hit=since>0?Math.exp(-since*5)*.5:0
  return {position:[m[0],m[1],m[2]-hit*.6],target:[m[3],m[4],m[5]],fov:m[6]-hit*3,focus:11,blur:.0+.12*ease(third,third+1,f.t),
    roll:since>0?.012*Math.exp(-since*3)*Math.sin(since*30):0}
}
// The same in the shared space. In its last seconds it becomes the camera of
// `swirl`: same place, aim, lens and speed. The horizon is there first. It has its
// height before the painted city goes, and the next one comes up along the same line.
type P3=[number,number,number]
const flat=(p:P3,t:P3)=>Math.hypot(t[0]-p[0],t[2]-p[2])
const height=(p:P3,t:P3,fov:number)=>(t[1]-p[1])/flat(p,t)/Math.tan(fov*Math.PI/360)
export function view(f:Frame):View{
  const v=arrival(f),s=stage(f.t),add=(x:readonly number[])=>x.map((c,i)=>c+s[i]) as P3
  const position=add(v.position),target=add(v.target)
  if(f.t<=sinks.from)return {...v,position,target}
  const to=onward({...f,t:f.t-end}),k=ease(end-2.2,end,f.t),at=(x:P3,y:readonly number[])=>x.map((c,i)=>mix(c,y[i],k)) as P3
  const eye=at(position,to.position),aim=at(target,to.target),fov=mix(v.fov,to.fov,k)
  const level=mix(height(position,target,v.fov),height(to.position as P3,to.target as P3,to.fov),ease(sinks.from,sinks.to,f.t))
  aim[1]=eye[1]+level*flat(eye,aim)*Math.tan(fov*Math.PI/360)
  return {position:eye,target:aim,fov,focus:mix(v.focus!,to.focus??27,k),blur:mix(v.blur!,to.blur??0,k),roll:0}
}
const sinks={from:24.6,to:27.2} as const
