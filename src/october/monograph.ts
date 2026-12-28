import {type C,TAU,ease,paint,oval,sheet,spot,tint,type as label} from '../overture/paint.ts'
import {edge,rand,star} from '../september/stage.ts'
import {point} from './cupola.ts'
import {type Orbit,folio,height,thickness,width} from './bindings.ts'
import {panel} from './stacks.ts'
import {early} from '../overture/early.ts'

function binding(){
  const c=sheet(width*6,height*6)
  c.scale(6,6)
  const red=tint(c,-13,11,137,184,'#46121c','#a32f1d','#722116','#451420')
  const gold=tint(c,19,6,129,165,'#f69b41','#ffeba1','#cc7739','#ffdd8a','#a9582e')
  paint(c,'M0 0H133V176H0Z',red)
  c.fillStyle=tint(c,0,0,14,0,'#250d10','#b65026','#5c2018','#3e1320','#b46a3577','#993d1500')
  c.fillRect(0,0,14,176)
  for(let i=0;i<1341;i++){
    const x=rand(i+576)*133,y=rand(i)*176
    edge(c,[x,y],[x+.36+rand(i+432)*1.42,y-.25],.24,i%2?'#fbb55b48':'#24101b44')
  }
  paint(c,'M15 18Q26 18 26 8H112Q112 19 124 19V157Q112 157 112 168H26Q26 157 15 157Z',null,.88,gold)
  paint(c,'M13 6H127V170H13Z',null,.47,gold)
  for(const x of [18,122])for(const y of [11,165])oval(c,x,y,1.56,1.56,gold)
  // The rosette and the eight gilt petals are the same tooling we will
  // see again on the red case at Skunky's desk three days later.
  c.save();c.translate(70,65)
  for(let j=0;j<8;j++){
    c.rotate(TAU/8)
    paint(c,'M0 0Q-21.5 -18 0 -38Q21.5 -18 0 0Z',null,.72,'#f6c873')
    oval(c,0,-41.7,1.29,1.29,'#ffdb7e')
  }
  oval(c,0,0,30.7,30.7,'#00000000',0,.43,'#ffca6d')
  oval(c,0,0,4.91,4.91,'#f1a24c')
  star(c,0,0,5.8)
  c.restore()
  for(const [dy,col] of [[.87,'#260d18'],[0,'#ffe3a1']] as const){
    label(c,'ETH',70,131+dy,27.4,col,'900 Gotham','center')
    label(c,'1999',70,154+dy,17.2,col,'600 Jet','center')
  }
  for(const x of [32,95])edge(c,[x,148],[x+13,148],.88,gold)
  paint(c,'M0 0H133V176H0Z',null,2.75,'#35111a')
  return c.canvas
}
function spine(){
  const c=sheet(204,1056)
  c.scale(6,6)
  c.fillStyle=tint(c,0,0,34,0,'#301021','#841d13','#b23c21','#76211a','#401116')
  c.fillRect(0,0,34,176)
  for(const y of [11,16,31,138,153,161]){
    edge(c,[0,y+1],[34,y+1],1.47,'#27111b')
    edge(c,[0,y],[34,y],1.47,'#edb356')
  }
  c.save();c.translate(17,85);c.rotate(-Math.PI/2)
  label(c,'ETH',20,7,21.2,'#ffdc83','900 Gotham','center')
  label(c,'1999',-26,5,13.8,'#ffdc83','600 Jet','center')
  c.restore()
  return c.canvas
}
function endpaper(){
  const c=sheet(399,528)
  c.scale(3,3)
  c.fillStyle=tint(c,0,0,133,23,'#7b301c','#cca15c','#fff3bf','#f4c37f','#e8b55e')
  c.fillRect(0,0,133,176)
  paint(c,'M2 4H131V173H2Z',null,1.43,'#924320')
  for(let i=0;i<19;i++){
    const y=19+i*7.43
    edge(c,[15,y],[i%5===4?64:92+27*rand(i),y],1.7,'#854321ab')
  }
  return c.canvas
}
function edges(){
  const c=sheet(96,528)
  c.fillStyle=tint(c,0,0,96,0,'#631819','#edca91','#bc834d','#f3bb6d','#561420')
  c.fillRect(0,0,96,528)
  for(let i=0;i<23;i++)edge(c,[7+i*3.7,0],[7+i*3.7,528],1.3,'#55271966')
  for(const x of [0,88]){c.fillStyle='#842119';c.fillRect(x,0,8,528)}
  return c.canvas
}
export const bound=early(function*(){
  const face=binding();yield
  const back=spine();yield
  const paper=endpaper();yield
  return {face,spine:back,paper,edges:edges()}
},undefined,'october')
export function monograph(c:C,cam:Orbit){
  const {page,opening,reach}=folio(cam.t)
  const at=(u:number,v:number,d=0,fold=0)=>cam.flat(...page(u,v,d,fold))
  const {face,spine,paper,edges}=bound.get('')
  const a=at(0,0),b=at(1,0),d=at(1,1),e=at(0,1)
  const A=at(0,0,-thickness),B=at(1,0,-thickness)
  const D=at(1,1,-thickness),E=at(0,1,-thickness)
  const visible=.5+reach/width
  if(visible<1){
    // The neighbouring volumes hide the far end until it clears the slot.
    c.save()
    c.beginPath()
    for(const p of [A,a,at(visible,0),at(visible,1),e,E])c.lineTo(p.x,p.y)
    c.closePath();c.clip()
  }
  // Extrude three blocks of page edges and the rounded spine. Surface
  // winding culls the hidden ends throughout the turn out of the stack.
  panel(c,spine,A,a,e,E)
  panel(c,edges,b,B,D,d)
  panel(c,edges,B,b,a,A)
  panel(c,edges,d,D,E,e)
  function cover(){
    const p=at(1,0,0,opening),q=at(1,1,0,opening)
    panel(c,face,a,p,q,e)
    if(opening>0){
      panel(c,paper,p,a,e,q)
      const line=cam.focal*2.4/q.depth
      edge(c,point(q),point(p),line,'#5d1718')
      edge(c,point(p),point(a),line,'#6d211b')
      edge(c,point(e),point(q),line,'#6d211b')
    }
  }
  if(opening>0){
    panel(c,paper,a,b,d,e)
    if(opening>Math.PI*.5)cover()
    // Leaves flip from right to left in sequence, all constrained by the
    // same physical hinge and by the running angle of the leather cover.
    for(let j=0;j<6;j++){
      const u=ease(168.155+j*.088,168.9+j*.088,cam.t)
      if(u===0||u===1)continue
      const phase=Math.min(opening,u*Math.PI)
      const p=at(.987,.018,1,phase),q=at(.987,.98,1,phase)
      const i=at(.014,.018,1,phase),k=at(.014,.98,1,phase)
      panel(c,paper,i,p,q,k)
      panel(c,paper,p,i,k,q)
      edge(c,point(q),point(p),cam.focal*1.4/q.depth,'#ffe8aa')
    }
    const hot=Math.sin(opening)
    if(hot>.05){
      const p=at(.58,.55,1,.72*opening),k=cam.focal/p.depth
      spot(c,p.x,p.y,77*k*hot,89*k*hot,'#fff1d0','#ffd783ab','#d9520a00')
    }
  }
  if(opening<=Math.PI*.5)cover()
  if(visible<1)c.restore()
}
