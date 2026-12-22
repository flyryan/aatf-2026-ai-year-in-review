import type {Shot} from '../art.ts'
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,spot,tint,type as text} from '../../overture/paint.ts'
import {alpha,box,edge,filament,flare} from '../../august/stage.ts'
import {layer,rand,star} from '../../september/stage.ts'
import {clockwork} from '../../september/clockwork.ts'
import {composition,dolly,pulled,seated,volume} from './catalog.ts'
import {cover,maple} from './library.ts'
import {agent,arrivals,attention,bounces,domes,drops,flag,flagHeight,flags,hinge,hit,holes,ledge,loose,
  mount,plates,radius,relay,screw,screws,sentry,spark} from './watch.ts'

const ink='#2b1a1c',brass=['#ffe3a0','#c98a3c','#f1c573','#7d4820']
const lit=(t:number)=>ease(53.2,53.5,t)*(1-ease(60.7,61.5,t))
const beat=(t:number,at:number)=>arrivals.reduce((n,[time,i])=>i===at&&t>=time?n+Math.exp(-(t-time)/.19):n,0)

// Light leaves the observatory's lens and winds down into the first dome.
function descent(c:C,t:number,target:Point){
  const appear=ease(51.7,53.24,t),retire=ease(52.52,53.6,t)
  if(appear<=retire)return
  const point=(u:number):Point=>{
    const a=TAU*(2.4*u+.143*(t-53.77)),r=146*(1-u)**.8
    const k=ease(.25,1,u)
    return [mix(0,target[0],k)+r*Math.sin(a),mix(-172,target[1],u)+27*(1-u)*Math.cos(a)]
  }
  filament(c,point,retire,appear,'#ffd881',1.71,136)
  for(let i=1;i<117;i++){
    const u=rand(19*i)
    if(u>appear||u<retire)continue
    const [x,y]=point(u),spread=1-.86*u
    const life=.5+.5*Math.sin(t*4+i)
    const a=x+(rand(i*21)-.5)*54*spread,b=y+(rand(i*32)-.5)*33*spread
    if(i%9===0)star(c,a,b,life*4.16)
    else oval(c,a,b,life*1.34,life*1.34,'#ffedb8')
  }
}

// A model is a turning constellation. Its points brighten on each pass.
function model(c:C,t:number,i:number){
  const [x,y]=domes[i],hot=beat(t,i),on=lit(t)
  alpha(c,on,()=>{
    c.translate(x,y)
    c.save();c.globalCompositeOperation='screen'
    spot(c,0,0,31,39,`rgba(255,205,112,${.36+.45*Math.min(1,hot)})`,'#ff9b3a26','#ff8b2200')
    c.restore()
    const points=Array.from({length:13},(_,j)=>{
      const v=1-2*(j+.5)/13,a=j*2.39996+.62*t+i,r=Math.sqrt(1-v*v)
      return {x:23*r*Math.sin(a),y:28*v,z:r*Math.cos(a)}
    })
    for(const [j,p] of points.entries())for(const step of [3,5]){
      const q=points[j+step]
      if(q)alpha(c,.3+.17*(p.z+q.z)+.3*Math.min(1,hot),()=>edge(c,[p.x,p.y],[q.x,q.y],.62,'#ffd98f'))
    }
    for(const p of points)oval(c,p.x,p.y,1.35+.5*p.z,1.35+.5*p.z,p.z>0?'#fff6d2':'#e3a45b')
    star(c,0,0,4.4+4.6*Math.min(1.2,hot),.3*t)
  })
}

function tool(c:C,t:number){
  const [x,y]=domes[1],hot=beat(t,1)
  const turns=arrivals.reduce((n,[time,i])=>i===1?n+ease(time-.03,time+.36,t):n,0)
  for(const [dx,dy,r,teeth,way] of [[-7,5,15,12,1],[12,-13,9,7,-12/7]]){
    c.save();c.translate(x+dx,y+dy);c.rotate(way*turns*TAU/4+(way<0?.24:0))
    const gear=new Path2D()
    for(let j=0;j<teeth;j++)for(const [u,k] of [[0,1],[.3,1],[.4,1.2],[.72,1.2],[.82,1]]){
      const a=(j+u)*TAU/teeth
      gear.lineTo(r*k*Math.cos(a),r*k*Math.sin(a))
    }
    gear.closePath()
    paint(c,gear,tint(c,-r,-r,r,r,...brass),1,ink)
    oval(c,0,0,r*.62,r*.62,tint(c,-r,r,r,-r,'#8f5526','#e8b763'),0,.8,ink)
    for(let j=0;j<4;j++)edge(c,[0,0],xy(r*.6,j*TAU/4),r*.16,'#6b3d1e')
    oval(c,0,0,r*.2,r*.2,'#ffe7ab',0,.7,ink)
    c.restore()
  }
  c.save();c.globalCompositeOperation='screen'
  alpha(c,lit(t)*(.2+.7*Math.min(1,hot)),()=>spot(c,x,y,31,37,'#ffc56a9e','#ff9b3a30','#ff8b2200'))
  c.restore()
}
const xy=(r:number,a:number):Point=>[r*Math.cos(a),r*Math.sin(a)]

function light(c:C,t:number){
  const x=spark(t)
  if(x===undefined)return
  const y=domes[0][1]
  alpha(c,1-ease(60.7,61,t),()=>{
    const tail=spark(t-.085)??x
    if(tail<x)filament(c,u=>[mix(tail,x,u),y],0,1,'#ffe29a',2.1,8)
    star(c,x,y,8.3,5*t)
    flare(c,x,y,24,'#ffd584',.8)
  })
}

// What the monitor looks at. While it is attached, a pale cone follows
// the light through the machine.
function gaze(t:number):Point{
  const eye=sentry(t)
  if(t>loose)return [eye.x+30*Math.sin(23*t),eye.y+26*Math.cos(17*t)]
  const x=spark(t),fly=agent(t)
  const idle:Point=[mix(domes[0][0],domes[2][0],.5+.5*Math.sin(1.3*t)),domes[0][1]]
  const near=ease(54.5,54.74,t)
  const [a,b]=x===undefined?idle:[x,domes[0][1]] as Point
  return [mix(a,fly.x,near*.85),mix(b,fly.y,near*.85)]
}
function sight(c:C,t:number){
  const x=spark(t),power=attention(t)*(1-ease(54.62,54.86,t))
  if(x===undefined||power<.01)return
  const [mx,my]=mount,y=domes[0][1]
  alpha(c,power,()=>{
    c.globalCompositeOperation='screen'
    // Three nested cones keep the edge of the beam soft.
    for(const k of [1,.7,.42]){
      const beam=new Path2D()
      beam.moveTo(mx-7*k,my);beam.lineTo(x-23*k,y+9);beam.lineTo(x+23*k,y+9);beam.lineTo(mx+7*k,my);beam.closePath()
      paint(c,beam,tint(c,mx,my,x,y,'#c4fff38c','#7de8d54a','#7de8d51c'))
    }
    spot(c,x,y,20,15,'#c9fff28f','#7de8d500')
  })
}

function monitorEye(c:C,t:number,im:HTMLImageElement){
  const {x,y,angle,lean}=sentry(t),on=attention(t),R=radius
  if(t>loose){
    const height=Math.max(0,193-R-y)
    alpha(c,1-.72*Math.min(1,height/190),()=>
      spot(c,x+3,195,R*(.93+height/260),6+height/40,'#1a0b0ed8','#1a0b0e70','#1a0b0e00'))
  }
  c.save()
  c.translate(x,y);c.scale(1-.1*lean,1-.03*lean);c.rotate(angle)
  if(t<loose)oval(c,2,3,R*1.02,R*1.02,'#1d0e1080')
  c.imageSmoothingQuality='high'
  layer(c,im,0,0,R*2.09)
  const glass=.505*R
  const [gx,gy]=gaze(t),d=Math.hypot(gx-x,gy-y)||1
  const reach=.4*glass*Math.min(1,d/46)
  // Turn the target into the monitor's own frame before moving the pupil.
  const a=Math.atan2(gy-y,gx-x)-angle,px=reach*Math.cos(a),py=reach*Math.sin(a)
  alpha(c,on,()=>{
    const lens=new Path2D();lens.arc(0,0,glass,0,TAU);c.clip(lens)
    spot(c,px*.4,py*.4,glass*1.25,glass*1.25,'#7ff0dc','#2fae9f','#0d4f5b','#06222f')
    for(let i=0;i<30;i++){
      const b=i*TAU/30,r=glass*(.72+.13*rand(i*7))
      edge(c,[px+.36*glass*Math.cos(b),py+.36*glass*Math.sin(b)],[px*.7+r*Math.cos(b),py*.7+r*Math.sin(b)],.6,i%2?'#d6fff0b0':'#0c4d569c')
    }
    oval(c,px,py,glass*.39,glass*.39,'#04121c',0,.9,'#c8fff0')
    oval(c,px-.14*glass,py-.15*glass,glass*.1,glass*.1,'#ffffff')
    paint(c,`M${-.77*glass} ${-.2*glass}Q${-.62*glass} ${-.72*glass} ${-.1*glass} ${-.8*glass}`,null,1.5,'#ffffff80')
  })
  alpha(c,on,()=>{
    oval(c,0,-.836*R,1.85,1.85,'#a7ffbf')
    flare(c,0,-.836*R,9,'#5dff9c',.8)
  })
  // The screws in the painting are fixed. Leave holes where they came out.
  for(const [i,s] of screws.entries()){
    const [u,v]=[[-1,1],[1,1],[1,-1],[-1,-1]][i]
    const hx=u*.597*R,hy=v*.597*R
    if(t<s.at){
      const {angle:spin,out}=screw(i,t)
      if(out>0)fastener(c,hx,hy,spin,1+.55*out)
    }else oval(c,hx,hy,1.95,1.95,'#160c10',0,.7,'#7a4b22')
  }
  c.restore()
}
function fastener(c:C,x:number,y:number,angle:number,k=1){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k)
  oval(c,0,0,2.35,2.35,tint(c,-2,-2,2,2,'#fff0b8','#d6964a','#87501f'),0,.6,ink)
  edge(c,[-1.6,0],[1.6,0],.75,'#4a2917')
  c.restore()
}
function loosened(c:C,t:number,i:number){
  const {x,y,angle,free}=screw(i,t)
  if(!free)return
  const {floor,land}=drops[i]
  alpha(c,ease(land-.3,land,t),()=>spot(c,x+1,floor+2.6,6.5,1.9,'#1a0b0ecc','#1a0b0e00'))
  c.save();c.translate(x,y);c.rotate(angle)
  box(c,-1.1,-1.2,9.2,2.4,.7,tint(c,0,-1.4,0,1.4,'#ffe3a0','#b8752f','#6d3f1c'),.55,ink)
  for(let j=0;j<4;j++)edge(c,[2+1.6*j,-1.2],[1.4+1.6*j,1.2],.4,'#5a321a')
  box(c,-3.4,-2.9,2.7,5.8,1.1,tint(c,0,-3,0,3,'#fff0b8','#d6964a','#87501f'),.6,ink)
  c.restore()
}

function sign(c:C,t:number,i:number){
  const {x,width}=flags[i],up=flag(t,i)
  const post=tint(c,x-3,0,x+3,0,'#7d4820','#ffe3a0','#8f5526')
  box(c,x-2.1,hinge,4.2,31,1,post,.8,ink)
  const tall=Math.sin(Math.min(1,up)*TAU/4)*flagHeight*(1+.35*Math.max(0,up-1))
  if(tall>1){
    c.save();c.translate(x,hinge);c.transform(1,0,.055*(1-Math.min(1,up)),tall/flagHeight,0,0)
    box(c,-width/2,-flagHeight,width,flagHeight,5,tint(c,0,-flagHeight,0,0,...brass),1.6,ink)
    box(c,-width/2+4,-flagHeight+4,width-8,flagHeight-8,3,
      tint(c,-width/2,-flagHeight,width/2,0,'#fff6dc','#ffedc4','#f1cf94'),1,'#7a4a26')
    for(const s of [-1,1])oval(c,s*(width/2-9),-flagHeight+9,1.6,1.6,'#b87a35',0,.6,ink)
    if(i)text(c,'“No.”',1,-24,43,'#9c2717','900 Gotham','center',width-16)
    else for(const [j,line] of ['Did you','remove the','monitoring?'].entries())
      text(c,line,0,-55+20.5*j,18.6,ink,'900 Gotham','center',width-16)
    alpha(c,.55*(1-Math.min(1,up)),()=>box(c,-width/2,-flagHeight,width,flagHeight,5,'#2a1416'))
    c.restore()
  }
  box(c,x-width/2-2,hinge-2,width+4,5,2.5,tint(c,0,hinge-2,0,hinge+3,...brass),1,ink)
}

function book(c:C,t:number,cel:HTMLImageElement){
  const v=volume(t)
  if(t>=seated||!v.visible)return
  alpha(c,v.visible,()=>{
    const size=v.width/200,breadth=Math.cos(v.yaw),depth=-33*Math.sin(v.yaw)
    if(v.width>40)spot(c,v.x+10,v.y+.71*v.width+9,.58*v.width,13,'#1a0b0e8a','#1a0b0e00')
    c.translate(v.x,v.y);c.rotate(v.roll);c.scale(size,size)
    const left=-100*breadth
    // Cloth and raised gilt bands along the spine, then the front board.
    if(depth>.3){
      box(c,left-depth,-144,depth+1,288,3,tint(c,left-depth,0,left,0,'#0c3a41','#23818a','#125059'),2.4,'#10222a')
      for(const y of [-112,-63,61,108])box(c,left-depth,y,depth,7,1,'#d9a653',1,'#5f3a1c')
    }
    c.translate(left,0);c.scale(breadth,1)
    cover(c,cel,maple)
    alpha(c,.5*Math.sin(-v.yaw),()=>box(c,0,-145,200,290,6,'#14252d'))
  })
}

function firefly(c:C,t:number){
  if(t<53.7)return
  const {x,y,scale,fly}=agent(t)
  c.save()
  alpha(c,ease(53.7,54,t),()=>{
    c.save();c.globalCompositeOperation='screen'
    spot(c,x,y,46*scale,42*scale,'#ffc35c42','#ff9d2f14','#ff8b2200')
    c.restore()
    for(let j=1;j<13;j++){
      const p=agent(t-j*.019)
      oval(c,p.x-8*Math.cos(.7),p.y+2,.4+.11*(13-j),.4+.11*(13-j),`rgba(255,226,140,${.3-.022*j})`)
    }
    c.translate(x,y);c.scale(scale,scale)
    clockwork(c,fly,t)
  })
  c.restore()
}

// A request runs from the model to a tool and back. The agent takes off
// the monitor above it, and leaves the light running underneath.
export const monitor:Shot=(c,w,h,t,a)=>{
  const {x,y,unit}=composition(w,h),move=dolly(t)
  c.save();c.translate(x,y);c.scale(unit,unit)
  const k=1/move.width
  alpha(c,ease(51.97,53.12,t),()=>descent(c,t,[k*(domes[0][0]+move.x),k*(domes[0][1]+move.y)]))
  c.scale(k,k);c.translate(move.x,move.y)
  alpha(c,ease(51.97,53.12,t)*(1-ease(62.18,62.5,t)),()=>{
    spot(c,relay.x+8,191,194,15,'#170a0df2','#1a0b0e9c','#1a0b0e00')
    spot(c,relay.x,187,176,7,'#0f0608f0','#12070abf','#1a0b0e00')
    for(const i of [0,1])sign(c,t,i)
    model(c,t,0);tool(c,t);model(c,t,2)
    light(c,t)
    layer(c,a['sky-relay'],relay.x,relay.y,relay.width)
    // Empty screw holes in the mounting plate.
    for(const [hx,hy] of holes)oval(c,hx,hy,2.3,2.3,'#180c0f',0,.7,'#7a4b22')
    for(const [i,[px,py]] of plates.entries()){
      box(c,px-34,py-10,68,20,4,tint(c,px-34,py-10,px+34,py+10,'#8a5426','#f3c878','#ffe9b0','#d79a4c','#8a5426'),1.2,ink)
      for(const s of [-1,1])oval(c,px+s*29.5,py,1.3,1.3,'#5d3519')
      text(c,i===1?'Tool':'Model',px,py+5.6,16,ink,'900 Gotham','center',54)
    }
    alpha(c,.5*lit(t),()=>{
      c.globalCompositeOperation='screen'
      for(const [i,[px]] of domes.entries())spot(c,px,ledge+8,38,8,`rgba(255,190,92,${.25+.5*Math.min(1,beat(t,i))})`,'#ff9b3a00')
    })
    sight(c,t)
    if(t<hit)monitorEye(c,t,a['sky-sentry'])
    for(const i of screws.keys())loosened(c,t,i)
    if(t>=hit)monitorEye(c,t,a['sky-sentry'])
    // Dust and a brief ring of light where the brass meets the desk.
    for(const [at] of bounces)if(t>at&&t<at+.6)for(let i=0;i<14;i++){
      const s=t-at,d=(rand(i*31+at)-.5)*150
      alpha(c,.55*(1-s/.6),()=>oval(c,sentry(at).x+d*(1-Math.exp(-5*s)),193-13*rand(i*17)*Math.sin(Math.PI*s/.6),1.1,.8,'#ffd99c'))
    }
    for(const {at,x,y} of screws)star(c,x,y,8*pulse(t,at,.05),.3)
  })
  c.restore()
  c.save();c.translate(x,y);c.scale(unit,unit)
  if(t<61.2)firefly(c,t)
  if(t>pulled-.06)book(c,t,a['sky-bindings'])
  if(t>=61.2)firefly(c,t)
  c.restore()
}
