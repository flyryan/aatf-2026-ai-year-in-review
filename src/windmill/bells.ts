import {type C, type Point, ease, oval, paint, pulse, spot, tint} from '../overture/paint.ts'
import {bellAt} from './puzzle.ts'
import {barrier, bells, center, gate, sections, rise, scale, tilt} from './geometry.ts'
import {barrel, bolt, brass, edge, light, line, mount, extrusion} from './gears.ts'
import model from '../../art/windmill/sections.json' with {type:'json'}
import type {Frame} from './replay.ts'

function latch(frame: Frame, index: number) {
  const bit = 1 << index, {state, arrival} = frame
  const on = !!(state.bells & bit)
  const age = on && bellAt(state.at) === bit ? arrival : Infinity
  return {on, age, open: on ? ease(.12, .61, age) : 0}
}


const {profile,strike} = model

// A spring lever travels with the last part of the incoming roll. Its head
// just touches the skirt on arrival, then rebounds as the shell oscillates.
export function bellPose(frame:Frame,index:number){
  const {on,age,open}=latch(frame,index)
  const side=1-2*index
  const approaching=!on && !!(frame.next.bells & (1<<index))
  const press=approaching?ease(.65,1,frame.progress):1-ease(0,.134,age)
  const swing=age<.86?-side*.354*Math.sin(age*19)*Math.exp(-age*3.76)*(1-ease(.62,.86,age)):0
  const angle=strike.rest*(1-press)
  const x=side*(strike.x+strike.reach*Math.sin(angle)), z=strike.z+strike.reach*Math.cos(angle)
  return {on,age,open,side,swing,x,z}
}

function bearing(c:C,i:number){
  const hinge=barrier((2*i-1)*gate.width)
  spot(c,hinge[0]+3,hinge[1]+10,15,10,'#190c12a0','#1f0f1300')
  barrel(c,hinge,sections.hinge)
}

export function posts(c:C, frame:Frame){
  // The far pillar is occluded by the elevated rails. The near one hides
  // the end of the beam below them.
  bearing(c,0)
  c.save()
  mount(c,barrier(),gate.angle,sections.sill.top)
  extrusion(c,sections.sill,gate.angle,brass(c,17),'#724124')
  c.restore()
  bells.forEach(([x,y],i)=>{
    const {open,side,swing}=bellPose(frame,i)
    const wire=new Path2D()
    wire.moveTo(x+side*strike.x*scale,y+strike.y*scale*tilt)
    wire.lineTo(...center(i?8:0))
    line(c,wire,edge,7.7,1.2)
    line(c,wire,'#995223',6.3)
    line(c,wire,open===1?'#fffac6':'#f3be64',2.1)
    spot(c,x+7,y+14,29,18,'#230f13cf','#230f1300')
    spot(c,x+14+35*Math.sin(swing),y+17,25,14,'#290f17ad','#290f1700')
  })
}

// Transform the lathe's circular sections to ellipses after swinging the
// casting about its axle. The sweep between adjacent rings is their pair
// of outer tangents. The skirt stays round even at maximum deflection.
function casting(c:C,swing:number,on:boolean){
  const sn=Math.sin(swing), cs=Math.cos(swing)
  const u=sn/cs,v=rise/(scale*tilt*cs), k=Math.hypot(u,v)
  c.save()
  c.translate(0,-rise*strike.pivot)
  c.transform(scale*cs,-rise*sn,0,scale*tilt,0,0)
  c.rotate(-Math.atan2(u,v))
  function band(lo:number,hi:number,metal:CanvasGradient,outline:number){
    const path=new Path2D()
    for(let i=lo;i<=hi;i++){
      const [r,z]=profile[i], y=(strike.pivot-z)*k
      path.moveTo(r,y)
      path.arc(0,y,r,0,Math.PI*2)
      if(i===hi)continue
      const [s,w]=profile[i+1], t=(strike.pivot-w)*k
      const ny=(s-r)/(y-t)
      if(Math.abs(ny)>=1)continue
      const nx=Math.sqrt(1-ny*ny)
      path.moveTo(-nx*s,t+ny*s)
      path.lineTo(nx*s,t+ny*s)
      path.lineTo(nx*r,y+ny*r)
      path.lineTo(-nx*r,y+ny*r)
      path.closePath()
    }
    if(outline)line(c,path,edge,outline)
    paint(c,path,metal)
  }
  const bronze=tint(c,-17,0,17,0,'#8c451e','#ffde87','#eca73a','#975321','#6b341a','#efa745')
  const rim=tint(c,-17,0,17,0,'#ffbe45','#fffed4','#ffe567','#fcbc43','#ffed8b')
  const shell=tint(c,-12,0,13,0,'#a55b20','#ffe776',on?'#fffee1':'#fff2a4',
    on?'#ffda46':'#f4b244','#ca7624','#ffd264')
  band(0,2,bronze,3.35)
  band(2,4,rim,1.3)
  band(4,5,bronze,0)
  band(6,profile.length-1,shell,2.5)
  const shoulder=new Path2D()
  shoulder.arc(0,(strike.pivot-profile[10][1])*k,profile[10][0],.06,Math.PI-.06)
  line(c,shoulder,'#934b1f',.82)
  line(c,shoulder,'#fff19f',.55,.79)
  const gleam=new Path2D()
  gleam.moveTo(-8.4,21*k)
  gleam.quadraticCurveTo(-8.4,13*k,-3.5,10.8*k)
  paint(c,gleam,null,1.85,'#fffef1')
  oval(c,-8.6,24*k,.79,1.3,'#fff9bf')
  c.restore()
}

function bell(c:C,at:Point,frame:Frame,index:number){
  const {on,age,open,side,swing,x,z}=bellPose(frame,index)
  const [cx,cy]=at, r=sections.bellFoot.radius
  c.save()
  barrel(c,at,sections.bellFoot)
  c.save()
  mount(c,at)
  oval(c,0,0,r,r,brass(c,r),0,1.24,edge)
  oval(c,0,0,r-2,r-2,'#59311c',0,1,'#fff3c4')
  oval(c,0,0,r-3.5,r-3.5,open>.5?'#97f8d4':'#242631',0,1,edge)
  c.restore()
  c.save()
  // The yoke is a vertical extrusion, angled outboard on either side of
  // the box. Its far face recedes into the tray, behind the casting.
  const sn=-side*Math.sin(strike.yaw), cs=Math.cos(strike.yaw)
  const d=side*sections.bracket.top, depth=-2*d/sn
  c.transform(scale*sn,-scale*tilt*cs,0,-rise,cx-scale*cs*d,cy-scale*tilt*sn*d)
  const copper=tint(c,0,0,23,64,'#60321c','#e09546','#9c5526','#e8b059','#8b421c')
  extrusion(c,sections.bracket,0,copper,'#f6c273',1.28,[-cs*depth,scale*tilt*depth/rise])
  paint(c,'M29.4 20V54Q29.4 61.9 21.7 61.9H6',null,.78,'#ffe599')
  bolt(c,28.55,54.1,1.53)
  c.restore()
  const foot:Point=[cx+side*strike.x*scale,cy+strike.y*scale*tilt]
  const axis=strike.axis+Math.atan2(strike.y,strike.x*side)
  c.save()
  mount(c,[(foot[0]+cx)/2,(foot[1]+cy)/2],axis,sections.lug.top)
  extrusion(c,sections.lug,axis,brass(c,15),'#71371f')
  c.restore()
  barrel(c,foot,sections.pin)
  c.translate(cx,cy)
  spot(c,3+31*Math.sin(swing),1,18,9,'#1d0e168d','#1d0e1600')
  if(on)spot(c,0,-19,42,47,'#ffdb6877','#fecd4600')
  casting(c,swing,on)
  const pivot=-rise*strike.pivot
  oval(c,0,pivot,4.4,4.5,'#66311b',0,1.24,edge)
  bolt(c,0,pivot,3.12)
  const headX=x*scale, headY=strike.y*scale*tilt-z*rise
  const u=foot[0]-cx, v=foot[1]-cy-strike.z*rise
  const lever=new Path2D()
  lever.moveTo(u,v)
  lever.lineTo(headX,headY)
  line(c,lever,edge,4.1)
  line(c,lever,'#f5bc59',2.1)
  bolt(c,u,v,3.1)
  const radius=scale*strike.radius
  oval(c,headX,headY,radius,radius,tint(c,headX-4,headY-4,headX+3,headY+4,
    '#ffe68c','#e79532','#88421c'),0,1.1,edge)
  oval(c,headX-1.36,headY-1.9,1.45,1.06,'#fffbd0',-.48)
  if(age<.8){
    light(c,headX-side*4,headY,.84*pulse(age,.052,.043))
    const fade=ease(0,.06,age)*(1-ease(.41,.8,age))
    c.globalAlpha*=fade
    for(const sign of [-1,1]){
      c.save()
      c.scale(sign,1)
      const arcs=new Path2D('M20 -36 Q26 -31 24 -23 M24 -40 Q33 -33 30 -21')
      line(c,arcs,'#703817',3.4)
      line(c,arcs,'#fffbd2',2.1)
      c.restore()
    }
  }
  c.restore()
}

// Each bell folds one half of a red-and-ivory barrier out of the track.
export function mechanisms(c: C, frame: Frame) {
  bells.forEach((at,i) => bell(c,at,frame,i))
  const angle=gate.angle
  for(const i of [0,1]){
    const {open,age}=latch(frame,i)
    const hinge=barrier((2*i-1)*gate.width)
    const a=angle+i*Math.PI+(2*i-1)*open*(i?2.26:1.87)
    c.save()
    const r=sections.hinge.radius
    if(i)bearing(c,i)
    mount(c,hinge,0,sections.hinge.top)
    oval(c,0,0,r,r,brass(c,r),0,1.3,edge)
    c.restore()
    c.save()
    mount(c,hinge,a,sections.bar.top)
    extrusion(c,sections.bar,a,'#ad2d1a','#662519',1.15)
    paint(c,'M-2 6 L2 4 V8 L-2 10 Z M-2 14 L2 12 V16 L-2 18 Z','#fffad3')
    c.restore()
    c.save()
    mount(c,hinge,0,sections.cap.top)
    const cap=sections.cap.radius
    oval(c,0,0,cap,cap,brass(c,cap),0,1,edge)
    if(open>.5)oval(c,0,0,cap-1.08,cap-1.08,'#baffd9',0,.79,edge)
    else bolt(c,0,0,3.1)
    c.restore()
    light(c,hinge[0],hinge[1]-rise*sections.cap.top,.63*pulse(age,.55,.13))
  }
}
