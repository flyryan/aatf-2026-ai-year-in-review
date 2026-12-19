// The intruder opens the archive. The investigators work at a separate
// desk in the foreground. Only the archive contains a lock.
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {amber,cutout,flare,filament} from './frame.ts'
import {entry} from './signals.ts'
import type {JulyArt} from './art.ts'

const dark='#10101a',red='#ff513a'
export const wheel:Point=[775,234],hinge:Point=[660,234]
const width=99,height=104,pivot=wheel[0]-hinge[0]
// Distances on the front of the door, measured from the spindle.
// The brass tongues must disappear from BOTH ends of the fixed keepers
// and clear the seam before the hinge is allowed to turn.
export const locks={count:6,guide:69,edge:height,keeper:114,half:5.6,locked:127,free:85}
export function doorPose(t:number){
  const turn=ease(entry.contact,entry.unbolt,t)
  const released=ease(entry.contact+.059,entry.unbolt,t)
  const end=mix(locks.locked,locks.free,released)
  // Bring the slab up to speed, coast through the edge-on view, and
  // brake at the rear stop. Its mass keeps the middle of the turn legible.
  const u=Math.min(1,Math.max(0,(t-entry.swing)/(entry.open-entry.swing)))
  const opening=u<.2?u*u/.32:u>.8?1-(1-u)**2/.32:(u-.1)/.8
  const angle=2.398*opening
  const depth=Math.sin(angle),scale=1+.084*depth*depth
  const across=scale*Math.cos(angle)
  const x=hinge[0]+pivot*across,y=hinge[1]
  // The bevel sits inside the reveal. No thickness is visible at rest.
  const dx=scale*32*depth
  return {turn,released,end,opening,angle,across,scale,x,y,dx}
}
type Pose=ReturnType<typeof doorPose>

// Each face is its own complete, square-on painting. No hinges, secondary
// wheels or sidewalls from the corridor painting rotate with the front.
type Layers={front:(c:C)=>void,back:(c:C)=>void,interior:(c:C)=>void}
let layers:Layers|undefined
export function prepareVault(a:JulyArt){
  if(layers)return layers
  const port=new Path2D('M637 239C637 158 710 111 789 112C850 111 901 164 901 230C901 309 850 358 782 358C740 358 715 346 684 327L652 327L649 302Q637 284 637 239Z')
  const disc=new Path2D()
  disc.ellipse(0,0,width,height,0,0,TAU)
  layers={
    front:cutout(a['door-front'],disc,[-115,-120.9,230,241.8]),
    back:cutout(a['door-back'],disc,[-111.3,-116.97,222.6,233.94]),
    interior:cutout(a.strongroom,port,[596,65.7,324.73,324.73])
  }
  return layers
}
export function releaseVault(){layers=undefined}

function files(c:C,t:number,a:Layers,o:Pose){
  a.interior(c)
  c.save()
  const circle=oval(c,789,234,91,97,'#0000',-.085)
  c.clip(circle)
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

function handle(c:C,t:number,o:Pose){
  c.save();c.scale(.78,.82)
  const brass=tint(c,-38,-42,23,45,'#623c25','#ffd57d','#bb8b4c','#6d4227','#cea35d')
  // A fixed spindle and mounting plate under six rotating brass spokes.
  const steel=tint(c,0,-53,-8,51,'#2a3842','#61737b','#7f969d','#3c4a53','#213540')
  oval(c,4,1,51.4,50.74,steel,0,1.3,dark)
  oval(c,4,1,47.7,47.75,'#0000',0,.77,'#aec8caab')
  oval(c,8,2,32.5,32.5,'#15151aa6')
  for(let i=0;i<6;i++){
    const ang=i*TAU/6+.5
    oval(c,4+44*Math.cos(ang),1+44*Math.sin(ang),1.45,1.54,'#d7aa70',0,.72,dark)
  }
  const angle=o.turn*2.217
  for(const shadow of [true,false]){
    c.save()
    if(shadow){c.translate(5,3);c.globalAlpha*=.59}
    c.rotate(angle)
    for(let i=0;i<6;i++){
      c.rotate(TAU/6)
      const grip=tint(c,-3,0,3.4,0,'#6b462a','#ffe2a0','#b48448','#4c321e')
      paint(c,'M-2.6 -5L-3.12 -42Q-3.12 -46 0 -46Q3.12 -46 3.12 -42L2.6 -5Z',shadow?dark:grip,1.17,dark)
    }
    oval(c,0,0,28.7,28.7,'#0000',0,8.06,dark)
    if(!shadow){
      oval(c,0,0,28.7,28.7,'#0000',0,5.32,brass)
      oval(c,-.7,-.86,29.1,29.1,'#0000',0,.94,'#ffefbaac')
    }
    c.restore()
  }
  oval(c,2,0,11.2,11.2,'#513220',0,1.26,dark)
  oval(c,-1,0,10.8,10.8,brass,0,1.31,dark)
  oval(c,-2,0,6.36,6.36,'#c99955',0,1,dark)
  oval(c,-4,-2,1.3,2.61,'#ffd486')
  const heat=windowed(t,entry.contact-.16,entry.contact+.064,entry.unbolt-.024,entry.swing+.17)
  if(heat){
    c.globalCompositeOperation='screen';c.globalAlpha*=heat
    spot(c,0,0,86,91,'#ffaf68dc','#ff321a94','#ff311100')
    flare(c,-29*Math.sin(angle),29*Math.cos(angle),17,amber)
  }
  c.restore()
}

// Thickness is exposed only by the hinge motion. The retracted hardware
// lives on the two faces, leaving an uninterrupted rolled-steel edge.
function barrel(c:C,o:Pose){
  const {x,y,dx,across,scale}=o
  if(dx<.01)return
  const rx=Math.abs(across)*width,ry=scale*height
  const side=new Path2D()
  side.ellipse(x,y,rx,ry,0,TAU/4,3*TAU/4)
  side.ellipse(x+dx,y,rx,ry,0,-TAU/4,TAU/4)
  side.closePath()
  paint(c,side,tint(c,x,y-ry,x,y+ry,'#35485b','#172431','#475563','#213444','#1d2430','#303c44','#0c1827'),1.64,dark)
  const sign=across>0?1:-1
  for(const offset of [.08,.17,.24,.84,.91]){
    const p=new Path2D()
    p.ellipse(x+offset*dx,y,rx,ry,0,-sign*TAU/4,sign*TAU/4,sign<0)
    paint(c,p,null,1.1,offset===.84||offset===.17?dark:'#91b5c275')
  }
}

// A staple has two feet and a folded steel strap. Its opening is a dark
// rectangle that becomes visible as the flat bar slides out underneath.
function staple(c:C,x:number,outer:boolean){
  c.save();c.translate(x,0)
  const span=outer?1:.89
  if(outer){
    paint(c,'M-10 -9.4L-7 -11H8V10.5H-7L-10 8.4Z','#09101d',.92,'#152536')
    paint(c,'M-10 -8.8V8.4L-7 10.6',null,.74,'#8b9591')
  }
  c.scale(span,1)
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
  c.save();c.scale(width/height,1)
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
  c.restore()
}

function keepers(c:C){
  c.save();c.translate(...wheel);c.scale(width/height,1)
  for(let i=0;i<locks.count;i++){
    c.rotate(TAU/locks.count)
    staple(c,locks.keeper,true)
  }
  c.restore()
}

function door(c:C,t:number,a:Layers,o:Pose){
  barrel(c,o)
  const front=o.across>0
  if(Math.abs(o.across)<.002)return
  c.save();c.translate(o.x+(front?0:o.dx),o.y)
  c.scale(Math.abs(o.across),o.scale)
  oval(c,0,0,width,height,'#1d2c3c',0,2.18,dark)
  if(front){
    a.front(c)
    bolts(c,t,o)
    handle(c,t,o)
  }else a.back(c)
  const shade=tint(c,-width,0,width,0,'#0b1b2c79','#18263923','#00132848')
  c.globalAlpha*=1-.69*Math.abs(o.across)
  oval(c,0,0,width,height,shade)
  c.restore()
}

// Fixed pins and knuckles stay on the wall, including on a reverse seek.
function mount(c:C){
  // The short strap is fixed to the steel jamb. The swinging door
  // progressively hides the pin as its rear face turns towards us.
  for(const y of [185,283]){
    c.save();c.translate(660,y)
    paint(c,'M0 -11L35 -9Q43 -8 43 0Q43 8 36 10L0 12Z',
      tint(c,0,-11,0,12,'#536978','#3f515d','#192d39'),1.33,dark)
    paint(c,'M2 -10L35 -8',null,.9,'#aec5d0ac')
    oval(c,33,0,4.19,4.19,'#9e7f55',0,1.08,dark)
    oval(c,32,-1,2.09,1.67,'#ecd298')
    c.restore()
  }
}
function pivots(c:C,o:Pose){
  if(o.across<-.068)return
  const steel=tint(c,651,0,670,0,'#142232','#98b4bf','#5d6d76','#253442','#111c28')
  for(const y of [185,283]){
    const r=8.4
    c.save();c.translate(0,y)
    if(o.across<.12){
      const clip=new Path2D()
      clip.rect(630,-26,30+148*o.across,52)
      c.clip(clip)
    }
    const length=58*Math.max(0,o.across)
    if(length>1){
      c.save();c.translate(660,0);c.scale(o.across,o.scale)
      paint(c,'M0 -9Q18 -9 23 -15H58V6H22Q14 11 0 11Z',
        tint(c,0,-15,0,12,'#697f8a','#394c5c','#172532'),1.34,dark)
      paint(c,'M3 -8Q16 -8 23 -14H56',null,.82,'#abc5c9b0')
      oval(c,46,-4,2.43,2.59,'#202636',0,.85,'#8da2a8')
      c.restore()
    }
    paint(c,'M652 -14q8 -4 16 0v28q-8 5-16 0Z',steel,1.18,dark)
    for(const d of [-14,-8,8,14])oval(c,660,d,r,1.42,d===-14?'#987548':'#17202b',0,.8,dark)
    c.restore()
  }
}

function jamb(c:C){
  c.save();c.translate(...wheel)
  const face=tint(c,59,-118,12,112,'#0d1d2c','#8198a0','#344552','#2a3c49','#192833')
  const trim=tint(c,-85,88,93,-76,'#253343','#90a8a9','#21303b','#6f8285')
  for(const [r,line,thick] of [[123,dark,5.3],[113.6,dark,21.9],[113.6,face,19.1],[122.8,trim,1.21],
    [105.1,trim,1.01],[104,dark,2.4]] as const){
    oval(c,0,0,r*width/height,r,'#0000',0,thick,line)
  }
  c.scale(width/height,1)
  for(let i=0;i<24;i++){
    if(i%4===0)continue
    const x=114*Math.cos(TAU*i/24),y=114*Math.sin(TAU*i/24)
    oval(c,x,y,2.34,2.34,'#1a2532',0,.88,dark)
    oval(c,x-.44,y-.53,1.88,1.71,'#65727a')
    oval(c,x-1,y-1.04,.87,.59,'#c3c4b5')
  }
  c.restore()
}

function mechanism(c:C,t:number,a:Layers,o:Pose){
  files(c,t,a,o)
  jamb(c)
  mount(c)
  if(o.opening)keepers(c)
  door(c,t,a,o)
  if(!o.opening)keepers(c)
  pivots(c,o)
}

// The floor runs on a slight diagonal. Reflect the lower part of
// the moving cylinder in it, including the edge-on view.
function reflection(c:C,t:number,a:Layers,o:Pose){
  c.save()
  c.clip(new Path2D('M421 315L908 373L929 428H421Z'))
  spot(c,771,393,151,63,'#0d1c29f4','#101f2f9f','#09223800')
  c.globalAlpha*=.183
  // floor y = 265 + .119 x with the reflection foreshortened.
  c.transform(1,1.74*.119,0,-.74,0,1.74*265)
  mechanism(c,t,a,o)
  c.restore()
}
export function vault(c:C,t:number,art:JulyArt){
  const o=doorPose(t),a=prepareVault(art)
  c.save()
  reflection(c,t,a,o)
  spot(c,o.x+9,364+10*o.opening,Math.abs(o.across)*128+31,19,'#000419bc','#07112354','#06132000')
  mechanism(c,t,a,o)
  const alarm=windowed(t,entry.contact-.12,entry.contact+.27,entry.open+.12,entry.open+1.18)
  if(alarm){
    c.globalAlpha*=alarm;c.globalCompositeOperation='screen'
    spot(c,770,354,169,39,'#ff3b1249','#ff3d1817','#ed220b00')
    spot(c,782,241,176,156,'#ef30152b','#fc2c1128','#e2241000')
  }
  c.restore()
}
