import {type C,ease,keys,oval,paint,spot,tint,windowed} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {balcony} from './crossing.ts'

// The edge of the deck, both arms and the resting paws are one painting.
// Separate only the parts that follow the wind and the plane.
const head=new Path2D('M310 0H555V181L515 197L510 208L506 213L499 214L490 211L484 216Q430 214 402 231L399 230L377 228H310Z')
const scarf=new Path2D('M515 211Q537 184 563 181H600V285H534L528 263L521 255L516 246L512 237L514 224Z')
const still=new Path2D()
still.rect(-1,-1,602,452)
still.addPath(head);still.addPath(scarf)

function eye(c:C,t:number,low:boolean){
  const blink=low?0:windowed(t,-2.69,-2.625,-2.59,-2.49)
  const up=keys(t,[[-3.4,0],[-2.25,1.08],[-1.75,.78],[-1.29,.31],[-.69,-.94],[-.1,-.87]])
  paint(c,'M366 140L372 113L385 107Q401 119 394 149L368 153Z',
    tint(c,374,111,377,151,'#ecd7ae','#ffefcf','#fff0d4'))
  const lid=new Path2D()
  lid.moveTo(371,150)
  lid.bezierCurveTo(369,135+blink*15,376,112+blink*35,381,113+blink*34)
  lid.bezierCurveTo(392,115+blink*30,395,138+blink*9,389,146)
  if(blink<.998){
    c.save()
    const mask=new Path2D(lid)
    mask.quadraticCurveTo(380,146,371,150)
    c.clip(mask)
    paint(c,mask,tint(c,375,112,375,148,'#a6a7ae','#fffdf6','#f9f6eb'))
    const x=377.6-.32*up,y=132.2-4.55*up
    oval(c,x,y,5.35,12.81,tint(c,x,y-9,x,y+12,'#0b0807','#341809','#934822'),.27,1.3,'#161218')
    oval(c,x+.42,y-.59,3.95,8.8,'#110c0c',.25)
    oval(c,x+2.48,y-4,1.46,2.48,'#fffdee')
    oval(c,x-.5,y+7,.79,.81,'#fac486')
    c.restore()
  }
  paint(c,lid,null,2.04,'#1b1316')
  if(blink<.6)paint(c,`M381 ${114+blink*32}l-5 -2.8l4.3 4Z`,'#161218')
  paint(c,'M369 152Q378 146 395 146Q378 148 369 152','#312225')
}

function rail(c:C,art:HTMLImageElement|ImageBitmap,h:number,x:number,y:number,k:number,roll:number){
  // Extend the brass rail at its natural interval. Each support moves
  // with the handhold, even as the lens goes right over it.
  const sx=art.width/600,sy=art.height/450
  // The left end is higher when the deck banks. Continue the upright
  // below the bottom of the painting even on a cinema-wide display.
  const extra=Math.max(0,(h-y+x*Math.tan(roll))/(k*Math.cos(roll))-448)
  function lower(){
    if(extra>0)c.drawImage(art,0,441*sy,189*sx,8*sy,0,449,189,extra+2)
    c.drawImage(art,0,329*sy,189*sx,28*sy,-.46,416,189.9,12)
  }
  for(let n=0;n*189<x/k+190;n++){
    c.save()
    c.translate(-189*(n+n%2)+.35,0)
    c.scale(n%2?1:-1,1)
    lower()
    c.drawImage(art,0,323*sy,189*sx,127*sy,-.46,323,189.9,127)
    c.restore()
  }
  lower()
  c.save();c.translate(189,0);lower();c.restore()
  c.drawImage(art,0,329*sy,69*sx,28*sy,377,416,69,12)
}

export function passenger(c:C,w:number,h:number,time:number,image:HTMLImageElement,low:boolean){
  const t=low?-1.93:time
  const {x,y,k,roll}=balcony(w,h,t)
  const art=source(image)
  c.save();c.translate(x,y);c.rotate(roll);c.scale(k,k)
  const draw=(p:Path2D)=>{
    c.save();c.clip(p,'evenodd');c.drawImage(art,0,0,600,450);c.restore()
  }
  rail(c,art,h,x,y,k,roll)
  draw(still)
  c.save();c.translate(511,225);c.rotate(.069*Math.sin(6.8*t)+.033*Math.sin(10.8*t))
  c.translate(-511,-225);draw(scarf);c.restore()
  // Behind the scarf. Flex only at the neck, leaving the elbows planted.
  paint(c,'M390 208Q401 217 402 232Q441 212 491 216L503 192Z',tint(c,402,216,448,218,'#bdb0ad','#514548','#241e21'),1.7,'#1c1318')
  const tilt=keys(t,[[-3.3,.007],[-2.42,.075],[-1.89,.126],[-1.37,.043],[-.71,-.123],[.24,-.126]])
  c.save();c.translate(448,215+1.1*Math.sin(t*4.4));c.rotate(tilt);c.translate(-448,-215)
  draw(head);eye(c,t,low);c.restore()
  c.globalCompositeOperation='screen'
  spot(c,326,138,146,160,'#ffb66743','#ffca6b12','#ffd68800')
  c.restore()
}

// We return here after dark. The view is over his shoulder. He follows
// the scan, then lifts his chin a beat after the glass picks out the flaw.
const nape=new Path2D('M300 0H550V194H503L492 204L488 210L480 211L472 209L465 210L459 214Q428 208 388 225L354 225H300Z')
const ribbon=new Path2D('M487 215Q516 187 571 192V280H520L506 263L488 249L484 239L489 232Z')
const leaning=new Path2D()
leaning.rect(-1,-1,602,452)
leaning.addPath(nape);leaning.addPath(ribbon)
export function onWatch(c:C,w:number,h:number,t:number,image:HTMLImageElement,tall:boolean){
  const rise=ease(192.14,194.38,t)
  if(!rise)return
  const art=source(image)
  const k=Math.min(w*(tall?.00159:.000744),h*(tall?.000946:.001138))*(1+.029*ease(194,200,t))
  const x=w-588*k,y=h-k*(444-436*(1-rise))
  c.save();c.translate(x,y);c.scale(k,k)
  const draw=(mask:Path2D)=>{
    c.save();c.clip(mask,'evenodd');c.drawImage(art,0,0,600,450);c.restore()
  }
  rail(c,art,h,x,y,k,0)
  draw(leaning)
  paint(c,'M385 209L390 228Q439 214 484 222L483 198Z','#211d24',1.48,'#18131c')
  const nod=keys(t,[[192.2,.105],[195.59,-.053],[195.88,-.054],[196.45,.022],[197.16,-.024],[200,-.012],[200.55,.094]])
  c.save();c.translate(432,215+1.86*Math.sin(3.15*t));c.rotate(nod);c.translate(-432,-215)
  draw(nape);c.restore()
  c.save();c.translate(482,225);c.rotate(.079*Math.sin(4.98*t)+.037*Math.sin(9.85*t))
  c.translate(-482,-225);draw(ribbon);c.restore()
  c.globalCompositeOperation='screen'
  spot(c,341,188,127,155,'#69dfff42','#76b6ff00')
  c.restore()
}
