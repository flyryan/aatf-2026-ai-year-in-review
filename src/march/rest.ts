import {type C,type Paints,keys,spot,ease,pulse,windowed} from '../overture/paint.ts'
import {head} from '../overture/face.ts'
import {blink} from '../february/desk.ts'

// The inked return of each forearm runs back to the opposite elbow.
// The overlapping wrist, tucked thumb and elbow shadows are one drawing.
// Preserve those contact edges as the shoulders settle behind them.
const neckline=new Path2D('M90 393H260L267 384Q321 416 395 394Q447 381 476 357L496 363L503 328H647V690H90Z')
const crossed=new Path2D('M94 530L183 523Q207 523 231 534L257 546C285 549 317 536 335 553Q373 554 369 573L415 561Q445 548 476 559L527 555H624V700H94Z')
const upper=new Path2D('M90 310H647V561L411 569L368 582L270 558L205 543H90Z')

function foldedArms(c:C,cel:HTMLImageElement,lean:number){
  c.save()
  c.translate(732,512);c.scale(.546,.546);c.translate(-335,-650)
  c.clip(neckline)
  // Plant the forearms on the desk. A slight rotation at the nearer elbow
  // lets the collar and shoulder follow the intake of breath independently.
  c.save()
  // End the moving layer just inside the fold. Otherwise a second
  // outline can peek out below the fingertips on a deep breath.
  c.clip(upper)
  c.translate(451,572);c.rotate(lean);c.translate(-451,-572)
  c.drawImage(cel,0,0,720,720)
  c.restore()
  c.clip(crossed)
  c.drawImage(cel,0,0,720,720)
  c.restore()
}
export function sleepy(c:C,p:Paints,t:number,low:boolean,cel:HTMLImageElement){
  const asleep=windowed(t,1.25,2.62,7.45,8.07)
  const lift=ease(7.38,8.45,t)
  const breath=2.15*Math.cos(t*2.36)*asleep
  const rise=keys(t,[[0,-43],[.94,-30],[1.26,-39],[2.57,0],[7.49,0],[7.93,-53],[8.32,-45],[8.72,-49]])
  const x=733-5*asleep+lift*9
  const y=454+rise+.43*breath
  c.save()
  c.clip(new Path2D('M615 0H1050V531L626 470Z'))
  c.translate(861-8*asleep,462+breath)
  c.rotate(-.046+.093*Math.cos(t*1.64-.27)+.173*asleep-.17*pulse(t,8.05,.36))
  c.drawImage(p.tail,-100,-209,251,251)
  c.restore()
  spot(c,746,508,148,26,'#210d09f2','#2d110c99','#150b0c00')
  spot(c,686,512,67,11,'#170b0be0','#2d120d00')
  spot(c,659,494,59,14,'#1f0c09ee','#2d120d00')
  spot(c,766,506,65,9,'#1d0b0bdd','#170e0900')
  foldedArms(c,cel,asleep*-.012+.004*breath+.012*pulse(t,7.91,.25))
  spot(c,x-25,y-1,112,22,'#25130dac','#240f0d00')
  spot(c,x-39,455,64,14,'rgba(37,17,12,'+asleep*.77+')','#29170f00')
  c.save()
  c.translate(x,y);c.scale(.722,.722)
  head(c,p,131+t,0,0,-.05-.258*asleep+.031*lift+.004*breath,low,false,undefined,{
    look:-.89+.1*asleep,down:keys(t,[[0,-.01],[1.2,.17],[3,-.03],[7.8,-.22],[8.52,.12]]),
    blink:Math.max(keys(t,[[0,.05],[.73,.31],[1,.62],[1.32,.1],[1.79,.92],[2.05,.75],[2.41,1],[7.52,1],[7.84,0]]),low?0:blink(t,[8.19],.062)),
    wide:.1+.9*lift,glint:.28+.55*lift,smile:.06+.93*ease(7.97,8.55,t),
    snap:pulse(t,7.51,.15)+.28*pulse(t,4.69,.19),quirk:.26+.45*lift
  })
  c.restore()
}
