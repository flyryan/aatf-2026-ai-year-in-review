import {type Point,ease} from '../overture/paint.ts'
import {type Frame,dolly} from '../march/camera.ts'
import {scope,portrait} from './stage.ts'
import {type Vec,travel} from './camera.ts'

// Project the crossing and the whale from the same climbing camera.
// The sorting hall is centred at (432,255) in the 840-wide illustration.
// Distances are measured from the hall, positive away from the lens.
export const centre:Point=[432,255]
const focal=920
export function approach(t:number){
  const rise=travel(t,[[10.88,0],[11.54,.027],[12.18,.154],[12.76,.367],[13.25,.625],[13.91,.9],[14.96,1],[17.58,1.014],[19.44,1.01],[21.4,1]])
  const distance=travel(t,[[9.47,1390],[11.59,1330],[12.66,1218],[13.58,1062],[14.98,920],[17.07,858],[18.5,781],[19.42,619],[20.93,319]])
  const height=620*(1-rise),pitch=206*rise
  const lateral=travel(t,[[10.9,71],[12.4,52],[14.98,0],[17.44,-17],[19.33,-6],[20.8,0]])
  const scale=(z:number)=>focal/(distance+z)
  const project=([x,y,z]:Vec):Point=>[
    671+(x+lateral)*scale(z),
    49+pitch+(y-height)*scale(z)
  ]
  const origin=project([0,0,0])
  return {rise,height,pitch,distance,lateral,project,scale,origin}
}
export type Approach=ReturnType<typeof approach>

export function air(w:number,h:number,t:number){
  const small=portrait(w,h)
  const f=scope(w,h,666,282,962,small?613:603,.685,.519,.616)
  const target=scope(w,h,670,279,950,563,.695,.51,.627)
  return dolly(f,target,671,229,ease(12,14.6,t))
}

// Invert the sky's own camera transform for the overscan plate. All
// four corners must be painted, including after a seek from another set.
export function skyPlate(frame:Frame,t:number,view:Approach){
  const small=frame.w/frame.h<1.12
  const dx=-20*Math.sin(t*.361)-46*view.rise
  const dy=travel(t,[[7.76,-110],[10.7,-48],[13.83,-24],[20.89,3]])+view.pitch
  const base=small?Math.max(1.23,frame.width*frame.h/frame.w/618):1.12
  const x=500+dx,y=269+dy
  const scale=Math.max(base+.033*Math.sin(t*.653)+view.rise*.318,(frame.left+frame.width+8-x)/449)
  const left=500+(frame.left-x)/scale,top=310+(frame.top-y)/scale
  return {x,y,scale,plate:{...frame,left,top,width:frame.width/scale}}
}

// Positions where the painted hub meets each truss. The two rails
// have distinct endpoints in depth. A negative Z comes overhead.
export type Span={a:Point,b:Point,end:Vec,bays:number,stop?:number}
export const spans:Span[]=[
  {a:[139,66],b:[221,66],end:[-1996,-1577,-282],bays:73},
  {a:[639,66],b:[568,66],end:[2305,-1780,-281],bays:79},
  {a:[96,224],b:[96,201],end:[-1923,9,-155],bays:88},
  {a:[709,201],b:[709,171],end:[2570,-358,-164],bays:85},
  {a:[96,330],b:[96,315],end:[-1877,862,396],bays:108},
  {a:[709,282],b:[709,264],end:[2669,498,424],bays:109},
  {a:[359,338],b:[334,338],end:[250,438,205],bays:11,stop:-1},
  {a:[560,338],b:[589,338],end:[663,408,243],bays:10,stop:1},
]
// A flat datum at each bearing gives the exact painted cross section.
// Then build the decking, handrail, lamps and terminal in world space
// so they converge together as the eye passes beneath.
export function rail(span:Span){
  const {a,b,end:[x,y,z]}=span
  const rx=(a[0]+b[0])/2-centre[0],ry=(a[1]+b[1])/2-centre[1]
  const dx=(x-centre[0])*(1+z/focal)-rx
  const dy=(y-centre[1])*(1+z/focal)-ry
  return (u:number,v=.5,height=0):Vec=>[
    rx+dx*u+(b[0]-a[0])*(v-.5),
    ry+dy*u+(b[1]-a[1])*(v-.5)-height,
    z*u
  ]
}
