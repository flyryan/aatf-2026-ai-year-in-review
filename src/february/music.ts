import {type C, type Paints, spot, tint, paint} from '../overture/paint.ts'
import {unpack} from '../overture/plates.ts'
import {spread,type PaintBreak} from '../overture/stream.ts'
import {mechanism} from './boxMechanism.ts'
import {listen,restingPaw} from './boxListener.ts'
import {popUp,prepareMeadow} from './boxMill.ts'
import {boxFrame} from './lid.ts'
import {mosaic,prepareCard} from './mosaic.ts'
import {emptied} from '../overture/kept.ts'

type Surface=HTMLImageElement|ImageBitmap
let prepared=new WeakMap<HTMLImageElement,ImageBitmap>()
emptied(()=>{prepared=new WeakMap()})

// Decode the three largest surfaces at playback resolution before the cut.
// Keeping the texture uploads out of the first frame avoids a visible hitch.
function* prints(box:HTMLImageElement,card:HTMLImageElement){
  prepareMeadow();yield
  yield* prepareCard(card,c=>{c.drawImage(box,0,0,820,820);lid(c,card)})
}
export async function prepareMusic(stage:HTMLImageElement,box:HTMLImageElement,card:HTMLImageElement,pause?:PaintBreak){
  await spread(prints(box,card),pause)
  if(typeof createImageBitmap!=='function')return
  const surfaces:[HTMLImageElement,number][]=[[stage,1920],[box,1440],[card,880]]
  // Some browsers do the resize on the caller's thread even though
  // createImageBitmap returns a promise. Leave a frame between surfaces.
  for(const [image,resizeWidth] of surfaces){
    if(prepared.has(image)||image.width<=resizeWidth)continue
    if(pause)await pause()
    const resizeHeight=Math.round(image.height*resizeWidth/image.width)
    try{
      const bitmap=await unpack(image,{resizeWidth,resizeHeight,resizeQuality:'high'})
      prepared.set(image,bitmap)
    }catch{ /* The decoded image is already available on older browsers. */ }
  }
}

// Keep the wall rail, table seam and the near edge of the case registered.
// Portrait frames extend the panelling above and the tabletop below them.
export function room(c:C,stage:Surface,left:number,top:number,bottom:number,moving=false){
  const W=1000,H=562.5,srcX=stage.width/W,srcY=stage.height/H
  const x=Math.min(left,0),y=Math.min(top,0),b=Math.max(bottom,H)
  const band=(a:number,h:number,to:number,span:number)=>{
    if(x<0){
      c.drawImage(stage,0,a*srcY,366*srcX,h*srcY,x,to,366-x,span)
      c.drawImage(stage,359*srcX,a*srcY,641*srcX,h*srcY,359,to,641,span)
    }else c.drawImage(stage,0,a*srcY,stage.width,h*srcY,0,to,W,span)
  }
  if(y<0||b>H){
    band(0,185,y,185-y)
    band(178,300,178,300)
    band(471,H-471,471,b-471)
  }else band(0,H,0,H)
  spot(c,664,162,367,320,'#ffba5983','#fd9b2f3b','#ec832500')
  // December's camera goes up and down here: for it both shades come over the first few units.
  if(y<-80){
    c.save();if(moving)c.globalAlpha*=Math.min(1,(-80-y)/24)
    c.fillStyle=tint(c,0,y,0,33,'#0b182bcb','#19223700')
    c.fillRect(x,y,W-x,36-y)
    c.restore()
  }
  if(b>H){
    c.save();if(moving)c.globalAlpha*=Math.min(1,(b-H)/6)
    c.fillStyle=tint(c,0,H-18,0,b,'#27171600','#1c1119d5')
    c.fillRect(x,H-18,W-x,b-H+19)
    c.restore()
  }
}

function lid(c:C,card:Surface){
  c.save()
  const paper=new Path2D('M150 196 L175 165 L444 143 L473 170 L491 330 L469 356 L199 398 L165 373 Z')
  c.clip(paper)
  c.transform(1,-.105,.09,1,141,164)
  c.drawImage(card,-32,-1,419,237)
  c.fillStyle=tint(c,0,0,0,241,'#6d40245c','#ffe3ab12','#fed29c2e','#84482542')
  c.fillRect(-8,-8,365,263)
  for(const [x,y,s] of [[58,39,1],[80,57,.63],[45,123,.53]]){
    c.save();c.translate(x,y);c.scale(s,s)
    paint(c,'M-13 -5 Q-7 -7 0 0 Q5 -5 13 -3 Q4 -3 2 3 L-4 2 L-2 1 Q-7 -4 -13 -5Z','#fff5d9',.58,'#53443d')
    c.restore()
  }
  c.restore()
}

export function cast(c:C){
  c.save();c.clip(new Path2D('M280 429 L940 328 V596 H280Z'))
  spot(c,621,463,282,92,'#291008ee','#2d110e81','#371a1200')
  const shadow='M372 399 L667 327 L875 461 L580 544 L494 533Z'
  for(let i=0;i<9;i++){
    c.save();c.translate(i*4,-i*1.6)
    paint(c,shadow,tint(c,376,405,744,439,'#21100e06','#2c130f2a','#2010112e'))
    c.restore()
  }
  spot(c,623,531,175,19,'#2c100db0','#2d110900')
  c.restore()
}

// Leaves the caller inside the lid frame for its own illuminated insert.
export function casework(c:C,box:Surface,postcard:Surface){
  c.save()
  c.clip(new Path2D('M408 73L742 53L765 288L909 369L912 462L579 551L444 446L446 352L430 335Z'))
  c.drawImage(box,358,2,.731*820,.725*820)
  c.restore()
  c.save()
  c.translate(358,2);c.scale(.731,.725)
  lid(c,postcard)
}

export function drawMusic(c:C,w:number,h:number,t:number,reduced:boolean,p:Paints,
                          stage:HTMLImageElement,box:HTMLImageElement,postcard:HTMLImageElement,carry=false){
  const {time,age,vw,vh,left,top}=boxFrame(w,h,t,reduced,carry)
  const art=(image:HTMLImageElement)=>w/vw>2.2?image:prepared.get(image)??image
  c.save()
  c.scale(w/vw,w/vw);c.translate(-left,-top)
  room(c,art(stage),left,top,top+vh)
  cast(c)
  listen(c,p,time,reduced)
  casework(c,art(box),art(postcard))
  mosaic(c,age,postcard)
  c.restore()
  c.save()
  c.clip(new Path2D('M471 54 H842 L875 371 L589 434 L484 348Z'))
  c.save()
  c.clip(new Path2D('M478 59 H791 V318 L508 371Z'))
  popUp(c,time,p.stock)
  c.restore()
  mechanism(c,Math.min(time,8)+.16*(1-Math.exp(-age/.16)))
  c.restore()
  restingPaw(c,time,reduced)
  c.restore()
}
