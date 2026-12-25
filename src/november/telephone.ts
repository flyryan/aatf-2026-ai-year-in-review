import {type C,oval,paint,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {dissolve,metal,rule,shine,track} from './crossing/stage.ts'
import type {Art} from './art.ts'
import {whole} from '../stage/whole.ts'

// The forks belong to the stationary half. The cord keeps its last
// turn on the desk and unbends only above that turn.
const base='M18 420L112 420Q138 440 166 424L187 416L183 453H332L388 422L395 356L402 277Q403 262 413 264H443Q454 261 456 273L462 304L476 309H625L642 304L648 273Q650 262 660 264H688Q699 262 699 277L709 347L716 442H748L757 458H936V966H18Z'
const receiver='M147 320L167 220L460 142H830L941 248V456H764L719 412L713 322Q713 294 683 294H416Q389 294 383 305L386 374L377 413L343 450H183L182 353L164 360L152 354Z'
const prongs='M396 327L400 273Q401 262 412 263H443Q454 262 455 272L463 329H635L648 272Q650 262 661 263H688Q699 263 701 277L705 327V373H396Z'

export const receiverLift=(t:number)=>track(t,[
  [0,0],[.74,0],[.8,5,157],[1.25,93],[1.41,88],[1.57,89],
  [5.31,89],[5.65,52,-258],[5.83,0,-236],[5.881,2.1],[5.965,0],[8,0]
])
function wire(c:C,lift:number){
  c.lineCap='round'
  const curve=new Path2D()
  curve.moveTo(160,340-lift)
  curve.bezierCurveTo(119,362-lift,97,423,148,419)
  curve.bezierCurveTo(167,418,166,402,133,413)
  paint(c,curve,null,18,'#151a16')
  paint(c,curve,null,12,tint(c,103,353-lift,145,412,'#536548','#32432a','#1c2c24'))
  c.translate(-3,-1)
  paint(c,curve,null,3.1,tint(c,96,346-lift,153,427,'#cabb83','#7b8960','#24402d'))
}

function lifters(c:C,lift:number){
  for(const x of [427,673]){
    const bronze=tint(c,x-15,0,x+15,0,...metal)
    rule(c,x-15,283-lift,30,lift+31,4,bronze,3)
    rule(c,x-23,284-lift,46,17,6,tint(c,x-23,0,x+23,0,...metal),3)
    rule(c,x-21,260,42,40,9,bronze,3)
  }
}
function handset(c:C,im:CanvasImageSource,lift:number){
  c.save()
  c.translate(0,-lift)
  c.clip(new Path2D(receiver))
  c.drawImage(im,0,0,1024,1024)
  // Continue the rolled lip of the grip behind the stationary forks.
  const enamel=new Path2D('M378 249H725L713 308Q710 292 680 292H420Q392 292 383 304Z')
  paint(c,enamel,tint(c,0,249,0,294,'#19332900','#193329e6','#122820','#101f1c','#172f26','#081818'))
  paint(c,new Path2D('M390 298Q398 292 420 292H680Q699 292 711 298'),null,4,'#0e1516')
  c.restore()
}

function lamps(c:C,t:number){
  const on=windowed(t,1.53,1.69,5.3,5.79)
  const read=windowed(t,4.53,4.71,5.22,5.67)
  dissolve(c,on,()=>{
    spot(c,549,716,143,88,'#ffe28a88','#ffbe413b','#ffbe4100')
    oval(c,549,716,18,15,tint(c,549,697,549,731,'#ffac36','#fffbaf','#ffdf67'))
    shine(c,546,712,72,pulse(t,1.65,.217),-.09)
  })
  dissolve(c,read,()=>{
    oval(c,549,716,18,15,tint(c,549,697,549,731,'#298c74','#c9fff0','#30cca9'))
    spot(c,548,716,186,131,'#bcffedbf','#73ecb640','#33cc9900')
    shine(c,545,713,83,pulse(t,4.64,.206),-.12)
  })
}

// A fixed point on the desk, to the left of the nameplate holder.
export const phone={x:457,y:660,k:.202}
export function telephone(c:C,t:number,a:Art){
  const lift=receiverLift(t)
  c.save()
  c.translate(phone.x,phone.y)
  c.scale(phone.k,phone.k)
  c.transform(1,.04,0,1,0,0)
  c.translate(-550,-862)
  spot(c,512,839,507,127,'#180d0ce3','#2412199a','#190d1000')
  spot(c,146,797,171,65,'#241619fc','#170e1387','#190d1000')
  c.save()
  const coil=new Path2D('M230 716C238 825 74 853 68 761Q62 692 200 620')
  c.shadowColor='#20100ce6';c.shadowBlur=10
  paint(c,coil,null,47,'#1d0c11ac')
  c.restore()
  whole(c)
  for(const x of [336,761])spot(c,x,863,108,21,'#100915fa','#180e0dc4','#1e0b0700')
  const im=source(a.switchboard)
  c.save()
  c.clip(new Path2D(base))
  c.drawImage(im,0,0,1024,1024)
  c.restore()
  lifters(c,lift)
  c.save();wire(c,lift);c.restore()
  handset(c,im,lift)
  c.save()
  c.clip(new Path2D(prongs))
  c.drawImage(im,0,0,1024,1024)
  c.restore()
  lamps(c,t)
  shine(c,490,388,51,pulse(t,2.24,.31),-.43)
  c.restore()
}
