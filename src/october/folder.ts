import {type C,type Ink,type Point,TAU,ease,mix,paint,pulse,spot,tint} from '../overture/paint.ts'
import {type Frame,alpha,rand} from '../september/stage.ts'
import {type Basis,type V,folder,lying,page,plus,sheet,table,towardUs,unit} from './leaf.ts'
import {polygon} from './studio.ts'

// The folder is a red case with a hinge at the back. It is seen by the one camera of
// the painted desk, from the moment the cover fills the screen until its papers lie
// around it. Inside it, x runs to the right, y from the hinge towards us and z up.
const wide=180,deep=230,{thick,stack}=folder
export const change=183.319,landing=183.8
const slap=landing+.075
type Pose={at:V,basis:Basis}

// The cover starts as large as the screen, tips over backwards and comes down on
// its hinge. Then the near edge drops too.
export function pose(f:Frame,big:number,t:number):Pose{
  const cam=table(f),tilt=t<landing?.13:t<slap?.13*(1-((t-landing)/(slap-landing))**2):.018*pulse(t,slap+.05,.05)
  const down=lying(folder.turn,tilt)
  const u=Math.min(1,Math.max(0,(t-change)/(landing-change)))
  if(u===1)return {at:folder.hinge,basis:down}
  const go=1.5*u*u-.5*u**3,basis=towardUs(1-(1-go)**1.35,down)
  // Follow the middle of the cover.
  const middle=(at:V,b:Basis)=>plus(at,[b[1],120*unit],[b[2],thick*unit])
  const end=middle(folder.hinge,down),near=cam.focal*unit/big
  const from:Point=[f.w/2,f.h/2],to:Point=[cam.cx+cam.focal*end[0]/end[2],cam.cy+cam.focal*end[1]/end[2]]
  const depth=near*(end[2]/near)**go,x=mix(from[0],to[0],go),y=mix(from[1],to[1],go)-.07*f.h*Math.sin(Math.PI*go)
  const m:V=[(x-cam.cx)*depth/cam.focal,(y-cam.cy)*depth/cam.focal,depth]
  return {at:plus(m,[basis[1],-120*unit],[basis[2],-thick*unit]),basis}
}
const look=(f:Frame)=>{
  const {cx,cy,focal}=table(f)
  return ([x,y,z]:V):Point=>[cx+focal*x/Math.max(.02,z),cy+focal*y/Math.max(.02,z)]
}
const place=({at,basis:[u,v,n]}:Pose)=>(x:number,y:number,z:number)=>plus(at,[u,(x-wide/2)*unit],[v,y*unit],[n,z*unit])
// The corners of the cover on the screen.
export function cover(f:Frame,big:number,t:number){
  const p=place(pose(f,big,t)),see=look(f)
  return [[0,0],[wide,0],[wide,deep],[0,deep]].map(([x,y])=>see(p(x,y,thick)))
}

// Thrown up by the landing, the lid swings away from us and stays on its stiff hinge.
export const upright=2.16
export function lid(t:number){
  const from=landing+.03,u=(t-from)/.46
  if(u<=0)return 0
  const swing=upright*(u<1?u*u*(3-2*u)+.22*u*u*(1-u)*4*u:1)
  const s=Math.max(0,t-from-.46)
  return swing+.085*Math.sin(17*s)*Math.exp(-6.5*s)
}

const area=(p:Point[])=>p.reduce((n,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return n+x*v-u*y},0)/2
const line=(c:C,p:Point[],width:number,color:Ink,close=false)=>{
  const path=new Path2D()
  for(const q of p)path.lineTo(...q)
  if(close)path.closePath()
  paint(c,path,null,width,color)
}
export function hull(points:Point[]){
  const p=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const half=(list:Point[])=>{
    const h:Point[]=[]
    for(const q of list){
      while(h.length>1){
        const [a,b]=h.slice(-2)
        if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])>0)break
        h.pop()
      }
      h.push(q)
    }
    return h.slice(0,-1)
  }
  return [...half(p),...half(p.reverse())]
}

// The lamp stands at the left. Each thing throws its shadow away from the bulb.
const lamp:V=[-.56,-.02,4.5]
function onDesk([x,y,z]:V):V{
  const h=Math.min(.6,Math.max(0,1-y)),k=1/Math.max(.35,1-h/(1-lamp[1]))
  return [lamp[0]+(x-lamp[0])*k,1,lamp[2]+(z-lamp[2])*k]
}
function shadow(c:C,see:(v:V)=>Point,corners:V[],strength=1){
  const height=Math.max(0,1-corners.reduce((n,v)=>n+v[1],0)/corners.length)
  const p=hull(corners.map(v=>see(onDesk(v)))),x=p.reduce((n,v)=>n+v[0],0)/p.length,y=p.reduce((n,v)=>n+v[1],0)/p.length
  const soft=.014+.62*height,fade=strength/(1+11*height)
  // Several sheets of shade, each a little larger, make a soft edge.
  for(let i=0;i<5;i++){
    const k=1+soft*(i-1.4)
    polygon(c,p.map(([u,v]):Point=>[x+(u-x)*k,y+(v-y)*k]),'rgb(28 10 14 / '+(.15*fade).toFixed(3)+')')
  }
}

function face(c:C,p:Point[],fill:(p:Point[])=>Ink,k:number,ink='#311518'){
  if(area(p)<=0)return false
  polygon(c,p,fill(p),2.2*k,ink)
  return true
}
const across=(c:C,p:Point[],...colors:string[])=>tint(c,...p[0],...p[1],...colors)
const along=(c:C,p:Point[],...colors:string[])=>tint(c,...p[0],...p[p.length-1],...colors)

// The gilt cover, drawn point by point on whatever plane it lies in.
export function gilding(c:C,q:(x:number,y:number)=>Point,k:number){
  const run=(...v:Point[])=>v.map(p=>q(...p))
  line(c,run([11,1],[11,229]),3.2*k,'#391011')
  line(c,run([14,1],[14,229]),1.35*k,'#cc843d')
  const corner=(x:number,y:number,sx:number,sy:number,turn:boolean)=>Array.from({length:6},(_,i):Point=>{
    const a=(turn?5-i:i)/5*Math.PI/2
    return [x+sx*13*Math.cos(a),y+sy*12*Math.sin(a)]
  })
  line(c,run(...corner(17,7,1,1,false).reverse(),...corner(172,7,-1,1,false),...corner(172,223,-1,-1,true),...corner(17,223,1,-1,false)),1.2*k,'#f4b860',true)
  const [a,b]=run([42,77],[137,156]),gilt=tint(c,...a,...b,'#eaa650','#ffecb2','#d78635')
  const m:Point=[94,115],spin=(r:number,a:number):Point=>q(m[0]+r*Math.cos(a),m[1]+r*Math.sin(a))
  const circle=(r:number,x=0,y=0,n=r>9?128:r>5?48:18)=>Array.from({length:n},(_,i)=>q(m[0]+x+r*Math.cos(i*TAU/n),m[1]+y+r*Math.sin(i*TAU/n)))
  for(let j=0;j<8;j++){
    const turn=j*TAU/8,s=Math.sin(turn),o=Math.cos(turn),petal:Point[]=[]
    for(const side of [-1,1])for(let i=0;i<=32;i++){
      const u=side<0?i/32:1-i/32,x=side*2*u*(1-u)*35,y=-2*u*(1-u)*30-u*u*62
      petal.push(q(m[0]+x*o-y*s,m[1]+x*s+y*o))
    }
    line(c,petal,1.28*k,gilt,true)
    polygon(c,circle(2.11,68*s,-68*o),gilt)
  }
  polygon(c,circle(8),'#d29651')
  line(c,circle(50),1.14*k,gilt,true)
  // A star of pale gold. Laid on as light it would burn out to plain white,
  // and the camera starts right in front of it.
  c.save();c.translate(...spin(0,0));c.scale(10*k,10*k)
  c.save();c.globalCompositeOperation='lighter'
  spot(c,0,0,2.4,2.4,'#ffca8adc','#fd922532','#f6790700')
  c.restore()
  const gold=c.createRadialGradient(0,0,0,0,0,1.5)
  for(const [at,col] of [[0,'#fffdf0'],[.2,'#fff3c4'],[.55,'#ffdf94'],[1,'#f3b85c']] as const)gold.addColorStop(at,col)
  paint(c,'M0-1.62Q.08-.1 1.14 0Q.08.07 0 1.62Q-.08.1-1.14 0Q-.06-.1 0-1.62Z',gold)
  c.restore()
}

export function drawLid(c:C,f:Frame,big:number,t:number,glow:number){
  const angle=lid(t),{at,basis:[u,v,n]}=pose(f,big,t),see=look(f)
  const out=[v.map((x,i)=>x*Math.cos(angle)+n[i]*Math.sin(angle)),n.map((x,i)=>x*Math.cos(angle)-v[i]*Math.sin(angle))] as [V,V]
  const hinge=plus(at,[n,(thick-4)*unit])
  const p=(x:number,y:number,z:number)=>see(plus(hinge,[u,(x-wide/2)*unit],[out[0],y*unit],[out[1],z*unit]))
  const k=Math.sqrt(Math.abs(area([p(0,0,4),p(wide,0,4),p(wide,deep,4),p(0,deep,4)]))/(wide*deep))
  const red=(q:Point[])=>across(c,q,'#5d1c17','#7d2618','#4b1518')
  face(c,[p(0,deep,4),p(wide,deep,4),p(wide,deep,0),p(0,deep,0)],red,.6*k)
  face(c,[p(wide,deep,4),p(wide,0,4),p(wide,0,0),p(wide,deep,0)],red,.6*k)
  face(c,[p(0,0,4),p(0,deep,4),p(0,deep,0),p(0,0,0)],red,.6*k)
  if(face(c,[p(0,0,4),p(wide,0,4),p(wide,deep,4),p(0,deep,4)],q=>tint(c,...q[0],...q[2],'#642216','#a0361b','#6a1f14','#501825'),k))
    gilding(c,(x,y)=>p(x,y,4),k)
  const inside=[p(wide,0,0),p(0,0,0),p(0,deep,0),p(wide,deep,0)]
  if(face(c,inside,q=>tint(c,...q[1],...q[3],'#8d2e1c','#76241a','#501825'),k)){
    // Marbled paper on the inside, lit from the papers and from the lamp.
    const lining=(m:number)=>[p(wide-m,m,0),p(m,m,0),p(m,deep-m,0),p(wide-m,deep-m,0)]
    const l=lining(9)
    polygon(c,l,tint(c,...l[1],...l[3],'#e3b778','#c98f55','#96603c'),1.1*k,'#5d3120')
    for(let i=0;i<9;i++){
      const wave=Array.from({length:19},(_,j)=>{
        const x=12+j*(wide-24)/18,y=22+i*23.5+7*Math.sin(j*.9+i*1.7)+3.6*Math.sin(j*2.1+i)
        return p(x,Math.min(deep-12,Math.max(12,y)),0)
      })
      line(c,wave,(i%3?1.1:2)*k,i%2?'#a8623d66':'#f3d8a266')
    }
    line(c,lining(15),1.1*k,'#f4c878',true)
    alpha(c,glow,()=>{
      c.globalCompositeOperation='screen'
      polygon(c,l,tint(c,...p(wide/2,0,0),...p(wide/2,deep,0),'#ffd68acc','#ffb65a4d','#ff9a3c00'))
    })
  }
}

// Base, walls and the papers. The side towards us is open.
export function drawCase(c:C,f:Frame,big:number,t:number){
  const where=place(pose(f,big,t)),see=look(f),p=(x:number,y:number,z:number)=>see(where(x,y,z)),top=thick-4
  const k=Math.sqrt(Math.abs(area([p(0,0,0),p(wide,0,0),p(wide,deep,0),p(0,deep,0)]))/(wide*deep))
  const ends=(p:Point[])=>along(c,p,'#fff2cf','#dcb988','#b98d61'),red=(q:Point[])=>across(c,q,'#6b2018','#8c2d1c','#54181a')
  // The back wall and the left one, seen from inside.
  polygon(c,[p(4,4,top),p(wide,4,top),p(wide,4,4),p(4,4,4)],'#5b1d18',1.2*k,'#311518')
  polygon(c,[p(4,4,top),p(4,deep,top),p(4,deep,4),p(4,4,4)],'#6d241b',1.2*k,'#311518')
  polygon(c,[p(4,4,4),p(wide,4,4),p(wide,deep,4),p(4,deep,4)],'#7a3524',1.2*k,'#311518')
  // About fifty papers.
  const x0=9,x1=171,y0=8,y1=225
  if(face(c,[p(x1,y1,stack),p(x1,y0,stack),p(x1,y0,4),p(x1,y1,4)],ends,.7*k,'#7a5232'))
    for(let i=1;i<9;i++)line(c,[p(x1,y0+rand(i)*4,4+i*3.5),p(x1,y1-rand(i+9)*4,4+i*3.5)],.6*k,'#8a62407a')
  if(face(c,[p(x0,y1,stack),p(x1,y1,stack),p(x1,y1,4),p(x0,y1,4)],ends,.7*k,'#7a5232'))
    for(let i=1;i<9;i++)line(c,[p(x0+rand(i+20)*4,y1,4+i*3.5),p(x1-rand(i+30)*4,y1,4+i*3.5)],.6*k,'#8a62407a')
  // The next paper lies under the golden page.
  const s=[p(x0,y0,stack),p(x1,y0,stack),p(x1,y1,stack),p(x0,y1,stack)]
  if(face(c,s,q=>tint(c,...q[0],...q[2],'#d9bd8d','#fff1c9','#f7e2b1'),.8*k,'#885631'))
    print(c,(u,v)=>p(mix(x0,x1,u),mix(y0,y1,v),stack),k,7)
  // What the walls show from above and outside.
  polygon(c,[p(0,0,top),p(wide,0,top),p(wide,4,top),p(0,4,top)],'#9b3a20',.8*k,'#311518')
  polygon(c,[p(0,0,top),p(4,0,top),p(4,deep,top),p(0,deep,top)],'#a4401f',.8*k,'#311518')
  face(c,[p(wide,4,top),p(wide,0,top),p(wide,0,0),p(wide,4,0)],red,.6*k)
  face(c,[p(0,deep,top),p(4,deep,top),p(4,deep,0),p(0,deep,0)],red,.6*k)
  face(c,[p(0,0,top),p(0,deep,top),p(0,deep,0),p(0,0,0)],red,k)
  face(c,[p(wide,deep,4),p(wide,0,4),p(wide,0,0),p(wide,deep,0)],red,.8*k)
  face(c,[p(0,deep,4),p(wide,deep,4),p(wide,deep,0),p(0,deep,0)],red,.8*k)
}
export function caseShadow(c:C,f:Frame,big:number,t:number){
  const now=pose(f,big,t),p=place(now),angle=lid(t)
  // Where the base touches the wood the shade is narrow and dark.
  const near=ease(landing-.04,slap,t),foot=[p(0,0,0),p(wide,0,0),p(wide,deep,0),p(0,deep,0)].map(look(f)),k=f.w/f.width
  if(near>0)for(let i=1;i<4;i++)polygon(c,foot,'rgb(20 7 10 / '+(.2*near).toFixed(3)+')',i*3.4*k,'rgb(20 7 10 / '+(.16*near).toFixed(3)+')')
  const box=[0,wide].flatMap(x=>[0,deep].flatMap(y=>[0,thick].map(z=>p(x,y,z))))
  shadow(c,look(f),box,ease(landing-.2,landing,t))
  if(angle>.3){
    const [,v,n]=now.basis,edgeAt=(x:number):V=>plus(p(x,0,thick),[v,deep*unit*Math.cos(angle)],[n,deep*unit*Math.sin(angle)])
    shadow(c,look(f),[p(0,0,thick),p(wide,0,thick),edgeAt(wide),edgeAt(0)],.55*ease(.3,1.3,angle))
  }
}
// Everything the folder covers on the screen, to keep a shadow on the desk off it.
export function silhouette(f:Frame,big:number,t:number){
  const p=place(pose(f,big,t)),see=look(f)
  return hull([0,wide].flatMap(x=>[0,deep].flatMap(y=>[0,stack].map(z=>see(p(x,y,z))))))
}

// Title, authors, two columns, and on some of them a small graph.
function print(c:C,q:(u:number,v:number)=>Point,k:number,seed:number){
  const row=(a:number,b:number,v:number,width:number,color:string)=>line(c,Array.from({length:7},(_,i)=>q(mix(a,b,i/6),v)),width*k,color)
  row(.17,.83,.072,4.6,'#4e2a1c');row(.3,.7,.107,4.6,'#4e2a1c')
  row(.34,.66,.15,1.7,'#71644ab8')
  for(let i=0;i<4;i++)row(.2,i===3?.55:.8,.2+i*.027,1.6,'#71644aa8')
  for(const [a,b] of [[.1,.475],[.525,.9]])for(let i=0;i<20;i++){
    const v=.345+i*.031
    if(seed%3===1&&a>.5&&i>3&&i<13)continue // room for the graph
    if(rand(seed*41+i+a*90)<.1)continue
    row(a,rand(seed*7+i+a*60)<.2?mix(a,b,.6):b,v,1.6,'#71644a9c')
  }
  if(seed%3!==1)return
  const dots:Point[]=[[.58,.52],[.7,.49],[.84,.53],[.63,.63],[.79,.65],[.71,.72]]
  for(const [i,j] of [[0,1],[1,2],[0,3],[1,3],[1,4],[2,4],[3,5],[4,5],[3,4]])line(c,[q(...dots[i]),q(...dots[j])],1.7*k,'#a0412a')
  for(const [u,v] of dots)polygon(c,Array.from({length:8},(_,i)=>q(u+.022*Math.cos(i*TAU/8),v+.016*Math.sin(i*TAU/8))),'#cf5a33',.7*k,'#5d2318')
}

// The draught of the lid lifts the papers off, one after the other. Each slides out
// over the open side, tips over the edge and comes to rest on the desk.
export const papers=[
  {from:184.07,to:184.76,x:-.115,z:3.62,turn:.52,seed:4,bend:.55},
  {from:184.25,to:184.95,x:.59,z:3.68,turn:-.16,seed:2,bend:-.5},
  {from:184.44,to:185.18,x:.2,z:3.43,turn:.13,seed:1,bend:.6}
]
export function paper(i:number,t:number){
  const p=papers[i],u=Math.min(1,Math.max(0,(t-p.from)/(p.to-p.from)))
  const [a,v,n]=lying(folder.turn),rest=(folder.stack+1+1.2*(papers.length-1-i))*unit
  const start=plus(folder.hinge,[a,(2+3*(i-1))*unit],[v,115*unit],[n,rest])
  // First straight out of the case, then on to its own place.
  const out=1-(1-u)**2.3,side=ease(.18,.95,u),mouth=plus(start,[v,235*unit])
  const x=mix(mix(start[0],mouth[0],out),p.x,side),z=mix(mix(start[2],mouth[2],out),p.z,side)
  const fall=ease(.3,1,u)**1.2,height=mix(rest,.0035*(i+1),fall)+.05*Math.sin(Math.PI*Math.min(1,u*1.5))*(1-fall)
  const tip=-.3*Math.sin(Math.PI*ease(.12,.8,u))+.13*Math.sin(Math.PI*ease(.6,1,u))
  const wave=u>=1?0:Math.sin(Math.PI*u)*p.bend+.22*Math.sin(3*Math.PI*u)*p.bend
  return {at:[x,1-height,z] as V,basis:lying(mix(folder.turn,p.turn,side),tip,.14*Math.sign(p.bend)*Math.sin(Math.PI*u)),bend:wave,out:u}
}
export function drawPaper(c:C,f:Frame,big:number,i:number,t:number){
  const {at,basis,bend,out}=paper(i,t),cam=table(f),see=look(f)
  const w=page.width*unit,h=page.height*unit
  const mark={x:see(at)[0],y:see(at)[1],depth:at[2]},xy=sheet(cam,mark,w,h,basis,bend)
  const q=(u:number,v:number):Point=>{const p=xy(u,v);return [p.x,p.y]}
  if(out>.02){
    const [a,b]=basis,corner=(x:number,y:number)=>plus(at,[a,x*w],[b,y*h])
    c.save()
    const clear=new Path2D();clear.rect(0,0,f.w,f.h)
    silhouette(f,big,t).forEach(([x,y],j)=>j?clear.lineTo(x,y):clear.moveTo(x,y));clear.closePath()
    c.clip(clear,'evenodd')
    shadow(c,see,[corner(-.5,-.5),corner(.5,-.5),corner(.5,.5),corner(-.5,.5)],ease(.02,.2,out))
    c.restore()
  }
  const edgeLine:Point[]=[]
  for(let j=0;j<=12;j++)edgeLine.push(q(j/12,0))
  for(let j=12;j>=0;j--)edgeLine.push(q(j/12,1))
  const k=Math.sqrt(Math.abs(area(edgeLine))/(page.width*page.height)),facing=area(edgeLine)>0
  polygon(c,edgeLine,tint(c,...q(0,.2),...q(1,.8),...(facing?['#fff9de','#fff3cd','#dcc090']:['#cfae7c','#b28b5b'])),1.27*k,'#885631')
  if(facing)print(c,q,k,papers[i].seed)
}
