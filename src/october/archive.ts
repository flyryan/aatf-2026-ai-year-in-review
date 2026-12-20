import type {Shot} from './art.ts'
import {type C,type Point,ease,pulse,spot,paint,tint,oval,type as label,windowed} from '../overture/paint.ts'
import {alpha,at,edge,flecks,rand,star} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {bezier,enter,room} from './studio.ts'
import {center,origins,swarm} from './ribbons.ts'
import {leaf} from './folders.ts'

export function hall(w:number,h:number,t:number){
  const reaction=t>185
  const zoom=reaction?travel(t,[[194,3.26],[195.06,2.97],[196.24,1.9],[197.75,1.078],[199.29,1],[201.36,1.078],[202.27,1.28],[203.39,1.87]]):
    travel(t,[[162.92,5.33],[164.15,4.09],[165.46,3.29],[166.71,2.39],[168.96,1.48],[171.41,1.038],[173.92,1.26]])
  // Let the room react once, in sync with the low note. The camera motion
  // belongs to the shelves, the page edges and every bookmark together.
  const strain=reaction?windowed(t,194.96,195.22,195.42,196.83):0
  const p=ease(1,3.2,zoom)
  return room(w,h,505+p*19+strain*Math.sin((t-195)*37)*2,
    383+(reaction?62:100)*p+strain*Math.cos((t-195)*43)*1.56,881,703,zoom,.704,.509,.626)
}
export const binding=(w:number,h:number,t:number)=>at(hall(w,h,t),524,488)

function first(c:C,t:number){
  // A crease closes on a single reference in 1999. The year belongs to
  // the hypothesis. The date above the headline marks the announcement.
  const u=ease(163.52,164.85,t)
  const shrink=ease(165.55,166.62,t)
  const angle=2.69-2.69*u
  const x=524+39*(1-u)
  const y=492-80*(1-u)-21*shrink
  const scale=1-shrink*.754
  c.save()
  c.globalAlpha*=ease(163.5,163.98,t)
  c.translate(x,y);c.rotate(.014-.38*(1-u))
  c.scale(scale,scale)
  const k=Math.cos(angle)
  const fold=Math.sin(angle)
  c.translate(-9*(1-k),0)
  c.transform(k,-.14*fold,0,1,0,0)
  c.translate(8*(1-k),0)
  paint(c,'M-49 -51H58V65H-51Z','#1d1116bd')
  paint(c,'M-54 -58H53V60L-55 59Z',tint(c,-31,-58,33,63,
    '#a86c30','#f6d59b','#fff9db','#f3d091','#d79c57'),.92,'#69432a')
  paint(c,'M-49 -53H48V54H-49Z',null,.61,'#976430')
  if(k>.01){
    label(c,'1999',0,-17,16,'#713616','600 Jet','center')
    label(c,'ETH',0,16,28,'#402722','900 Gotham','center')
    edge(c,[-33,-41],[33,-41],.81,'#8d652c')
    for(let i=0;i<4;i++)edge(c,[-32,24+5*i],[i===3?9:32,24+5*i],1.03,'#735132')
  }
  c.restore()
}

const links=origins.map(([x,y],i)=>{
  const dx=x-524,nearby=dx<0
  const tier=i<19?0:i<42?1:2
  const gy=y+[83,88,31][tier]
  const arch=30+32*rand(i*67)
  const from:Point=[524,476]
  const order=Math.round(Math.abs(dx)/94)*2+(nearby?1:0)
  const time=166.01+4.68*(Math.min(9,order)/9)**.86+.34*rand(i*27)
  const bend=gy<410?-1:1
  const to:Point=[x+(i===6||i===18?-15:i===10||i===11?16:0),gy]
  const a:Point=[524+dx*.41,476-bend*arch]
  const b:Point=[to[0]-dx*.32,to[1]-bend*(arch+31)]
  return {q:(u:number)=>bezier(from,a,b,to,u),time,to}
})

function citations(c:C,t:number){
  const returning=t>185
  const lit=returning?1-ease(194.41,195.76,t):windowed(t,165.85,166.64,171.83,173.89)
  if(!lit)return
  alpha(c,lit,()=>{
    c.globalCompositeOperation='screen'
    for(let i=0;i<links.length;i++){
      const {q,to,time}=links[i]
      const dt=t-time,u=ease(-.02,.51,dt)
      if(i===center||!u)continue
      const path=new Path2D()
      for(let j=0;j<=30;j++)path.lineTo(...q(u*j/30))
      const flash=pulse(dt,.48,.28)
      const hot=returning?0:1-ease(.57,1.64,dt)
      paint(c,path,null,1.62,hot>.6?'#ffa25868':'#ffcb6332')
      paint(c,path,null,.8,hot>.6?'#ffed8bdb':'#ffe37d5a')
      if(hot){
        const [x,y]=q(u)
        spot(c,x,y,59*hot,46*hot,'#ff932d7a','#ffc34300')
        star(c,x,y,hot*(7+flash*7.2))
      }
      if(u>.66){
        const v=ease(.32,.54,dt)
        const [x,y]=to
        spot(c,x,y,19+13*flash,44+39*flash,'#f1ad507c','#f5942500')
        oval(c,x,y,3.24*v,3.24*v,'#ffdc8a')
        star(c,x,y,v*(2.1+3*rand(i)+flash*7))
      }
    }
    const w=1+.46*Math.sin(t*3)
    spot(c,523,473,57*w,42*w,'#ffd8679d','#f0730200')
  })
}

export const eth:Shot=(c,w,h,t,a)=>{
  enter(c,hall(w,h,t),a.shelf)
  c.fillStyle='#130f1f2c';c.fillRect(-1000,-1000,3050,2600)
  first(c,t)
  citations(c,t)
  flecks(c,t,523,441,901,631,105)
  const u=ease(171.82,173.77,t)
  if(u){
    const [x,y]=bezier([400,527],[374,325],[768,225],[970,352],u)
    const size=u*(156+564*u)
    leaf(c,x,y,size*Math.sin(u*2.3),size*1.42,1.18-1.79*u,-.194*size,.61)
  }
  c.restore()
}

export const archive:Shot=(c,w,h,t,a)=>{
  const f=hall(w,h,t)
  enter(c,f,a.shelf)
  citations(c,t)
  const force=pulse(t,195.46,.67)
  spot(c,524,434,245+242*force,251+168*force,'#f5965369','#ed412100')
  swarm(c,t)
  flecks(c,t,507,417,877,681,128,1+force)
  c.restore()
}
