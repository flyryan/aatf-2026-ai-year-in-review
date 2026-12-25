import {type C,type Paints,type Point,paint,tint,oval,spot,ease,mix,keys,windowed,type,pulse} from '../overture/paint.ts'
import {head,Gaze} from '../overture/face.ts'
import {beyond,chest,wood,writingArm,type Desk} from '../overture/arms.ts'
import {deskShadow,drawArm,gesture,pointing,resting,type Arm} from '../overture/far-arm.ts'
import {Squadron} from './planes.ts'
import {rand} from '../stage/math.ts'

function notebook(c:C){
  c.save()
  spot(c,578,517,229,52,'#34170fbb','#391c1000')
  paint(c,'M396 495 L542 446 L770 493 L634 564 L391 510 Z','#7b2820',2.3)
  paint(c,'M402 491 L555 450 L765 493 L765 502 L630 557 L402 505Z',tint(c,588,499,600,531,'#976340','#ffdc9b','#ce9665'),1.7)
  paint(c,'M402 498L630 550L765 496 M402 501L631 554L765 500',null,.88,'#723b1e')
  paint(c,'M401 491 L543 447 Q600 446 653 468 Q719 466 766 491 L632 546 Q579 519 527 520 Q470 499 401 491Z',
    tint(c,412,483,732,530,'#f5e2b1','#fff1ce','#e1bb7f','#fff4d7','#d2a36c'),1.7,'#4f2c19')
  paint(c,'M525 520Q593 496 653 468',null,1.4,'#9d6638')
  c.save()
  // The search request faces the reader across the desk.
  c.transform(-.76,-.18,1.24,-.45,528,516)
  type(c,'Find a windmill',6,32,17,'#513d30','600 Work','left',128)
  type(c,'by the sea.',6,55,17,'#513d30','600 Work')
  paint(c,'M7 61Q48 56 83 62',null,1.85,'#b43c26')
  c.restore()
  for(let i=0;i<3;i++){
    const x=592+29*i,y=514-11*i
    c.save();c.transform(1,.17,-1,.4,x,y)
    c.strokeStyle='#674e37a6';c.lineWidth=1.15;c.strokeRect(0,0,46,14)
    c.fillStyle='#765b4180';c.fillRect(50,7,17+i*6,1.5)
    c.restore()
  }
  c.restore()
}
// He sends the red plane off and points after it until it is high above him. Head and
// eyes go along, and the arm stays clear of his face.
const highest=.82
// How brightly the planes light his paw.
export const shine=.7
function sending(rest:Arm,t:number,plane:(t:number)=>Point|undefined):Arm{
  if(t<.62||t>4.7)return rest
  const home=t>3.2,way=(late:number)=>home?1-ease(3.35,4.45,t-late):ease(.72,1.5,t-late)
  const target=plane(Math.min(t,3.4)-.04)
  if(!target)return rest
  const [x,y]=rest.shoulder,angle=Math.atan2(y-target[1],x-target[0])
  const held=angle<.5?angle:.5+(highest-.5)*(1-Math.exp(-(angle-.5)/(highest-.5)))
  const at:Point=[x-900*Math.cos(held),y-900*Math.sin(held)]
  return gesture(rest,pointing(rest.shoulder,at,.98),way,home)
}

function follow(c:C,p:Paints,t:number,small:boolean,reduced:boolean,planes:Squadron){
  const launch=windowed(t,.39,2.28,5.11,6.24)
  const returning=windowed(t,5.26,5.75,6.48,7.23)
  const dx=-7*launch+4*returning,dy=2*Math.sin(3*t)-10*launch+4*returning
  const gaze:Gaze={
    look:keys(t,[[0,-.36],[.6,-.63],[1.62,-.91],[2.62,-.86],[3.88,.24],[4.52,.58],[5.27,.57],[5.66,-.65],[6.02,-.87],[6.34,-.73],[6.6,-.52],[7.68,-.47]]),
    down:keys(t,[[0,.93],[.59,.83],[1.54,small?-.44:-.1],[2.86,-.81],[5.24,-.8],[5.73,-.52],[6.02,.06],[6.31,.67],[6.57,.99],[7.49,.54]]),
    blink:reduced?0:pulse(t,.49,.07)+pulse(t,4.93,.072)+pulse(t,6.88,.067),
    wide:windowed(t,.71,1.13,4.39,5.64)+.61*returning,glint:.5+.5*launch,
    smile:keys(t,[[0,.19],[.6,.02],[2.07,.85],[3.52,1],[5.27,.59],[6.12,.24],[7.01,.96]]),
    snap:pulse(t,.79,.22)+pulse(t,5.49,.16)+pulse(t,6.3,.16),
    quirk:windowed(t,1.36,2.47,3.54,4.39)+.62*returning
  }
  const scale=.648, x=small?257:284, y=small?176:181
  // The painted desk ends at this line. He sits behind it.
  const desk:Desk=[(358.6+.1609*x-y)/scale,.1609]
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.save();c.clip(beyond(desk));c.translate(795+dx*.2,490)
  c.rotate(.105*Math.sin(t*2)-.146*pulse(t,1.36,.36)-.104*returning)
  c.drawImage(p.tail,-131,-361,416,416);c.restore()
  chest(c,dx,dy,desk)
  c.restore()
  notebook(c)
  c.save();c.translate(x,y);c.scale(scale,scale)
  const rest=resting(dx,dy),arm=sending(rest,t,at=>{
    const plane=planes.lead(at)
    return plane&&[(plane.x-x)/scale,(plane.y-y)/scale]
  })
  c.save();c.clip(wood(desk));deskShadow(c,rest,arm);c.restore()
  drawArm(c,p.arm,arm,shine*arm.reach)
  writingArm(c,p,dx,dy,18,false,false,0,desk)
  spot(c,659+dx,349+dy,116,47,'#2c0c0d6b','#241a1700')
  const turn=keys(t,[[0,-.11],[.7,-.14],[2.41,.068],[3.37,.113],[4.58,.22],[5.41,.056],[6.07,-.121],[6.29,.019],[6.77,-.126],[7.5,-.077]])
  head(c,p,63+t,643+dx+gaze.look*10,370+dy-9*launch,turn,reduced,small,undefined,gaze)
  c.restore()
}

export function flight(c:C,w:number,h:number,t:number,reduced:boolean,p:Paints,night:HTMLImageElement,sketch:HTMLCanvasElement,planes:Squadron){
  const aspect=w/h, small=aspect<1.12, from=1-ease(.06,3.54,t)
  // Extend the open sky above the portrait crop. The window frame and the
  // desk stay registered as the camera pulls back to follow the flock.
  const z=reduced?1:1+.057*from
  const vw=Math.min(1000,Math.max(492,aspect*562.5))/z,vh=vw/aspect
  const cx=Math.min(1000-vw/2,small?564:500+(1000-vw)*.21)
  const cy=562.5-vh*.5-(aspect>1.91?14:0)
  const top=cy-vh*.5
  c.save();c.scale(w/vw,h/vh);c.translate(vw*.5-cx,-top)
  if(top<0){
    c.fillStyle=tint(c,0,top,0,22,'#030e1e','#0a1a30')
    c.fillRect(0,top,1000,-top+2)
    c.drawImage(night,0,0,night.width,5,0,top,1000,1-top)
    // That is right for the window frame, but in the sky the brush marks become streaks.
    // So the sky goes on in its own colors, and the marks of the painting fade out in it.
    c.fillStyle=tint(c,0,0,742,0,'#081932','#071830','#06172f','#081932','#081a33','#091b35','#091b35','#091b35','#071c36','#081e39','#08203b')
    c.fillRect(0,top,750,-top)
    c.fillStyle=tint(c,750,0,768,0,'#08203b','#08203b00')
    c.fillRect(750,top,18,-top)
    const px=night.width/1000
    c.save();c.scale(1,-1)
    for(let i=0;i<8;i++){
      c.globalAlpha=1-(i+.5)/8
      c.drawImage(night,0,3*i*px,760*px,3*px,0,3*i,760,3)
    }
    c.restore()
  }
  c.drawImage(night,0,0,1000,562.5)
  const scene=reduced?3.93:t
  for(let i=0;i<88;i++){
    const x=rand(i)*753,y=mix(top,156,rand(i+7))
    c.save();c.globalAlpha=.44+.31*Math.sin(scene*2+rand(i+.582)*9)
    oval(c,x,y,.46+rand(i+7),.46+rand(i+7),'#fff9da');c.restore()
  }
  planes.prepare(vw*z,vh*z,small)
  follow(c,p,scene,small,reduced,planes)
  planes.draw(c,t,sketch,cx,cy,vw,vh,reduced)
  c.restore()
}
