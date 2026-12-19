import {type C,windowed,oval,paint,pulse,spot,tint,ease,mix} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {travel} from './camera.ts'
import {profile,type Stance,portraitSheet,coatSheet} from './pose.ts'
import {outsideArm,viewAt} from './turn.ts'

export type WitnessArt={witness:HTMLImageElement,portrait:HTMLImageElement,coat:HTMLImageElement,paw:HTMLImageElement}

const scarf=new Path2D('M427 342L442 338Q461 324 486 332L522 330L508 415H469L431 376Z')
const tail=new Path2D('M515 237H808V695H521L477 654Q431 633 429 585L438 571Q445 577 448 571Q454 574 471 570Q489 564 501 527L514 490Z')
const eye=new Path2D('M317 245Q316 228 336 209Q342 204 343 223Q343 239 333.5 249Z')

function eyes(c:C,t:number,light:number,lift:number){
  const blink=windowed(t,33.54,33.61,33.643,33.751)+windowed(t,38.53,38.6,38.629,38.755)+windowed(t,44.84,44.91,44.93,45.091)
  // The iris in the sculpt follows a fixed point in the pool. Begin
  // tracking the rising lights when he opens his eyes after his first blink.
  if(t>=33.62){
    c.save()
    c.clip(eye)
    paint(c,eye,tint(c,329,209,337,246,'#918881','#fff9e4','#fff4e3'))
    const gaze=4.7*(1-lift)
    const x=325+.65*Math.sin(1.7*t)+gaze*.44,y=228+gaze
    oval(c,x,y,6.65,16.43,tint(c,x,218,x,244,'#0d0b16','#160f12','#783914'),.53,1.13,'#191016')
    oval(c,x+.8,y-.25,4.28,9.73,'#110e13',.52)
    oval(c,x+5.27,y-6.61,2,2.94,'#fffef5',.41)
    oval(c,x+2.44,y+.6,.74,.84,'#fff4cd')
    c.globalAlpha*=light
    oval(c,x-2.8,y+4.5,1.27,1.25,'#ffe69c')
    c.restore()
  }
  if(blink>.003){
    c.save()
    const b=239-35*(1-blink)
    const lid='M310 202H350V'+b+'Q331 '+(b+24)+' 310 '+(b+1)+'Z'
    c.clip(new Path2D('M310 243Q311 216 336 203L347 205L352 255L314 249Z'))
    paint(c,lid,tint(c,319,205,344,247,'#c38c59','#f9e9cc'),2.1,'#26191b')
    if(blink>.9)paint(c,'M313 240Q329 252 344 239',null,3,'#201719')
    c.restore()
  }
}

// In units of the original 820-wide painting, relative to the paw. The
// last angle stays on screen as Skunky raises his head to watch the vortex.
export function witness(c:C,t:number,art:WitnessArt,light:number,r:Stance=profile,gaze?:number){
  const lift=gaze===undefined?travel(t,[[30,0],[33.1,.05],[34.6,.24],[35.52,.69],[36.81,1.05],[37.8,.97],[39.6,1.09],[41.01,.98],[43.8,.65],[45.02,.44],[46.2,.7]]):ease(-.45,-.06,gaze)
  const wind=windowed(t,32.36,36.5,44.8,46.33)
  const follow=gaze??travel(t,[[29,-.21],[33.58,-.26],[34.55,-.22],[35.7,-.012],[37.45,.10],[39.11,.062],[40.15,.13],[41.45,.069],[43.8,-.1],[45.71,-.18],[46.24,-.05]])
  const breath=2.1*Math.sin(2.81*t)+.44*Math.sin(5.48*t)
  const {hips,foot,heel,orbit,root,bow,head,look}=r
  const side=ease(.055,.698,orbit)
  const angle=follow+.007*Math.sin(3.98*t)
  function cut(mask:Path2D){
    c.save()
    c.clip(mask)
    c.drawImage(source(art.witness),0,0,820,820)
    c.restore()
  }
  function plume(){
    const amount=ease(.074,.66,orbit)
    const size=mix(.807,1,amount)
    c.save()
    c.translate(root.x+53*(1-amount),root.y)
    c.rotate(-.167*(1-amount)-.068*wind+.042*Math.sin(t*1.87)+.056*pulse(t,35.6,.59)+.032*Math.sin(t*4.3)*wind)
    c.scale(size,size)
    c.translate(-462,-605)
    cut(tail)
    c.restore()
  }
  c.save()
  spot(c,hips.x,foot.y-5,200,29,'#05101ddd','#06131cca','#10222600')
  for(const p of [heel,foot])spot(c,p.x,p.y,77,13,'#080f15e3','#03081433','#03081400')
  plume()
  outsideArm(c,r,art.paw)
  c.save()
  c.translate(bow.x,bow.y)
  c.rotate(-.104*wind+(.025+.051*wind)*Math.sin(t*4.92)+wind*.034*Math.sin(t*8.6))
  c.translate(-421,-355)
  cut(scarf)
  c.restore()
  viewAt(c,art.coat,coatSheet,r.yaw,r.center,53)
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
    plume()
    c.restore()
  }
  // The eye and muzzle are fixed in the head's local coordinate system.
  // Move its pivot from the skull centre to the neck as he looks up.
  const cos=Math.cos(angle),sin=Math.sin(angle)
  const x=12+13*lift+12*cos+93*sin
  const y=93-1.7*lift+12*sin-93*cos
  c.save()
  c.translate(head.x+x*side,head.y+breath+y*side)
  const bindAngle=32*Math.PI/180
  c.rotate((bindAngle+angle)*look)
  viewAt(c,art.portrait,portraitSheet,look,0,0,mix(.674,.57,side))
  if(t>=33.54){
    c.rotate(-bindAngle)
    c.translate(-392,-248)
    eyes(c,t,light,lift)
  }
  c.restore()
  c.translate(-198,-469)
  c.globalCompositeOperation='screen'
  c.globalAlpha*=.12+.64*light
  spot(c,235,241,298,297,'#ffbf4a73','#f7ae342e','#f99f2900')
  spot(c,232,471,205,153,'#ffc97665','#ff9a2500')
  c.restore()
}
