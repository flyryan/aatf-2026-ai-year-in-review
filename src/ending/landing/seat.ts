import {ease,mix} from '../../overture/paint.ts'
import paintings from '../../../art/ending/landing/layout.json' with {type:'json'}
import track from '../../../art/ending/landing/seat.json' with {type:'json'}
import {upright} from '../shape.ts'
import {cues} from './times.ts'

// Where he is. He never leaves his stool, and the stool has three places along
// the desk's front edge: at the pad, at the keyboard, and turned round to the
// window. Metres as in art/ending/dawn/room.json; `stand` is that room's camera.
export const places={page:.619,keyboard:.905,sill:1.06} as const
// The seat of the stool in the room's own units, how large he is there, and how deep in
// the room, along the camera's first view, he sits.
export function stand(X:number,Y=seatY){
  const deep=.5827*X+.8127*(Y+1.637)
  return {x:483+1211*(.8127*X-.5827*(Y+1.637))/deep,y:44.6+1211*(.45+.13)/deep,s:.95/deep,deep}
}
const seatY=-.91
// Its three ways, read off the movement (art/ending/stage-4): to the page; round to the window,
// a little back from the desk, because his tail needs the room; and back to the keys.
type Spot=readonly [t:number,X:number,Y:number]
const track3=track as unknown as readonly (readonly Spot[])[]
function rolled(t:number):readonly [number,number]{
  const way=track3.findLast(w=>t>=w[0][0])
  if(!way)return [places.keyboard,seatY]
  const i=way.findLastIndex(([at])=>t>=at),a=way[i],b=way[i+1]
  return b?[mix(a[1],b[1],(t-a[0])/(b[0]-a[0])),mix(a[2],b[2],(t-a[0])/(b[0]-a[0]))]:[a[1],a[2]]
}
// After his last move he is one painting, at the keyboard.
export type Pose=keyof typeof paintings.figure
type Cel={rect:number[],square:number[],seat:number[],night?:boolean|string,Y?:number,file?:string}
export const cels=paintings.figure as unknown as Record<Pose,Cel>
// The place along the desk each was drawn at: where its seat is in the room's picture.
export const far=(p:Pose)=>cels[p].Y??seatY
export const home=(p:Pose)=>{const u=(cels[p].seat[0]-483)/1211,s=far(p)+1.637;return (u*.8127+.5827)*s/(.8127-u*.5827)}
export const moves=[[0,8],[20.2,27.9],[38.4,41]] as const
// From when to when it can be seen.
export const seenAs:Partial<Record<Pose|`${Pose}-night`,(readonly [number,number])[]>>={'k-keys-night':[[moves[2][1],cues.page.over]]}
export type Seat={X:number,Y:number,squash:number,lean:number,tail:number,nod:number,pose:Pose}
export function seat(t:number,low=false):Seat{
  // He breathes, and his tail is never quite still. Before he moves the pictures themselves have it (nets.ts).
  const [X,Y]=rolled(t),still=low?0:ease(moves[2][1],moves[2][1]+.8,t)
  return {X,Y,squash:.0045*Math.sin(t*1.75)*still,lean:0,tail:(.022*Math.sin(t*1.1)+.008*Math.sin(t*2.7))*still,nod:.006*Math.sin(t*1.3)*still,pose:'k-keys'}
}
// While the camera goes past him to the page, he leans out of its way.
export const aside=(t:number)=>t<cues.leaf.takes?ease(cues.room.leave+.4,cues.room.leave+.9,t):0
// How far the stool goes with him, down to the page and up from it: just so far that his
// arms stay out of the picture until the view tips.
export const makesRoom=(shape:number,up:boolean)=>upright(shape)?up?60:120:up?120+40*wider(shape):120-20*Math.min(1,Math.max(0,(shape-1.33)/.45))+40*wider(shape)
const wider=(shape:number)=>Math.min(1,Math.max(0,(shape-1.78)/.38))
// Where a point of him is, as he leans back for the camera with his stool, in the room's units.
export function leant(w:number,h:number,t:number,low:boolean){
  const {X,Y}=seat(t,low),on=stand(X,Y),much=low?0:aside(t),a=.2094*much,m=Math.sin(a),k=Math.cos(a),away=makesRoom(w/h,t>cues.rise[0])*much
  return {deep:on.deep,moved:([x,y]:readonly [number,number]):readonly [number,number]=>{const p=x-on.x,q=y-on.y;return [on.x+away+k*p-m*q,on.y+k*q+m*p]}}
}
// The stool's seat in the room's picture, how many of its units are a metre there, and how far the painted legs are turned.
export function stool(t:number,w:number,h:number,low=false):[x:number,y:number,metre:number,turned:number]{
  const {X,Y}=seat(t,low),on=stand(X,Y);return [on.x+(low?0:aside(t)*makesRoom(w/h,t>cues.rise[0])),on.y,1211/on.deep,0]
}
// Where the head turns, in the whole square of the painting: from the joint to its
// end, how wide it is, and from where on it goes along fully.
const [jointX,jointY,endX,endY,wide,full]=[.47,.39,.40,.13,.24,.7]
// The tail: where it grows, and a fence round it of eight posts. What is inside turns, the
// further out the more, behind everything else. So nothing of him is pulled along.
const grows=[.585,.64] as const,fence1=[.60,.24,.588,.42,.602,.54,.57,.64,.60,.688,.68,.70,.95,.60,.95,.24] as const
export function jointed(s:Seat,{square:[x,y,w,h],seat:[X,Y]}:Cel){
  const fence=fence1.map((v,i)=>i%2?y+v*h-Y:x+v*w-X)
  return {joint:[x+jointX*w-X,y+jointY*h-Y,x+endX*w-X,y+endY*h-Y],part:[wide*w,s.nod,full],fence,tail:[x+grows[0]*w-X,y+grows[1]*h-Y,.33*w,s.tail*.75]}
}
