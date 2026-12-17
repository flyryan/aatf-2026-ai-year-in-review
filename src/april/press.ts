import {type C,type Paints,ease,spot,pulse,keys,windowed,oval,paint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {lens} from '../march/camera.ts'
import {type Bench,workshop} from './bench.ts'
import {blink,type Pose} from '../february/desk.ts'
import {editor,editorHead,stampHand} from './stamp.ts'
import {pressPose,pressCamera,contact} from './pressPose.ts'
import {machine,roll,machineX} from './roll.ts'
import {stop} from './counter.ts'
import drive from './press-drive.json' with {type:'json'}

export function drawPress(c:C,w:number,h:number,age:number,low:boolean,p:Paints,
  room:HTMLImageElement,bench:Bench,printer:HTMLImageElement,emblem:HTMLImageElement){
  // Negative time is the quiet lead-in. Skunky breathes while the
  // machine stays at 000, including in the reduced-motion version.
  const t=low?(age<drive.firstContact?0:age<6.6?3.3:9.79):age
  const gaze=ease(.84,2.29,t),count=ease(1,6.15,t)
  const arm=pressPose(t)
  const {watch,lean,nod,settle}=arm
  const react=nod+.72*settle
  const glance=windowed(t,6.03,6.57,9.03,9.72)
  const cam=pressCamera(w,h,t,low)
  c.save();lens(c,cam)
  workshop(c,cam,room,bench)
  const pose:Pick<Pose,'tail'|'angle'|'gaze'>={
    angle:-.083-.076*watch+.1*nod+.074*lean-.045*settle+.034*Math.sin(t*2.1),
    tail:.017+.103*Math.sin(t*1.88)+.16*nod+.23*windowed(t,6.65,8.03,8.47,9.94)-.064*pulse(t,contact+.23,.27),
    gaze:{
      look:keys(t,[[0,-.68],[.42,-.86],[1.49,-.92],[1.84,-.55],[2.75,-.48],[2.98,-.91],[3.89,-.88],[4.19,-.51],[5.18,-.49],[5.32,-.92],[5.97,-.84],[6.57,-.45],[7.66,-.23],[8.36,-.26],[9.13,-.63],[9.64,-.56]]),
      down:.15+gaze*.55+.22*count-.25*watch+.18*glance,blink:low?0:blink(t,[.37,2.82,4.08,6.53,9.46])+.26*settle,
      smile:.21+.71*ease(8.33,9.37,t),wide:.25+.48*count+.32*react-.19*lean,glint:.22+.48*count,snap:react+.63*pulse(t,1.03,.11),quirk:.43+.27*watch
    }
  }
  editor(c,p,pose.tail,arm)
  const rotation=windowed(t,drive.motorStart,.86,6.53,stop)
  c.save();c.translate(machineX,0)
  spot(c,548,445,196,56,'#230e08f3','#492413c9','#27120b00')
  paint(c,'M391 426L529 470L676 422L689 438L512 489L387 439Z','#1a0b088d')
  c.save()
  c.translate(318,171+.42*Math.sin(47*t)*rotation)
  c.scale(.442,.442)
  machine(c,printer,t,emblem)
  c.restore();c.restore()
  roll(c,t)
  editorHead(c,p,t,low,pose,arm)
  stampHand(c,arm)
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
