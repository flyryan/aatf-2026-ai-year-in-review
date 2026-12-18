// The intruder opens the archive. The investigators work at a separate
// desk in the foreground. Only the archive contains a lock.
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {amber,cutout,flare,filament} from './frame.ts'
import {entry} from './signals.ts'
import type {JulyArt} from './art.ts'

const dark='#10101a',red='#ff513a'
export const wheel:Point=[731,230],hinge:Point=[660,235]
const initial=.466,width=97.2,height=108
// The near face swings past edge-on. The width changes sign while
// thickness peaks. Both sides turn around one fixed vertical pivot.
export function doorPose(t:number){
  const turn=ease(entry.contact,entry.unbolt,t)
  const released=ease(entry.unbolt-.27,entry.unbolt+.068,t)
  const opening=ease(entry.swing,entry.open,t)
  const angle=initial+1.866*opening
  const depth=Math.sin(angle)-Math.sin(initial)
  const scale=1+.146*depth
  const across=scale*Math.cos(angle)/Math.cos(initial)
  const x=hinge[0]+width*across,y=hinge[1]-2+7*depth
  const dx=scale*43*Math.sin(angle),dy=-4.6*Math.cos(angle)
  return {turn,released,opening,angle,across,scale,x,y,dx,dy}
}
type Pose=ReturnType<typeof doorPose>

// The original door and the two views behind it use the same crop
// throughout the move, including in the dim reflection on the tile.
type Layers={front:(c:C)=>void,back:(c:C)=>void,interior:(c:C)=>void}
let layers:Layers|undefined
export function prepareVault(a:JulyArt){
  if(layers)return layers
  const port=new Path2D('M637 239C637 158 710 111 789 112C850 111 901 164 901 230C901 309 850 358 782 358C706 358 637 314 637 239Z')
  const disc=new Path2D()
  disc.ellipse(0,0,width,height,0,0,TAU)
  layers={
    front:cutout(a.locker,disc,[-757.2,-233,1000,3000/7],[-width,-height,width*2,height*2]),
    back:cutout(a['door-back'],disc,[-109,-121.2,218,242.4]),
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
  c.save();c.translate(...wheel)
  c.scale(.887,1)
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
  const angle=o.turn*3.636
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

// Sidewall between the two projected faces. Even when viewed exactly
// edge-on the door has depth, with brass bolts recessed into the steel.
function barrel(c:C,o:Pose){
  const {x,y,dx,dy,across,scale}=o
  const rx=Math.abs(across)*width,ry=scale*height
  const side=new Path2D()
  side.ellipse(x,y,rx,ry,0,TAU/4,3*TAU/4)
  side.ellipse(x+dx,y+dy,rx,ry,0,-TAU/4,TAU/4)
  side.closePath()
  paint(c,side,tint(c,x,y-ry,x,y+ry,'#35485b','#172431','#475563','#213444','#1d2430','#303c44','#0c1827'),1.64,dark)
  c.save();c.clip(side)
  const origin=across>0?x:x+dx
  const v=across>0?y:y+dy
  for(const offset of [.08,.86,.96]){
    const p=new Path2D()
    const sign=across>0?1:-1
    p.ellipse(origin+sign*offset*dx,v+sign*offset*dy,rx,ry,0,sign*-TAU/4,sign*TAU/4,sign<0)
    paint(c,p,null,1.15,offset===.86?dark:'#91b5c26b')
  }
  c.restore()
  const axle=tint(c,0,y-ry,0,y+ry,'#ca9959','#614936','#fae0a1','#815b31','#413428')
  for(let i=-2;i<=2;i++){
    const a=i*.523,u=Math.cos(a),v=Math.sin(a)
    const vx=x+width*across*u+.56*dx,vy=y+ry*v+.56*dy
    const travel=7.4*(1-o.released)
    oval(c,vx,vy,6.48+2.6*(1-Math.abs(across)),7.46,'#161a20',0,1.05,'#080f18')
    if(travel>0)paint(c,'M'+vx+' '+vy+'l'+u*travel+' '+v*travel,null,13.7,dark)
    oval(c,vx+.67*u*travel,vy+.67*v*travel,6,6.1,axle,0,.9,dark)
    oval(c,vx+u*travel,vy+v*travel,4.84,5.59,'#493b2e',0,.72,'#bb985ea6')
  }
}

function door(c:C,t:number,a:Layers,o:Pose){
  barrel(c,o)
  // The wheeled outside and the inner lockwork have opposite normals.
  // Only the face towards the lens can be visible.
  const front=o.across>0
  if(Math.abs(o.across)<.003)return
  c.save();c.translate(o.x+(front?0:o.dx),o.y+(front?0:o.dy))
  c.scale(Math.abs(o.across),o.scale)
  oval(c,0,0,width,height,'#1d2c3c',0,1.93,dark)
  if(front){
    a.front(c)
    c.save();c.translate(-757.2,-233);handle(c,t,o);c.restore()
  }else a.back(c)
  const shade=tint(c,-width,0,width,0,'#0b1b2c79','#18263923','#00132848')
  c.globalAlpha*=1-.63*Math.abs(o.across)
  oval(c,0,0,width,height,shade)
  c.restore()
}

// Fixed pins and knuckles stay on the wall, including on a reverse seek.
function mount(c:C){
  // The short strap is fixed to the steel jamb. The swinging door
  // progressively hides the pin as its rear face turns towards us.
  for(const y of [189,286]){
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
  for(const y of [189,286]){
    const r=8.4
    c.save();c.translate(0,y)
    if(o.across<.12){
      const clip=new Path2D()
      clip.rect(630,-26,30+148*o.across,52)
      c.clip(clip)
    }
    const length=69*Math.max(0,o.across)
    if(length>1){
      c.save();c.translate(660,0);c.scale(o.across,o.scale)
      paint(c,'M0 -9Q18 -9 23 -15H69V6H22Q14 11 0 11Z',
        tint(c,0,-15,0,12,'#697f8a','#394c5c','#172532'),1.34,dark)
      paint(c,'M3 -8Q16 -8 23 -14H67',null,.82,'#abc5c9b0')
      oval(c,55,-4,2.43,2.59,'#202636',0,.85,'#8da2a8')
      c.restore()
    }
    paint(c,'M652 -14q8 -4 16 0v28q-8 5-16 0Z',steel,1.18,dark)
    for(const d of [-14,-8,8,14])oval(c,660,d,r,1.42,d===-14?'#987548':'#17202b',0,.8,dark)
    c.restore()
  }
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
  files(c,t,a,o)
  door(c,t,a,o)
  c.restore()
}
export function vault(c:C,t:number,art:JulyArt){
  const o=doorPose(t),a=prepareVault(art)
  c.save()
  reflection(c,t,a,o)
  files(c,t,a,o)
  mount(c)
  spot(c,o.x+9,364+10*o.opening,Math.abs(o.across)*128+31,19,'#000419bc','#07112354','#06132000')
  door(c,t,a,o)
  pivots(c,o)
  const alarm=windowed(t,entry.contact-.12,entry.contact+.27,entry.open+.12,entry.open+1.18)
  if(alarm){
    c.globalAlpha*=alarm;c.globalCompositeOperation='screen'
    spot(c,770,354,169,39,'#ff3b1249','#ff3d1817','#ed220b00')
    spot(c,782,241,176,156,'#ef30152b','#fc2c1128','#e2241000')
  }
  c.restore()
}
