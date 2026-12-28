import {type C,type Point,TAU,tint,paint,oval,pulse,spot,ease,sheet,mix,type as label} from '../overture/paint.ts'
import {alpha,edge,star,rand} from '../september/stage.ts'
import {metal} from '../riemann/brass.ts'
import {travel} from '../september/camera.ts'
import {emptied} from '../overture/kept.ts'

// A one-inch radius on this plate reaches from hex (0,0) to (3,1).
// Both have the same colour in this example. The theorem is about
// every possible colouring, not just this example or this grid.
const side=41,angle=-.51
const ca=Math.cos(angle),sa=Math.sin(angle)
const colour=(q:number,r:number)=>((q+2*r)%5+5)%5
export function tile(q:number,r:number){
  const x=Math.sqrt(3)*side*(q-1.5+.5*(r-.5)),y=1.5*side*(r-.5)
  return {x:x*ca-y*sa,y:y*ca+x*sa,ink:colour(q,r)}
}
export const first=tile(0,0),second=tile(3,1)
export const inch=Math.hypot(second.x-first.x,second.y-first.y)
export const armAngle=Math.atan2(second.y-first.y,second.x-first.x)
export const contact=59.68
export function gauge(t:number){
  const a=travel(t,[[55.38,.7],[56.79,.987],[57.63,.888],[58.92,-.466],[contact,armAngle]])
  return {a,x:first.x+inch*Math.cos(a),y:first.y+inch*Math.sin(a)}
}
const enamel=[
  ['#010f1b','#154956','#36cfc0','#86fff0'],
  ['#401420','#a53429','#e75e41','#ffb366'],
  ['#271136','#643c82','#9b73c6','#eccef3'],
  ['#341d12','#b67827','#ffbf54','#fff6bb'],
  ['#07132d','#253e84','#527bd0','#b4eaff']
]
export const tiles=Array.from({length:13*13},(_,i)=>{
  const q=i%13-6,r=Math.floor(i/13)-6
  const cell=tile(q,r)
  return {...cell,arrival:53.83+.0026*(cell.x+cell.y*.413+342)+.181*rand(33*i)}
}).filter(v=>Math.hypot(v.x,v.y)<383)
function hexagon(x:number,y:number,r:number){
  const path=new Path2D()
  for(let i=0;i<6;i++){
    const a=angle+(i+.5)*TAU/6
    path.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))
  }
  path.closePath()
  return path
}
function cell(c:C,x:number,y:number,index:number,r:number){
  const cols=enamel[index]
  const g=tint(c,x-r,y+.356*r,x+r,y-.87*r,...cols)
  paint(c,hexagon(x,y,r),g,3.41,'#241a24')
  paint(c,hexagon(x,y,r-.84),null,1.9,'#fed489bf')
  if(r>12){
    paint(c,hexagon(x,y,r-5.6),null,1.21,'#ffefc59a')
    const shard=new Path2D()
    for(let i=0;i<3;i++){
      const a=angle+(i-1.5)*TAU/6
      shard.lineTo(x+(r-3)*Math.cos(a),y+(r-3)*Math.sin(a))
    }
    shard.lineTo(x+r*.11,y+r*.27);shard.closePath()
    paint(c,shard,'#fffce236')
  }
}
let glass:HTMLCanvasElement|undefined
emptied(()=>{glass=undefined},'october')
function field(c:C,t:number){
  if(t<56.55){
    for(const {x,y,ink,arrival} of tiles){
      const r=side*ease(arrival-.184,arrival+.639,t)
      if(r>2.7)cell(c,x,y,ink,r)
    }
    return
  }
  if(!glass){
    const master=sheet(1440,1440)
    master.translate(720,720);master.scale(2,2)
    for(const {x,y,ink} of tiles)cell(master,x,y,ink,side)
    glass=master.canvas
  }
  c.drawImage(glass,-360,-360,720,720)
}
function pin(c:C,x:number,y:number,heat:number,seat:number){
  c.save();c.translate(x,y);c.scale(1-.39*seat,1-.39*seat)
  oval(c,3,6,25,25,'#0f1026ae')
  oval(c,0,0,23,23,tint(c,-21,-4,22,9,...metal),0,2.72,'#321d1f')
  oval(c,0,0,15,15,'#0a2532',0,1.5,'#fbeca5')
  oval(c,0,0,10,10,tint(c,-6,-8,3,10,'#bafff5','#2bbaab','#085b65'))
  oval(c,3,-5,5,2.4,'#fff6ca',-.21)
  alpha(c,heat,()=>{
    c.globalCompositeOperation='lighter'
    spot(c,0,0,57,57,'#dffffa','#5dfbed86','#0ffdfa00')
    star(c,0,0,12+11*heat)
  })
  c.restore()
}

function ruler(c:C,t:number){
  const mark=gauge(t),spotlight=ease(59.1,59.84,t)
  const v=Math.min(1,ease(55.84,56.77,t)*1.024)
  const lock=pulse(t,contact,.211)
  const end=inch*v
  const arc=new Path2D()
  arc.arc(first.x,first.y,inch,mark.a,.987)
  alpha(c,ease(56.88,57.25,t),()=>{
    paint(c,arc,null,7.45,'#0d262dbb')
    paint(c,arc,null,2.7,'#fff4c3')
  })
  c.save()
  c.translate(first.x,first.y);c.rotate(mark.a)
  c.fillStyle='#110d1e99';c.fillRect(4,-5,end,21)
  c.fillStyle=tint(c,0,-12,0,12,...metal)
  c.fillRect(0,-12,end,24)
  for(let i=1;i<32;i++){
    const x=i*inch/32
    if(x>end-4)break
    edge(c,[x,-9],[x,i%4?-2:6],i%4?1.45:2.31,'#4c311e')
  }
  c.restore()
  const seat=ease(contact+.043,contact+.402,t)
  pin(c,first.x,first.y,.08+.92*pulse(t,55.967,.24)+lock,seat)
  const x=mix(first.x,mark.x,v),y=mix(first.y,mark.y,v)
  pin(c,x,y,spotlight*.08+lock,seat)
  alpha(c,ease(56.94,57.53,t),()=>{
    const mid:Point=[(x+first.x)/2,Math.min(y,first.y)-64]
    c.save()
    c.translate(...mid)
    const plaque=new Path2D('M-80 -17L-68 -26H68L80 -17V17L68 26H-68L-80 17Z')
    paint(c,plaque,'#071f2b',2.37,tint(c,-60,-26,30,30,...metal))
    label(c,'1 inch',0,11,31,'#fff2bf','700 Gotham','center')
    c.restore()
  })
}
export function plane(c:C,t:number){
  c.save()
  c.beginPath();c.arc(0,0,317,0,TAU);c.clip()
  c.fillStyle='#0c1c2e';c.fillRect(-320,-320,640,640)
  field(c,t)
  const v=c.createRadialGradient(0,-74,12,0,0,317)
  v.addColorStop(0,'#dffff514');v.addColorStop(.7,'#13112d29');v.addColorStop(1,'#030e20c5')
  oval(c,0,0,317,317,v)
  const pair=ease(59.24,59.86,t)
  alpha(c,.73*pair,()=>{
    c.fillStyle='#031729'
    c.fillRect(-320,-320,640,640)
  })
  for(const {x,y,ink} of [first,second]){
    const arrive=x<0?55.62:contact-.21
    const hit=ease(arrive,arrive+.45,t)
    const flash=pulse(t,arrive+.21,.129)
    alpha(c,hit,()=>{
      c.save();c.translate(x,y)
      const same=ease(contact-.12,contact+.381,t)
      const scale=1+.123*hit+.059*Math.sin(3*(t-arrive))*(1-same)+.214*flash+.168*same
      c.scale(scale,scale)
      cell(c,0,0,ink,side)
      paint(c,hexagon(0,0,side),null,3.6,'#fff1b9')
      alpha(c,.63*same,()=>paint(c,hexagon(0,0,side-3.6),'#04ceba'))
      alpha(c,.081+.561*flash,()=>{
        c.globalCompositeOperation='screen'
        spot(c,0,0,97,97,'#aefffc','#39ffebbb','#19eacd00')
      })
      c.restore()
    })
  }
  alpha(c,ease(55.62,55.951,t),()=>ruler(c,t))
  c.restore()
}
