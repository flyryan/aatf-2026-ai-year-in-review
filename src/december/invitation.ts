import {type C,type Set,type Art,type Point,edge,line,text,tint,rect,dissolve,paint,
  specks,spot,locate,pulse,ease,mix,cover,sheet} from './stage.ts'
import {source} from '../overture/plates.ts'
import {ceremony,flash} from './ceremony.ts'
import {type V,transform,cameraDistance} from './space.ts'
import {point,parts,foldProgress} from './fold.ts'
import {emptied} from '../overture/kept.ts'

const foil='#bf7931'
type Edges=[left:number,top:number,right:number,bottom:number]
const trim:Edges=[-300,-192,300,192]
// The camera flash holds the ceremony still. The same moment becomes the
// photograph as its paper border comes into frame.
const crop=.52
function border(c:C,[l,top,r,b]:Edges){
  const paper=new Path2D()
  paper.rect(l,top,r-l,b-top);paper.rect(l+20,top+18,r-l-40,b-top-88)
  c.fillStyle=tint(c,l,top,r,b,'#fbd9a4','#fff8e0','#fff1d6','#f3c88f')
  c.fill(paper,'evenodd')
  rect(c,l+20,top+18,r-l-40,b-top-88,3,null,2.4,foil)
  text(c,'The group wedding',0,b-23,38,'#5a2926','italic Georgia','center',430)
}
function photo(c:C,a:Art){
  const [l,top,r,b]=trim
  c.save();c.beginPath();c.rect(l+20,top+18,r-l-40,b-top-88);c.clip()
  c.translate(0,-26);c.scale(crop,crop);ceremony(c,a,flash);c.restore()
  border(c,trim)
}

const portrait=(p:V):Point=>[p[0]*cameraDistance/(cameraDistance-p[2]),p[1]*cameraDistance/(cameraDistance-p[2])]
function projectCard(c:C,im:HTMLCanvasElement,src:Point[],dst:Point[]){
  // A panel can start with three corners in one line. Map from the widest
  // triangle it has, or that part of the sheet would be left open.
  let pick=[0,1,2],most=0
  for(let i=1;i<src.length;i++)for(let j=i+1;j<src.length;j++){
    const size=Math.abs((src[i][0]-src[0][0])*(src[j][1]-src[0][1])-(src[j][0]-src[0][0])*(src[i][1]-src[0][1]))
    if(size>most){most=size;pick=[0,i,j]}
  }
  const [[x,y],[a,b],[m,n]]=pick.map(i=>src[i]),[[u,v],[j,k],[l,h]]=pick.map(i=>dst[i])
  const den=(a-x)*(n-y)-(m-x)*(b-y)
  if(Math.abs(den)<.001)return
  const A=((j-u)*(n-y)-(l-u)*(b-y))/den,B=((k-v)*(n-y)-(h-v)*(b-y))/den
  const C=((l-u)*(a-x)-(j-u)*(m-x))/den,D=((h-v)*(a-x)-(k-v)*(m-x))/den
  if(Math.abs(A*D-B*C)<.0003)return
  c.transform(A,B,C,D,u-x*A-y*C,v-x*B-y*D)
  c.drawImage(im,-300,-192,600,384)
}
// The four lines of air come out from under the wings, so they begin where the
// folded sheet hides them.
export const airs=[-68,-50,-32,-14]
function beam(c:C,t:number,r:number){
  const v=ease(2.55,3.4,t)
  const k=1-ease(3.87,4.65,t)
  if(v*k<=0)return
  for(let i=0;i<4;i++){
    c.save()
    c.lineWidth=(i%2?1.5:3)*r
    c.lineCap='round'
    const l=i*27-99
    const q=new Path2D()
    q.moveTo(-134,airs[i])
    q.bezierCurveTo(-490,l+61,-521,l-72*Math.cos(t*6+i),-1078,l-138)
    c.globalAlpha=v*k*.9
    paint(c,q,null,i===1?4:2,tint(c,-914,0,-168,0,'#ffde4c00','#f1d0737d','#fff9c3'))
    c.restore()
  }
}
// The sheet's panels in the order they are painted, the furthest first.
export function pile(t:number,angle:number){
  const folds=foldProgress(t)
  const bank=ease(1.4,3.42,t)
  const pitch=.51*ease(.23,1.1,t)-.49*ease(1.1,1.89,t)+bank*(.81+.29*Math.sin(3.7*t))
  const yaw=-.38*ease(.31,1.64,t)+.57*ease(2.44,4,t)
  const spine=transform(yaw,pitch)(300,0,0)
  const view=transform(yaw,pitch,angle-Math.atan2(spine[1],spine[0]))
  const centers=new Map<number,number>()
  const faces=parts.map((leaf,index)=>{
    const {side,uv,active}=leaf
    const p=uv.map(v=>view(...point(leaf,v,folds)))
    const dest=p.map(portrait)
    const z=p.reduce((sum,v)=>sum+v[2],0)/p.length
    const [a,b,e]=dest
    const area=(b[0]-a[0])*(e[1]-a[1])-(e[0]-a[0])*(b[1]-a[1])
    const back=area<0
    // Keep coincident faces in physical fold order. A second fold
    // reverses the first two layers, and a bank exposes their backs.
    const inner=active[0],outer=active[1]
    const layer=outer?(inner?2:3):inner?1:0
    const panel=(active[2]?2:1)*side
    const above=back===(inner!==outer)
    if(!centers.has(panel))centers.set(panel,view(...point(leaf,[-211,side*(active[2]?123:31)],folds))[2])
    if(!inner&&!outer)centers.set(panel,z)
    const crease=active.reduce((acc,on,i)=>Math.max(acc,on?folds[i]:0),0)
    return {uv,world:p,dest,back,side,layer,above,panel,z,index,crease,active}
  })
  faces.sort((a,b)=>{
    if(t>=1.69&&a.panel!==b.panel)return centers.get(a.panel)!-centers.get(b.panel)!
    if(t>=1.69)return (a.layer-b.layer)*(a.above?1:-1)
    if(t>=.83&&t<1.69&&a.active[1]===b.active[1])return (a.layer-b.layer)*(a.above?1:-1)
    return a.z-b.z
  })
  // Towards the end of a fold the panels it turns come down on the others.
  // Their depths no longer tell them apart, but they belong on top.
  const turn=t<.83?0:1
  if(t<1.69&&folds[turn]>.87)faces.sort((a,b)=>Number(a.active[turn])-Number(b.active[turn]))
  return faces
}
function origami(c:C,im:HTMLCanvasElement,t:number,angle:number){
  const folds=foldProgress(t),faces=pile(t,angle)
  if(t<1.75){
    c.save();c.translate(-9-31*folds[0],11+36*folds[0])
    c.globalAlpha=.45*(1-ease(.7,1.75,t))
    const shadow=new Path2D()
    for(const {dest} of faces){
      shadow.moveTo(...dest[0])
      for(const p of dest)shadow.lineTo(...p)
      shadow.closePath()
    }
    paint(c,shadow,'#111421')
    c.restore()
  }
  for(const {dest,uv,back,active,side,crease} of faces){
    const p=new Path2D()
    for(const [x,y] of dest)p.lineTo(x,y)
    p.closePath()
    // The last crease turns the front of a wing outwards.
    const outside=back?1:active[2]?ease(.04,.3,folds[2]):0
    if(!back){
      // Neighbouring triangles overlap by a hair, so no crease shows in
      // the photograph before that corner of it has started to lift.
      const u=dest.reduce((n,q)=>n+q[0],0)/dest.length,v=dest.reduce((n,q)=>n+q[1],0)/dest.length
      const snug=new Path2D()
      for(const [x,y] of dest){const d=Math.hypot(x-u,y-v)||1;snug.lineTo(x+(x-u)/d*1.6,y+(y-v)/d*1.6)}
      snug.closePath();c.save();c.clip(snug);projectCard(c,im,uv,dest);c.restore()
    }
    const paper=tint(c,-193,-183,135,185,'#a73922','#f06a33','#e44323','#7d1e1b')
    if(back)paint(c,p,paper,2.2,paper)
    c.save();c.clip(p)
    const bright=side<0?1:0
    // The shade deepens as the paper lifts.
    const deep=ease(.02,.3,crease)
    if(outside)dissolve(c,deep*outside,()=>paint(c,p,bright?'#ffe9ba20':'#3e141439'))
    if(outside<1)dissolve(c,deep*(1-outside),()=>paint(c,p,tint(c,...dest[0],...dest[2],'#230c1729','#2206187c')))
    c.restore()
    const ink=back?'#650f16':'#703126'
    for(let j=0;j<dest.length;j++){
      const k=(j+1)%dest.length
      const end=uv[j][0]===-300&&uv[k][0]===-300
      const rim=Math.abs(uv[j][1])===192&&Math.abs(uv[k][1])===192
      if(end||rim)line(c,dest[j],dest[k],3.35,ink)
      else if(crease>.06)dissolve(c,.85*crease,()=>line(c,dest[j],dest[k],1.98,ink))
    }
  }
}
let letter:C|undefined
let letterReady=false
emptied(()=>{letter=undefined;letterReady=false})
export function wedding(s:Set){
  const {t,c,w,h,a,k,x:cx,y:cy}=s
  const f=t-4.8
  const float=ease(.07,2.33,f)
  const lift=ease(2.32,3.91,f)
  const depart=ease(3.76,4.99,f)
  const print=ease(flash+.1,4.62,t)
  // The whole party has to fit between the edges of a phone.
  const fit=.93*(s.tall?1-.1*ease(1.3,2.8,t):1)
  c.save()
  const zoom=mix(fit/crop,1.12,print)
  if(f<=.024){
    // Draw the party once. Its paper border closes in while the desk
    // appears around it, so neither picture shows through the other.
    const place=()=>{locate(s,zoom,0,-16*print,-.074*print)}
    c.save();place();c.translate(0,-26*print);c.scale(crop,crop);ceremony(c,a,Math.min(t,flash));c.restore()
    if(print>0){
      // Start the paper at the edge of the reading shade. It never
      // crosses the headline on the way in.
      const unit=k*zoom,far=1.3*Math.max(w,h)/unit
      const from:Edges=[s.tall?-far:-(cx-.44*w)/unit,s.tall?-(cy-.34*h)/unit:-far,far,far]
      const edges=trim.map((n,i)=>Math.sign(n)*Math.exp(mix(Math.log(Math.abs(from[i])),Math.log(Math.abs(n)),print))) as Edges
      const [l,top,r,b]=edges,camera=c.getTransform()
      c.save();place()
      const outside=new Path2D()
      outside.rect(-9000,-9000,18000,18000);outside.rect(l,top,r-l,b-top);c.clip(outside,'evenodd')
      c.setTransform(camera)
      dissolve(c,ease(.12,.4,print),()=>cover(c,a['diode-mat'],w,h))
      place()
      dissolve(c,ease(.3,.9,print),()=>{
        for(let i=0;i<7;i++)rect(c,l-10-i*3,top+12-i*3,r-l+4+i*6,b-top+4+i*6,6+i*3,'#0a0d141f')
      })
      c.restore()
      c.save();place()
      dissolve(c,ease(0,.16,print),()=>{border(c,edges);rect(c,l-1,top,r-l+2,b-top+1,2,null,3,edge)})
      c.restore()
    }
  }else{
    cover(c,a['diode-mat'],w,h)
    dissolve(c,float,()=>cover(c,source(a.sidereal),w,h,.41,.45))
    c.save();locate(s)
    dissolve(c,float,()=>specks(c,t,111));c.restore()
    const x=-80*float+66*lift+994*depart
    const y=-16+50*lift-286*depart
    const angle=-.074+.096*float-.30*lift+.044*Math.sin(5*f)*lift
    c.save();locate(s,1.12+.065*float+.14*depart,x,y)
    dissolve(c,1-ease(0,.21,f),()=>{
      c.save();c.rotate(angle)
      for(let i=0;i<7;i++)rect(c,-310-i*3,-180-i*3,604+i*6,388+i*6,6+i*3,'#0a0d141f')
      c.restore()
    })
    const surface=letter??=sheet(1200,768)
    if(f<.72||!letterReady){
      surface.save();surface.scale(2,2);surface.translate(300,192)
      photo(surface,a)
      dissolve(surface,ease(4.95,5.5,t),()=>{surface.fillStyle='#fff0c6';surface.fillRect(-300,-192,600,384)})
      surface.restore()
      letterReady=f>=.72
    }
    beam(c,f,1)
    origami(c,surface.canvas,f,angle)
    c.restore()
  }
  c.restore()
  const light=pulse(t,flash+.045,.13)
  if(light>.01)dissolve(c,.6*light,()=>spot(c,cx,cy,1.1*w,1.1*h,'#fffaf0','#ffeec8d9','#ffdf9f70'))
}
