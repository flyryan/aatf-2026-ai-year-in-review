import {source} from '../overture/plates.ts'
import type {PaintBreak} from '../overture/stream.ts'
import {type C,ease,oval,paint,pulse,sheet,spot,tint} from '../overture/paint.ts'
import {watch} from './typingFace.ts'
import {boot,bootFrame,firstPixel,status} from './boot.ts'
import {ceiling,drawRoom} from './typingFrame.ts'
import {command,enter,typedAt,may} from './timing.ts'
import {typeCommand} from './paws.ts'
import {Postcard,still,type Scenery} from './weather.ts'
import {emptied} from '../overture/kept.ts'

export type WinterArt=Scenery&{'typing-room':HTMLImageElement,'empty-keys':HTMLImageElement}
export const glass=new Path2D('M277 145 Q277 132 291 129 C353 117 446 112 501 117 Q511 118 512 137 Q525 220 520 286 C519 296 518 299 504 303 Q410 327 299 330 Q288 330 287 315 Q276 245 277 145 Z')
let cache=new WeakMap<HTMLImageElement,Postcard>()
// It stays: Chrome shrinks a new canvas to the television's coarse picture in another way than one
// that has been drawn for a while.
emptied(()=>{cache=new WeakMap()})
export function postcard(a:WinterArt){
  const image=a['typing-room']
  let movie=cache.get(image)
  if(!movie){
    movie=new Postcard(a)
    cache.set(image,movie)
  }
  return movie
}

// Pull back before the first typing frame, then hold the original shot.
export function room(c:C,w:number,h:number,image:HTMLImageElement,t:number,view=bootFrame(w,h,t)){
  const {k,left,bottom,top}=view
  c.scale(k,k);c.translate(-left,-top)
  const y0=ceiling,y1=ceiling+image.height*1000/image.width
  c.fillStyle='#0f1b28';c.fillRect(left,top,w/k,h/k)
  if(left<0){
    // The front edge of the desk has a steeper slope than the back.
    for(const [y,slope] of [[top-4,.132],[500,.218],[580,.351]]){
      if(y>=bottom)break
      c.save()
      c.beginPath();c.moveTo(2,y);c.lineTo(left-2,y-(left-2)*slope)
      c.lineTo(left-2,bottom+2);c.lineTo(2,bottom+2);c.clip()
      c.transform(1,-slope,0,1,0,0)
      c.drawImage(source(image),0,0,8,image.height,left-1,y0,4-left,y1-y0)
      c.restore()
    }
    c.fillStyle=tint(c,left,0,0,0,'#071726de','#0c192555','#11182200')
    c.fillRect(left,top,-left,h/k)
  }
  drawRoom(c,image)
  if(top<y0){
    c.drawImage(source(image),0,0,image.width,64,0,top-1,1000,y0-top+32.25)
    c.fillStyle=tint(c,0,top,0,y0+42,'#081929','#081929d0','#08192900')
    c.fillRect(left,top,w/k,y0+42-top)
  }
  if(bottom>640){
    c.fillStyle=tint(c,0,601,0,966,'#08152200','#08162452','#071526e9')
    c.fillRect(left,601,w/k,bottom-601)
  }
}

function display(c:C,clip:HTMLCanvasElement|undefined,t:number){
  c.save();c.clip(glass)
  c.fillStyle='#0b1017';c.fillRect(270,108,267,231)
  // Both the picture and the input line follow the tilt of the CRT.
  c.transform(1,-.126,.045,1,274,141)
  if(clip)c.drawImage(clip,-5,-5,253,175)
  const loading=t+may.winter-may.boot
  if(t<0)boot(c,clip,loading)
  c.fillStyle=tint(c,0,0,241,0,'#19223175','#15253500','#13273400','#07132000','#10203000','#0413255e')
  c.fillRect(-2,-6,256,178)
  c.fillStyle=tint(c,0,-5,0,32,'#09122492','#22314300')
  c.fillRect(0,-6,252,40)
  paint(c,'M13 4L42 4L32 40L9 43Z M10 48L31 45L27 65L8 72Z',
    tint(c,17,12,34,71,'#fffce965','#fcf7de29','#eef4ff02'))
  c.fillStyle='#090d14';c.fillRect(-3,169,259,44)
  c.fillStyle='#e5e7cb86';c.fillRect(0,168.4,241,.64)
  if(t<0)status(c,loading)
  const typed=typedAt(t)
  const input=command.slice(0,typed)
  const send=ease(enter,enter+.24,t)
  c.font='600 19.25px Jet, monospace';c.textAlign='left';c.textBaseline='alphabetic'
  const start=121-.5*c.measureText(command).width
  c.fillStyle='#fff8e4';c.fillText(input,start,186.35)
  if(send<1){
    c.globalAlpha*=ease(-2.1,-1.64,t)*(1-send)*(.43+.57*ease(1.56,1.89,t)+(.27-.27*ease(1.56,1.89,t))*Math.cos(t*7))
    c.fillStyle='#ffd176';c.fillRect(start+c.measureText(input).width+1.5,171,1.9,16.3)
  }
  c.restore()
  paint(c,glass,null,1.45,'#10161ecb')
  const signal=pulse(t,enter,.114)
  spot(c,467.5,351,13+signal*11,13+signal*11,'#a4ef7376','#bffa3600')
  oval(c,467.5,351,2.7+signal,2.9+signal,'#c5ff81')
}

// Rasterize the two landscapes separately from the room and its masked
// keyboard and sleeve. The first frame uses the same postcard.
function* pieces(a:WinterArt){
  const set=yield* still(a),image=a['typing-room']
  if(!cache.has(image))cache.set(image,new Postcard(a,set))
  const c=sheet(480,270)
  c.translate(-1320,-362)
  for(const layer of layers(c,2200,1238,0,a)){yield;layer()}
}
export function prepareWinter(a:WinterArt,pause?:PaintBreak){
  if(cache.has(a['typing-room']))return
  const work=pieces(a)
  if(!pause){while(!work.next().done);return}
  return (async()=>{while(!work.next().done)await pause()})()
}

const layers=(c:C,w:number,h:number,t:number,a:WinterArt)=>[
  ()=>room(c,w,h,a['typing-room'],t),
  // The opaque boot screen hides the postcard until its first tile.
  ()=>display(c,t+may.winter-may.boot>firstPixel?postcard(a).frame(t):undefined,t),
  ()=>typeCommand(c,Math.max(t,0),a['empty-keys'],a['typing-room']),
  ()=>watch(c,Math.max(t,0),a['typing-room'],a['empty-keys'],ease(4.5,7.76,t))
]
export function winter(c:C,w:number,h:number,age:number,low:boolean,a:WinterArt){
  const t=low?(age<0?-3.48:age<2?.075:age<4.5?4.08:8.4):age
  c.save()
  for(const layer of layers(c,w,h,t,a))layer()
  c.restore()
}
