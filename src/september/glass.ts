import {type C,type Point,TAU,ease,mix,oval,pulse,spot,tint} from '../overture/paint.ts'
import {cubic,filament} from '../july/frame.ts'
import {travel} from './camera.ts'
import type {Shot} from './art.ts'
import {alpha,layer,portrait,rand,rem,star} from './stage.ts'
import {bank} from './papers.ts'
import {bar} from './timing.ts'

// Anthropic reported one enzyme that copies RNA into DNA, a smaller partner
// protein and a long run of evenly spaced DNA repeats. No structure has been
// published, so the folds are representative. The strand is schematic too.
export const agents=950
// The find lands on a downbeat. Each repeat lights a triplet later, and
// tools/september-cues.mjs gives the same times to the sound effects.
export const found=bar(89)
export const step=bar(1)/12
export const rung=22
const turn=231,every=6,repeat=3
const size={enzyme:322,partner:178}
// The warm pocket in the painted enzyme, as a fraction of its frame.
const pocket:Point=[-.126,.007]

type Plan={angle:number,enzyme:Point,partner:Point}
const wide:Plan={angle:-.43,enzyme:[126,116],partner:[-122,-151]}
const tall:Plan={angle:-.62,enzyme:[62,178],partner:[-128,-152]}
const plan=(w:number,h:number)=>portrait(w,h)?tall:wide

function sway(p:Plan,t:number){
  const near=ease(found-.31,found+1.24,t)
  const bob=(at:Point,i:number):Point=>[
    at[0]*(1.29-.29*near)+6*Math.sin(t*.83+i*2),at[1]*(1.34-.34*near)+7*Math.sin(t*.71+i*1.7)]
  const [x,y]=bob(p.enzyme,0),angle=.058*Math.sin(t*.61)-.05
  const s=size.enzyme*(.77+.23*near)
  const co=Math.cos(angle)*s,si=Math.sin(angle)*s
  return {near,enzyme:{x,y,s,angle},partner:{at:bob(p.partner,1),s:size.partner*(.72+.28*near)},
    warm:[x+pocket[0]*co-pocket[1]*si,y+pocket[0]*si+pocket[1]*co] as Point}
}
function field(w:number,h:number,t:number){
  const [x,y]=bank(w,h),p=plan(w,h)
  const unit=portrait(w,h)?Math.min(w/522,h/918):Math.min(w/961,h/536)
  const zoom=travel(t,[[144,2.35],[145,1.24],[146,1.05],[148.33,.94],[150,1],[151.55,1.17],[152.62,2.69]])
  const pose=sway(p,t),close=ease(150.7,152.3,t)
  // The camera closes on the warm pocket. Take the pan out of the scene so
  // the next join still starts from the middle of the picture.
  return {x,y,k:zoom*unit,p,pose,pan:[pose.warm[0]*close,pose.warm[1]*close] as Point}
}
// Where a point on the strand sits across the picture, for the sound.
export function across(w:number,h:number,t:number,s:number){
  const {x,k,p,pan}=field(w,h,t)
  return (x+k*(axis(p,s).x-pan[0]))/w
}
export function nucleus(w:number,h:number,t:number){
  const {x,y,k,pose,pan}=field(w,h,t),lit=ease(149,150.7,t)
  return [x+k*(pose.warm[0]*lit-pan[0]),y+k*(pose.warm[1]*lit-pan[1])] as Point
}

// Distance along the strand slides past while the agents search. A frame
// moves less than half the space between two bases, so it cannot strobe.
export const slide=(t:number)=>travel(t,[[143.4,-1010],[144.4,-800],[147,-172],[found-.25,0],[153,34]])
function axis(p:Plan,s:number,off=0,deep=0){
  const q=880/(880+.4*s+deep)
  const u=s*q,v=(off+23*Math.sin(s*.0052+.4))*q
  const co=Math.cos(p.angle),si=Math.sin(p.angle)
  return {x:u*co-v*si,y:u*si+v*co,q}
}
const phase=(m:number,t:number,i:number)=>TAU*m/turn+.34*t+i*2.46
function backbone(p:Plan,s:number,t:number,i:number){
  const a=phase(s+slide(t),t,i)
  return {...axis(p,s,61*Math.cos(a),-61*Math.sin(a)),z:Math.sin(a)}
}
const bandOf=(j:number)=>Math.floor((j+1)/every)
const inBand=(j:number)=>rem((j+1)/every)*every<repeat-.01
export const lightAt=(band:number)=>found+step*Math.abs(band)
const lit=(t:number,j:number)=>inBand(j)?ease(0,.24,t-lightAt(bandOf(j))):0

type Node=ReturnType<typeof backbone>
// Taper each half turn with the lens, then add its ink, glass and highlight.
// The first and last node lie past its ends and only give the direction there.
function strand(c:C,nodes:Node[],front:boolean){
  const last=nodes.length-2,across=nodes.slice(1,-1).map((n,k)=>{
    const a=nodes[k],b=nodes[k+2],ax=n.x-a.x,ay=n.y-a.y,bx=b.x-n.x,by=b.y-n.y
    const d=Math.hypot(ax+bx,ay+by)||1,bend=2*(ax*by-ay*bx)/(Math.sqrt((ax*ax+ay*ay)*(bx*bx+by*by))*d||1)
    return {x:n.x,y:n.y,nx:-(ay+by)/d,ny:(ax+bx)/d,r:8.1*n.q,bend}
  })
  const edge=(grow:number,shift=0,short=0)=>{
    const path=new Path2D(),end=across.length-1-short
    // Inside a tight bend the edge stops at its middle and can't fold over.
    const add=(i:number,wide:number)=>{
      const {x,y,nx,ny,r,bend}=across[i],v=r*wide*bend>.98?.98/bend:r*wide
      path.lineTo(x+nx*v,y+ny*v)
    }
    for(let i=short;i<=end;i++)add(i,shift+grow)
    for(let i=end;i>=short;i--)add(i,shift-grow)
    path.closePath()
    return path
  }
  // The half behind reaches one step under the one in front and outlines that
  // step for both, so no ink crosses the glass inside the tightest bend.
  const a=nodes[front?1:2],b=nodes[front?last:last-1]
  c.fillStyle='#06202c';c.fill(edge(1.3,0,front?1:0))
  // Front and back meet in the same middle tone at the edge of the coil.
  c.fillStyle=front?tint(c,a.x,a.y,b.x,b.y,'#3b8391','#8fd3d3','#b4e8e4','#8fd3d3','#3b8391'):
    tint(c,a.x,a.y,b.x,b.y,'#3b8391','#285f70','#1f5060','#285f70','#3b8391')
  c.fill(edge(1))
  c.fillStyle=tint(c,a.x,a.y,b.x,b.y,...(front?['#23637380','#2f7f8f66','#2f7f8f66','#23637380']:['#23637380','#17465799','#17465799','#23637380']))
  c.fill(edge(.34,.62))
  c.fillStyle=front?tint(c,a.x,a.y,b.x,b.y,'#f0fffb00','#f0fffbd9','#f0fffbe8','#f0fffbd9','#f0fffb00'):
    tint(c,a.x,a.y,b.x,b.y,'#8fc9cc00','#8fc9cc4d','#8fc9cc00')
  c.fill(edge(.16,-.42))
}
// A pairs with T and G pairs with C. Every repeat has the same three pairs.
const pairs=[['#7cc7d6','#c9b4e4'],['#c9b4e4','#7cc7d6'],['#8bd9bb','#e6c3ae'],['#e6c3ae','#8bd9bb']]
const letters=[0,3,1]
export const pairAt=(j:number)=>inBand(j)?letters[Math.round(rem((j+1)/every)*every)]:Math.floor(rand(j*7+903)*4)
function bases(c:C,p:Plan,t:number,j:number,s:number){
  const a=backbone(p,s,t,0),b=backbone(p,s,t,1),on=lit(t,j)
  const [one,two]=pairs[pairAt(j)],x=mix(a.x,b.x,.5),y=mix(a.y,b.y,.5)
  const r=(4.5+.8*(a.z+b.z))*a.q
  const bar=(from:Node,color:string)=>{
    // At the edge of the coil a strand is seen from its side, and the base
    // starts below it. Anywhere else it starts in the middle of the strand.
    const long=Math.hypot(x-from.x,y-from.y)||1,u=Math.min(.6,10.3*from.q*(1-ease(.1,.5,Math.abs(from.z)))/long)
    c.beginPath();c.moveTo(mix(from.x,x,u),mix(from.y,y,u));c.lineTo(x,y)
    c.lineWidth=r+2.6*a.q;c.strokeStyle='#072330';c.stroke()
    c.lineWidth=r;c.strokeStyle=color;c.stroke()
  }
  const shade=.62+.19*(a.z+b.z)
  alpha(c,shade,()=>{bar(a,one);bar(b,two)})
  if(on>0)alpha(c,on,()=>{bar(a,'#ffd068');bar(b,'#ffb23f')})
}
// Each strand passes from front to back exactly at the edge of the coil. The
// half behind runs on under the one in front, so no gap can open.
const fine=32
export const lap=turn/2/fine
export function halves(t:number,i:number,from:number,to:number){
  const zero=slide(t)+turn*(.34*t+i*2.46)/TAU,list:{from:number,to:number,front:boolean}[]=[]
  for(let k=Math.floor((from+zero)/(turn/2));k*turn/2-zero<to;k++){
    const front=rem(k/2)<.25,over=front?0:lap
    list.push({from:k*turn/2-zero-over,to:(k+1)*turn/2-zero+over,front})
  }
  return list
}
function helix(c:C,p:Plan,t:number){
  const from=-760,to=1240,offset=slide(t)
  const arcs=[0,1].flatMap(i=>halves(t,i,from,to).map(({from,to,front})=>({front,
    nodes:Array.from({length:Math.round((to-from)/lap)+3},(_,k)=>backbone(p,from+(k-1)*lap,t,i))})))
  const far=(s:number)=>.27+.73*ease(1180,330,s)
  c.save();c.lineCap='butt'
  const depth=(list:typeof arcs)=>list.sort((a,b)=>a.nodes[0].q-b.nodes[0].q)
  for(const a of depth(arcs.filter(a=>!a.front)))strand(c,a.nodes,false)
  const first=Math.ceil((from+offset)/rung),last=Math.floor((to+offset)/rung)
  for(let j=last;j>=first;j--){
    const s=j*rung-offset
    alpha(c,far(s),()=>bases(c,p,t,j,s))
  }
  for(const a of depth(arcs.filter(a=>a.front)))strand(c,a.nodes,true)
  // Bloom around each repeat after the ink, from the one agent outwards.
  c.globalCompositeOperation='screen'
  for(let b=Math.floor(first/every);b<=Math.ceil(last/every);b++){
    const on=ease(0,.3,t-lightAt(b))
    if(on<=0)continue
    const s=(b*every+.5*(repeat-1)-1)*rung-offset,o=axis(p,s)
    const fresh=pulse(t,lightAt(b)+.15,.2)
    alpha(c,far(s)*on*(.63+.37*fresh),()=>
      spot(c,o.x,o.y,96*o.q,96*o.q,'#ffdf8d8f','#ffb13e3d','#ff9d2100'))
  }
  c.restore()
}

// The other 949 keep moving. One slows, looks back along the strand and stops.
export const seeker=(t:number)=>travel(t,[[144.9,-400],[146.5,-96],[147.15,108],[147.85,0]])
function search(c:C,p:Plan,t:number,front:boolean){
  const quiet=1-.58*ease(found,found+1.1,t)
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<agents;i++){
    const speed=210+390*rand(i*13+5)
    const s=rem(rand(i*3+11)+speed*(t-140)/2050)*2050-790
    const a=TAU*rand(i*29)+(1.1+rand(i))*t,near=Math.sin(a)>0
    if(near!==front)continue
    const r=78+64*rand(i*17+3)**2
    const o=axis(p,s,r*Math.cos(a),-r*Math.sin(a))
    const tail=axis(p,s-speed*.052,r*Math.cos(a-.07),-r*Math.sin(a-.07))
    const glow=(near?.94:.5)*quiet*ease(-790,-560,s)*(1-ease(820,1240,s))
    if(glow<.02)continue
    const width=(near?2.3:1.55)*o.q*(.7+.6*rand(i*41))
    c.globalAlpha=glow*.52
    c.strokeStyle=i%7?'#8ff0e6':'#f7e3b4';c.lineWidth=width;c.lineCap='round'
    c.beginPath();c.moveTo(tail.x,tail.y);c.lineTo(o.x,o.y);c.stroke()
    c.globalAlpha=glow
    oval(c,o.x,o.y,width*.72,width*.72,'#edfffb')
  }
  c.restore()
}
function finder(c:C,p:Plan,t:number){
  const show=ease(145.05,145.8,t)*(1-.5*ease(found+1.1,found+2.4,t))
  if(!show)return
  const o=axis(p,seeker(t),-92+18*Math.sin(t*2.1),-40),flash=pulse(t,found,.33)
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=show
  for(let i=16;i>0;i--){
    const v=axis(p,seeker(t-i*.018),-92+18*Math.sin((t-i*.018)*2.1),-40)
    oval(c,v.x,v.y,4.4-.23*i,4.4-.23*i,'#ffc14d30')
  }
  const beam=axis(p,seeker(t),0),look=ease(147.43,147.92,t)*(1-ease(150.2,151,t))
  if(look){
    c.globalAlpha=show*look*.7
    c.fillStyle=tint(c,o.x,o.y,beam.x,beam.y,'#ffe7a4c4','#ffbf5400')
    const dx=beam.x-o.x,dy=beam.y-o.y
    c.beginPath();c.moveTo(o.x,o.y);c.lineTo(beam.x-dy*.62,beam.y+dx*.62)
    c.lineTo(beam.x+dy*.62,beam.y-dx*.62);c.closePath();c.fill()
    c.globalAlpha=show
  }
  spot(c,o.x,o.y,44+74*flash,44+74*flash,'#fff4c9','#ffc04d7a','#ff9d2600')
  star(c,o.x,o.y,17+31*flash,.2*Math.sin(t))
  c.restore()
}

function proteins(c:C,p:Plan,t:number,a:Parameters<Shot>[4]){
  const {near,enzyme:e,partner:q,warm}=sway(p,t)
  if(!near)return
  const thread=ease(found+.12,found+1.05,t),gone=1-ease(150.6,151.5,t)
  // The enzyme, its partner and the repeats belong to one system.
  const link=(to:Point,band:number)=>{
    const s=(band*every+.5*(repeat-1)-1)*rung-slide(t),o=axis(p,s)
    const path=(u:number)=>cubic([o.x,o.y],[mix(o.x,to[0],.18)+31,mix(o.y,to[1],.55)],
      [mix(o.x,to[0],.72)-24,mix(o.y,to[1],.71)],to,u)
    alpha(c,.8*gone,()=>filament(c,path,0,thread,'#ffc35c',1.05))
  }
  link(warm,0);link(q.at,-1)
  alpha(c,ease(0,.62,near),()=>{
    spot(c,q.at[0],q.at[1],q.s*.78,q.s*.8,'#ffb45b30','#8a4a2300')
    c.save();c.translate(...q.at);c.rotate(.19+.08*Math.sin(t*.77))
    layer(c,a.accessory,0,0,q.s);c.restore()
    spot(c,e.x,e.y,e.s*.72,e.s*.7,'#041f2eb8','#04202e52','#04202e00')
    c.save();c.translate(e.x,e.y);c.rotate(e.angle)
    layer(c,a.transcriptase,0,0,e.s);c.restore()
    const beat=.5+.5*Math.sin((t-found)*2.6)
    c.save();c.globalCompositeOperation='screen'
    spot(c,...warm,74+13*beat,69+13*beat,'#fff0bd','#ffb8437a','#ff9f2500')
    star(c,...warm,14+7*beat,.3);c.restore()
  })
}
function drops(c:C,t:number,depth:number){
  for(let j=0;j<114;j++){
    const k=rem(.0123*t*(.51+rand(32*j))+rand(43*j))
    const q=rand(j*3+depth*8)
    const x=1040*(q-.62)+Math.cos(1.27*t+j)*13,y=860*(k-.5)
    const r=rand(j+793)**5*depth*depth*2.8+.47
    alpha(c,(.24+.37*Math.sin(j+46)**2)*Math.sin(k*Math.PI),()=>{
      if(r>1.35){
        oval(c,x,y,r,r,'#0d42471d',0,.55,'#76d8d770')
        oval(c,x-r*.53,y-r*.61,r*.28,r*.13,'#e5f9fc',-.37)
        spot(c,x,y,r*2.7,r*2.45,'#3ac5c046','#1a99c900')
      }else oval(c,x,y,r,r,'#b6fff3')
    })
  }
}
export const discover:Shot=(c,w,h,t,a)=>{
  const {x,y,k,p,pan}=field(w,h,t),flash=pulse(t,found,.33)
  c.fillStyle=tint(c,0,0,w,h,'#041224','#073140','#071727')
  c.fillRect(0,0,w,h)
  c.save();c.translate(x-pan[0]*k,y-pan[1]*k);c.scale(k,k)
  spot(c,0,0,478,444,'#22948ba6','#066b735f','#0a366000')
  drops(c,t,1)
  search(c,p,t,false)
  helix(c,p,t)
  search(c,p,t,true)
  proteins(c,p,t,a)
  finder(c,p,t)
  drops(c,t,2)
  alpha(c,.3*flash,()=>{
    c.globalCompositeOperation='screen'
    spot(c,0,3,470,418,'#fff8c1','#ffac4928','#ffb34000')
  })
  c.restore()
}
