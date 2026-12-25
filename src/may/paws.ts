import {source} from '../overture/plates.ts'
import {type C,type Point,ease,mix,oval,paint,sheet,spot,tint} from '../overture/paint.ts'
import {position,commandMotion,weight,type Pose,type Finger,type Key} from './keyboard.ts'
import {drawRoom} from './typingFrame.ts'
import {emptied} from '../overture/kept.ts'

const ink='#110e12'
// The two arms cross in projection. The rear one disappears behind the
// chest, the nearer one meets the shoulder just under the red scarf.
const desk=new Path2D('M340 442 L545 380 L668 340 L700 349 Q681 369 691 382 Q684 393 686 426 L719 472 L721 540 L667 560 L373 559 Z')
const rearLimit=new Path2D('M285 349 H680 L692 384 Q684 403 687 426 L680 438 L657 464 L712 521 L638 553 H300 Z')
let behind=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
function drawBoard(c:C,image:HTMLImageElement){
  let insert=behind.get(image)
  if(!insert){
    const layer=sheet(810,460)
    layer.scale(2,2);layer.translate(-328,-334)
    layer.clip(desk);layer.drawImage(source(image),0,0,1000,562.5)
    layer.globalCompositeOperation='destination-in'
    layer.fillStyle=tint(layer,0,541,0,559,'#000','#000c','#0000')
    layer.fillRect(328,334,405,230)
    insert=layer.canvas
    behind.set(image,insert)
  }
  c.drawImage(insert,328,334,405,230)
}

export function keys(c:C,t:number,image:HTMLImageElement,contacts:Key[]){
  c.save()
  drawBoard(c,image)
  for(const key of contacts){
    const f=weight(t,key)
    if(f<.005)continue
    const space=key.width===115
    const x=space?533.4:key.width===40?411:key.x,y=space?464:key.width===40?487:key.y
    // The sloped white caps sink into their bezels along the vertical.
    const a=key.width/2,b=key.width*.136
    const cap=new Path2D()
    cap.moveTo(x-a-4,y+b-3.8)
    cap.lineTo(x+a-4,y-b-3.8)
    cap.lineTo(x+a+5,y-b+3.8)
    cap.lineTo(x+a+5,y-b+7.3)
    cap.lineTo(x-a+4,y+b+7.3)
    cap.closePath()
    c.save();c.clip(cap)
    c.fillStyle='#563f28';c.fillRect(x-a-6,y-b-5,key.width+13,b*2+14)
    c.translate(0,1.65*f)
    const k=image.width/1000
    c.drawImage(source(image),(x-a-6)*k,(y-b-4)*k,(key.width+13)*k,(2*b+14)*k,x-a-6,y-b-4,key.width+13,2*b+14)
    c.restore()
  }
  c.restore()
}

// Start at a fixed knuckle, curl the pad down towards its individual
// key and tuck the return curve under the palm. Far digits go on first.
function pads(c:C,p:Pose){
  const near=p.hand==='left'
  function pad(name:Finger,ax:number,ay:number,size:number){
    const {x,y,press}=p.fingers[name]
    const a=ax+p.x,b=ay+p.y
    const high=Math.min(y-15,b-5)-2*press
    const tip=new Path2D()
    tip.moveTo(a+12,b+9)
    tip.bezierCurveTo(a-5,b-8,x+8,high-9,x-6,y-size*1.66)
    tip.bezierCurveTo(x-size*1.48,y-size*.68,x-size*.73,y+1,x+2,y)
    tip.bezierCurveTo(x+15,y,x+15,b+10,a+17,b+28)
    paint(c,tip,tint(c,x,high,x,y,'#6e5744','#584a3e','#453b33','#322c2b','#241e20'),1.93,ink)
    const rim=new Path2D()
    rim.moveTo(x-2,y-size*1.55)
    rim.quadraticCurveTo(x+12,high-5,a,high+6)
    rim.quadraticCurveTo(x+12,high-2,x-2,y-size*1.55)
    c.save();c.clip(tip);paint(c,rim,'#ffe5ad3c');c.restore()
  }
  if(near){
    pad('thumb',540,441,8)
    pad('index',538,432,9)
    pad('middle',518,433,10)
  }else{
    pad('outside',625,390,8)
    pad('middle',611,391,9)
  }
}

export function rear(c:C,p:Pose){
  pads(c,p)
  const {x,y,elbow:[u,v],fingers:{thumb:t,index:f}}=p
  const arm=new Path2D()
  arm.moveTo(761+u,410+v)
  arm.bezierCurveTo(704+u,395+v,677+x,409+y,655+x,405+y)
  arm.bezierCurveTo(631+x,395+y,621+x,385+y,602+x,392+y)
  arm.bezierCurveTo(586+x,390+y,f.x-10,f.y-24,f.x-8,f.y-9)
  arm.bezierCurveTo(f.x-10,f.y-3,f.x-6,f.y+1,f.x+2,f.y)
  arm.bezierCurveTo(f.x+15,f.y-2,598+x,402+y,612+x,423+y)
  arm.bezierCurveTo(599+x,425+y,t.x-7,t.y-15,t.x-8,t.y-7)
  arm.bezierCurveTo(t.x-9,t.y+3,t.x+3,t.y+1,t.x+10,t.y)
  arm.bezierCurveTo(621+x,448+y,637+x,449+y,648+x,442+y)
  arm.bezierCurveTo(674+x,451+y,726+u,466+v,762+u,465+v)
  paint(c,arm,tint(c,611+x,393+y,609+x,449+y,'#635140','#413834','#3d3633','#332e30','#161820'),2.06,ink)
  c.save();c.clip(arm)
  const dark=new Path2D()
  dark.moveTo(f.x-13,f.y-13)
  dark.bezierCurveTo(f.x+6,f.y+2,592+x,399+y,619+x,425+y)
  dark.lineTo(602+x,f.y+10);dark.lineTo(f.x-17,f.y+7)
  dark.moveTo(t.x-12,t.y-8)
  dark.bezierCurveTo(t.x+5,t.y-1,624+x,433+y,642+x,433+y)
  dark.lineTo(696+x,420+y);dark.lineTo(695+x,466+y)
  dark.lineTo(t.x-15,t.y+9)
  paint(c,dark,tint(c,615+x,403,689+x,403,'#15141c61','#15141c4a','#15141c00'))
  const rim=new Path2D()
  rim.moveTo(f.x-4,f.y-13)
  rim.quadraticCurveTo(586+x,395+y,603+x,400+y)
  rim.quadraticCurveTo(584+x,400+y,f.x-4,f.y-13)
  paint(c,rim,'#f7c78454')
  const inlay=new Path2D()
  inlay.moveTo(656+x,411+y);inlay.lineTo(666+x,414+y)
  inlay.lineTo(669+x,411+y);inlay.lineTo(680+x,411+y)
  inlay.lineTo(696+u,407+v)
  paint(c,inlay,null,1.54,'#e5dbc166')
  c.restore()
}

export function fore(c:C,p:Pose){
  pads(c,p)
  const {x,y,elbow:[u,v],fingers:{outside:f}}=p
  const point=(a:number,b:number,f:number):Point=>[a+mix(x,u,f),b+mix(y,v,f)]
  const upper=(a:number,b:number,f:number):Point=>[a+u*f,b+v*f]
  const arm=new Path2D()
  arm.moveTo(735,381)
  arm.bezierCurveTo(711,400,...upper(690,428,.61),651+u,466+v)
  arm.bezierCurveTo(...point(634,461,.81),...point(583,466,.26),567+x,456+y)
  const bend=ease(-2,18,f.y-469-y)
  arm.bezierCurveTo(550+x,434+y,534+x,434+y,513+x,441+y)
  arm.bezierCurveTo(493+x-20*bend,440+y-7*bend,f.x-10-4*bend,f.y-24-13*bend,f.x-10,f.y-10)
  arm.bezierCurveTo(f.x-12,f.y-2,f.x-2,f.y+2,f.x+8,f.y-.5)
  arm.bezierCurveTo(f.x+19,f.y-2-bend*7,494+x,467+y-bend*4,507+x,475+y)
  arm.quadraticCurveTo(525+x,494+y,544+x,495+y)
  arm.bezierCurveTo(...point(583,511,.3),...point(617,536,.62),666+u,541+v)
  arm.lineTo(661+u,545+v)
  arm.quadraticCurveTo(670+u,546+v,682+u,538+v)
  arm.lineTo(676+u,547+v)
  arm.quadraticCurveTo(689+u,545+v,695+u,536+v)
  arm.lineTo(694+u,541+v)
  arm.bezierCurveTo(...upper(719,513,.67),...upper(775,477,.08),785,462)
  const lamp=tint(c,636+u,465+v,621+u,539+v,'#50443a','#413b39','#333033','#23232d','#1e202b')
  paint(c,arm,lamp,2.17,'#100d10')
  c.save();c.clip(arm)
  spot(c,731,406,88,96,'#675444','#473e39','#332f32c9','#28272b00')
  spot(c,507+x,478+y,97,65,'#403633','#382f2e99','#16131d00')
  const gloss=new Path2D()
  gloss.moveTo(f.x-4,f.y-13)
  gloss.quadraticCurveTo(490+x-17*bend,440+y-6*bend,510+x-13*bend,448+y-2*bend)
  gloss.quadraticCurveTo(489+x-14*bend,446+y-6*bend,f.x-4,f.y-13)
  paint(c,gloss,'#fbd8a332')
  const palm=new Path2D()
  palm.moveTo(f.x-13,f.y-12)
  palm.bezierCurveTo(f.x+10,f.y+3,499+x,454+y,520+x,472+y)
  palm.bezierCurveTo(538+x,489+y,...point(600,488,.26),...point(630,524,.78))
  palm.lineTo(610+x,556+y);palm.lineTo(f.x-13,515+y)
  paint(c,palm,tint(c,529+x,450+y,595+x,456+y,'#15151f87','#15151f3d','#15151f00'))
  const cuff=new Path2D()
  cuff.moveTo(542+x,456+y)
  cuff.bezierCurveTo(...point(578,479,.28),...point(617,474,.58),659+u,472+v)
  cuff.bezierCurveTo(...point(623,486,.68),...point(580,472,.39),551+x,472+y)
  paint(c,cuff,tint(c,550+x,450+y,650+u,487+v,'#f6c68600','#f7c78d22','#fbe7bb04'))
  const underside=new Path2D()
  underside.moveTo(541+x,488+y)
  underside.bezierCurveTo(...point(607,506,.32),...point(639,527,.8),671+u,523+v)
  underside.lineTo(680+u,516+v);underside.lineTo(675+u,527+v)
  underside.bezierCurveTo(...upper(713,505,.73),749,465,784,453)
  underside.lineTo(810,557);underside.lineTo(512,560)
  paint(c,underside,'#11131f5e')
  const circuit=(points:Point[],wide=1.72)=>{
    const trace=new Path2D()
    for(const pt of points)trace.lineTo(...pt)
    const [sx,sy]=points[0],end=points.at(-1)!
    paint(c,trace,null,wide,tint(c,sx,sy,...end,'#e6d8c097','#d9ccb283','#b8b3a74d'))
    oval(c,sx,sy,wide*1.75,wide*1.75,'#48413e',0,wide,'#e0d5ba9e')
  }
  for(const row of [0,1,2]){
    const a=591-7*row,b=475+6*row,level=.33-row*.051
    circuit([point(a,b,level),point(a+18,b+5,level+.17),point(a+24,b+13,level+.25),point(a+51,b+18,level+.53)])
  }
  c.restore()
}

export function shadow(c:C,p:Pose){
  const [x,y]=p.joints.wrist
  c.save()
  c.translate(x-31,y+22-p.press*4);c.rotate(.16)
  spot(c,0,0,99,32,'#210f08ca','#311c13a8','#20141200')
  c.restore()
  for(const f of Object.values(p.fingers)){
    spot(c,f.x+3,f.y+5,17,6+3*(1-f.press),'#2511098c','#230e0800')
  }
}

let shoulders=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
emptied(()=>{behind=new WeakMap();shoulders=new WeakMap()})
export function sleeve(room:HTMLImageElement){
  let layer=shoulders.get(room)
  if(!layer){
    const c=sheet(390,380)
    c.scale(2,2);c.translate(-630,-338)
    drawRoom(c,room)
    c.globalCompositeOperation='destination-in'
    c.fillStyle=tint(c,664,484,715,444,'#0000','#0007','#000')
    c.fillRect(630,338,195,190)
    layer=c.canvas
    shoulders.set(room,layer)
  }
  return layer
}

export function typeCommand(c:C,t:number,image:HTMLImageElement,room:HTMLImageElement,action=commandMotion){
  const left=position(t,'left',action),right=position(t,'right',action)
  keys(c,t,image,action.contacts)
  c.save();c.clip(rearLimit)
  shadow(c,right)
  rear(c,right)
  shadow(c,left)
  spot(c,606+left.elbow[0],514+left.elbow[1],114,37,'#210f0ba8','#200d0800')
  c.restore()
  fore(c,left)
  c.save()
  c.clip(new Path2D('M690 431 Q706 403 743 376 L781 360 L812 439 L792 468 Q758 485 722 517 L655 502 L650 470Z'))
  c.drawImage(sleeve(room),630,338,195,190)
  c.restore()
}
