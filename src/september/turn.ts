import {type C,paint,spot,oval,tint,mix,ease,sheet} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {type Ascent,project,post} from './ascent.ts'
import {face} from './face.ts'
import {tail,witness} from './witness.ts'

type Joint={x:number,y:number}
const ink='#171117'
const black='#211e25'

// Two hands on fixed stanchion arcs. All other landmarks are measured
// outwards from the wrist on the near side of the final profile.
// Work in 232 drawing units per railing height, as in the profile rig.
export function rig(p:Ascent){
  const {paw,q,a,orbit}=p
  const origin=project(p,paw.x,paw.y,paw.z)
  const k=paw.y/232
  const size=origin.k*k
  const radius=Math.hypot(paw.x,paw.z)
  const nx=paw.x/radius,nz=paw.z/radius
  const finish=ease(.585,.758,orbit)
  function local(point:ReturnType<typeof project>){
    return {x:(point.x-origin.x)/size,y:(point.y-origin.y)/size}
  }
  function joint(x:number,y:number,z:number,sx:number,sy:number){
    const j=local(project(p,paw.x+k*(nx*z-nz*x),paw.y-y*k,paw.z+k*(nz*z+nx*x)))
    return {x:mix(j.x,sx,finish),y:mix(j.y,sy,finish)}
  }
  const b=post(a-.163,q.railHeight/q.S)
  return {origin,size,orbit,finish,
    front:{x:0,y:0},other:local(project(p,b.x,b.y,b.z)),
    near:joint(-3,-81,155,148,-65),elbow:joint(13,-12,81,83,5),
    far:joint(-187,-81,155,249,-54),farElbow:joint(-200,-21,76,264,7),
    head:joint(-103,-224,119,161,-219),neck:joint(-100,-106,154,189,-106),
    hips:joint(-104,56,185,207,60),
    foot:joint(-40,255,126,130,268),heel:joint(-184,247,184,259,252),
    root:joint(-119,117,240,266,127)}
}

type Rig=ReturnType<typeof rig>

function plume(c:C,r:Rig,t:number,art:HTMLImageElement){
  const {root,orbit}=r
  const side=ease(.074,.66,orbit)
  const size=mix(.807,1,side)
  c.save()
  c.translate(root.x+53*(1-side),root.y)
  c.rotate(-.167*(1-side)+.042*Math.sin(t*1.87))
  c.scale(size,size)
  c.translate(-464,-596)
  c.clip(tail)
  c.drawImage(source(art),0,0,820,820)
  c.restore()
}

// A foreshortened toe points slightly out towards us from the pool.
// In profile both toes point left, along the line of the muzzle.
function leg(c:C,foot:Joint,hip:Joint,side:number,near:boolean){
  const x=foot.x,y=foot.y
  const root=hip.x+(near?1:-1)*40*(1-side)-x
  const u=hip.y-y
  const facing=near?1:-1
  const toe=mix(11*facing,near?-54:-38,side)
  const lo=toe-mix(40,near?5:1,side),hi=near?48:37
  const shin=mix(near?-17:-34,near?-4:-7,side)
  const thigh=root-(near?44:27)*side
  const fur=tint(c,-37,-103,36,-88,'#645344','#443731','#2c272a','#23232a','#1d1b22')
  c.save()
  c.translate(x,y)
  const path=paint(c,`M${thigh+52} ${u+17}
    Q${thigh+98} ${u+100} ${hi-3} -72Q${hi-8} -43 ${hi} -9
    Q${hi+3} 9 ${hi-13} 10Q6 10 ${lo+6} 1Q${lo-8} -3 ${lo} -17
    Q${lo+11} -40 ${shin} -26
    C${shin-13} -50 ${thigh-94} -87 ${thigh-43} ${u+12}Z`,
    fur,3.7,ink)
  c.save();c.clip(path)
  paint(c,`M${lo-1} -8Q${lo+13} -34 ${shin+6} -17Q${lo+15} -22 ${lo-1} -8`,'#b08b61')
  paint(c,`M${lo+4} 1Q${lo+12} -20 ${lo+35} -12M${lo+17} -26Q${lo+30} -28 ${lo+38} -22`,null,2.5,black)
  paint(c,'M-135 -5Q-24 1 57 -3V20H-138Z','#100e1866')
  c.restore();c.restore()
}

function body(c:C,r:Rig){
  const {hips,neck}=r
  const view=ease(.084,.799,r.orbit)
  const x=neck.x-hips.x,y=neck.y-hips.y
  c.save()
  c.translate(hips.x,hips.y)
  const torso=paint(c,`M${x-65} ${y-1}
      Q${x-98} ${y+32} -95 -13Q-109 44 -74 94
      Q-58 121 -42 116Q24 145 68 106Q99 94 108 66L101 70
      Q116 35 92 -14L103 -9Q${x+96} ${y+59} ${x+69} ${y-16}Z`,
    tint(c,-119,-41,92,-32,'#c0a078','#635343','#373232','#29262b','#222128','#191821'),4,ink)
  c.save()
  c.clip(torso)
  paint(c,`M${x+39} ${y-9}Q134 -126 124 102L94 72Q110 -112 ${x+39} ${y-9}Z`,'#94939c')
  c.save()
  c.translate(-113*view,-9*view);c.scale(1-.59*view,1)
  paint(c,`M${x-39} ${y-3}Q${x-65} ${y+40} -59 -86L-66 -93
    C-96 -13 -69 72 -31 81L-38 65Q-13 84 17 80L14 74
    Q59 76 72 3Q81 -28 66 -85L63 -75Q${x+56} ${y+10} ${x+31} ${y-3}`,
    tint(c,-39,-112,67,63,'#d3af88','#f8e5c7','#fff3d4','#b19980'))
  c.restore()
  c.globalAlpha*=.74*ease(.44,.663,r.orbit)
  paint(c,`M46 -122L45 -84L30 -53L30 -22L26 -5L30 28L53 47L59 78
    M3 -113V-56L-12 -34V-13L-28 13M-5 -39L-8 9L-3 42L14 52L21 65L24 83
    M-43 -6L-36 26L-8 33L5 44L10 63M34 -18L46 17L59 29`,null,2.1,'#a9a7a4')
  for(const [u,v] of [[-43,-6],[10,63],[24,83],[30,-53],[-12,-34],[59,78]])
    oval(c,u,v,3.4,3.4,black,0,1.7,'#b5aea1')
  c.restore()
  c.restore()
}

function scarf(c:C,r:Rig,t:number){
  const {neck,orbit}=r
  const side=ease(.036,.72,orbit)
  c.save()
  c.translate(neck.x,neck.y-2.3*side)
  c.rotate(-.042*side)
  const cloth=tint(c,-62,-28,-42,45,'#911919','#bc2718','#e85338','#801414','#7b1010')
  c.save()
  c.translate(67-13*side,-21+10*side)
  c.rotate(.056*Math.sin(4.94*t)+.044)
  paint(c,'M-4 -2C29 -30 39 -2 86 -14Q59 31 14 12Q42 17 62 51C24 53 -3 29 -8 8Z',cloth,3.8,ink)
  paint(c,'M7 1Q29 -8 56 0Q21 -1 7 7M5 9Q32 19 37 31Q14 12 5 9','#6f1018')
  oval(c,-6,3,17,21,cloth,-.27,3.7,ink)
  c.restore()
  paint(c,`M-84 -24Q-21 -35 57 -18Q72 -11 60 6
    Q${26-91*side} ${28-35*side} ${4-93*side} ${80-39*side}
    Q${-23-65*side} ${54-27*side} -84 8Q-91 -1 -84 -24Z`,cloth,3.2,ink)
  paint(c,`M-83 0Q${-3-60*side} ${53-54*side} 55 -5Q12 -24 -83 -8Z`,'#6b1316')
  paint(c,'M-82 -4Q-72 -18 23 -12Q-47 -10 -82 2','#de4b31')
  c.restore()
}

// Project the two bones separately. As the elbow comes around the silhouette,
// the linework on the sleeve and the paw both foreshorten with the forearm.
function sleeve(c:C,s:Joint,e:Joint,hand:Joint,far:boolean){
  const a=s.x,b=s.y,x=e.x,y=e.y
  const k=far?.92:1
  const line=new Path2D()
  line.moveTo(a,b)
  line.bezierCurveTo(mix(a,x,.54),mix(b,y,.4),mix(a,x,.72),y,x,y)
  line.quadraticCurveTo(mix(x,hand.x,.43),y+2,hand.x,hand.y-2)
  const cloth=tint(c,x-14,b-17,x+19,y+25,'#634c39','#4b3c31','#3c322e','#332d2b','#242229')
  c.save()
  for(const border of [7.2,0]){
    const tone=border?ink:cloth
    paint(c,line,null,41*k+border,tone)
    const upper=new Path2D()
    upper.moveTo(a,b)
    upper.bezierCurveTo(mix(a,x,.54),mix(b,y,.4),mix(a,x,.72),y,x,y)
    paint(c,upper,null,55*k+border,tone)
    oval(c,a,b,35*k,35*k,tone,0,border,tone)
  }
  const dx=x-a,dy=y-b,d=Math.hypot(dx,dy)||1
  c.translate(a,b)
  c.rotate(Math.atan2(-dx,dy))
  c.globalAlpha*=.81
  paint(c,`M-12 -9V${d*.24}L-17 ${d*.32}V${d*.71}
    M2 6V${d*.49}L-5 ${d*.6}V${d*.87}
    M15 -8V${d*.23}L10 ${d*.31}V${d*.61}`,null,1.92,'#b5afa4')
  for(const [u,v] of [[-12,-9],[2,6],[15,-8]])oval(c,u,v,3.6,3.6,'#372f30',0,2.1,'#b5afa4')
  c.restore()
}

function grip(c:C,p:Joint,far:boolean,side:number){
  c.save()
  c.translate(p.x,p.y)
  c.rotate((far?1:-1)*.11*side)
  c.scale(1,1-.29*side)
  if(far)c.scale(-.91,.93)
  const finger=tint(c,0,-20,0,21,'#836a4e','#4e4038','#3b322f','#24212a')
  const w=side*5
  const edge=`M${24+w} 16Q16 23 5 21Q0 21 -3 19Q-15 21 -19 14Q-31 16 -27 1
    Q-19 -18 -6 -17Q3 -28 23 -16Q${29+w} -10 ${32+w} -9`
  paint(c,edge+'Z',finger)
  paint(c,edge,null,3.4,ink)
  paint(c,`M-19 14Q-21 1 -10 -4Q-1 -7 3 -4M-3 19Q-8 6 2 3L11 2`,null,2.6,ink)
  paint(c,'M-22 -1Q-13 -14 -5 -9Q-15 -8 -22 -1M-5 -13Q7 -22 16 -13Q1 -18 -5 -13','#dcaf72')
  c.restore()
}

function grips(c:C,r:Rig){
  const side=ease(.06,.62,r.orbit)
  grip(c,r.other,true,side)
  grip(c,r.front,false,side)
}

function draw(c:C,t:number,r:Rig,art:HTMLImageElement){
  const {hips,foot,heel,head,orbit,other}=r
  const side=ease(.055,.698,orbit)
  const lift=ease(30.91,32.51,t)
  const turn=Math.min(1,orbit/.652)
  const breath=2.1*Math.sin(2.81*t)+.44*Math.sin(5.48*t)
  spot(c,hips.x,foot.y-5,200,29,'#05101ddd','#06131cca','#10222600')
  for(const p of [heel,foot])spot(c,p.x,p.y,77,13,'#080f15e3','#03081433','#03081400')
  plume(c,r,t,art)
  leg(c,heel,hips,side,false)
  leg(c,foot,hips,side,true)
  sleeve(c,r.far,r.farElbow,other,true)
  grip(c,other,true,side)
  body(c,r)
  const reveal=ease(.42,.727,orbit)
  if(reveal>0){
    c.save()
    c.beginPath()
    const x=r.root.x+66-99*reveal,y=r.root.y
    c.moveTo(x,y)
    c.quadraticCurveTo(x+5,y-63,x+60,y-119)
    c.lineTo(x+214,y-119)
    c.lineTo(x+214,y+111)
    c.quadraticCurveTo(x+19,y+106,x,y)
    c.closePath()
    c.clip()
    plume(c,r,t,art)
    c.restore()
  }
  scarf(c,r,t)
  sleeve(c,r.near,r.elbow,r.front,false)
  grip(c,r.front,false,side)
  c.save()
  c.translate(head.x-4*side,head.y+breath+3.5*side)
  const k=mix(1.031,.823,side)
  c.scale(k,k)
  face(c,t,turn,lift)
  c.restore()
}


// The painted profile shares the wrist, feet and the tail pivot with the turn.
// Interpolate the ink on transparent surfaces so the wall never shows through
// an opaque patch of fur at the handoff to the longer reaction shot.
let view:C|undefined,profile:C|undefined
function finish(c:C,t:number,r:Rig,art:HTMLImageElement,weight:number){
  view??=sheet(820,820);profile??=sheet(820,820)
  for(const layer of [view,profile]){
    layer.save()
    layer.clearRect(0,0,820,820)
    if(layer===view){
      layer.translate(198,469);draw(layer,t,r,art)
    }else witness(layer,t,art,0)
    layer.restore()
  }
  view.save()
  view.globalCompositeOperation='destination-out'
  view.globalAlpha=weight
  view.fillStyle='#000'
  view.fillRect(0,0,820,820)
  view.globalCompositeOperation='lighter'
  view.drawImage(profile.canvas,0,0)
  view.restore()
  c.drawImage(view.canvas,-198,-469)
}

export function actor(c:C,t:number,r:Rig,art:HTMLImageElement,hands:boolean){
  if(r.origin.d<.03)return
  c.save()
  c.translate(r.origin.x,r.origin.y);c.scale(r.size,r.size)
  if(hands)grips(c,r)
  else if(r.orbit<=.724)draw(c,t,r,art)
  else if(r.orbit<.953)finish(c,t,r,art,ease(.724,.953,r.orbit))
  else{
    c.translate(-198,-469)
    witness(c,t,art,0)
  }
  c.restore()
}
