// The intruder opens the archive. The investigators work at a separate
// desk in the foreground. Only the archive contains a lock.
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,sheet,spot,tint,windowed} from '../overture/paint.ts'
import {amber,cutout,flare,filament} from './frame.ts'
import {entry} from './signals.ts'
import type {JulyArt} from './art.ts'
import {camera,floor,lay,mirrored,project,scaleAt,tangent,upright,type Seen} from './strongwall.ts'
import {emptied} from '../overture/kept.ts'

const dark='#10101a',red='#ff513a'
// The door is a steel disc as wide as the painted opening. It hangs on an upright
// pin at the far side of the ring, a little in front of the wall, and swings out
// into the hall. `reach` runs along the door from the pin, `deep` away from us
// through the steel. The hand wheel stands off the front on its spindle.
export const hinge={along:-1.12,out:.05}
export const middle=-hinge.along,thick=.29,standoff=.15
export const wheel:Point=project(upright,0,0,hinge.out+standoff)
// Distances on the front of the door, measured from the spindle, with 104 to
// the rim. The brass tongues must disappear from BOTH ends of the fixed keepers
// and clear the seam before the hinge is allowed to turn.
const radius=104
export const locks={count:6,guide:69,edge:radius,keeper:111,half:4,locked:121,free:85}
export function doorPose(t:number){
  const turn=ease(entry.contact,entry.unbolt,t)
  const released=ease(entry.contact+.059,entry.unbolt,t)
  const end=mix(locks.locked,locks.free,released)
  // Bring the slab up to speed, coast through the edge-on view, and
  // brake at the rear stop. Its mass keeps the middle of the turn legible.
  const u=Math.min(1,Math.max(0,(t-entry.swing)/(entry.open-entry.swing)))
  const opening=u<.2?u*u/.32:u>.8?1-(1-u)**2/.32:(u-.1)/.8
  const angle=2.398*opening
  const cs=Math.cos(angle),sn=Math.sin(angle)
  // Where the eye is, measured on the door: beyond the front or behind the back.
  const x=camera.along-hinge.along,y=camera.out-hinge.out
  return {turn,released,end,opening,angle,cs,sn,near:x*cs+y*sn,ahead:y*cs-x*sn}
}
export type Pose=ReturnType<typeof doorPose>
export function on(s:Seen,o:Pose,reach:number,up:number,deep=0):Point{
  return project(s,hinge.along+reach*o.cs+deep*o.sn,up,hinge.out+reach*o.sn-deep*o.cs)
}

// Each face is its own complete, square-on painting. No hinges, secondary
// wheels or sidewalls from the corridor painting rotate with the front.
type Layer=(c:C)=>void
type Layers={front:Layer,interior:Layer,face:C,back:C,drawn:string}
const grain=3.4,span=126
let layers:Layers|undefined
const square=(half:number)=>{
  const c=sheet(Math.round(2*half*grain),Math.round(2*half*grain))
  c.setTransform(grain,0,0,grain,half*grain,half*grain)
  return c
}
export function prepareVault(a:JulyArt){
  if(layers)return layers
  const port=new Path2D('M637 239V166H652C682 130 730 111 789 112C850 111 901 164 901 230C901 309 850 358 782 358C740 358 715 346 684 327L652 327L649 302Q637 284 637 239Z')
  const disc=new Path2D()
  disc.arc(0,0,radius,0,TAU)
  const back=square(span)
  oval(back,0,0,radius,radius,'#1d2c3c',0,2.18,dark)
  cutout(a['door-back'],disc,[-117,-117,234,234])(back)
  layers={
    front:cutout(a['door-front'],disc,[-122.2,-122.2,244.4,244.4]),
    interior:cutout(a.strongroom,port,[596,65.7,324.73,324.73]),
    face:square(span),back,drawn:''
  }
  return layers
}
export function releaseVault(){layers=undefined}
emptied(releaseVault,'july')

function files(c:C,t:number,a:Layers,o:Pose){
  a.interior(c)
  c.save()
  c.clip(ring(upright,1.01))
  const light=ease(.076,.52,o.opening)
  c.fillStyle='#080e1c';c.globalAlpha*=.96-.89*light
  c.fillRect(648,113,269,256)
  c.restore()
  // The files are visible behind the door as the slit opens, before
  // the sweep of red reaches the sheet with the marked answers.
  const read=windowed(t,entry.swing+.32,entry.swing+.68,entry.open+.41,entry.open+1.36)
  if(read){
    c.save()
    c.clip(new Path2D('M702 246C700 178 746 143 797 141C849 133 881 180 879 238C876 310 842 336 797 335C740 330 702 300 702 246Z'))
    c.globalAlpha*=read
    const x=mix(886,757,ease(entry.swing+.34,entry.open+.23,t))
    c.globalCompositeOperation='screen'
    spot(c,793,232,119,126,'#ff583237','#ed2e1d48','#c5171100')
    spot(c,x,232,28,139,'#ff76499d','#fe2f1934','#f1160000')
    filament(c,u=>[x+4*u,159+144*u],0,1,red,1.12,1)
    flare(c,788,216,22,'#ffcf9e',pulse(t,entry.open-.028,.169))
    c.restore()
  }
}

// The mounting plate lies on the door, with the shadow of the wheel on it.
function boss(c:C,o:Pose){
  c.save();c.scale(.8,.8)
  // A fixed spindle and mounting plate under six rotating brass spokes.
  const steel=tint(c,0,-53,-8,51,'#2a3842','#61737b','#7f969d','#3c4a53','#213540')
  oval(c,4,1,51.4,50.74,steel,0,1.3,dark)
  oval(c,4,1,47.7,47.75,'#0000',0,.77,'#aec8caab')
  oval(c,8,2,32.5,32.5,'#15151aa6')
  for(let i=0;i<6;i++){
    const ang=i*TAU/6+.5
    oval(c,4+44*Math.cos(ang),1+44*Math.sin(ang),1.45,1.54,'#d7aa70',0,.72,dark)
  }
  c.translate(9,6);c.globalAlpha*=.5
  spokes(c,o,dark,dark)
  c.restore()
}
function spokes(c:C,o:Pose,wood:string|CanvasGradient,rim:string|CanvasGradient){
  c.save();c.rotate(o.turn*2.217)
  for(let i=0;i<6;i++){
    c.rotate(TAU/6)
    paint(c,'M-2.6 -5L-3.12 -42Q-3.12 -46 0 -46Q3.12 -46 3.12 -42L2.6 -5Z',wood,1.17,dark)
  }
  oval(c,0,0,28.7,28.7,'#0000',0,8.06,dark)
  if(rim!==dark){
    oval(c,0,0,28.7,28.7,'#0000',0,5.32,rim)
    oval(c,-.7,-.86,29.1,29.1,'#0000',0,.94,'#ffefbaac')
  }
  c.restore()
}
// Six brass spokes in a rim, on the end of the spindle.
function handle(c:C,t:number,o:Pose){
  c.save();c.scale(.8,.8)
  const brass=tint(c,-38,-42,23,45,'#623c25','#ffd57d','#bb8b4c','#6d4227','#cea35d')
  spokes(c,o,tint(c,-46,0,46,0,'#8a5c33','#ffe2a0','#b48448','#5c3a22'),brass)
  oval(c,2,0,11.2,11.2,'#513220',0,1.26,dark)
  oval(c,-1,0,10.8,10.8,brass,0,1.31,dark)
  oval(c,-2,0,6.36,6.36,'#c99955',0,1,dark)
  oval(c,-4,-2,1.3,2.61,'#ffd486')
  const heat=windowed(t,entry.contact-.16,entry.contact+.064,entry.unbolt-.024,entry.swing+.17)
  if(heat){
    c.globalCompositeOperation='screen';c.globalAlpha*=heat
    spot(c,0,0,56,56,'#ffaf68dc','#ff321a94','#ff311100')
    flare(c,-29*Math.sin(o.turn*2.217),29*Math.cos(o.turn*2.217),17,amber)
  }
  c.restore()
}

// A staple has two feet and a folded steel strap. Its opening is a dark
// rectangle that becomes visible as the flat bar slides out underneath.
function staple(c:C,x:number,outer:boolean){
  c.save();c.translate(x,0)
  c.scale(outer?.7:.89,1)
  if(outer){
    paint(c,'M-10 -9.4L-7 -11H8V10.5H-7L-10 8.4Z','#09101d',.92,'#152536')
    paint(c,'M-10 -8.8V8.4L-7 10.6',null,.74,'#8b9591')
  }
  const metal=tint(c,1,-13,-1,14,'#142535','#7896a2','#455968','#2e4656','#182633','#0c1726')
  paint(c,'M-6 -14H7V14H-6Z','#0d131c',.88,dark)
  for(const sign of [1,-1]){
    c.save();c.scale(1,sign)
    paint(c,'M-7.5 9.2H7.5V15L6 16.4H-6L-7.5 15Z','#34414b',.95,dark)
    oval(c,.2,13.51,1.65,1.44,'#c09760',0,.75,dark)
    c.restore()
  }
  paint(c,'M-6.7 -9.7L-3.5 -12H6.9V11.6H-3.5L-6.7 9.7Z','#0a131d',.94,dark)
  paint(c,'M-7.4 -9.8L-5 -11.9H4.5L6.4 -9.6V9.3L4.6 11.7H-5L-7.4 9.6Z',metal,1.05,dark)
  paint(c,'M-6 9.2V-9.3L-4.6 -10.4H4.3M-5.4 -7H4.5',null,.89,'#bcd8dd9c')
  paint(c,'M3.6 -10L4.8 -9V8.6L3 10H-4',null,1,'#08121b94')
  c.restore()
}

function bolts(c:C,t:number,o:Pose){
  for(let i=0;i<locks.count;i++){
    c.save();c.rotate(TAU*i/locks.count)
    // Recess and a stationary inner guide. The tip is square in both
    // the lit top face and its narrow, shadowed lower bevel.
    paint(c,'M28 -9H88L92 -6V7L88 10H28Z','#1928359c',.81,'#111927')
    c.save();c.translate(o.end,0)
    paint(c,'M-103 -6H1.8V9.8H-87Z','#0b121ca6')
    const gold=tint(c,-42,-8,-43,8,'#ffe7a2','#c38c4d','#ddae66','#a6743c','#55331e')
    paint(c,'M-103 -7.45H0V7.45H-87Z',gold,1.22,dark)
    paint(c,'M-86 -6.49H-1.1V5.5M-85 3.9H-8',null,.84,'#ffda84cc')
    paint(c,'M-75 -3.1H-8V2.8H-75Z','#935934',.89,'#633f25')
    paint(c,'M-74 -1.5H-9',null,1.18,'#edc77b8a')
    paint(c,'M-4.8 -6.5V5.8',null,1.03,'#583318')
    c.restore()
    staple(c,locks.guide,false)
    const wake=windowed(t,entry.contact+.024,entry.contact+.17,entry.unbolt-.014,entry.swing+.022)
    if(wake){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha*=wake
      spot(c,o.end-4,0,15,11,'#ffc05eae','#fb682348','#ff512000')
      c.restore()
    }
    c.restore()
  }
}

function keepers(c:C,s:Seen){
  for(let i=0;i<locks.count;i++){
    const angle=TAU*i/locks.count,r=locks.keeper/radius
    c.save()
    tangent(c,s,{along:0,out:hinge.out,du:1,dn:0},r*Math.cos(angle),r*Math.sin(angle),radius)
    c.rotate(-angle);staple(c,0,true)
    c.restore()
  }
}

// A circle on the wall around the opening, and one on the door.
const turnTo=(from:number,to:number,point:(cs:number,sn:number,u:number)=>Point,path:Path2D)=>{
  const steps=Math.max(2,Math.ceil(Math.abs(to-from)/.07))
  for(let i=0;i<=steps;i++){
    const u=mix(from,to,i/steps)
    path.lineTo(...point(Math.cos(u),Math.sin(u),u))
  }
  return path
}
export function ring(s:Seen,r:number,out=0){
  const path=turnTo(0,TAU,(x,y)=>project(s,r*x,r*y,out),new Path2D())
  path.closePath()
  return path
}
function disc(s:Seen,o:Pose,deep:number){
  const path=turnTo(0,TAU,(x,y)=>on(s,o,middle+x,y,deep),new Path2D())
  path.closePath()
  return path
}

// The rolled edge of the slab, where it turns towards the eye. What is still
// inside the wall is hidden by the wall.
function edge(c:C,s:Seen,o:Pose){
  const x=o.near-middle,y=-s.rise,away=Math.hypot(x,y)
  if(away<=1.001)return
  const from=Math.atan2(y,x),half=Math.acos(1/away)
  const inside=(cs:number)=>o.cs<=.001?thick:Math.max(0,Math.min(thick,(hinge.out+(middle+cs)*o.sn)/o.cs))
  const side=turnTo(from-half,from+half,(x,y)=>on(s,o,middle+x,y),new Path2D())
  turnTo(from+half,from-half,(x,y)=>on(s,o,middle+x,y,inside(x)),side).closePath()
  const [,top]=on(s,o,middle+Math.sin(half),1,.1),[,foot]=on(s,o,middle+Math.sin(half),-1,.1)
  paint(c,side,tint(c,0,top,0,foot,'#35485b','#172431','#475563','#213444','#1d2430','#303c44','#0c1827'),1.64,dark)
  c.save();c.clip(side)
  for(const share of [.08,.17,.24,.84,.91]){
    paint(c,turnTo(from-half,from+half,(x,y)=>on(s,o,middle+x,y,share*thick),new Path2D()),null,1.1,
      share===.84||share===.17?dark:'#91b5c275')
  }
  c.restore()
}

// A forged strap runs over the face from each knuckle of the hinge. The bracket
// is bolted to the wall and carries the pin, on the way back as well.
const levels=[.47,-.47]
const strap=[[0,.085],[.13,.085],[.2,.14],[.52,.14],[.56,.1],[.56,-.02],[.52,-.06],[.2,-.06],[.13,-.085],[0,-.085]]
const outline=(points:Point[])=>{
  const path=new Path2D()
  for(const p of points)path.lineTo(...p)
  path.closePath()
  return path
}
function straps(c:C,s:Seen,o:Pose){
  for(const up of levels){
    const shape=(deep:number,grow=0)=>outline(strap.map(([x,y])=>on(s,o,x,up+y+Math.sign(y)*grow,deep)))
    paint(c,shape(0),'#0b1420b0',2.4,'#0b142090')
    const [,top]=on(s,o,.3,up+.14,-.03),[,low]=on(s,o,.3,up-.08,-.03)
    paint(c,shape(-.035),tint(c,0,top,0,low,'#7c939d','#465a69','#2b3a47','#172532'),1.34,dark)
    const shine=new Path2D()
    for(const x of [.03,.13,.2,.52])shine.lineTo(...on(s,o,x,up+(x<.14?.066:.12),-.035))
    paint(c,shine,null,.82,'#abc5c9b0')
    for(const x of [.27,.46]){
      const [u,v]=on(s,o,x,up+.04,-.05),k=scaleAt(hinge.along+x*o.cs,hinge.out+x*o.sn)
      oval(c,u,v,Math.max(.4,.024*k*Math.abs(o.ahead)/4),.025*k,'#9e7f55',0,.85,dark)
    }
  }
}
function brackets(c:C,s:Seen){
  for(const up of levels){
    const shape=outline([[-.17,.1],[.05,.12],[.05,-.12],[-.17,-.1]].map(([x,y])=>project(s,hinge.along+x,up+y,.012)))
    const [,top]=project(s,hinge.along,up+.12,0),[,low]=project(s,hinge.along,up-.12,0)
    paint(c,shape,tint(c,0,top,0,low,'#536978','#3f515d','#192d39'),1.33,dark)
    for(const y of [.055,-.055]){
      const [u,v]=project(s,hinge.along-.12,up+y,.02)
      oval(c,u,v,1.5,2,'#9e7f55',0,.8,dark)
    }
  }
}
function pins(c:C,s:Seen){
  const k=scaleAt(hinge.along,hinge.out),r=.062*k
  for(const up of levels){
    const [x,top]=project(s,hinge.along,up+.15,hinge.out),[,low]=project(s,hinge.along,up-.15,hinge.out)
    // Circles above the eye bulge upwards, those below it downwards.
    const bow=(v:number)=>r*(v+s.rise)*k/scaleAt(0,0)*.27
    const above=bow(up+.15),below=bow(up-.15)
    const steel=tint(c,x-r,0,x+r,0,'#142232','#98b4bf','#5d6d76','#253442','#111c28')
    const tube=new Path2D()
    tube.moveTo(x-r,top);tube.quadraticCurveTo(x,top-2*above,x+r,top)
    tube.lineTo(x+r,low);tube.quadraticCurveTo(x,low-2*below,x-r,low);tube.closePath()
    paint(c,tube,steel,1.18,dark)
    for(const v of [.085,0,-.085]){
      const [,y]=project(s,hinge.along,up+v,hinge.out),path=new Path2D()
      path.moveTo(x-r,y);path.quadraticCurveTo(x,y-2*bow(up+v),x+r,y)
      paint(c,path,null,v?1.1:1.7,dark)
    }
    paint(c,new Path2D(`M${x-r} ${top}Q${x} ${top-2*above} ${x+r} ${top}`),null,2.1,'#a07d49')
  }
}

const plane=(o:Pose,deep=0)=>({along:hinge.along+deep*o.sn,out:hinge.out-deep*o.cs,du:o.cs,dn:o.sn})
function handwheel(c:C,s:Seen,o:Pose,t:number){
  // The spindle is a round bar with a collar where it leaves the door.
  const bar=(r:number,deep:number)=>turnTo(0,TAU,(x,y)=>on(s,o,middle+r*x,r*y,deep),new Path2D())
  const foot=on(s,o,middle,0,0),head=on(s,o,middle,0,-standoff)
  const k=scaleAt(hinge.along+middle*o.cs,hinge.out+middle*o.sn)
  const brass=tint(c,0,foot[1]-.09*k,0,foot[1]+.09*k,'#7a5230','#e7bd76','#b48448','#6d4227','#4a2d1d')
  paint(c,bar(.125,0),'#6d4a2c',1.2,dark)
  for(const [r,fill] of [[.097,dark],[.082,brass]] as const){
    paint(c,bar(r,0),fill)
    c.beginPath();c.moveTo(...foot);c.lineTo(...head)
    c.lineCap='butt';c.lineWidth=2*r*k;c.strokeStyle=fill;c.stroke()
  }
  // Edge-on, the rim and the spokes still have their thickness.
  const [x,y]=on(s,o,middle,.35,-standoff),[u,v]=on(s,o,middle,-.35,-standoff)
  paint(c,new Path2D(`M${x} ${y}L${u} ${v}`),null,6,dark)
  paint(c,new Path2D(`M${x} ${y}L${u} ${v}`),null,3.6,'#b48448')
  c.save();tangent(c,s,plane(o,-standoff),middle,0,radius);handle(c,t,o);c.restore()
}

function door(c:C,s:Seen,o:Pose,t:number,a:Layers,pace:number){
  const front=o.ahead>0
  // Seen from behind, the slab stands between us and its own hinge.
  if(!front){straps(c,s,o);pins(c,s);handwheel(c,s,o,t)}
  edge(c,s,o)
  if(front||o.ahead< -thick){
    const face=disc(s,o,front?0:thick)
    paint(c,face,'#1d2c3c',2.18,dark)
    lay(c,front?a.face.canvas:a.back.canvas,s,plane(o,front?0:thick),middle,span/radius,!front,pace)
    // The lamps are in front of the wall. A face that turns away from them dims.
    const [l]=on(s,o,middle-1,0),[r]=on(s,o,middle+1,0),turned=1-Math.abs(o.cs)
    c.save();c.globalAlpha*=.2+.8*turned
    paint(c,face,tint(c,l,0,r,0,'#0b1b2c79','#18263923','#00132848'))
    c.restore()
  }
  if(front){straps(c,s,o);pins(c,s);handwheel(c,s,o,t)}
}

// What is drawn square-on is only drawn again when something on it moves.
function prepare(t:number,o:Pose,a:Layers){
  const warm=t>entry.contact-.17&&t<entry.swing+.18?t:0
  const drawn=[o.turn,o.end,warm].join()
  if(drawn===a.drawn)return
  a.drawn=drawn
  a.face.clearRect(-span,-span,2*span,2*span)
  a.front(a.face);bolts(a.face,t,o);boss(a.face,o)
}

// A narrow steel lip between the painted ring and the door.
function lip(c:C,s:Seen){
  paint(c,ring(s,1.018),null,4.6,dark)
  paint(c,ring(s,1.02),null,2.5,'#2e414e')
  paint(c,ring(s,1.028),null,.8,'#8ba4ad')
}
function mechanism(c:C,s:Seen,o:Pose,t:number,a:Layers,pace=1){
  lip(c,s);brackets(c,s)
  if(o.opening)keepers(c,s)
  door(c,s,o,t,a,pace)
  if(!o.opening)keepers(c,s)
}

// The polished floor meets the wall below the ring and repeats the door,
// at rest and through the swing.
function reflection(c:C,o:Pose,t:number,a:Layers){
  c.save()
  c.clip(new Path2D('M421 315L908 373L929 428H421Z'))
  spot(c,771,393,151,63,'#0d1c29f4','#101f2f9f','#09223800')
  c.globalAlpha*=.183
  c.scale(1,-1)
  mechanism(c,mirrored,o,t,a,3)
  c.restore()
}
export function vault(c:C,t:number,art:JulyArt){
  const o=doorPose(t),a=prepareVault(art)
  prepare(t,o,a)
  c.save()
  reflection(c,o,t,a)
  // The shadow on the floor stays under the slab, from the pin to its far edge.
  const [x,y]=project(upright,hinge.along+middle*o.cs,floor,hinge.out+middle*o.sn)
  const [l]=on(upright,o,middle-1,0),[r]=on(upright,o,middle+1,0)
  spot(c,x,y,Math.abs(r-l)*.62+16,16,'#000419bc','#07112354','#06132000')
  files(c,t,a,o)
  mechanism(c,upright,o,t,a)
  const alarm=windowed(t,entry.contact-.12,entry.contact+.27,entry.open+.12,entry.open+1.18)
  if(alarm){
    c.globalAlpha*=alarm;c.globalCompositeOperation='screen'
    spot(c,770,354,169,39,'#ff3b1249','#ff3d1817','#ed220b00')
    spot(c,782,241,176,156,'#ef30152b','#fc2c1128','#e2241000')
  }
  c.restore()
}
