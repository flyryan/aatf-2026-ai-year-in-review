import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,type as text} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {rand,star} from '../../september/stage.ts'
import {composition,count} from './catalog.ts'
import {cover} from './library.ts'
import {marks,pencilPass,markTime,square} from './pencil.ts'

const ink='#313a43'
function leaf(c:C,side:number){
  c.save();c.scale(side,1)
  box(c,-1,-152,208,304,8,'#16454a',2,'#081f31')
  for(let i=0;i<3;i++){
    const x=203-2*i,y=148-i*3
    paint(c,`M0 -140 Q103 -155 ${x} -${y}V${y}Q100 142 0 149Z`,'#edc67e',1,'#643c29')
  }
  const paper=tint(c,0,0,195,0,'#ad7c4c','#ffeaba','#fff0d3','#fff2cd','#f6d898')
  const body=paint(c,'M0 -139Q66 -154 197 -143V143Q87 134 0 149Z',paper,1,'#825c38')
  c.clip(body)
  c.fillStyle=tint(c,0,0,23,0,'#5b321e62','#fff0d52d','#fff7d300')
  c.fillRect(0,-148,23,301)
  // Tiny pulp fibres stay pinned to each turning page.
  for(let i=0;i<112;i++){
    const x=199*rand(i*16),y=304*rand(i*73)-152
    edge(c,[x,y],[x+1+3*rand(i*28),y-.72],.72,'#7c48262a')
  }
  for(const y of [-70,105])edge(c,[11,y],[187,y],1.1,'#a16042b0')
  edge(c,[186,-131],[186,136],.76,'#a960458e')
  c.restore()
}

function orbits(c:C,t:number){
  c.save();c.translate(-100,-105)
  for(let i=0;i<3;i++){
    const r=37+i*17,h=11+i*6,theta=(t-56)*(1.62-i*.327)+i*1.47
    oval(c,0,0,r,h,'#00000000',-.117,1.1,ink)
    const x=r*Math.cos(theta),y=h*Math.sin(theta)
    c.save();c.rotate(-.117)
    oval(c,x,y,3.1,3.1,i===1?'#b14e2b':'#45848c',0,1.18,ink)
    c.restore()
  }
  oval(c,0,0,8,8,'#d9902c',0,1.28,ink)
  star(c,-2,-3,3.53)
  c.restore()
}
function wave(c:C,t:number){
  const line=new Path2D()
  for(let x=-176;x<=-20;x+=2)line.lineTo(x,124+8*Math.sin(.154*x-t*3.8)*Math.cos(.038*x+1.6*t))
  edge(c,[-176,124],[-20,124],.89,'#88623a')
  paint(c,line,null,1.57,'#33676f')
}
function result(c:C,t:number){
  alpha(c,ease(61,61.28,t),()=>{
    const k=1+.29*pulse(t,61.067,.103)
    c.translate(99,121);c.rotate(-.041);c.scale(k,k)
    text(c,'49 / 50',0,10,27,'#933023','900 Gotham','center',143)
    const circle=new Path2D()
    circle.ellipse(0,0,69,19,.015,-1.9,-1.9+6.53*ease(61.09,61.39,t))
    paint(c,circle,null,1.79,'#ae3527')
  })
}
function checks(c:C,t:number,start:number){
  for(let row=0;row<5;row++)for(let col=0;col<5;col++){
    const i=row*10+col+start,[x,y]=square(i)
    const p=pulse(t,markTime(i),.081)
    box(c,x-12.9,y-12.93,25.8,25.8,1.53,'#fff6d99c',.96,'#747261a8')
    if(p>.01)alpha(c,p,()=>oval(c,x,y,15,15,'#ffa93d42'))
  }
}

// Fold the corner toward the camera before the following paperwork enters.
function lift(c:C,t:number){
  const u=ease(62.32,63.74,t)
  if(!u)return
  const x=197-174*u,y=143-249*u
  const bend=`M${x} 143Q${197-92*u} ${143-116*u} 197 ${y}`
  const next=paint(c,bend+'L198 143H'+x+'Z',
    tint(c,x,y,197,143,'#83502f','#e6b574','#ffe5af','#fff0c8'),1.2,'#6f4227')
  c.save();c.clip(next)
  for(let j=0;j<13;j++)edge(c,[16,136-20*j],[185,136-20*j],1.03,'#824b2c5c')
  c.restore()
  paint(c,bend+`Q${197-226*u} ${143-274*u} ${x} 143Z`,
    tint(c,x,y,197,143,'#995328','#fff1d7','#edbf75','#fee498'),.93,'#8a6242')
}

export const notebook:Shot=(c,w,h,t,a)=>{
  const {x,y,unit}=composition(w,h)
  const open=ease(55.85,56.54,t),turn=Math.PI*open
  const rest=ease(56.42,60.94,t),lifted=ease(62.19,63.89,t)
  const size=unit*(1+.028*rest+.53*lifted)
  c.save();c.translate(x-52*unit*lifted,y+unit*(5*rest-47*lifted));c.scale(size,size)
  c.rotate(mix(-.028,.016,rest)*open+.15*lifted)
  spot(c,0,153,291,38,'#251117e3','#2a141c74','#28142700')
  leaf(c,1)
  text(c,'Physics',98,-93,29,ink,'700 Gotham','center',146)
  checks(c,t,5)
  if(open>.5){
    c.save();c.scale(-Math.cos(turn),1);c.transform(1,.028*Math.sin(turn),0,1,0,0)
    leaf(c,-1);orbits(c,t);wave(c,t);checks(c,t,0)
    c.restore()
  }else if(open<.5){
    c.save();c.scale(1.04*Math.cos(turn),1.04);c.transform(1,-.028*Math.sin(turn),0,1,0,0)
    cover(c,a['sky-bindings'],count-1)
    c.restore()
  }
  if(t>=56.54){
    marks(c,t)
    result(c,t)
  }
  pencilPass(c,t)
  lift(c,t)
  c.restore()
}
