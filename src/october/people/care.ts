import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {sat,rand,fract} from '../../stage/math.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {room,sprite,brass,screw,tau,ebony,milk,blue,gilt,windowView} from './stage.ts'

function reader(c:C,im:HTMLImageElement,t:number){
  spot(c,780,581,192,34,'#3b2719b8','#42271400')
  c.save()
  c.translate(614,151)
  c.scale(.562,.562)
  const upper=new Path2D('M245 83H443V216L421 246L369 241L323 252H247Z')
  const arms=new Path2D('M90 280L201 290L233 360L422 394L411 442L289 444L213 419L159 404L118 383Z')
  const rest=new Path2D('M-2 76H520V777H-2Z')
  rest.addPath(upper)
  rest.addPath(arms)
  c.save()
  c.clip(rest,'evenodd')
  sprite(c,im,547)
  c.restore()
  // Pivot from the collar and elbow, leaving the chair and feet still.
  c.save()
  c.translate(361,251)
  c.rotate(.014*Math.sin(t*2.3)-.058*ease(114.58,115.69,t)+.047*ease(115.76,116.83,t))
  c.translate(-361,-251)
  c.clip(new Path2D('M247 74H446V210L424 254L356 253L330 275H244Z'))
  sprite(c,im,547)
  const blink=pulse(t,115.67,.069)
  alpha(c,blink,()=>{
    for(const [x,y,r] of [[297,195,6],[326,191,10]]){
      oval(c,x,y,r,4.5,'#b06c4d')
      edge(c,[x-r+1,y+1],[x+r-1,y],2.2,'#4d271c')
    }
  })
  c.restore()
  c.translate(401,416)
  c.rotate(.005*Math.sin(t*2.8)+.024*pulse(t,114.64,.31)+.016*pulse(t,115.95,.48))
  c.translate(-401,-416)
  c.clip(new Path2D('M88 272L204 286L245 349L433 387L418 453L277 450L218 425L147 414L115 382Z'))
  sprite(c,im,547)
  c.restore()
}

// The three panes, measured on the painted window. Their edges lean a little.
export const panes=[
  [[745.4,116.2],[912.8,112.2],[912.8,167.7],[745.7,170.3]],
  [[745.4,181.2],[824.5,180],[824.4,367.6],[745.7,366.8]],
  [[835.9,179.4],[913.1,178.4],[913.6,367.6],[835.9,367.6]]
]
// Each leaf starts above the glass and ends below it. The bars and the post
// stand in front of it on the way.
export function leaf(i:number,t:number){
  const p=fract(t*(.14+rand(i+13)*.16)+rand(i)+.02)-.02
  return {x:759+rand(i+21)*128+15*Math.sin(p*11+i),y:112+267*p,
    rx:5.5,ry:1.5+Math.abs(Math.sin(p*18+i)),angle:Math.sin(p*15+i)}
}
function leaves(c:C,t:number){
  c.save()
  c.beginPath()
  for(const pane of panes){
    pane.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    c.closePath()
  }
  c.clip()
  for(let i=0;i<10;i++){
    const {x,y,rx,ry,angle}=leaf(i,t)
    oval(c,x,y,rx,ry,i%2?'#cf7326':'#ffba38',angle)
  }
  c.restore()
}

// The trial compared groups at their first consultation. Both hands move
// at the same speed on a 60-minute face. Usual care runs 8 minutes longer.
const usual=33,summary=25,begin=118.2,run=2.7
export function visitAt(t:number){
  const elapsed=usual*sat((t-begin)/run)
  return {usual:elapsed,summary:Math.min(elapsed,summary),card:ease(120.92,121.4,t)}
}

// The board hangs on the back wall from the start, over the painted picture.
// That wall runs from the corner at 388 to the window frame at 729. The board
// is laid out around (511, 191.5) and hung at this place and size.
const hung={x:559,y:205,k:.835}
const onWall=(x:number,y:number):[number,number]=>[hung.x+(x-511)*hung.k,hung.y+(y-191.5)*hung.k]
export const hangs=[...onWall(323,73),376*hung.k,237*hung.k] as const

// Its lamp is off while she reads, and comes on when the view reaches it.
export const lit=(t:number)=>ease(116.98,117.62,t)

function dial(c:C,t:number,x:number,minute:number,limit:number,caption:string){
  c.save()
  c.translate(x,197)
  const angle=minute*tau/60-Math.PI/2
  const color=limit===summary?'#12635e':'#803e2c'
  oval(c,0,5,66,66,'#101922')
  oval(c,0,0,66,66,brass(c,-23,-56,37,58),0,2,ebony)
  oval(c,0,0,59,59,tint(c,-48,-44,46,51,'#e6d1a0','#fff7d6','#ffefc4'),0,1.8,ebony)
  for(let i=0;i<60;i++){
    const a=i*tau/60,dx=Math.cos(a),dy=Math.sin(a),r=i%5?52:48
    edge(c,[r*dx,r*dy],[55*dx,55*dy],i%5?1:2.2,'#514233')
  }
  if(minute>0){
    const arc=new Path2D()
    arc.arc(0,0,42,-Math.PI/2,angle)
    paint(c,arc,null,6,color)
  }
  const dx=Math.cos(angle)*42,dy=Math.sin(angle)*42
  edge(c,[-dx*.16,-dy*.16],[dx,dy],3.6,color)
  screw(c,0,0,4,angle)
  const ready=begin+limit/usual*run
  alpha(c,ease(ready-.04,ready+.2,t),()=>{
    box(c,-51,-19,102,39,5,milk,1.5,'#b68b53')
    label(c,limit+' min',0,9,26,color,'900 Gotham','center',92)
  })
  label(c,caption,0,97,22,milk,'700 Gotham','center',164)
  c.restore()
}

export const patient:Shot=(c,w,h,t,a,low)=>{
  if(low)t=122.4
  const f=clinicView(t),{pan}=f
  room(c,w,h,a['people-clinic'],f.x,f.y,f.sw,f.sh)
  leaves(c,t)
  board(c,t)
  // The nearer chair moves past the frame faster than the wall behind it.
  c.translate(235*pan,0)
  reader(c,a['people-reader'],t)
  c.restore()
}

// From the window to the patient, then across the wall to the board.
export function clinicView(t:number){
  const read=ease(113.48,116.47,t),pan=ease(116.19,118.14,t)
  const closer=ease(118.14,123.71,t)
  const down=ease(114.08,115.16,t),[x,y,sw,sh]=windowView(true)
  const [bx,by]=onWall(511,215),k=hung.k
  return {pan,x:mix(x,mix(776-11*read,bx,pan),down),y:mix(y,mix(334-12*read,by,pan),down),
    sw:mix(sw,mix(265-37*read,439*k,pan)-38*k*closer,down),
    sh:mix(sh,mix(263-34*read,337*k,pan)-20*k*closer,down)}
}

function board(c:C,t:number){
  const d=visitAt(t)
  c.save()
  c.translate(hung.x,hung.y);c.scale(hung.k,hung.k);c.translate(-511,-191.5)
  // The comparison slips down from behind the frame only once both hands stop.
  if(d.card>0){
    c.save()
    c.translate(511,279+59*d.card+2*pulse(t,121.4,.08))
    box(c,-142,-31,284,64,7,'#1520237a')
    box(c,-144,-36,288,63,5,tint(c,0,-20,0,27,'#bca37a','#fff0c8','#e5cc9d'),2,ebony)
    for(const x of [-130,130])screw(c,x,3,4)
    label(c,(usual-summary)+' minutes shorter',0,10,25,blue,'900 Gotham','center',238)
    c.restore()
  }
  // The window is on the right, so the shadow falls down to the left.
  box(c,315,84,377,236,12,'#17171a63')
  box(c,323,73,376,237,9,brass(c,400,74,485,313),2.5,ebony)
  box(c,330,80,362,223,4,tint(c,341,102,610,355,'#384846','#1e3036','#182632'),1.5,ebony)
  for(const x of [343,680])screw(c,x,95,4)
  label(c,'Median visit length',511,116,27,gilt,'900 Gotham','center')
  dial(c,t,424,d.usual,usual,'Usual care')
  dial(c,t,598,d.summary,summary,'AI summary')
  const off=1-lit(t)
  if(off>0)alpha(c,off,()=>box(c,331,81,360,221,3,'#0c1b28c9'))
  c.restore()
}
