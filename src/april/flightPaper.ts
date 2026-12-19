import {type C,type Ink,mix,ease,tint,spot} from '../overture/paint.ts'
import {sat,rand} from '../stage/math.ts'
import {type Plane,type View,planeAt} from './formation.ts'

type Vertex={x:number,y:number,dx:number,dy:number,dz:number}
function vertices(){
  return Array.from({length:6},()=>({x:0,y:0,dx:0,dy:0,dz:0}))
}
const scratch=vertices()

// January's finished dart, in lengths of the body. For a sheet entering
// the frame, unfold its two rigid panels about the actual crease lines.
type V3=[number,number,number]
const nose=.664,keel:V3=[-.454,-.196,0],root:V3=[-.478,-.012,.038],tip:V3=[-.536,.105,.438]
function around([x,y,z]:V3,[a,b,d]:V3,angle:number):V3{
  const n=1/Math.hypot(nose-a,b,d)
  const u=(nose-a)*n,v=-b*n,w=-d*n
  x-=nose
  const c=Math.cos(angle),s=Math.sin(angle),k=(1-c)*(u*x+v*y+w*z)
  return [nose+x*c+s*(v*z-w*y)+u*k,y*c+s*(w*x-u*z)+v*k,z*c+s*(u*y-v*x)+w*k]
}

// First align the nose to the projected velocity. Rotate the wing line
// around that nose to bank, then project each point at its own distance.
export function geometry(v:View,p:Plane,out=vertices()){
  const ox=v.w*.5,oy=v.h*.5
  const ax=(p.x-ox)/v.focal,ay=(p.y-oy)/v.focal
  const rz=1/Math.sqrt(1+ax*ax+ay*ay),rx=ax*rz,ry=ay*rz
  const co=Math.cos(p.angle),si=Math.sin(p.angle)
  const cross=ax*si-ay*co
  const r=1/Math.sqrt(1+cross*cross)
  const px=-si*r,py=co*r,pz=cross*r
  const tx=py*rz-pz*ry,ty=pz*rx-px*rz,tz=px*ry-py*rx
  const pitch=Math.sin(p.pitch),level=Math.cos(p.pitch)
  const fx=level*tx+pitch*rx,fy=level*ty+pitch*ry,fz=level*tz+pitch*rz
  const bx=fy*pz-fz*py,by=fz*px-fx*pz,bz=fx*py-fy*px
  const bank=Math.sin(p.bank),vert=Math.cos(p.bank)
  const wx=bank*px-vert*bx,wy=bank*py-vert*by,wz=bank*pz-vert*bz
  const ux=-vert*px-bank*bx,uy=-vert*py-bank*by,uz=-vert*pz-bank*bz
  function point(i:number,along:number,up:number,across:number){
    const pt=out[i]
    pt.dx=along*fx+up*ux+across*wx
    pt.dy=along*fy+up*uy+across*wy
    pt.dz=along*fz+up*uz+across*wz
    const projection=1/(1+pt.dz*p.span/v.focal)
    pt.x=ox+(p.x-ox+pt.dx*p.span)*projection
    pt.y=oy+(p.y-oy+pt.dy*p.span)*projection
  }
  point(0,nose,0,0)
  point(1,...keel)
  let r0=root,r1=tip
  if(p.fold<1){
    // The two dihedral angles between the keel, the wing root and the
    // last panel. Fold the valley first, then level the two wings.
    const valley=1.3686130312*(1-p.fold)
    const wing=-1.0839469875*(1-ease(.255,1,p.fold))
    r0=around(root,keel,valley)
    r1=around(around(tip,root,wing),keel,valley)
  }
  point(2,r0[0],r0[1],-r0[2])
  point(3,r1[0],r1[1],-r1[2])
  point(4,...r0)
  point(5,...r1)
  return out
}

// Interpolated swatches avoid a sudden colour step when a wing turns.
function ramp(colours:number[]){
  return Array.from({length:81},(_,i)=>{
    const n=(colours.length-1)*i/80,k=Math.min(colours.length-2,Math.floor(n))
    const channel=(shift:number)=>Math.round(mix((colours[k]>>shift)&255,(colours[k+1]>>shift)&255,n-k))
    return 'rgb('+channel(16)+','+channel(8)+','+channel(0)+')'
  })
}
const ivory=ramp([0x6f5444,0x9e7956,0xcca877,0xeed39e,0xffedc2,0xfffee6])
const honey=ramp([0x6c402c,0x995626,0xc88337,0xeca249,0xffce77,0xffefb2])
const red=ramp([0x401725,0x722129,0x9d2923,0xcd3827,0xf65a3b,0xffb176])

const panels=[[1,2],[2,3],[4,1],[5,4]]
const edges=panels.slice()

function triangle(c:C,a:Vertex,b:Vertex,d:Vertex,fill:Ink,stroke:string,weight:number){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.closePath()
  c.fillStyle=fill;c.fill()
  if(weight>0){
    c.strokeStyle=stroke;c.lineWidth=weight;c.stroke()
  }
}

function lapel(c:C,a:Vertex,b:Vertex,d:Vertex,k:number,width:number,fill:Ink){
  c.beginPath()
  c.moveTo(a.x,a.y)
  c.lineTo(mix(b.x,d.x,k),mix(b.y,d.y,k))
  c.lineTo(mix(b.x,d.x,k+width),mix(b.y,d.y,k+width))
  c.closePath()
  c.fillStyle=fill;c.fill()
}

// Fine long paper fibres show up during the flyby. Their barycentric
// coordinates stay fixed on the page through the turn.
const fibre=Array.from({length:50},(_,j)=>[rand(3.71*j),.17+.8*rand(j+.3),.005+.022*rand(j+13.6)])
function grain(c:C,a:Vertex,b:Vertex,d:Vertex,width:number){
  c.beginPath()
  for(const [u,v,length] of fibre){
    const x=mix(b.x,d.x,u),y=mix(b.y,d.y,u)
    c.moveTo(mix(a.x,x,v),mix(a.y,y,v))
    c.lineTo(mix(a.x,x,v+length),mix(a.y,y,v+length))
  }
  c.strokeStyle='#fff1c42e';c.lineWidth=width;c.stroke()
}

export function glider(c:C,v:View,p:Plane){
  const hero=p.id===0,k=v.scale/1000
  const large=hero||p.span>49*k
  const size=p.span
  const ink=hero?'#641d1b':p.gold?'#72401f':'#61452d'
  const paper=hero?red:p.gold?honey:ivory
  const pts=geometry(v,p,scratch)
  const a=pts[0]
  // Painter's order on the transverse section. Each panel shares the
  // nose so the same order holds all the way from keel to point.
  edges.sort(([i,j],[m,n])=>(pts[m].dz+pts[n].dz)-(pts[i].dz+pts[j].dz)||i-m)
  const weight=hero?Math.min(3.21*k,.84*k+.004*size):Math.min(5.2*k,Math.max(.295,.424*k+.009*size))
  const depth=hero?0:ease(1.21,3.55,p.z)
  c.save()
  c.globalAlpha*=1-.529*depth
  c.lineJoin='round';c.lineCap='round'
  if(hero)spot(c,p.x,p.y,size*.83,size*.55,'#ff652742','#fd902500')
  for(const [i,j] of edges){
    const b=pts[i],d=pts[j]
    const outer=i===2||i===5
    const qx=b.dx-a.dx,qy=b.dy-a.dy,qz=b.dz-a.dz
    const sx=d.dx-a.dx,sy=d.dy-a.dy,sz=d.dz-a.dz
    const nx=qy*sz-qz*sy,ny=qz*sx-qx*sz,nz=qx*sy-qy*sx
    const top=(b.x-a.x)*(d.y-a.y)<(b.y-a.y)*(d.x-a.x)
    const lit=(.46*nx-.76*ny-.455*nz)*(top?1:-1)/Math.sqrt(nx*nx+ny*ny+nz*nz)
    const light=outer?.635+.237*lit+.084*depth:.286+.159*lit
    const value=Math.round(80*sat(light))
    let fill:Ink=paper[value]
    if(large)fill=tint(c,a.x,a.y,(b.x+d.x)/2,(b.y+d.y)/2,
      paper[Math.min(value+17,80)],paper[value],paper[Math.max(0,value-(hero?15:10))])
    triangle(c,a,b,d,fill,ink,weight)
    if(!large)continue
    if(outer){
      const root=i===2?b:d,tip=i===2?d:b
      if(hero){
        lapel(c,a,root,tip,0,.396,'#63132730')
        lapel(c,a,root,tip,.385,.028,'#5b182c5e')
        lapel(c,a,root,tip,.401,.007,'#fff3c27f')
        lapel(c,a,root,tip,.414,.083,'#ffd1a014')
      }
      lapel(c,a,root,tip,0,.126,hero?'#63202947':'#75533854')
      lapel(c,a,root,tip,.128,.01,'#fff8d469')
      lapel(c,a,root,tip,.947,.038,hero?'#ffb88170':'#fffde5af')
      if(hero||size>200*k)grain(c,a,root,tip,Math.min(size*.0025,2.8*k))
    }else{
      lapel(c,a,b,d,0,.15,'#2a142239')
      lapel(c,a,b,d,.86,.122,'#42142665')
    }
  }
  c.restore()
}

type XY={x:number,y:number}
function wisp(c:C,points:XY[],width:number,colour:string){
  c.beginPath();c.moveTo(points[0].x,points[0].y)
  for(const direction of [1,-1]){
    let x=0,y=0
    for(let i=1;i<points.length-1;i++){
      const j=direction===1?i:points.length-1-i
      const a=points[j-1],b=points[j],d=points[j+1]
      const dx=d.x-a.x,dy=d.y-a.y
      const f=direction*width*Math.sin(j*Math.PI/(points.length-1))/Math.max(.01,Math.hypot(dx,dy))
      const nx=b.x+f*dy,ny=b.y-f*dx
      if(i>1)c.quadraticCurveTo(x,y,(nx+x)*.5,(ny+y)*.5)
      x=nx;y=ny
    }
    const end=points[direction===1?points.length-1:0]
    c.quadraticCurveTo(x,y,end.x,end.y)
  }
  c.fillStyle=colour;c.fill()
}

export function wake(c:C,v:View,p:Plane,t:number){
  const hero=p.id===0
  if(!hero&&(p.span<v.scale*.021||p.id%3))return
  const n=hero?26:6
  const history=hero?.777-.535*ease(6.99,7.52,t):.339
  const left:XY[]=[],right:XY[]=[]
  const sweep=hero?ease(6.93,7.31,t):0
  for(let j=0;j<=n;j++){
    const q=j?planeAt(v,p.id,t-history*j/n):p
    if(q.fold<.91)break
    const points=geometry(v,q,scratch)
    const drift=j*j/(n*n)*v.scale*.005*Math.sin(p.id*.88+t*3.25)
    // In a close flyby the change in viewing angle dominates the path of
    // the near wing. Aim its two trails back into the air, toward the run-in.
    const f=q.span/p.span
    const l=points[3],r=points[5]
    if(sweep&&j){
      l.x=mix(l.x,q.x+(left[0].x-p.x)*f,sweep)
      l.y=mix(l.y,q.y+(left[0].y-p.y)*f,sweep)
      r.x=mix(r.x,q.x+(right[0].x-p.x)*f,sweep)
      r.y=mix(r.y,q.y+(right[0].y-p.y)*f,sweep)
    }
    left.push({x:l.x,y:l.y+drift})
    right.push({x:r.x,y:r.y-drift})
  }
  if(left.length<3)return
  const k=hero?Math.min(v.scale*.0021,p.span*.0087):p.span*.0185
  c.save()
  c.globalAlpha*=hero?.86*(1-ease(7.56,7.755,t)):ease(.021,.04,p.span/v.scale)*.76
  for(const side of [left,right]){
    wisp(c,side,k*4,'#fff5c523')
    wisp(c,side,k,'#fff9e5ab')
  }
  c.restore()
}
