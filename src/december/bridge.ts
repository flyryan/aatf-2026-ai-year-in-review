import {mix,portrait} from './stage.ts'

// The bridge over the strait as it stands there, in meters, and the one camera that sees it
// (strait.ts draws it). `x` is measured from the middle of the boards, `y` from their top, `z`
// straight ahead from where we stand at first. We look from a little above along the middle of
// the bridge, so we are between its two rows of posts: each further gate stands in the opening
// of the nearer one, and no post, cable or lantern can come before the boards, before the person
// on them or before another lantern. Ahead and the painting's own vanishing point are one.
export const planks=42
// The edge of our quay, where the boards start to lie, and the far shore.
export const edge=9.5,start=9.25,end=6.5
const deep=(end-1)*edge/planks
export const plank=(i:number)=>{const near=edge+i*deep;return {near:i?near:start,far:near+deep*.93}}
export const gates=[1.12,1.8,2.9,4.7].map(v=>v*edge)
// Over the whole scene we go this much towards the town.
export const forward=.5
// Half of a lantern's width, and how far its middle hangs below the beam.
export const lamp={half:.19,drop:.42,up:.27,down:.25} as const

// Half of how deep the beams are: the thin one in meters, the upper one in parts of a post.
export const thick={low:.06,high:.625} as const

export type Spot=readonly [number,number]
// Where the painting lies on the picture, and the camera that fits it.
export function place(w:number,h:number){
  const up=portrait(w,h),cx=w*(up?.5:Math.max(.6,.7-.16*Math.max(0,w/h-16/9)))
  // It covers the picture, but on a very wide one only up to a size: larger, its horizon would climb so
  // high that we looked down on the beams, and they would lie over the lanterns. There the water and
  // the hills go on at its sides (strait.ts).
  const W=Math.min(Math.max(2*Math.max(cx,w-cx)*1.06,1.15*h*16/9),3.06*h),H=W*9/16,y=Math.min(0,h*.9-.828*H)
  const shore=y+.503*H,quay=h*.905,eye=quay+(shore-quay)/(1-1/end),m=Math.min(w,1.6*h)
  const size=up?{half:1.14,out:1.36,post:.24,hang:.94}:{half:1.45,out:1.68,post:.26,hang:.95}
  // How large a meter is at the quay's edge, and how high above the boards we stand.
  const gate=gates[0]-forward,wide=(size.out+size.post/2)*edge/gate
  const meter=Math.min((quay-eye)/(up?3.9:4),w*(up?.27:.285)/wide),above=(quay-eye)/meter
  const high=above+Math.min(up?2:1.9,(eye-h*.05)*gate/edge/meter)-size.post
  return {up,w,h,m,cx,x:cx-W/2,y,W,H,shore,quay,eye,meter,f:meter*edge,above,...size,high,low:high-.62}
}
export type Place=ReturnType<typeof place>
// A place of the model on the picture, after we have gone `on` meters.
export const see=({cx,eye,f,above}:Place,on=0)=>(x:number,y:number,z:number):[number,number]=>{const k=f/(z-on);return [cx+x*k,eye+(above-y)*k]}
export type See=ReturnType<typeof see>
// What stood at (x, y) on the painting, `z` meters away, moves out from the vanishing point.
export const nearer=({cx,eye}:Place,on:number)=>([x,y]:Spot,z:number):[number,number]=>{const k=z/(z-on);return [cx+(x-cx)*k,eye+(y-eye)*k]}
// How far away the ground lies that the painting shows at the height `y`.
export const reach=({f,above,eye,shore}:Place,y:number)=>f*above/(Math.max(y,shore)-eye)

// Everything that could stand before a lantern, as boxes on the picture: for the tests.
export function boxes(p:Place,on=0){
  // `deep` is half of how far it reaches to the front and to the back.
  const at=see(p,on),box=(kind:string,i:number,z:number,x0:number,x1:number,y0:number,y1:number,deep=0)=>{
    const all=[z-deep,z+deep].flatMap(z=>[at(x0,y0,z),at(x1,y1,z)]),x=all.map(v=>v[0]),y=all.map(v=>v[1])
    return {kind,i,z,l:Math.min(...x),r:Math.max(...x),t:Math.min(...y),b:Math.max(...y)}
  }
  return gates.flatMap((z,i)=>[
    ...[-1,1].map(s=>box('post',i,z,s*p.out-p.post/2,s*p.out+p.post/2,0,p.high,p.post/2)),
    box('beam',i,z,-p.out,p.out,p.high,p.high+p.post,thick.high*p.post),box('beam',i,z,-p.out,p.out,p.low,p.low+.13,thick.low),
    ...[-1,1].map(s=>box('lantern',i,z,s*p.hang-lamp.half,s*p.hang+lamp.half,p.low-lamp.drop-lamp.down,p.low-lamp.drop+lamp.up))
  ])
}
// The cable between two gates hangs this low at `v` of its way.
export const hangs=(i:number)=>{
  const z=[start,...gates,end*edge],sag=[0,.55,.8,.95,.5][i]
  return {z0:z[i],z1:z[i+1],at:(p:Place,v:number)=>mix(i?p.high:.1,i<4?p.high:.1,v)-sag*4*v*(1-v)}
}
