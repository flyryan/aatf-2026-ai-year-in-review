import {type C,type Point,ease,mix,oval,paint,pulse,spot,TAU,windowed} from '../overture/paint.ts'
import {type Plane,type View} from '../april/formation.ts'
import {glider,geometry} from '../april/flightPaper.ts'
import {rand,sat} from '../stage/math.ts'
import {leaf,type Face,volume,plaque} from './folio.ts'

// Five groups of paper sounds in the score, at 1.3 s intervals. The stream
// starts with one distinct red plane and ends with one last sheet of Rust.
const arrivals=[3.2,3.73,4.08,4.96,5.21,5.48,6.24,6.43,6.64,6.86,
  7.49,7.68,7.81,7.97,8.12,8.80,8.93,9.05,9.19,9.32,9.46,9.7]
const view:View={w:1000,h:562.5,focal:1110,scale:1000,mobile:false}
const pi=Math.PI
// The gilt glider on the Zig cover is the source of the flight.
// Follow the reader's eye left to right, then bank back to the gutter.
const track=[
  [346,355,3.1,.99],[374,286,2.74,1.02],[442,214,2.86,.85],
  [548,162,3.24,.74],[615,98,2.78,1.18],[602,62,2.37,1.33],
  [538,103,1.73,.91],[525,171,1.41,.69],[552,237,1.13,1.28],[579,309,.92,1.42]
]

type Flight={
  id:number,arrival:number,duration:number,lead:number,slot:number,arc:number,
  spread:number,phase:number,red:boolean,gold:boolean
}
const fleet:Flight[]=[]
for(const [i,at] of arrivals.entries()){
  const red=i===0||i===6||i===arrivals.length-1
  const lead=i===0?.79:i===arrivals.length-1?.47:i<6?.46:.33
  // A flight of agents converges on a single sheet. The two smaller wings
  // join the leader on the descent, before it opens its folds.
  const duration=i===0?3.31:3.46+rand(i+3.6)*.87
  const count=i===0||i===arrivals.length-1?1:3
  for(let j=0;j<count;j++){
    const id=fleet.length
    fleet.push({id,arrival:at,duration,lead,slot:j===0?0:j===1?-1:1,
      arc:(rand(i+1.7)-.5)*91,spread:rand(9.71+i)*29-14,phase:rand(4.16*id)*TAU,
      red:red&&j===0,gold:rand(id+5.433)<.186})
  }
}
const leads=fleet.filter(a=>a.red)

function route(a:Flight,t:number){
  const start=a.arrival-a.duration,end=a.arrival-a.lead
  const u=sat((t-start)/(end-start))
  const g=a.slot,wing=g!==0
  const meet=ease(.68,.977,u)
  const fork=ease(.009,.17,u)*(1-meet)
  const lag=wing?.053*fork:0
  const f=(u-lag)*7.91
  const i=Math.max(0,Math.min(7,Math.floor(f))),v=f-i
  const A=track[Math.max(0,i-1)],B=track[i],D=track[i+1],E=track[i+2]
  function axis(k:number){
    const x=B[k],y=D[k]
    return x+v*.5*((y-A[k])+v*(2*A[k]-5*x+4*y-E[k]+v*(-A[k]+3*x-3*y+E[k])))
  }
  const air=Math.sin(u*9.3+a.phase)
  const arc=windowed(u,.01,.21,.78,.99)
  const roll=ease(.88,1,u)
  return {
    x:axis(0)+(a.arc+6*air)*arc+g*(15+11*Math.cos(u*6))*fork,
    y:axis(1)+(a.spread+11*air)*arc+g*(19+7*air)*fork,
    z:axis(2)*(1+.14*air*arc+(wing?.65:0)*(1-meet)),
    bank:axis(3)+.23*air*(1-roll)+.159*g*(1-meet)
  }
}

function flying(a:Flight,t:number,compact:number):Plane{
  const land=ease(a.arrival-a.lead,a.arrival-a.lead*.72,t)
  const at=Math.min(a.arrival-a.lead,t)
  const p=route(a,at),prev=route(a,at-.059),next=route(a,at+.059)
  const bearing=Math.atan2(next.y-prev.y,next.x-prev.x)
  const angle=mix(bearing,1.44,land)
  const high=1-ease(100,234,p.y)
  return {
    id:a.red?0:a.id,group:0,gold:a.gold,x:p.x+land*9-15*compact*high,
    y:p.y+land*17-compact*high*84,z:p.z*.675,
    bank:mix(p.bank,1.46,land),fold:1-land,angle,pitch:mix(-.194,.08,land),
    span:mix((a.red?89:63)*(1+.12*high)/p.z,96,land)
  }
}

export function gazeAt(t:number){
  // Watch the first and last planes all the way to the book. Between
  // them the eyes lead the head on two quick looks back up at the window.
  const at=t+.033
  const target=(a:Flight)=>{
    const p=route(a,at),land=ease(a.arrival-a.lead,a.arrival,at)
    return {x:mix(p.x,585,land),y:mix(p.y,338,land)}
  }
  const i=t<5?0:1,a=target(leads[i]),b=target(leads[i+1])
  const track=i===0?ease(3.49,3.7,t):ease(6.46,6.68,t)
  const rise=windowed(t,10.11,10.42,10.51,10.78)
  const x=mix(a.x,b.x,track)-50*rise,y=mix(a.y,b.y,track)-78*rise
  return {
    look:Math.max(-1,Math.min(-.34,(x-782)/183)),
    down:Math.max(-.81,Math.min(.63,(y-249)/146))
  }
}

function trails(c:C,a:Flight,t:number,p:Plane,compact:number){
  if(a.slot||p.span<17)return
  const length=a.red?.43:.244
  c.save()
  const light=ease(17,38,p.span)*(a.red?.84:.46)
  c.globalAlpha*=light
  for(const side of [3,5]){
    const trace:Point[]=[]
    for(let i=0;i<=13;i++){
      const u=i/13
      const at=i?flying(a,t-length*u,compact):p
      const tip=geometry(view,at)[side]
      trace.push([tip.x,tip.y])
    }
    for(const [width,col] of [[2.51,'#ffcf7524'],[.7,'#fff0beac']] as const){
      const path=new Path2D()
      path.moveTo(...trace[0])
      for(const dir of [1,-1]){
        for(let j=1;j<trace.length-1;j++){
          const k=dir===1?j:trace.length-1-j
          const dx=trace[k+1][0]-trace[k-1][0],dy=trace[k+1][1]-trace[k-1][1]
          const n=dir*width*Math.sin(k*pi/13)/Math.max(.01,Math.hypot(dx,dy))
          path.lineTo(trace[k][0]+dy*n,trace[k][1]-dx*n)
        }
        path.lineTo(...trace[dir===1?trace.length-1:0])
      }
      paint(c,path,col)
    }
  }
  c.restore()
}

type Page=ReturnType<typeof volume>
function unfold(c:C,a:Flight,t:number,stock:HTMLImageElement,page:Page){
  const open=a.arrival-a.lead*.72
  const u=sat((t-open)/(a.arrival-open))
  // At handoff the original four triangles are coplanar. Preserve both
  // wing tips and the nose as the three anchors of the open sheet.
  const dart=flying(a,open,0),v=geometry(view,dart)
  const A=v[0],L=v[5].x<v[3].x?v[5]:v[3],R=L===v[5]?v[3]:v[5]
  const k=ease(0,1.04,u)/ease(0,1.04,1)
  const bow=Math.sin(pi*u)
  const effect=(x:number,y:number,d=0):Point=>{
    const curl=bow*(Math.sin(pi*(x+.18*y))*22+26*(1-y))
    const p=page(x,y,d+curl+.71)
    const px=mix(L.x,R.x,x)+(A.x-(L.x+R.x)*.5)*y
    const py=mix(L.y,R.y,x)+(A.y-(L.y+R.y)*.5)*y
    return [mix(px+d*.13,p[0],k)+bow*(1-y)*15,
      mix(py-d*.26,p[1],k)-bow*17*Math.sin(pi*(y+.24))]
  }
  const f:Face=(x,y)=>effect(x,y)
  // The last two tucked corners rotate out around the long diagonal
  // creases. Resolve the edge into components parallel and perpendicular
  // to the hinge, and carry the latter around it in depth.
  const turn=pi*(1-ease(-.34,.81,u)),q=Math.max(0,Math.cos(turn))
  const flap=(side:number):Point=>{
    const projection=(72*72)/(72*72+224*224)
    const x=.5+.5*side*(projection+(1-projection)*q),y=1-projection*(1-q)
    const z=-Math.sin(turn)*68*q
    return effect(x,y,z)
  }
  const path=new Path2D()
  path.moveTo(...f(0,0))
  for(let i=1;i<=10;i++)path.lineTo(...f(i/10,0))
  path.lineTo(...flap(1))
  for(let i=1;i<10;i++)path.lineTo(...f(.5+q*(.5-i/10),1))
  path.lineTo(...flap(-1));path.closePath()
  c.save()
  c.translate(bow*7,bow*17);c.globalAlpha*=bow*.89
  paint(c,path,'#3514136c')
  c.restore()
  c.save()
  paint(c,path,a.red?'#be392c':'#f5d39f',1.47,'#4d2c1b')
  c.clip(path)
  if(u<.24){
    c.save();c.globalAlpha*=1-ease(0,.24,u)
    glider(c,view,dart)
    c.restore()
  }
  c.globalAlpha*=ease(.008,a.red?.47:.31,u)
  leaf(c,f,stock,'Rust',u)
  // Warm reflected light stays on the moving folds until they go flat.
  c.globalAlpha*=1-ease(.58,1,u)
  for(const side of [0,1]){
    const crease=new Path2D()
    crease.moveTo(...f(side,0));crease.lineTo(...f(.5,1));crease.lineTo(...flap(side?1:-1))
    crease.closePath()
    paint(c,crease,'#ffedaaa6',.72,'#6942308e')
    paint(c,outlineSeam(f,side),null,1.6,'#fff9d5cf')
  }
  c.restore()
}

function outlineSeam(f:Face,side:number){
  const line=new Path2D()
  line.moveTo(...f(side,0));line.lineTo(...f(.5,1))
  return line
}

export function bind(c:C,t:number,stock:HTMLImageElement,compact:number){
  const n=arrivals.findLastIndex(at=>at<=t)+1
  const last=arrivals[n-1]??-1
  const page=volume(c,stock,t,n,arrivals.length,last)
  const planes:{a:Flight,p:Plane,opacity:number}[]=[]
  const sheets:Flight[]=[]
  for(const a of fleet){
    const remaining=a.arrival-t
    if(remaining<=0||remaining>a.duration)continue
    const opacity=ease(0,.209,a.duration-remaining)*(a.slot?ease(a.lead,a.lead+.21,remaining):1)
    if(opacity<=0)continue
    if(!a.slot&&a.duration-remaining<.39){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha*=.7*pulse(a.duration-remaining,.106,.113)
      spot(c,345,354,53,42,'#fff4b0','#ffc04e5e','#ffc04e00')
      c.restore()
    }
    if(remaining<a.lead*.72)sheets.push(a)
    else planes.push({a,p:flying(a,t,compact),opacity})
  }
  planes.sort((m,n)=>n.p.z-m.p.z)
  c.save()
  c.lineJoin='round'
  for(const {a,p,opacity} of planes){
    c.save();c.globalAlpha*=opacity*(1-ease(.1,.39,1-p.fold))
    trails(c,a,t,p,compact)
    c.restore()
  }
  // Keep incoming planes behind the closest leaf. The last one to
  // land is still suspended above all those already in the book.
  for(const {a,p,opacity} of planes){
    c.save();c.globalAlpha*=opacity
    if(a.red||p.span>34)spot(c,p.x,p.y,p.span*.75,p.span*.45,'#fff4b644','#ffdb6500')
    glider(c,view,p)
    c.restore()
  }
  for(const a of sheets)unfold(c,a,t,stock,page)
  if(n){
    const impact=pulse(t,last+.062,.117)
    if(impact>.024){
      c.save();c.globalAlpha*=impact
      for(let j=0;j<6;j++){
        const u=rand(n*6+j+.34)
        const [x,y]=page(u,.2,3)
        oval(c,x+8*Math.sin(j),y-(t-last)*155-12*u,1.18,1.26,'#ffe38dad')
      }
      c.restore()
    }
  }
  c.restore()
  plaque(c,t)
}
