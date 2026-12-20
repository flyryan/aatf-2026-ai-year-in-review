import {type Point,ease,mix,pulse} from '../overture/paint.ts'

// Use the Send button as the registration mark for both the glass and
// the reaching paw. A tap moves the phone and fingertip together.
// The grip is drawn in a 420 × 560 cel. The exposed middle finger is
// about 49 units thick here. Match it to the 21-unit tapping finger.
export const glass={x:253,y:366,k:.43}
export const bones={upper:99,fore:92}
export function reachAt(t:number){
  const sent=ease(2.44,2.67,t),down=ease(2.81,4.18,t)
  const touch=pulse(t,2.45,.095),lift=1-ease(.04,1.22,t)
  const reach=ease(1.54,2.423,t)-ease(2.55,3.192,t)
  // Anchor the case in the supporting paw. Only the reaching arm changes
  // when Send moves to the lower-right corner of the composer.
  const center:Point=[636+5*reach-1.55*touch+49*down,358+8*lift+2*touch+35*down]
  const angle=-.072+.101*lift-.044*reach+.022*sent+.105*down
  const cos=glass.k*Math.cos(angle),sin=glass.k*Math.sin(angle)
  const grip=(x:number,y:number):Point=>[
    center[0]+cos*(x-210)-sin*(y-369),
    center[1]+sin*(x-210)+cos*(y-369)
  ]
  const button=grip(glass.x,glass.y)
  const glance=ease(2.57,2.93,t),tap=pulse(t,2.45,.18)
  const x=843-8.5*glance-10*reach-3*tap
  const y=342+3*reach+4*tap-9*glance+2*Math.sin(t*2.2)
  const shoulder:Point=[881+.81*(x-843),351+.59*(y-342)]

  // The knuckles lift clear of the desk before the index opens. Only
  // the pad settles on the glass. Bend the elbow on the low side of the
  // two circles so that both bones keep their length through the arc.
  const swing=Math.sin(reach*Math.PI)
  const tip:Point=[mix(762,button[0],reach),mix(464,button[1],reach)-23*swing]
  const curl=ease(.02,.98,reach)
  const wrist:Point=[tip[0]+57+28*curl,tip[1]-11+55*curl]
  const dx=wrist[0]-shoulder[0],dy=wrist[1]-shoulder[1]
  const d=Math.hypot(dx,dy)
  const along=(d*d+bones.upper**2-bones.fore**2)/(2*d)
  const across=Math.sqrt(Math.max(0,bones.upper**2-along**2))
  const elbow:Point=[shoulder[0]+(dx*along+dy*across)/d,shoulder[1]+(dy*along-dx*across)/d]
  return {button,angle,grip,tip,wrist,elbow,shoulder,reach,curl,x,y,sent,touch,down}
}
export type Reach=ReturnType<typeof reachAt>
