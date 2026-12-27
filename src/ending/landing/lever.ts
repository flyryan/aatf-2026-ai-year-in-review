import drawn from '../../../art/ending/landing/lever.json' with {type:'json'}
import {ease,mix} from '../../overture/paint.ts'
import {cues} from './times.ts'

// The lever on the lamp's foot (lever.py). It is painted three times, on, half way and off, each
// by lamp and by night. In between, the painting next to it is turned about the point where the
// lever turns, so that it goes over in one movement. In units of the room's painting.
const {box,foot,leans}=drawn
// How far it leans from upright, in degrees, to the right and towards him: on it stands almost
// straight. His finger pulls it along, and past the middle it snaps down by itself: there the lamp
// goes out. Sixty values a second, up to the click and on from it.
const goes=[-10,-10,-5.8,-1.1,5.1,13,23.3,40,48.5,48.7,50.3,50.4,50]
export function lever(t:number){
  const u=Math.max(0,Math.min(goes.length-1,(t-cues.lampOff)*60+5.8)),i=Math.min(goes.length-2,Math.floor(u))
  return mix(goes[i],goes[i+1],u-i)
}
// Which two of the paintings show how it stands, how far each has to turn, and how much of the second one sees.
export function levers(t:number){
  const lean=lever(t),i=lean<leans[1]?0:1,j=i+1,turns=(k:number)=>(lean-leans[k])*Math.PI/180
  return {leverBox:box,leverAt:[...foot,turns(i),turns(j)],leverPick:[i,j,ease(.35,.65,(lean-leans[i])/(leans[j]-leans[i]))]}
}
// Sixteen paintings share one sheet, side by side: the lever and its collar by lamp and by night, and their shadows. Where the
// room is small the card reads a small copy of it, and the next one is in that: one saw a dark speck on the lamp's foot.
// So much of its own square each one takes, from the left, from above, to the right, down; beyond that it is clear anyway.
// The shader and the test take the same line.
export const takes='vec4(column>2.5?.1:0.,row>1.5?.1:0.,1.,row<1.5&&column<2.5?.9:1.)'
// Where it is, for whoever has to stay behind it. The part of his finger that hooks round the lever takes
// `1.-inLever(seen(px()))` of itself: then one sees the room's own lever there, in the room's own light.
export const leverShape=/* glsl */`
uniform sampler2D lever1;uniform vec4 leverBox,leverAt;uniform vec3 leverPick;
vec4 piece(vec2 p,float column,float row){
  vec4 own=${takes};
  vec2 q=(p-leverBox.xy)/leverBox.zw,i=step(own.xy,q)*step(q,own.zw);
  return look(lever1,(vec2(column,row)+clamp(q,.004,.996))/4.,leverBox.zw*4.)*i.x*i.y;
}
vec4 leaning(vec2 p,float turns,float column,float row){
  vec2 r=p-leverAt.xy;float s=sin(turns),k=cos(turns);
  return piece(leverAt.xy+vec2(k*r.x+s*r.y,k*r.y-s*r.x),column,row);
}
float inLever(vec2 p){return mix(leaning(p,leverAt.z,leverPick.x,0.).a,leaning(p,leverAt.w,leverPick.y,0.).a,leverPick.z);}
`
export const leverHead=leverShape+/* glsl */`
vec3 over(vec3 c,vec4 a){return c*(1.-a.a)+a.rgb;}
// Its shadow on the foot, the collar, and the lever in it. night: 0 or 1.
vec3 withLever(vec3 c,vec2 p,float night){
  c=over(c,mix(piece(p,leverPick.x,2.+night),piece(p,leverPick.y,2.+night),leverPick.z));
  c=over(c,piece(p,3.,night));
  return over(c,mix(leaning(p,leverAt.z,leverPick.x,night),leaning(p,leverAt.w,leverPick.y,night),leverPick.z));
}
`
