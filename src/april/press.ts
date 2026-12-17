import {type C,type Paints,ease,spot,pulse,keys,windowed,oval,paint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens,dolly,plate,shot,tallY} from '../march/camera.ts'
import {blink,type Pose} from '../february/desk.ts'
import {editor,stampHand} from './stamp.ts'
import {pressPose} from './pressPose.ts'
import {machine,roll} from './roll.ts'

export function drawPress(c:C,w:number,h:number,age:number,low:boolean,p:Paints,
  room:HTMLImageElement,printer:HTMLImageElement,stamp:HTMLImageElement){
  const t=low?(age<6.6?3.3:8.98):age
  const a=w/h,mobile=a<1.12
  const gaze=ease(.84,2.29,t),count=ease(1,6.15,t)
  const lean=windowed(t,1.15,4.92,5.44,6.27)
  const react=pulse(t,5.81,.24)+.72*pulse(t,7.21,.159)
  const follow=low?0:windowed(t,5.59,6.943,7.88,9.933)
  const width=(mobile?Math.max(632,a*828):Math.max(910,560*a))/(1+.066*count)
  const full=shot(w,h,667-18*count,305,width,mobile?.5:.678,mobile?tallY(a):.526)
  full.left=Math.min(full.left,1000-width)
  const target=shot(w,h,667,374,mobile?Math.max(372,a*512):Math.max(559,344*a),mobile?.5:.692,mobile?.613:.493)
  const cam=dolly(full,target,677,435,follow)
  c.save();lens(c,cam)
  plate(c,room,cam,54,515)
  const pose:Pose={
    x:813,y:329,k:.729,angle:-.083-.076*lean+.1*react+.034*Math.sin(t*2.1),
    lean:-24*lean+6*react-5*count,raise:-11*react+5*lean-2.5*Math.cos(2.53*t),
    tail:.017+.103*Math.sin(t*1.88)+.16*react,
    gaze:{
      look:keys(t,[[0,-.68],[.42,-.86],[1.49,-.92],[1.84,-.55],[2.75,-.48],[2.98,-.91],[3.89,-.88],[4.19,-.51],[5.18,-.49],[5.32,-.92],[6.61,-.83],[6.89,-.43],[9.64,-.59]]),
      down:.15+gaze*.55+.22*count-.25*lean,blink:low?0:blink(t,[.37,2.82,4.08,6.6,8.827]),
      smile:.21+.71*ease(6.54,8.98,t),wide:.25+.48*count+.32*react,glint:.22+.48*count,snap:react+.63*pulse(t,1.03,.11),quirk:.43+.27*lean
    }
  }
  const arm=pressPose(t,pose.lean,pose.raise)
  editor(c,p,t,low,pose,arm)
  const rotation=windowed(t,.43,.86,6.53,6.89)
  spot(c,548,445,196,56,'#230e08f3','#492413c9','#27120b00')
  paint(c,'M391 426L529 470L676 422L689 438L512 489L387 439Z','#1a0b088d')
  c.save()
  c.translate(318,171+.42*Math.sin(47*t)*rotation)
  c.scale(.442,.442)
  machine(c,printer,t)
  c.restore()
  roll(c,t)
  stampHand(c,stamp,arm)
  c.save()
  c.globalCompositeOperation='screen'
  spot(c,685,210,389,470,'#ffcf6b14','#ffdf7600')
  for(let i=1;i<30;i++){
    const x=424+540*rand(i*23.71)+7*Math.sin(t*1.42+i)
    const y=26+333*rand(i*7.12)+3*t
    oval(c,x,y,1.34*rand(i)+.19,.71,'#fff7c45b')
  }
  c.restore();c.restore()
}
