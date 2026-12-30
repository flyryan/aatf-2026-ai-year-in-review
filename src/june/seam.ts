import {source} from '../overture/plates.ts'
import {type C,TAU,ease,mix,oval,paint,spot,tint,type,windowed} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {dolly,lens,shot} from '../march/camera.ts'
import {globeFrame} from './globe.ts'
import {surround,wide} from './camera.ts'
import {hands} from './hands.ts'
import {cues,stitchAt,windowOffset} from './timing.ts'
import type {JuneArt} from './art.ts'

const steel=['#292723','#7d7567','#eee8d7','#ada28e','#4b4a49','#292a2c']
const wire='#ebd7ab'
const stitch=12.4,plate=603

// The needle and the feed share the same shaft and the same contacts
// as the mechanical sounds. The thread leaves the eye above the foot.
export function sewingAt(t:number){
  const clock=stitchAt(t)
  const turn=clock.i+clock.phase
  const foot=1-ease(69.23,69.69,t)+clock.raised
  const arrange=1-ease(68.05,68.8,t)+.29*(1-ease(69.01,69.4,t))
  const draw=ease(76.25,76.97,t),out=ease(77.32,78.51,t)
  const x=300-72*draw-214*out-32*arrange-13*ease(79,79.46,t)
  const y=plate+22*draw+101*out+39*arrange
  return {...clock,tip:547+62*clock.depth-8*clock.raised,turn,foot,x,y}
}

function thread(c:C,d:string,w=1.64){
  paint(c,d,null,w+1.26,'#251c1a93')
  paint(c,d,null,w,wire)
}

// The handwheel is a tilted circle behind the motor. Turn its spokes
// on that plane with the hub hidden behind the casting.
function wheel(c:C,turn:number){
  c.save()
  c.clip(new Path2D('M705 36H943V388H784L778 337L774 319L772 288L766 239L756 217L751 201L742 187L717 167L691 159Z'))
  c.translate(795,230);c.scale(.738,1)
  oval(c,0,0,106,106,'#14222a',0,2.4,'#231c17')
  c.save();c.rotate(TAU*turn)
  for(let i=0;i<5;i++){
    c.rotate(TAU/5)
    paint(c,'M-17 -7L-7 -79Q-7 -105 -28 -105H27Q6 -98 8 -78L20 -7Z','#374345',3,'#0c151d')
    paint(c,'M-11 -19L-4 -89',null,2.3,'#82918d')
  }
  c.restore()
  oval(c,0,0,104,104,'#00000000',0,6.6,'#253339')
  oval(c,0,0,109,109,'#00000000',0,2.8,'#ada58c')
  c.fillStyle=tint(c,0,-102,0,96,'#f8eac31c','#10172000','#05111d88')
  c.beginPath();c.arc(0,0,103,0,TAU);c.fill();c.restore()
}

function cotton(c:C,turn:number){
  c.save();c.translate(672,126)
  const spool=tint(c,-34,0,34,0,...steel)
  oval(c,0,12,37,9,spool,0,1.84,'#33251d')
  c.fillStyle=tint(c,-29,0,29,0,'#756351','#f3e2b8','#d9c395','#8a7556')
  c.fillRect(-29,-37,58,49)
  for(let j=0;j<13;j++)paint(c,'M-28 '+(j*3.67-34)+'q23 5 56 1.3',null,1.42,'#46372252')
  oval(c,0,-37,36,8.59,spool,0,1.85,'#392b24')
  oval(c,0,-38,7,4,'#221c17')
  c.fillStyle=spool;c.fillRect(-4,-52,8,14)
  c.restore()
  const slack=6.5*Math.sin(turn*TAU)
  thread(c,'M643 '+(104+3*Math.cos(turn*1.54))+'Q551 '+(126+.39*slack)+' 485 135L355 249L358 316L371 338')
  thread(c,'M365 360Q372 411 345 398L334 397Q318 '+(422+slack)+' 300 468')
  for(const [x,y] of [[485,135],[355,249],[345,398]]){
    oval(c,x,y,5.52,5.52,'#17191900',0,2.7,'#baac8e')
    oval(c,x+1.1,y-1,2.1,1.49,'#fff7dd')
  }
}

function cloth(c:C,t:number,state:ReturnType<typeof sewingAt>){
  // In cloth space the diagonal runs away from us into the machine.
  // Material and every completed stitch advance in the same transform.
  const {x,y,run}=state
  c.save();c.translate(x,y);c.transform(1,-.208,.93,.544,0,0)
  const travel=run*stitch
  const at=travel*.023
  const d=6.4*Math.sin(at)+3.1*Math.sin(t*1.81)
  const rear=-29-travel
  const shape='M-1700 '+(rear+121)+' Q-811 '+(rear-42)+' -513 '+(rear-4)+
    ' C-308 '+(rear+31)+' -284 '+(rear-42)+' -193 '+(rear-17)+
    ' Q-105 '+(rear+4)+' 74 '+rear+'L79 0Q81 94 105 195Q'+(116+d)+' 254 101 348L56 3100H-1700Z'
  c.save();c.translate(-4,10)
  paint(c,shape,'#0b101493',7,'#120d1157');c.restore()
  paint(c,shape,tint(c,-527,-104,171,252,'#37282a','#833d34','#a95c46','#6a2d27','#452328'),3.8,'#321b1b')
  c.clip(new Path2D(shape))
  // Broad ridges give the fabric weight. The fine weave travels under
  // the needle and the sheen of the overhead lamp stays on the table.
  const ridges=new Path2D('M-1900 610C-1290 330 -731 63 -324 148C-498 137 -600 214 -871 318Q-1400 520 -1900 710Z')
  c.save();c.translate(.54*d,-.23*travel)
  for(const offset of [175,330,480]){
    c.save();c.translate(-.62*offset,offset)
    paint(c,ridges,tint(c,0,74,0,265,'#c5947110','#fd98640d','#ffb38150','#66351d12'))
    c.translate(0,51);paint(c,ridges,'#38131156');c.restore()
  }
  c.restore()
  for(let j=0;j<6;j++){
    c.save()
    const u=-569+j*104+rand(j+22)*51
    c.translate(u,-173);c.rotate(.084*(rand(j*939)-.52)+d*.0033)
    const fold=new Path2D('M47 -180C-89 101 -62 154 -12 317Q36 421 -17 750C61 525 54 344 12 218Q-23 76 47 -180Z')
    paint(c,fold,tint(c,0,-174,0,569,'#24141c12','#250c125a','#230c147c','#250d1615'))
    c.translate(17,0)
    paint(c,fold,tint(c,0,-212,0,514,'#c9866802','#f9ac6946','#ffa7783c','#ff87530a'))
    c.restore()
  }
  c.save();c.translate(0,-travel)
  // Printed diamonds and fine cross threads stay attached to the moving
  // textile. A few short loose fibres follow the raw edge past the foot.
  for(let j=-2;j<146;j++){
    const y=10*j
    const line=new Path2D()
    line.moveTo(-1120,y+37);line.quadraticCurveTo(-412,y-19,102,y+2)
    paint(c,line,null,j%5===0?2.43:1.44,j%5===0?'#e6b17727':'#ebad770f')
  }
  for(let i=-18;i<=1;i++){
    const x=i*59+7
    paint(c,'M'+x+' -51l-9 580l18 871',null,1.4,'#f0ae7b26')
    for(let j=0;j<14;j++){
      const y=j*79+17+39*(i&1)
      const u=x+29+6*Math.sin((y-travel)*.016-.63*i)
      if(u>103||u+y-travel< -1420)continue
      const a=y+11*Math.cos(i)
      const d=new Path2D()
      d.moveTo(u,a-11);d.lineTo(u+7,a);d.lineTo(u,a+11);d.lineTo(u-7,a);d.closePath()
      paint(c,d,'#43172457',1.1,'#edb4808d')
      oval(c,u,a,2.5,3.77,'#ffc18563')
    }
  }
  paint(c,'M-277 -16Q-138 4 77 -22',null,4.3,'#230f1864')
  for(let j=-1;j<Math.ceil(run);j++){
    // Leading end is fixed to the strand through the eye while the
    // cloth advances. No continuous line slides over the textile.
    const v=stitch*j,end=Math.min(v+10.33,travel)
    if(end>v)thread(c,'M0 '+v+'q-1.2 4.5 0 '+(end-v),2.8)
    oval(c,0,v,2.4,3.4,'#39141493')
  }
  c.restore()
  paint(c,'M50 -390L55 -173L62 -46Q63 94 88 195Q104 281 76 426',null,4,'#401e1f8b')
  paint(c,'M46 -390L51 -173L58 -46Q59 94 84 195Q100 281 72 426',null,4,'#dc806047')
  spot(c,32,-8,162,127,'#ffcc831f','#f3b76700')
  c.restore()
}

function presser(c:C,t:number,s:ReturnType<typeof sewingAt>){
  const {tip,foot,x,y}=s
  const v=plate-foot*24
  spot(c,292,607,88,23,'#211a1688','#1c0f0c00')
  const dark='#242223'
  c.fillStyle=tint(c,266,0,285,0,...steel)
  c.fillRect(266,448,19,v-464)
  c.save();c.translate(276,v-17)
  paint(c,'M-15 -44H16V-11L36 9L48 8L67 18L63 26L30 31L-15 5Z',tint(c,-4,-42,51,26,...steel),2.37,dark)
  paint(c,'M-14 -15H9L11 -4L52 20L40 26L-14 1Z',tint(c,0,-6,0,14,...steel),1.7,dark)
  oval(c,-5,-31,6,8,'#868278',0,1.72,dark)
  paint(c,'M-9 -29L-1 -34',null,2.37,dark)
  c.restore()
  // Thread trails the fabric after the lever rises. The short loose end
  // stays in the eye when the finished piece is pulled out of frame.
  const release=ease(cues.thread,cues.thread+.18,t)
  const ex=mix(x,281,release),ey=mix(y,tip+28,release)
  const eye=Math.min(tip-4,plate-1)
  thread(c,'M300 '+eye+'Q'+((300+ex)/2-9*foot)+' '+((eye+ey)/2+12*foot)+' '+ex+' '+ey,1.9)
  if(release>0)thread(c,'M'+x+' '+y+'q34 2 62 -13',2.52)
  c.save()
  c.clip(new Path2D('M215 411H435V604H215Z'))
  c.fillStyle=tint(c,292,0,309,0,...steel)
  c.fillRect(292,441,17,tip-491)
  paint(c,'M298 '+(tip-43)+'v30l2 13l2 -13v-30Z',tint(c,297,0,303,0,...steel),1.31,'#372523')
  c.save();c.translate(300,tip-51)
  paint(c,'M-13 -13H12L18 -2V11H-13Z',tint(c,-13,-12,17,3,...steel),2.13,dark)
  oval(c,9,-2,8.22,7.4,'#494946',0,1.36,'#1a1816')
  paint(c,'M4 -4L12 -1',null,1.8,'#dad3bf')
  c.restore()
  thread(c,'M300 465L288 '+(tip-46)+'L301 '+(tip-4),1.31)
  c.restore()
}

// From the same camera position, the handwheel occupies the space
// just vacated by the globe's graduated ring. Follow the rim back to
// the needle and come to rest before the pedal goes down.
export function handwheelFrame(w:number,h:number,t:number){
  const f=globeFrame(w,h,t+windowOffset)
  return shot(w,h,795,230,f.width*109/213,(694-f.left)/f.width,(274-f.top)*w/(f.width*h))
}

// The view comes to rest on the two hands. A wide picture looks a little lower
// than an upright one, which shows the cloth down to the sleeves anyway.
export function sewingFrame(w:number,h:number,t:number,low=false){
  const closer=ease(68.2,75.67,t)-.28*ease(76,79.2,t)
  const upright=w/h<1.12,k=1-(upright?.17:.1)*closer
  // The squarer a picture, the less room the headline leaves beside it.
  const square=upright?0:Math.max(0,Math.min(1,(1.7-w/h)/.36))
  const lower=ease(68.2,73.4,t)-.28*ease(76,79.2,t)
  const end=wide(w,h,451-(upright?112:131-5*square)*closer,392+(upright?57*closer:166*lower),(1560+130*square)*k,1073*k,.693,.522)
  const f=low||t>=69.71?end:dolly(handwheelFrame(w,h,t),end,795,230,ease(67.97,69.71,t))
  // Track right past the stationary machine as the window enters.
  if(!low)f.left+=.27*f.width*ease(78.82,80.58,t)
  return f
}
// What the camera on her forehead records. Both hands stay inside its frame.
export function finderFrame(w:number,h:number){
  const small=w/h<1.12,wider=Math.min(1,(w/h-4/3)/(2.16-4/3))
  return {left:w*(small?.045:Math.max(.408,.385+.06*wider)),top:h*(small?.415:.085),right:w*.968,bottom:h*(small?.91:.95)}
}
const stillAt=(t:number)=>t<cues.tally?71.93:74.94
// The recording ends with the seam, as she pulls the cloth out.
const recorded=(t:number)=>windowed(t,cues.tally-.022,cues.tally+.06,77.3,77.6)
// The corners and the red light go over the headline's dark ground.
export function recording(c:C,w:number,h:number,t:number,low:boolean){
  const active=recorded(low?stillAt(t):t)
  if(active<=0)return
  const {left,top,right,bottom}=finderFrame(w,h),m=Math.min(w,h),n=.085*m
  c.save();c.globalAlpha*=active
  let d=''
  for(const [x,sx] of [[left,1],[right,-1]])for(const [y,sy] of [[top,1],[bottom,-1]])d+='M'+x+' '+(y+sy*n)+'V'+y+'H'+(x+sx*n)
  paint(c,d,null,m*.0118,'#0d121696')
  paint(c,d,null,m*.0062,'#fff9df')
  const size=.041*m,x=left+.047*m,y=top+.063*m
  oval(c,x+.36*size,y-.36*size,.38*size,.38*size,'#f1483b',0,.07*size,'#63271e')
  type(c,'REC',x+1.08*size+.04*size,y+.04*size,size,'#0d1216b0','600 Jet')
  type(c,'REC',x+1.08*size,y,size,'#fff6e3','600 Jet')
  c.restore()
}

export function factory(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=stillAt(t)
  const s=sewingAt(t)
  const rec=ease(72.52,73.19,t),f=sewingFrame(w,h,t,low)
  c.save();lens(c,f)
  surround(c,a.floor,f,-1041,-565,3185,1365,'#131e25','#202328')
  c.fillStyle='#11202d41';c.fillRect(f.left-1,f.top-2,f.width+3,f.width*h/w+3)
  spot(c,485,608,463,119,'#0c1211d9','#10131000')
  c.drawImage(source(a.machine),0,0,1000,750)
  wheel(c,s.turn)
  cotton(c,s.turn)
  cloth(c,t,s)
  hands(c,t,s,a,w/h)
  presser(c,t,s)
  // Neutral fluorescent light. The workroom stays subdued when the
  // recording indicator comes on.
  c.fillStyle='rgba(21,36,46,'+(.12+.10*rec)+')';c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  c.restore()
  const active=recorded(t)
  if(active>0){
    const {left,top,right,bottom}=finderFrame(w,h),outside=new Path2D()
    outside.rect(0,0,w,h);outside.rect(left,top,right-left,bottom-top)
    c.save();c.globalAlpha=active
    c.fillStyle='#06101a57';c.fill(outside,'evenodd')
    c.restore()
  }
}
