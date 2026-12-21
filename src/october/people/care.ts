import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {sat,rand,fract} from '../../stage/math.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {room,rectClip,sprite,brass,screw,tau,ebony,milk,blue,gilt} from './stage.ts'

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

function leaves(c:C,t:number){
  c.save()
  rectClip(c,745,115,167,252)
  for(let i=0;i<10;i++){
    const p=fract(t*(.14+rand(i+13)*.16)+rand(i))
    const y=112+267*p,x=759+rand(i+21)*128+15*Math.sin(p*11+i)
    if((y>163&&y<184)||(x>818&&x<838&&y>183))continue
    oval(c,x,y,5.5,1.5+Math.abs(Math.sin(p*18+i)),i%2?'#cf7326':'#ffba38',Math.sin(p*15+i))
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
  alpha(c,ease(117.62,118.12,t),()=>label(c,caption,0,97,22,milk,'700 Gotham','center',164))
  c.restore()
}

export const patient:Shot=(c,w,h,t,a,low)=>{
  if(low)t=122.4
  const read=ease(113.48,116.47,t),pan=ease(116.19,118.14,t)
  const closer=ease(118.14,123.71,t)
  room(c,w,h,a['people-clinic'],mix(776-11*read,511,pan),mix(334-12*read,215,pan),
    mix(265-37*read,439,pan)-38*closer,mix(263-34*read,337,pan)-20*closer)
  leaves(c,t)
  alpha(c,ease(116.78,117.72,t),()=>board(c,t))
  // The nearer chair moves past the frame faster than the wall behind it.
  c.translate(235*pan,0)
  reader(c,a['people-reader'],t)
  c.restore()
}

function board(c:C,t:number){
  const d=visitAt(t)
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
  box(c,325,86,377,235,12,'#17171a63')
  box(c,323,73,376,237,9,brass(c,400,74,485,313),2.5,ebony)
  box(c,330,80,362,223,4,tint(c,341,102,610,355,'#384846','#1e3036','#182632'),1.5,ebony)
  for(const x of [343,680])screw(c,x,95,4)
  alpha(c,ease(117.62,118.12,t),()=>label(c,'Median visit length',511,116,27,gilt,'900 Gotham','center'))
  dial(c,t,424,d.usual,usual,'Usual care')
  dial(c,t,598,d.summary,summary,'AI summary')
}

function score(c:C,t:number,time:number,y:number,caption:string,percent:number,ink:string,note?:string){
  const f=ease(time-.84,time,t),length=332,count=length*percent/100*f
  label(c,caption,0,y,23,blue,'900 Gotham','left',251)
  if(note)label(c,note,0,y+24,20,'#534434','700 Gotham')
  alpha(c,ease(time-.14,time+.17,t),()=>{
    label(c,percent+'%',length,y+7,32,ink,'900 Gotham','right',75)
  })
  c.save()
  c.translate(0,y+36)
  box(c,0,0,length,25,1,'#dfd7ba',1.1,'#a59772')
  if(count>.2)box(c,0,0,count,25,1,ink)
  for(let j=1;j<10;j++){
    edge(c,[length*j/10,1],[length*j/10,24],.8,'#fff7e790')
  }
  c.restore()
}

export const diagnosis:Shot=(c,w,h,t,a,low)=>{
  if(low)t=144.4
  const enter=ease(137.48,138.44,t),open=ease(138.54,139.83,t)
  const near=.72*ease(139.34,142,t)+.28*ease(141.1,146.72,t)
  room(c,w,h,a['people-archive'],mix(626,604,near),mix(323,348,near),
    mix(554,427,near),mix(436,380,near),'#181b20')
  c.translate(399+381*(1-enter),156-193*(1-enter))
  c.rotate(-.13*(1-enter)+.023-.042*open)
  box(c,7,12,414,388,11,'#151e1da6')
  box(c,0,0,414,388,10,tint(c,46,4,400,390,'#af7646','#e2b876','#87522d'),2.4,ebony)
  box(c,223,-17,154,37,7,'#d9a361',1.7,ebony)
  box(c,16,22,387,356,3,'#805c3d')
  box(c,14,18,384,354,2,'#e2d3b5',1,'#805c3d')
  box(c,16,11,382,356,2,tint(c,33,11,290,350,'#ecdbb5','#fff7dd','#f0e3c0'),1,'#896c47')
  c.save()
  c.translate(40,18)
  label(c,'304 simulated cases',166,49,29,blue,'900 Gotham','center',333)
  label(c,'Correct diagnoses',166,80,22,'#3c5355','700 Gotham','center')
  edge(c,[0,95],[332,95],1.6,'#795f41')
  score(c,t,141.1,138,'Generalist doctors',36,'#875133','With references')
  score(c,t,142.4,254,'Microsoft AI',83,'#105952')
  c.restore()
  // The folder lid turns over its left hinge, including the inside pocket.
  c.save()
  const k=Math.cos(Math.PI*open)
  c.scale(k,1)
  box(c,0,0,414,390,8,tint(c,0,0,414,51,'#98603f','#edc17e','#d6a56e'),1.8,ebony)
  if(k>0){
    box(c,74,117,270,116,5,'#f9ebc8',1.4,'#94775a')
    label(c,'Case study',209,163,33,blue,'900 Gotham','center')
    label(c,'Simulation',209,202,27,'#624a37','700 Gotham','center')
  }else{
    paint(c,'M0 267L336 219Q408 215 414 234V385H0Z','#b67b4a',1,'#855330')
    edge(c,[10,278],[399,225],1.5,'#deb979')
  }
  c.restore()
  c.fillStyle=tint(c,-20,0,19,0,'#28181300','#351b18a1','#28181300')
  c.fillRect(-20,0,40,386)
  const shadow=-31+125*ease(138,147,t)
  c.fillStyle=tint(c,shadow-44,0,shadow+48,95,'#5b331638','#5b331600')
  c.fillRect(Math.min(k,0)*414,0,(1-Math.min(k,0))*414,386)
  c.restore()
}
