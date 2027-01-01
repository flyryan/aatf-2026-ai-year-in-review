// The witness table through one lens. The chamber, the wood, the binder
// and everything standing between them share the projection below, so a
// straight edge stays straight from the low view to directly overhead.
import {type C,type Set,type Point,type Ink,ease,mix,sat,dissolve,text,rect,oval,brass,bolt,line,pen,paint,
  tint,sheet,halo,edge,TAU,windowed} from './stage.ts'
import {within} from '../overture/paint.ts'
import {early} from '../overture/early.ts'
import {whole} from '../stage/whole.ts'

type Vec=[number,number,number]
type Eye={x:number,y:number,z:number,pitch:number,cx:number,cy:number,f:number}
type Sight=(x:number,y:number,z:number)=>Vec
export type Pose={zoom:number,turn:number,x:number,y:number}
// The table is measured in pixels of the overhead frame: X right, Y
// towards the witness, Z up. The binder's film takes over at this time.
export const landing=2.8

type Frame=Pick<Set,'w'|'h'|'x'|'y'|'k'|'tall'>
export function rig(s:Frame){
  const {w,x,y,k,tall}=s
  const f=(tall?2430:2130)*k,cx=tall?x:.6*w
  const low={x:cx,y:y+(tall?1130:800)*k,z:(tall?520:308)*k,
    // Taller frames see more table, never the lettering on the open page.
    cy:Math.max(y-(tall?404:241)*k,s.h-(tall?954:705)*k)}
  // The painted chamber stands at the far edge of the table. Its own
  // horizon and vanishing point sit on the lens axis in the low view.
  const room=Math.max((tall?1560:1210)*k,low.cy/.47,1.17*Math.max(cx,w-cx)),span=room*.232
  return {f,cx,low,room,far:low.y-f*low.z/span}
}
type Rig=ReturnType<typeof rig>
export function crane(s:Frame&{t:number},r:Rig):Eye{
  const {f,cx,low}=r,{t,y,k}=s
  const e=ease(1.02,landing,t),lead=1-(1-e)**1.7,creep=1-ease(-.5,2.1,t)
  const eye={f,cx,cy:mix(low.cy,y,lead),pitch:lead*Math.PI/2,
    x:cx-34*k*creep,y:mix(low.y,y,e)+75*k*creep,z:mix(low.z,f,1-(1-e)**1.3)}
  // Slide over the nameplate as the camera climbs and shift the lens back by
  // the same amount there. Its sides stay upright and it keeps its place.
  const {plate}=props(s,r),over=windowed(t,1.02,1.55,2.05,landing)*(plate[0]-eye.x)
  return {...eye,x:eye.x+over,cx:cx+sight(eye)(...plate,0)[2]*over}
}
// The third number is the scale there, in pixels per unit.
export function sight({x,y,z,pitch,cx,cy,f}:Eye):Sight{
  const a=Math.cos(pitch),b=Math.sin(pitch)
  return (u,v,w)=>{
    const p=v-y,q=w-z,g=f/Math.max(1,-p*a-q*b)
    return [cx+g*(u-x),cy+g*(p*b-q*a),g]
  }
}

// Half, quarter and eighth heights keep fine lines from crawling where
// the table is seen edge on.
type Print={levels:HTMLCanvasElement[],x:number,k:number}
function print(q:C,x:number,k:number,n=4):Print{
  const levels=[q.canvas]
  while(levels.length<n){
    const p=levels[levels.length-1],d=sheet(p.width,Math.ceil(p.height/2))
    d.drawImage(p,0,0,p.width,p.height/2)
    levels.push(d.canvas)
  }
  return {levels,x,k}
}
// A surface square to the lens has one depth along each row of the frame.
// Copying it a row at a time is exact perspective, letters included. Grain
// and carpet have no lettering to protect and go down a few rows at once.
function sweep(c:C,w:number,h:number,{x,y,z,pitch,cx,cy,f}:Eye,{levels,x:left,k}:Print,
  oy:number,oz:number,uy:number,uz:number,step=1){
  const a=Math.cos(pitch),b=Math.sin(pitch),A=oy-y,B=oz-z
  const cut=(r:number)=>{
    const v=(r-cy)/f,p=b*v-a,q=-b-a*v,d=p*uz-q*uy
    return [(q*A-p*B)/d,(A*uz-B*uy)/d]
  }
  const see=sight({x,y,z,pitch,cx,cy,f}),length=levels[0].height/k
  const from=see(0,oy,oz)[1],to=A+uy*length<0?see(0,oy+uy*length,oz+uz*length)[1]:h
  const end=Math.min(h,Math.ceil(to))
  for(let r=Math.max(0,Math.floor(from));r<end;r+=step){
    const m=Math.min(step,end-r),[,s]=cut(r+m/2)
    if(!(s>0))continue
    const u=cut(r)[0]*k,v=cut(r+m)[0]*k-u
    if(!(v>0))continue
    const n=Math.min(levels.length-1,Math.max(0,Math.log2(v/m))),i=Math.floor(n),o=c.globalAlpha
    const row=(j:number,alpha:number)=>{
      c.globalAlpha=alpha
      within(c,levels[j],(x-cx*s/f-left)*k,u*2**-j,w*s/f*k,v*2**-j,0,r,w,m)
    }
    row(i,o)
    if(n>i)row(i+1,o*(n-i))
    c.globalAlpha=o
  }
}

function hull(p:Point[]):Point[]{
  const q=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),out:Point[]=[]
  for(const run of [q,[...q].reverse()]){
    const n=out.length
    for(const d of run){
      while(out.length>n+1){
        const [a,b]=out.slice(-2)
        if((b[0]-a[0])*(d[1]-a[1])>(b[1]-a[1])*(d[0]-a[0]))break
        out.pop()
      }
      out.push(d)
    }
    out.pop()
  }
  return out
}
function outline(p:Point[],path=new Path2D()){
  p.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y))
  path.closePath()
  return path
}
const flat=(p:Vec[]):Point[]=>p.map(([x,y])=>[x,y])
const middle=(p:Vec[]):Vec=>[0,1,2].map(i=>p.reduce((v,q)=>v+q[i],0)/p.length) as Vec
// Rings of a turned or cast body, one tone per band. The ink goes down
// under the whole silhouette first.
function loft(c:C,see:Sight,rings:Vec[][],tones:string[][],weight:number){
  const seen=rings.map(r=>r.map(p=>see(...p)))
  const bands=seen.slice(1).map((r,i)=>hull(flat([...seen[i],...r])))
  const all=new Path2D()
  for(const b of bands)outline(b,all)
  const g=seen[0][0][2]
  paint(c,all,edge,2*weight*g,edge)
  bands.forEach((b,i)=>{
    const p=middle(seen[i]),q=middle(seen[i+1])
    const dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy)
    let [m,n]=d>.02*g?[-dy/d,dx/d]:[1,0]
    if(m<0){m=-m;n=-n}
    const r=Math.max(...b.map(([x,y])=>Math.abs((x-p[0])*m+(y-p[1])*n)))
    paint(c,outline(b),tint(c,p[0]-r*m,p[1]-r*n,p[0]+r*m,p[1]+r*n,...tones[i%tones.length]))
  })
  return seen
}
const front=(p:Vec[])=>{
  const y=middle(p)[1]
  const n=p.length,i=p.findIndex((q,j)=>q[1]>=y&&p[(j+n-1)%n][1]<y)
  return Array.from({length:n},(_,j)=>p[(i+j)%n]).filter(q=>q[1]>=y)
}
function trail(c:C,p:Vec[]|Point[],width:number,color:Ink){
  const path=new Path2D()
  p.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y))
  c.lineCap='round';c.lineJoin='round';c.lineWidth=width;c.strokeStyle=color;c.stroke(path)
}
// A round cord as a ribbon with square ends. Side shifts a narrow streak
// of light or shade towards one edge of it.
function cord(c:C,p:Vec[],r:(i:number)=>number,color:Ink,extra=0,side=0){
  const left:Point[]=[],right:Point[]=[]
  p.forEach(([x,y,g],i)=>{
    const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1
    const u=-(b[1]-a[1])/d,v=(b[0]-a[0])/d,o=side*r(i)*g,n=(r(i)*(side?.26:1)+extra/2)*g
    left.push([x+u*(o+n),y+v*(o+n)]);right.unshift([x+u*(o-n),y+v*(o-n)])
  })
  paint(c,outline([...left,...right]),color)
}

// ---- The microphone, in its own units from the middle of the foot.
const foot=(a:number,b:number,z:number):Vec[]=>Array.from({length:52},(_,i)=>{
  const u=Math.cos(TAU*i/52),v=Math.sin(TAU*i/52)
  return [a*Math.sign(u)*Math.abs(u)**.52,b*Math.sign(v)*Math.abs(v)**.52,z]
})
const round=(x:number,y:number,z:number,r:number):Vec[]=>Array.from({length:32},(_,i)=>
  [x+r*Math.cos(TAU*i/32),y+r*Math.sin(TAU*i/32),z])
const body:[number,number,number][]=[[99,73,0],[99,73,7],[103,77,7],[103,77,25],[96,70,35]]
const seat:Point=[0,-26]
const knots:Vec[]=[[0,-26,78],[0,-31,138],[-5,-36,190],[-20,-26,236],[-36,2,268]]
const aim:Vec=(()=>{const v=[-.24,.44,.86],d=Math.hypot(...v);return v.map(i=>i/d) as Vec})()
const across:Vec=(()=>{const d=Math.hypot(aim[2],aim[0]);return [aim[2]/d,0,-aim[0]/d]})()
const over:Vec=[aim[1]*across[2]-aim[2]*across[1],aim[2]*across[0]-aim[0]*across[2],aim[0]*across[1]-aim[1]*across[0]]
const neck:Vec[]=Array.from({length:67},(_,j)=>{
  // Catmull–Rom through the bends of the gooseneck.
  const u=j/66*(knots.length-1),i=Math.min(knots.length-2,Math.floor(u)),v=u-i
  const last=knots.length-1,end=knots[last].map((n,q)=>n+58*aim[q]) as Vec
  const a=knots[i-1]??[0,-26,0],b=knots[i],d=knots[i+1],e=knots[i+2]??end
  return [0,1,2].map(q=>.5*(2*b[q]+(d[q]-a[q])*v+(2*a[q]-5*b[q]+4*d[q]-e[q])*v*v+(3*b[q]-a[q]-3*d[q]+e[q])*v**3)) as Vec
})
const thick=(i:number)=>mix(12,8.4,i/66)
const girth=(u:number,r:number):Vec[]=>{
  const o=knots[knots.length-1]
  return Array.from({length:36},(_,i)=>{
    const a=r*Math.cos(TAU*i/36),b=r*Math.sin(TAU*i/36)
    return [0,1,2].map(q=>o[q]+aim[q]*u+across[q]*a+over[q]*b) as Vec
  })
}
const mesh:Point[]=[[58,31],[64,36],[80,37.5],[110,37.5],[124,35],[135,29],[143,20],[147.5,10],[149,0]]
const wire:Vec[]=Array.from({length:45},(_,i)=>{
  const u=i/44
  return [mix(-20,-1150,u),-70-86*Math.sin(u*2.7)-95*u+40*Math.sin(u*9),6.5]
})

const gun=['#0d1720','#1d313e','#2f4c59','#5f8590','#a9c6c4','#4a6b76','#182733']
const satin=['#0a121a','#152530','#223945','#46646e','#7d9a9b','#2c4550','#101b25']
const metal=['#5a3518','#a56a2e','#e2ad5a','#ffe9b4','#d99c48','#7a4a22']
function microphone(c:C,see:Sight,place:(p:Vec)=>Vec,m:number,t:number){
  const eye:Sight=(...p)=>see(...place(p))
  const g=eye(0,0,0)[2]*m,light=ease(.09,.28,t)
  const cable=wire.map(p=>eye(...p))
  const lead=()=>7*m
  cord(c,cable,lead,edge,5.5*m)
  cord(c,cable,lead,'#1b2833')
  cord(c,cable,lead,'#0a1118b0',0,.62)
  cord(c,cable,lead,'#7d9aa1b0',0,-.4)
  // Strain relief at the back of the foot.
  cord(c,[eye(-4,-66,13),eye(-22,-78,8)],()=>11*m,edge,3*m)
  cord(c,[eye(-4,-66,13),eye(-22,-78,8)],()=>11*m,'#26343d')

  loft(c,eye,body.map(([a,b,z])=>foot(a,b,z)),[['#07090d','#141a20','#0b0e13'],['#0a0f14','#0d141a'],gun,satin],2.4*m)
  const top=foot(96,70,35).map(p=>eye(...p)),lid=hull(flat(top))
  const [l,r]=[eye(-96,20,35),eye(96,-40,35)]
  paint(c,outline(lid),tint(c,l[0],l[1],r[0],r[1],'#14232e','#223a47','#33535f','#5d808a'),1.4*g,'#0c1218')
  trail(c,front(foot(102.5,76.5,25).map(p=>eye(...p))),1.7*g,'#93b4b5a8')
  trail(c,front(foot(103,77,13).map(p=>eye(...p))),4.2*g,'#7c4b22')
  trail(c,front(foot(103,77,14).map(p=>eye(...p))),2.1*g,'#f0c273')
  trail(c,front(foot(95,69,35).map(p=>eye(...p))),1.2*g,'#b7d3cf')

  // The talk key is set into the lid, in front of the collar.
  const pool=(x:number,y:number,z:number,r:number,fill:Ink,weight=0,ink:Ink=edge)=>
    paint(c,outline(flat(round(x,y,z,r).map(p=>eye(...p)))),fill,weight*g,ink)
  const [kx,ky]=eye(52,30,37)
  pool(52,31,35.4,20,'#0a1118')
  loft(c,eye,[round(52,30,35,17.5),round(52,30,39,17.5)],[metal],1.2*m)
  pool(52,30,39,17.5,tint(c,kx-18*g,ky,kx+18*g,ky,...metal))
  pool(52,30,40,11.6,'#57161c',1.2)
  dissolve(c,light,()=>{
    pool(52,30,40,11.2,tint(c,kx-8*g,ky-3*g,kx+9*g,ky+3*g,'#ff5a38','#ffb08a','#ff4f32'))
    halo(c,kx,ky-2*g,33*g,21*g,'rose')
  })

  // The neck enters a threaded collar. Its flange is screwed to the lid.
  const [sx,sy]=seat
  pool(sx-3,sy+3,35.3,37,'#0a11189c')
  loft(c,eye,[round(sx,sy,35,33),round(sx,sy,41,33)],[gun],1.7*m)
  pool(sx,sy,41,33,tint(c,eye(-33,0,41)[0],0,eye(33,0,41)[0],0,'#1a2c37','#40626e','#8fb0b1'),1)
  for(const a of [.55,1.57,2.6]){
    const p=eye(sx+27*Math.cos(a),sy+27*Math.sin(a),41.5)
    oval(c,p[0],p[1],3.1*g,2*g,'#e4b469',0,.9*g)
  }
  loft(c,eye,[round(sx,sy,41,21),round(sx,sy,66,21)],[metal],1.7*m)
  for(let z=44;z<65;z+=4){
    trail(c,front(round(sx,sy,z,21.4).map(p=>eye(...p))),1.7*g,'#4a2a17d9')
    trail(c,front(round(sx,sy,z+1.5,21.4).map(p=>eye(...p))),.9*g,'#fff0bd96')
  }
  loft(c,eye,[round(sx,sy,66,25),round(sx,sy,76,25),round(sx,sy,80,21),round(sx,sy,98,14)],[gun,gun,satin],1.7*m)
  for(let i=-4;i<5;i++){
    const a=Math.PI/2+i*.31
    line(c,flat([eye(sx+25*Math.cos(a),sy+25*Math.sin(a),67.5)])[0],flat([eye(sx+25*Math.cos(a),sy+25*Math.sin(a),74.5)])[0],1.4*g,'#081019c4')
  }

  const first=neck.findIndex(p=>p[2]>96),stem=neck.map(p=>eye(...p)).slice(first),r1=(i:number)=>thick(i+first)*m
  pool(sx,sy,98,14,'#070c11')
  cord(c,stem,r1,edge,5*m)
  cord(c,stem,r1,'#1a2933')
  cord(c,stem,r1,'#0a1219a8',0,-.66)
  cord(c,stem,r1,'#54727cc0',0,.3)
  cord(c,stem,r1,'#b9d2cfb8',0,.55)
  const lip=front(round(sx,sy,97.5,14.2).map(p=>eye(...p)))
  trail(c,lip,3.4*g,edge);trail(c,lip,1.5*g,'#8fb0af')
  // Every link rolls over the next one.
  for(let i=1;i<stem.length-1;i++)for(const v of [0,.5]){
    const a=stem[i],b=stem[i+1],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1
    const n=r1(i)*a[2]*.98,x=mix(a[0],b[0],v),y=mix(a[1],b[1],v),p=(b[0]-a[0])/d,q=(b[1]-a[1])/d
    const link=new Path2D()
    link.moveTo(x-q*n,y+p*n);link.quadraticCurveTo(x-p*n*.42,y-q*n*.42,x+q*n,y-p*n)
    c.lineWidth=1.25*g;c.strokeStyle='#070d14b8';c.stroke(link)
  }

  loft(c,eye,[girth(-7,11.5),girth(4,15),girth(10,15),girth(15,20),girth(40,24)],[metal,metal,satin,gun],1.9*m)
  loft(c,eye,[girth(40,25.5),girth(52,25.5)],[['#3c0f14','#7a1f22','#a8322c','#5d171b']],1.9*m)
  dissolve(c,light,()=>{
    loft(c,eye,[girth(40,25.5),girth(52,25.5)],[['#d43a25','#ff6a42','#ffc49a','#ff7a4e','#d13a27']],1*m)
  })
  loft(c,eye,[girth(52,26),girth(58,31)],[metal],1.9*m)
  loft(c,eye,mesh.map(p=>girth(...p)),[['#0b1219','#1c2d38','#36515c','#6d8d94','#33505b','#101b24']],1.9*m)
  grille(c,eye,g)
  const o=girth(46,0)[0],at=eye(...o)
  dissolve(c,light,()=>halo(c,at[0],at[1],58*g,30*g,'rose'))
}
// Woven wire over the capsule. Only the half towards the lens is drawn.
function grille(c:C,eye:Sight,g:number){
  const r=(u:number)=>{
    const i=Math.max(1,mesh.findIndex(([v])=>v>=u))
    const [a,p]=mesh[i-1],[b,q]=mesh[i]
    return mix(p,q,(u-a)/(b-a))
  }
  const path=new Path2D()
  for(const way of [-1,1])for(let i=0;i<30;i++){
    let on=false,last:Vec|undefined
    for(let j=0;j<=24;j++){
      const u=mix(58.5,148.5,j/24),a=TAU*i/30+way*(u-58)*.021
      const at=(e:number,v=u)=>{
        const o=knots[knots.length-1],k=r(v)+e
        return eye(...[0,1,2].map(q=>o[q]+aim[q]*(v+(e?e*(v>120?.9:v<62?-.8:0):0))+k*(across[q]*Math.cos(a)+over[q]*Math.sin(a))) as Vec)
      }
      // A point standing proud of a facing surface comes nearer the lens.
      const p=at(0),q=at(.5),show=q[2]>p[2]
      if(show){
        if(on&&last)path.lineTo(p[0],p[1]);else path.moveTo(p[0],p[1])
      }
      on=show;last=p
    }
  }
  c.lineWidth=1.5*g;c.strokeStyle='#060c13b0';c.stroke(path)
  c.save();c.translate(-.8*g,-.9*g);c.lineWidth=.6*g;c.strokeStyle='#bfd8d25c';c.stroke(path);c.restore()
  const band=girth(96,37.9).map(p=>eye(...p)),i=band.map((p,j)=>p[2]>middle(band)[2]?j:-1).filter(j=>j>=0)
  const start=i.find(j=>!i.includes((j+35)%36))??0
  const arc=Array.from({length:i.length},(_,j)=>band[(start+j)%36])
  trail(c,arc,8.6*g,edge);trail(c,arc,5.6*g,'#c98f45');trail(c,arc.slice(2,-2),1.7*g,'#fff0be')
}

// ---- The nameplate: a walnut wedge with an engraved brass face.
const wide=186,tallness=106,lean=19,deep=66
function engraving(){
  const n=3,q=sheet(2*wide*n,Math.round(Math.hypot(tallness-8,lean))*n),H=q.canvas.height/n
  q.scale(n,n);q.translate(wide,0)
  rect(q,-wide,0,2*wide,H,0,tint(q,0,0,0,H,'#7a3f2a','#54281d','#3a1a17'))
  for(let i=0;i<34;i++)line(q,[-wide,i*3.3],[wide,i*3.3+3*Math.sin(i*2.1)],.7,i%3?'#1c0b0c3d':'#c0764a30')
  rect(q,-wide+8,8,2*wide-16,H-16,4,'#1c0c0dcc')
  rect(q,-wide+10,9,2*wide-20,H-19,3,
    tint(q,-wide,H,wide,0,'#a96a2e','#dda04c','#f6cd7c','#ffe6a6','#f0bb66','#ffe3a0'),1.4,'#4a2a18')
  for(let i=1;i<90;i++){
    const y=11+(H-23)*((i*.618)%1),x=-wide+14+250*((i*.377)%1)
    line(q,[x,y],[x+30+80*((i*.71)%1),y],.5,i%2?'#fff4b433':'#6a2f1829')
  }
  rect(q,-wide+15,14,2*wide-30,H-29,2,null,1.1,'#7d4820c4')
  line(q,[-wide+12,10.4],[wide-12,10.4],1.3,'#fff6c9')
  for(const x of [-wide+23,wide-23])bolt(q,x,H/2-.5,5,x)
  // The cut catches light along its lower lip. The letters are a print of
  // their own, because the reflection slides over the brass between them.
  const words=sheet(q.canvas.width,q.canvas.height)
  words.setTransform(n,0,0,n,wide*n,0)
  for(const d of [1,0]){
    const ink=d?'#fff7cb':'#2a1a18'
    text(words,'Jensen Huang',0,H*.54+1.5*d,40,ink,'900 Gotham','center',284)
    text(words,'NVIDIA',0,H*.8+1.2*d,22,ink,'700 Gotham','center')
  }
  return [print(q,0,n,3),print(words,0,n,3)]
}
function nameplate(c:C,s:Set,eye:Eye,see:Sight,[x,y]:Point,m:number,[brassy,words]:Print[]){
  const at=(u:number,v:number,z:number)=>see(x+u*m,y+v*m,z*m)
  const g=at(0,0,0)[2]*m
  const half=deep/2,ridge=half-lean
  const seen=(...p:Vec[])=>flat(p)
  // Felt, then the plinth, then the wedge.
  const slab=(a:number,b:number,z0:number,z1:number):[Vec[],Vec[]]=>[z0,z1].map(z=>
    [[-a,-b,z],[a,-b,z],[a,b,z],[-a,b,z]] as Vec[]) as [Vec[],Vec[]]
  const place=(...p:Vec)=>at(...p)
  loft(c,place,slab(wide+1,half+1,0,3),[['#0d0a0d','#171013']],1.5*m)
  loft(c,place,slab(wide+5,half+5,3,11),[['#3b1b17','#5a2b1f','#7a412a','#8d5030']],2.2*m)
  pen(c,flat(slab(wide+5,half+5,3,11)[1].map(p=>at(...p))),tint(c,at(-wide,0,11)[0],0,at(wide,0,11)[0],0,'#4b231b','#74402a','#a0623a'),1.2*g,edge)
  trail(c,[at(-wide-5,half+5,10.6),at(wide+5,half+5,10.6)],1.5*g,'#c98550')
  const a=tallness,cap=5
  const back=[at(-wide,ridge-cap,a),at(wide,ridge-cap,a),at(wide,-half,11),at(-wide,-half,11)]
  const crown=[at(-wide,ridge-cap,a),at(wide,ridge-cap,a),at(wide,ridge,a),at(-wide,ridge,a)]
  const sill=[at(-wide,ridge,a),at(wide,ridge,a),at(wide,half,8),at(-wide,half,8)]
  const end=(d:number)=>[at(d*wide,ridge-cap,a),at(d*wide,ridge,a),at(d*wide,half,8),at(d*wide,-half,8)]
  const all=new Path2D()
  for(const p of [back,crown,sill,end(1),end(-1)])outline(hull(flat(p)),all)
  paint(c,all,edge,4.4*g,edge)
  const turned=(p:Vec[])=>(p[1][0]-p[0][0])*(p[2][1]-p[0][1])>(p[1][1]-p[0][1])*(p[2][0]-p[0][0])
  if(!turned(back))pen(c,seen(...back),'#38190f',0)
  if(eye.x<x-wide*m)pen(c,seen(...end(-1)),tint(c,...flat([end(-1)[0]])[0],...flat([end(-1)[2]])[0],'#5a2c20','#2a1213'),1.2*g,edge)
  if(eye.x>x+wide*m)pen(c,seen(...end(1)),tint(c,...flat([end(1)[0]])[0],...flat([end(1)[2]])[0],'#b06c40','#6a3524'),1.2*g,edge)
  if(turned(crown))pen(c,seen(...crown),tint(c,crown[0][0],0,crown[1][0],0,'#9a5b36','#e0a066','#ffd79a'),.9*g,edge)
  const length=Math.hypot(tallness-8,lean)
  const lay=(p:Print)=>sweep(c,s.w,s.h,eye,{...p,x:x-wide*m,k:p.k/m},y+ridge*m,a*m,lean/length,(8-tallness)/length)
  lay(brassy)
  // A window reflection slides along the brass as the lens moves.
  const u=(eye.x-x)/m*.5+eye.z/m*.16-60
  const p=(v:number)=>at(v,half-lean*.5,a*.5)[0]
  c.save();c.clip(outline(flat([at(-wide+10,ridge+3,a-9),at(wide-10,ridge+3,a-9),at(wide-10,half-3,17),at(-wide+10,half-3,17)])))
  c.globalCompositeOperation='screen'
  const [,y0]=crown[0],[,y1]=sill[3]
  c.fillStyle=tint(c,p(u-95),y1,p(u+95),y0,'#ffe9a600','#fff3c63d','#fffbe078','#fff3c62e','#ffe9a600')
  c.fillRect(0,y0-4,s.w,y1-y0+8);c.restore()
  lay(words)
  line(c,[crown[3][0]+2*g,crown[3][1]],[crown[2][0]-2*g,crown[2][1]],1.5*g,'#ffe0a6')
}

// ---- The table top, with every shadow already on it.
const sun:Point=[-.52,.5]
function wood(desk:CanvasImageSource&{width:number,height:number}){
  // Beyond the painted props the same boards continue, clear of the cup,
  // the rule and the pencils.
  const {width:W,height:H}=desk,q=sheet(W,H)
  q.drawImage(desk,0,0)
  const flip=(c:C,x:number,w:number,to:number)=>{
    c.save();c.translate(to+w,0);c.scale(-1,1);c.drawImage(desk,x,0,w,H,0,0,w,H);c.restore()
  }
  flip(q,.65*W,.175*W,.825*W)
  const p=sheet(Math.ceil(.3*W),H)
  flip(p,.3*W,.3*W,0)
  p.globalCompositeOperation='destination-in'
  p.fillStyle=tint(p,0,.13*H,0,.25*H,'#0000','#000');p.fillRect(0,0,p.canvas.width,H)
  q.drawImage(p.canvas,0,0)
  return q.canvas
}
function* table(s:Set,r:Rig,things:(q:C,cast:(p:Vec)=>Point)=>Generator<void>){
  const {w,h,a}=s,desk=a['drafting-table']
  const size=Math.max(w,h*1.38)*1.05,x=.025*w-size/21,y=-.15*h,tall=Math.max(h-y+1,size/1.05*.256)
  const reach=(r.low.y-r.far)/r.f*1.09
  const left=Math.min(0,r.cx-reach*r.cx)-40*s.k,right=Math.max(w,r.cx+reach*(w-r.cx))+40*s.k
  const k=Math.min(1,2100/size),q=sheet((right-left)*k,(h-r.far+90*s.k)*k)
  q.setTransform(k,0,0,k,-left*k,-r.far*k)
  q.imageSmoothingQuality='high'
  yield
  const clear=wood(desk)
  yield
  for(let i=Math.floor((left-x)/size);x+i*size<right;i++)for(let j=Math.floor((r.far-y)/tall);y+j*tall<h+90*s.k;j++){
    q.save();q.translate(x+(i+.5)*size,y+(j+.5)*tall);q.scale(i%2?-1:1,j%2?-1:1)
    q.drawImage(i||j?clear:desk,-size/2-.5,-tall/2-.5,size+1,tall+1);q.restore()
  }
  yield
  yield* things(q,([x,y,z])=>[x+sun[0]*z,y+sun[1]*z])
  yield
  return print(q,left,k)
}
// A blurred silhouette. Safari has no canvas filter, but a shadow whose
// owner stands outside the frame is the same thing.
function soften(q:C,path:Path2D,blur:number,color:string){
  const k=q.getTransform().a,off=q.canvas.width+4*blur
  q.save()
  q.shadowColor=color;q.shadowBlur=blur*k*2;q.shadowOffsetX=off
  q.translate(-off/k,0);q.fillStyle='#000';q.fill(path)
  q.restore()
}

// ---- The binder. The camera meets its film directly above, so each
// layer is laid out by looking back down through that last frame.
const W=598,H=541,cover=6,page=20
type Stage={rig:Rig,boards:Print,room:Print,sheets:Print[],top:number,face:Print[],mic:Vec,plate:Point,
  lay:(z:number)=>(x:number,y:number)=>Vec,unit:number}
// 31 million dots, a step a picture in the second before the table is seen. They go as soon as the
// binder's own film has taken over.
const built=early(build,
  b=>{for(const p of [b.boards,b.room,...b.face,...b.sheets])for(const q of p.levels)q.width=q.height=0},'december')
export const strike=built.clear
const size=({w,h}:Set)=>w+'x'+h
export const ready=(...all:Parameters<typeof build>)=>built.step(size(all[0]),...all)
// Both stand past the top edge of the last frame, so the binder is alone
// on the table when its film begins. The third number turns the foot.
export const props=({k,tall}:Frame,{cx}:Rig):{mic:Vec,plate:Point}=>(
  {mic:[cx+(tall?-256:-93)*k,-262*k,-.10],plate:[cx+(tall?122:225)*k,-150*k]})
function* build(s:Set,{zoom,turn,x:dx,y:dy}:Pose,leaf:(c:C)=>void):Generator<void,Stage>{
  const {w,h,k,x,y}=s,r=rig(s),unit=k*zoom
  const cos=Math.cos(turn),sin=Math.sin(turn)
  const lay=(z:number)=>(u:number,v:number):Vec=>{
    const n=1-z*unit/r.f
    const p=x+unit*(dx+cos*u-sin*v),q=y+unit*(dy+sin*u+cos*v)
    return [r.cx+(p-r.cx)*n,y+(q-y)*n,z*unit]
  }
  const {mic,plate}=props(s,r)
  const boards=yield* table(s,r,function*(q,cast){
    const spread=([u,v,z]:Vec):Vec=>stand(mic,k)([u,v,z])
    const under=(p:Vec[],...more:Vec[][])=>hull([p,...more].flat().map(cast))
    const ply=(u:number,v:number,z:number):Vec=>[plate[0]+u*k,plate[1]+v*k,z*k]
    const slab=(a:number,b:number,z:number)=>[ply(-a,-b,z),ply(a,-b,z),ply(a,b,z),ply(-a,b,z)]
    const base=foot(103,77,0).map(spread),lid=foot(100,74,32).map(spread)
    const ridge=[ply(-wide,deep/2-lean,tallness),ply(wide,deep/2-lean,tallness)]
    const dark=(a:number)=>'rgba(20,8,12,'+a+')'
    // High and soft, then the body, then the tight dark line of contact.
    const far=new Path2D(),near=new Path2D(),touch=new Path2D()
    outline(under(girth(0,16).map(spread),girth(60,34).map(spread),girth(124,35).map(spread),girth(148,9).map(spread)),far)
    soften(q,far,17*k,dark(.5));yield
    const run=new Path2D(),stem=neck.map(p=>cast(spread(p)))
    for(let i=1;i<stem.length;i++){
      const [a,b]=[stem[i-1],stem[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=11*k
      outline(hull([[a[0]-(b[1]-a[1])/d*n,a[1]+(b[0]-a[0])/d*n],[a[0]+(b[1]-a[1])/d*n,a[1]-(b[0]-a[0])/d*n],
        [b[0]-(b[1]-a[1])/d*n,b[1]+(b[0]-a[0])/d*n],[b[0]+(b[1]-a[1])/d*n,b[1]-(b[0]-a[0])/d*n]]),run)
    }
    soften(q,run,9*k,dark(.52));yield
    outline(under(base,lid),near)
    outline(under(slab(wide+5,deep/2+5,0),ridge),near)
    soften(q,near,8*k,dark(.82));yield
    for(const p of [foot(106,80,0).map(spread),slab(wide+8,deep/2+8,0)])outline(under(p),touch)
    soften(q,touch,4*k,dark(.95));yield
    const lead=wire.map(p=>cast(spread(p)))
    for(const [off,blur,o] of [[3,5,.6],[0,2,.8]]){
      const c=new Path2D()
      for(let i=1;i<lead.length;i++){
        const [a,b]=[lead[i-1],lead[i]],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=7.5*k,u=-(b[1]-a[1])/d*n,v=(b[0]-a[0])/d*n
        outline(hull([[a[0]+u-off*k,a[1]+v+off*k],[a[0]-u-off*k,a[1]-v+off*k],[b[0]+u-off*k,b[1]+v+off*k],[b[0]-u-off*k,b[1]-v+off*k]]),c)
      }
      soften(q,c,blur*k,dark(o))
    }
    // The pool under the binder is the one its own film has.
    const [u,v]=lay(0)(W*.53,H*.66)
    q.save();q.translate(u,v);q.rotate(turn);q.scale(W*.86*unit,H*.68*unit)
    const g=q.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#100e1dc2');g.addColorStop(1,'#190d1700')
    q.fillStyle=g;q.fillRect(-1,-1,2,2);q.restore()
  })
  // The leaves lie square to the binder, a little askew to the lens.
  const at=lay(page),corner=[at(-14,-14),at(W+18,-14),at(W+18,H+24),at(-14,H+24)]
  const x0=Math.min(...corner.map(p=>p[0])),x1=Math.max(...corner.map(p=>p[0]))
  const top=Math.min(...corner.map(p=>p[1])),end=Math.max(...corner.map(p=>p[1]))
  const n=1-page*unit/r.f
  const sheets:Print[]=[]
  for(const q of [1,2.1]){
    const o=at(0,0),p=sheet((x1-x0)*q,(end-top)*q)
    p.translate((o[0]-x0)*q,(o[1]-top)*q);p.rotate(turn);p.scale(unit*n*q,unit*n*q)
    for(let i=4;i>=0;i--)rect(p,-4+i*3,-3+i*4,W+1,H,4,i?'#fff2c8':'#d1a671',1.1,'#774a31')
    leaf(p);yield
    sheets.push(print(p,x0,q));yield
  }
  const room=s.a.hearing,small=sheet(room.width,Math.round(room.height*.732))
  small.drawImage(room,0,0)
  const high=r.room*(r.low.y-r.far)/r.f,behind=print(small,r.cx-high*room.width/room.height/2,room.height/high,2)
  yield
  return {rig:r,boards,sheets,top,face:engraving(),mic,plate,lay,unit,room:behind}
}
const stand=([x,y,turn]:Vec,m:number)=>([u,v,z]:Vec):Vec=>
  [x+m*(Math.cos(turn)*u-Math.sin(turn)*v),y+m*(Math.sin(turn)*u+Math.cos(turn)*v),z*m]

export function testify(s:Set,pose:Pose,leaf:(c:C)=>void){
  const {c,w,h,k,t}=s
  const b=built.get(size(s),s,pose,leaf),r=b.rig,eye=crane(s,r),see=sight(eye)
  const e=ease(1.02,landing,t)
  c.save()
  c.imageSmoothingQuality='low'
  const rim=see(0,r.far,0)
  if(rim[1]>0){
    c.fillStyle='#2a1a16';c.fillRect(0,0,w,Math.min(h,rim[1]+2))
    // Row .496 of the painting is its horizon, level with the low lens.
    const high=r.room*(r.low.y-r.far)/r.f
    sweep(c,w,h,eye,b.room,r.far,r.low.z+.496*high,0,-1,2)
  }
  sweep(c,w,h,eye,b.boards,r.far,0,1,0,3)
  whole(c)
  if(rim[1]>-190*k){
    // Far off, the varnish carries a little of the window light, for as long as any of it is in the picture.
    c.fillStyle=tint(c,0,rim[1],0,rim[1]+190*k,'#ffd59a4d','#ffc98a1f','#ffc98a00')
    dissolve(c,1-e,()=>c.fillRect(0,rim[1],w,190*k))
    rect(c,-9,rim[1]-2.4*k,w+18,5.2*k,0,'#7a4527',1.6*k,'#2a1512')
    line(c,[0,rim[1]+1.6*k],[w,rim[1]+1.6*k],1.7*k,'#ffc988')
  }
  microphone(c,see,stand(b.mic,k),k,t)
  nameplate(c,s,eye,see,b.plate,k,b.face)
  binder(c,s,eye,see,b,e)
  c.restore()
}
// Six rings out of the holes of the stack, over the spine and into the binder,
// or down through a leaf on the left. `left` and `right` are the cosines of the
// leaves they end in: 1 lies flat on the right, -1 flat on the left.
export function rings(c:C,left?:number,right=1){
  const from=left===undefined?-35:18*left,a=7*Math.abs(left??1),b=7*Math.abs(right)
  for(let i=0;i<6;i++){
    const y=42+i*92,p=new Path2D()
    for(const lean of left===undefined?[right]:[left,right])oval(c,13*lean,y,9*Math.abs(lean),9,edge)
    p.roundRect(from,y-8,18*right-from,16,[a,b,b,a])
    paint(c,p,brass(c,y-8,y+8),2,edge)
  }
}
function binder(c:C,s:Set,eye:Eye,see:Sight,{lay,unit,sheets,top}:Stage,e:number){
  const {w,h}=s
  const round=(x:number,y:number,W:number,H:number,r:number,z:number)=>{
    const at=lay(z),p:Vec[]=[]
    for(const [u,v,a] of [[x+W-r,y+r,-1],[x+W-r,y+H-r,0],[x+r,y+H-r,1],[x+r,y+r,2]])for(let i=0;i<=5;i++){
      const o=(a+i/5)*TAU/4
      p.push(at(u+r*Math.cos(o),v+r*Math.sin(o)))
    }
    return p
  }
  const path=(p:Vec[])=>outline(flat(p.map(q=>see(...q))))
  const g=(z:number,x=W/2,y=H/2)=>see(...lay(z)(x,y))[2]*unit
  const low=round(-36,-26,W+57,H+55,10,0),lid=round(-39,-39,W+57,H+57,10,cover)
  const ink=4*Math.min(g(0,W/2,0),1.6*unit)
  paint(c,path(low),'#4c221b',ink,'#281922')
  paint(c,outline(hull(flat([...low,...lid].map(p=>see(...p))))),tint(c,0,see(...lay(cover)(0,H))[1],0,see(...lay(0)(0,H+29))[1],'#8b2f27','#4c1a19'),ink,'#281922')
  const p=see(...lay(cover)(-20,-12)),q=see(...lay(cover)(351,H))
  paint(c,path(lid),tint(c,p[0],p[1],q[0],q[1],'#972e25','#61251f','#862d21'),ink,edge)
  // The block of paper, with its leaves showing along the open sides.
  const block=(z:number)=>[[-4,-3],[W-3,-3],[W+9,13],[W+9,H+13],[8,H+13],[-4,H-3]].map(([x,y])=>{
    const [u,v]=lay(page)(x,y);return see(u,v,z*unit)
  })
  const feet=block(cover),head=block(page)
  paint(c,outline(hull(flat([...feet,...head]))),'#c99b64',1.6*g(page),'#5e3826')
  for(let i=1;i<6;i++){
    const p=block(mix(cover,page,i/6))
    trail(c,p.slice(1),.8*g(page),i%2?'#fff0c8':'#8d5c3a')
  }
  const near=sat((g(page)/unit-1.12)/.3)
  const o=lay(page)(0,0)[2]
  sweep(c,w,h,eye,sheets[0],top,o,1,0)
  dissolve(c,near,()=>sweep(c,w,h,eye,sheets[1],top,o,1,0))
  // Six rings stand up out of the paper and close under the spine.
  for(let i=0;i<6;i++){
    const y=42+i*92,at=lay(page)
    const hole=[0,1,2,3,4,5,6,7].map(j=>see(...at(13+9*Math.cos(j*TAU/8),y+9*Math.sin(j*TAU/8))))
    paint(c,outline(flat(hole)),edge)
    const arch=Array.from({length:19},(_,j)=>{
      const a=Math.PI*j/18,[u,v,z]=at(-9+22*Math.cos(a),y)
      return see(u,v,z+19*Math.sin(a)*unit*(1-e*e))
    })
    const [u,v]=at(-31,y);arch.push(see(u,v,cover*unit))
    const r=()=>mix(4.4,7,e)*unit
    cord(c,arch,r,edge,3.4*unit)
    cord(c,arch,r,'#a86a30')
    cord(c,arch,r,'#f3c877',0,.12)
    cord(c,arch,r,'#fff0bb',0,.42)
  }
  // From above an arch is a plain brass pill, as in the binder's film.
  dissolve(c,ease(.965,.999,e),()=>{
    const [a,b,d]=([[0,0],[1,0],[0,1]] as Point[]).map(([x,y])=>see(...lay(page)(x*W,y*H)))
    c.transform((b[0]-a[0])/W,(b[1]-a[1])/W,(d[0]-a[0])/H,(d[1]-a[1])/H,a[0],a[1])
    rings(c)
  })
}
