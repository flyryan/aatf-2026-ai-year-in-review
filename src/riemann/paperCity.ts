import {type C,type Point,type Ink,TAU,ease,tint,mix} from '../overture/paint.ts'
import {type View,line,pen,dissolve} from './light.ts'
import {type Vec} from './origami.ts'
import {solarRing} from './crown.ts'
import {inlet,quay,half,bays,pylons,cable,terminal} from './harbour.ts'
import {type Art} from './art.ts'
import {type Flight,type Place,road,mainHalf,sideHalf,parapet,crossingAt,forks,tiles,pitch,lightsAt,primelights} from './causeway.ts'
import {islands,shore,highCrossings,overpass,rings,orbitPoint,answer,ignition,silhouette,slide,terraceEdge,lanternDelay} from './viaduct.ts'

// Canvas fallback for WebViews without WebGL2 and for a lost context.
// Same flight, geography, lighting cues and numbered plates. The scene
// is painted at this camera position, so the beacons can never drift.
// Extend each inlay from its real fork. In the painter's pass the main
// road covers the foot of a side bridge, so ink that short stretch again.
const routes=forks.map(({a,route:P,end})=>{
  const count=Math.ceil(end.along+2)
  const ribbon=Array.from({length:count+1},(_,s)=>({
    s,centre:P(s),left:P(s,-.325,.04),right:P(s,.325,.04)
  }))
  return {a,P,ribbon}
})
const crossings=highCrossings.map(at=>({at,P:overpass(at)}))
type Stamp={z:number,paint:()=>void}
type Projection=ReturnType<Flight['world']>

function plates(c:C,im:HTMLCanvasElement,n:number,on:boolean,g:Flight){
  const s=n*pitch,d=1.766
  const a=g.world(road(s-d,-d,.219)),b=g.world(road(s+d,-d,.219))
  const e=g.world(road(s-d,d,.219)),k=g.world(road(s+d,d,.219))
  if(Math.min(a.z,b.z,e.z,k.z)<1)return
  const x=(n-1)%5*216,y=Math.floor((n-1)/5)*216
  const triangle=(p:Projection,q:Projection,r:Projection,flip:boolean)=>{
    c.save()
    c.transform(q.x-p.x,q.y-p.y,r.x-p.x,r.y-p.y,p.x,p.y)
    c.beginPath();c.moveTo(0,0);c.lineTo(1.01,0);c.lineTo(0,1.01);c.closePath();c.clip()
    if(flip)c.transform(-1,0,0,-1,1,1)
    c.drawImage(im,x+1,y+1,214,214,0,0,1,1)
    if(!on){c.fillStyle='#13233793';c.fillRect(0,0,1,1)}
    c.restore()
  }
  triangle(a,b,e,false)
  triangle(k,e,b,true)
}
export function paperCity(c:C,v:View,t:number,g:Flight,art:Art,im:HTMLCanvasElement){
  const {w,h}=v
  const day=ease(111,129,t)
  const p=g.pixel
  const fade=(a:string,b:string)=>{
    const col=(s:string,i:number)=>parseInt(s.slice(i,i+2),16)
    return 'rgb('+[1,3,5].map(i=>Math.round(mix(col(a,i),col(b,i),day))).join(',')+')'
  }
  const stone=fade('#364367','#eedbbb'),tile=fade('#465c7e','#fff1c4')
  const base=fade('#14203d','#765956'),shadow=fade('#222e4d','#ba885c')
  const brass=fade('#ad7544','#ffca69')
  const dual=fade('#2b3862','#ffe786')
  const world:Stamp[]=[]
  function queue(center:Vec,r:number,paint:()=>void,bias=0){
    const {x,y,z}=g.world(center)
    if(z< -r)return
    if(z>r){
      const radius=r*g.f*1.52/(z-r)
      if(x< -radius||y< -radius||x>w+radius||y>h+radius)return
    }
    world.push({z:z+bias,paint})
  }
  // One near plane clips both side walls and the constantly advancing
  // deck. Avoid mirroring a span behind the viewer on a bank.
  function shape(pts:Vec[],color:Ink,weight=0,border:Ink='#655343'){
    const q=pts.map(g.world)
    const plane=.63
    const path:Point[]=[]
    let b=q[q.length-1]
    for(const a of q){
      if((a.z>plane)!==(b.z>plane)){
        const f=(plane-a.z)/(b.z-a.z)
        path.push([g.x+mix((a.x-g.x)*a.z,(b.x-g.x)*b.z,f)/plane,g.y+mix((a.y-g.y)*a.z,(b.y-g.y)*b.z,f)/plane])
      }
      if(a.z>plane)path.push([a.x,a.y])
      b=a
    }
    if(path.length>2)pen(c,path,color,weight,border)
  }
  const edge=g.pixel([g.dir[0]*50000,g.camera[1],g.dir[2]*50000])
  c.save()
  c.translate(...edge);c.rotate(g.bank)
  const barrel=Math.max(4*g.f,Math.abs(edge[1])*2.18+3*h)
  c.fillStyle=tint(c,0,-g.f,0,0,fade('#0a1931','#85b6cb'),fade('#1d2849','#eed1ae'),fade('#35476a','#ffe2a6'))
  c.fillRect(-barrel,-barrel,2*barrel,barrel)
  dissolve(c,.741*day,()=>c.drawImage(art.alba,-1.5*g.f,-1.47*g.f,3*g.f,1.47*g.f))
  c.fillStyle=tint(c,0,0,0,1.39*g.f,fade('#364064','#edca86'),fade('#213250','#79bfb7'),fade('#0a172e','#347c8a'))
  c.fillRect(-barrel,-1,2*barrel,barrel*2)
  c.restore()
  solarRing(c,g,t)
  for(const district of islands){
    const [x,z,W,kind]=district
    const f=kind===2?.895:kind===1?.943:.412,top=kind===1?.48:0
    const source=kind===2?art.olympus:art.keys
    const weight=kind===2?.905:kind===1?.52:.428
    queue([x,0,z],W*.64,()=>{
      const s=g.world(shore(district,.5,f))
      if(s.z<2||W*g.f/s.z>4.4*w)return
      const width=W*g.f/s.z,height=width*.5625*weight
      const dy=height*(f-top)/weight
      c.save();c.translate(s.x,s.y);c.rotate(g.bank)
      const skyline=()=>c.drawImage(source,0,top*source.height,source.width,source.height*weight,-width*.5,-dy,width,height)
      dissolve(c,.19+.74*day,skyline)
      c.scale(1,-.87);dissolve(c,day*.248,skyline)
      c.restore()
    })
  }
  for(const {y,r,tilt,on} of rings){
    queue([0,y,-1740],r,()=>{
      let last=p(orbitPoint(y,r,tilt,0))
      for(let i=1;i<=96;i++){
        const q=p(orbitPoint(y,r,tilt,i*TAU/96))
        line(c,last,q,g.f/(1740-g.center)*5,t>on?'#ffe582':brass)
        last=q
      }
    })
  }
  const beacon=([x,y,z]:Vec,r:number,when:number)=>{
    const top=silhouette(x,z,y+(r>12?46:13),r,r<12).tip
    const lightAt=(r:number)=>when+lanternDelay(top*r,y,top)
    queue([x,top/2,z],top,()=>{
      const root=g.world([x,0,z])
      if(root.z>1){
        const radius=r*g.f/root.z,beam=top*g.f/root.z
        c.save();c.translate(root.x,root.y)
        c.rotate(g.bank)
        c.fillStyle=tint(c,0,0,0,beam*.86,t>lightAt(.18)?'#fff0a85a':'#1b264455',t>lightAt(.51)?'#f791303e':'#13293a1a','#1d474800')
        c.beginPath()
        c.moveTo(-radius,0);c.lineTo(radius,0);c.lineTo(0,beam)
        c.fill();c.restore()
      }
      for(let i=0;i<12;i++){
        const at=(j:number,u:number,h:number):Vec=>[x+u*r*Math.cos(j*TAU/12),h,z+u*r*Math.sin(j*TAU/12)]
        if((x-g.camera[0])*Math.cos((i+.5)*TAU/12)+(z-g.camera[2])*Math.sin((i+.5)*TAU/12)>0)continue
        shape([at(i,1,0),at(i+1,1,0),at(i+1,.729,top*.67),at(i,.729,top*.67)],stone,1.2,shadow)
        for(const u of [.13,.3,.47]){
          const m=1-u*.403,shade=t>lightAt(u+.054)?'#fff1af':'#203354'
          shape([at(i+.08,m,top*u),at(i+.92,m,top*u),at(i+.92,m-.04,top*(u+.12)),
            at(i+.5,m-.059,top*(u+.15)),at(i+.08,m-.04,top*(u+.12))],shade,.932,brass)
        }
        shape([at(i,.729,top*.67),at(i+1,.729,top*.67),at(i,0,top)],t>lightAt(.78)?'#28868b':'#28405c',1,brass)
        for(const u of [.298,.47,.66])shape([at(i,1-u*.4,top*u),at(i+1,1-u*.4,top*u),at(i+1,.99-u*.4,top*(u-.032)),at(i,.99-u*.4,top*(u-.032))],t>lightAt(u)?'#ffce6b':dual)
      }
    })
  }
  const arcade=(P:Place,start:number,stop:number,n:number,width:number,time:(s:number)=>number,main=false)=>{
    const step=(stop-start)/n
    for(let i=0;i<n;i++){
      const a=start+i*step,b=a+step
      const high=P(a)[1],mid=P((a+b)*.5)
      const overhead=!main&&width===3.11&&g.camera[1]<mid[1]-1.42
      const spill=P!==road&&width<3 ? 19 : 0
      const active=time((a+b)*.5)<=t
      queue(mid,step+high,()=>{
        const side=g.world(P(a,width)).z<g.world(P(a,-width)).z?1:-1
        const u=side*.957*width
        const foot=(s:number,lateral:number):Vec=>{const pt=P(s,lateral);pt[1]=0;return pt}
        const edge:Vec[]=[P(a,u,-1.49),P(b,u,-1.49),foot(b,u),foot(b-1.23,u)]
        const lift=Math.min(high-4,step*.415)
        for(let j=0;j<=16;j++){
          const theta=j*Math.PI/16
          edge.push(P(a+step*.5+Math.cos(theta)*(.5*step-1.23),u,-3.82+(Math.sin(theta)-1)*lift))
        }
        edge.push(foot(a+1.23,u),foot(a,u))
        dissolve(c,.185,()=>shape(edge.map(([x,y,z])=>[x,-y*.842,z]),base))
        if(overhead){
          const back=edge.slice(4,-2).map(pt=>{
            const face=P(a,-u),front=P(a,u)
            return [pt[0]+face[0]-front[0],pt[1],pt[2]+face[2]-front[2]] as Vec
          })
          shape([...edge.slice(4,-2),...back.reverse()],base)
        }
        const [x,y]=p(foot(a,u)),[left,bottom]=p(foot(b,u))
        if(g.world(foot(a,u)).z>2&&g.world(foot(b,u)).z>2){
          const sheen=tint(c,x,y,left,bottom,base,shadow,shadow,base)
          shape(edge,sheen,.74,base)
        }else shape(edge,shadow,.74,base)
        shape([P(a,u,-1.64),P(b,u,-1.64),P(b,u,.18),P(a,u,.18)],shadow)
        const bezel=edge.slice(4,-2)
        shape([...bezel,...bezel.map(([x,y,z])=>[x,y+.52,z] as Vec).reverse()],active?'#ffe298':brass)
        for(const s of [a,b]){
          const pt=foot(s,u),r=g.world(pt)
          if(r.z<4||r.x< -210||r.x>w+210||r.y<0||r.y>h)continue
          const a=1.709+.54*Math.sin(t*3+pt[0])
          c.save()
          c.translate(r.x,r.y);c.rotate(g.bank)
          const span=g.f/r.z
          c.scale(span,Math.min(.52,g.camera[1]/r.z)*span)
          c.beginPath();c.ellipse(0,0,a*2.1,2.44,0,.25,3.95)
          c.strokeStyle='#fcf2da88';c.lineWidth=.147;c.stroke()
          c.restore()
        }
        shape([P(a,u,-1.3),P(b,u,-1.3),P(b,u,-.95),P(a,u,-.95)],active?'#fff4a7':brass)
        const s=a+(g.world(P(a-1.23)).z<g.world(P(a+1.23)).z?-1.23:1.23)
        if(!main)shape([P(s,-u,-3.08-lift),P(s,u,-3.08-lift),foot(s,u),foot(s,-u)],base)
      },main?step*.76:spill)
      if(overhead)continue
      const pieces=main&&a<820?9:spill?6:2
      for(let s=0;s<pieces;s++){
        const m=mix(a,b,s/pieces),l=mix(a,b,(s+1)/pieces)
        queue(P((m+l)*.5),step/pieces+width*1.1,()=>{
          const strip=(dx:number,dy:number,k:number,color:Ink,line=false)=>{
            shape([P(m,dx,k),P(m,dy,k),P(l,dy,k),P(l,dx,k)],color,line?.84:.54,line?shadow:color)
          }
          strip(-width,width,0,s%2?tile:stone,true)
          strip(-.62,.62,.01,shadow)
          strip(-.34,.34,.03,time(m)<=t?'#fff6ad':brass)
          for(const sign of [-1,1]){
            const x=sign*(width-.1)
            const gap=main&&m>80&&m<254&&crossingAt(sign,m,l)
            if(!gap)strip(x,x*.91,.063,brass)
            if(main&&a<660){
              const u=sign*parapet
              const railing=(from:number,to:number)=>{
                if(to<=from)return
                shape([P(from,u-.1,1.02),P(from,u+.1,1.02),P(to,u+.1,1.02),P(to,u-.1,1.02)],brass,.84,shadow)
                shape([P(from,u),P(from+.13,u),P(from+.13,u,1.01),P(from,u,1.01)],brass)
              }
              if(gap){
                railing(m,gap.begin.main)
                railing(gap.end.main,l)
              }else{
                strip(x*.74,x*.72,.08,tile)
                railing(m,l)
              }
            }
          }
        },main?-4.31:spill-step*.6)
      }
    }
  }
  for(const {a,P,ribbon} of routes){
    arcade(P,6,a.len,Math.ceil(a.len/22),sideHalf,s=>answer(a,s))
    for(let j=1;j<ribbon.length;j++){
      const from=ribbon[j-1],to=ribbon[j]
      queue(from.centre,2,()=>shape([from.left,to.left,to.right,from.right],
        answer(a,from.s)<=t?'#fff6ad':brass,.59,brass),-6.6)
    }
    beacon(P(a.len),11.75,a.arrival)
  }
  for(const {P,at} of crossings){
    arcade(P,-225,225,9,3.11,u=>slide(at,u))
    for(const sign of [-1,1])beacon(P(225*sign),19.1,slide(at,terraceEdge))
  }
  arcade(road,-70,inlet,32,mainHalf,ignition,true)
  arcade(road,inlet,quay,bays,half,ignition)
  arcade(road,quay,1756,1,half,ignition)
  for(const [i,{s,r,h,width,arrival,foot}] of pylons.entries()){
    for(const sign of [-1,1]){
      const [x,y,z]=foot(sign)
      const at=(l:number,m:number)=>road(s,sign*width+l*r,m)
      queue([x,y,z],h,()=>{
        const baseLine=([x,,z]:Vec):Vec=>[x,0,z]
        shape([baseLine(at(-1.47,0)),baseLine(at(1.47,0)),at(.687,h*.433),at(-.687,h*.433)],stone,.48,base)
        shape([at(-.87,h*.43),at(.87,h*.43),at(.776,h*.776),at(0,h),at(-.776,h*.776)],'#326271',.88,brass)
        if(arrival){
          const rim=(d:number)=>Array.from({length:15},(_,j)=>terminal(sign,j/14,d))
          shape([...rim(-1.21),...rim(3.1).reverse()],stone,.7,brass)
        }else{
          const string=(d:number)=>Array.from({length:13},(_,j)=>cable(i,sign,j/12,d))
          shape([...string(0),...string(.68).reverse()],brass)
        }
      },-4*r)
    }
  }
  c.save()
  c.lineJoin='round'
  world.sort((a,b)=>b.z-a.z)
  for(const shape of world)shape.paint()
  c.restore()
  if(t<125)for(let n=1;n<=tiles;n++){
    const on=primelights.includes(n)&&t>=lightsAt(n)
    plates(c,im,n,on,g)
  }
}
