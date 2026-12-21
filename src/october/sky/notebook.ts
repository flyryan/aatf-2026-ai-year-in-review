import type {Shot} from '../art.ts'
import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,type as text} from '../../overture/paint.ts'
import {alpha,box,cubic,edge,xy} from '../../august/stage.ts'
import {rand} from '../../september/stage.ts'
import {composition,count} from './catalog.ts'
import {cover} from './library.ts'
import {marks,pencilPass,markTime,square} from './pencil.ts'

const ink='#313a43',red='#9c3020'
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
  for(const y of [-85,75])edge(c,[11,y],[187,y],1.1,'#a16042b0')
  edge(c,[186,-131],[186,136],.76,'#a960458e')
  c.restore()
}

// A sketch of the trajectory physicists gave the agents, the only
// problem Astra missed. Trace in (t, log10 value) so the near-vertical
// rise at t=1 gets its own slice of drawing time. Fig. 5, appendix A.1b.
// https://arxiv.org/pdf/2610.16733v1#page=11
export function trajectory(u:number):Point{
  if(u<.13)return cubic([0,-5.1],[.04,-5.6],[.48,-5.8],[.994,-5.94],u/.13)
  if(u<.34)return xy([.994,-5.94],[1,.68],(u-.13)/.21)
  if(u<.52)return cubic([1,.68],[1.04,1.87],[1.28,1.94],[2,2.1],(u-.34)/.18)
  if(u<.68)return cubic([2,2.1],[2.09,3.4],[2.34,3.82],[3,4.03],(u-.52)/.16)
  if(u<.85)return cubic([3,4.03],[3.46,5.86],[3.89,5.78],[4.11,6.04],(u-.68)/.17)
  return cubic([4.11,6.04],[4.37,6.86],[4.62,7.45],[5,7.68],(u-.85)/(1-.85))
}

function problem(c:C,t:number){
  text(c,'The one miss',-99,-106,20,red,'900 Gotham','center',160)
  text(c,'Which equation',-99,100,19.5,ink,'700 Gotham','center',161)
  text(c,'fits this curve?',-99,123,19.5,ink,'700 Gotham','center',161)
  c.save();c.translate(-172,48)
  for(let i=0;i<=10;i++){
    const x=i*14.6
    edge(c,[x,-120],[x,0],.77,'#4484927b')
    if(i%2===0)text(c,String(i/2),x,16,12,ink,'700 Gotham','center')
  }
  for(let i=0;i<=15;i++)edge(c,[0,-8*i],[146,-8*i],.77,'#44849269')
  edge(c,[0,-122],[0,0],1.43,ink);edge(c,[0,0],[149,0],1.43,ink)
  const trace=new Path2D()
  const u=ease(62.52,66.96,t)
  for(let i=0;i<96*u;i++){
    const [x,y]=trajectory(i/96)
    trace.lineTo(x*29.2,-8*(y+7))
  }
  const [a,b]=trajectory(u),x=a*29.2,y=-8*(b+7)
  trace.lineTo(x,y)
  paint(c,trace,null,3.28,'#126573')
  oval(c,x,y,3.31,3.31,'#f3b94f',0,1.36,ink)
  c.restore()
}

function result(c:C,t:number){
  alpha(c,ease(68.4,68.64,t),()=>{
    const k=1+.133*pulse(t,68.58,.114)
    c.translate(99,106);c.rotate(-.049);c.scale(k,k)
    text(c,'49 / 50',0,10,29,red,'900 Gotham','center',134)
    const circle=new Path2D()
    circle.ellipse(0,0,74,23,.015,-1.9,-1.9+6.53*ease(68.61,68.99,t))
    paint(c,circle,null,2.07,red)
  })
}
function answers(c:C,t:number){
  text(c,'Astra’s answers',99,-106,19.5,ink,'900 Gotham','center',161)
  for(let i=0;i<50;i++){
    const [x,y]=square(i)
    const p=pulse(t,markTime(i),.081)
    box(c,x-7.46,y-10.4,14.92,20.8,1.52,'#fff6d99c',.96,'#747261a8')
    if(p>.01)alpha(c,p,()=>oval(c,x,y,9,12,'#ffa93d62'))
  }
  marks(c,t)
  result(c,t)
}
// Tilt past the desk to the computer. The same cover swings back about
// its cloth hinge before the notebook passes below the lens.
export function bookView(w:number,h:number,t:number){
  const {x,y,unit}=composition(w,h)
  const open=ease(61.85,62.56,t)*(1-ease(70.28,71.16,t))
  const rest=ease(62.44,70.76,t),down=ease(70.47,71.64,t)
  const size=unit*(1+.039*rest+.087*down)
  return {x:x-12*unit*down,y:mix(y+5*unit*rest,h+size*201,down),size,
    roll:mix(-.028,.016,rest)*ease(61.85,62.56,t)-.065*down,open,
    axis:Math.cos(Math.PI*open),rise:Math.sin(Math.PI*open)}
}

export const notebook:Shot=(c,w,h,t,a)=>{
  const {x,y,size,roll,open,axis,rise}=bookView(w,h,t)
  c.save();c.translate(x,y);c.scale(size,size);c.rotate(roll)
  alpha(c,ease(61.85,62.03,t),()=>{
    spot(c,99*(1-open),153,165+126*open,38,'#251117e3','#2a141c74','#28142700')
    leaf(c,1)
    answers(c,t)
    // The cover's shadow retreats across the answers on the way in.
    const width=202*Math.max(0,axis+.28*rise)
    if(width>.1)alpha(c,rise,()=>{
      c.fillStyle=tint(c,0,0,width,0,'#3920179e','#58271c5c','#49271600')
      c.fillRect(0,-144,width,287)
    })
  })
  if(Math.abs(axis)>.0001){
    c.save()
    if(axis<0){
      c.transform(-axis,.095*rise,0,1,0,0)
      leaf(c,-1);problem(c,t)
      alpha(c,rise,()=>{
        c.fillStyle=tint(c,-201,0,0,0,'#ffcb732c','#7f40291e','#37161951')
        c.fillRect(-202,-146,202,291)
      })
    }else{
      c.transform(axis*1.04,-.095*rise,0,1.04,0,0)
      cover(c,a['sky-bindings'],count-1)
    }
    c.restore()
  }
  if(rise>.001){
    const tip=208*axis,top=-152-19*rise,wide=8*rise
    box(c,tip-wide/2,top,wide,304,wide*.25,
      tint(c,tip-wide/2,0,tip+wide/2,0,'#181d22','#cfa468','#ffefa7','#286260'),.8*rise,'#231c12')
  }
  pencilPass(c,t)
  c.restore()
}
