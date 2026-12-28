import {type C,TAU,sheet} from '../overture/paint.ts'
import {type Vec,catchPose,finger,fingers,thumb} from './grip.ts'
import {catchTime} from './ball.ts'

type Pose=ReturnType<typeof catchPose>
type Vertex=[number,number,number,number,number,number]
const along:Vec=[0,1,0],across:Vec=[1,0,0]
function unit(x:number,y:number,z:number):Vec{
  const k=1/Math.hypot(x,y,z)
  return [k*x,k*y,k*z]
}
function cross([a,b,c]:Vec,[x,y,z]:Vec):Vec{
  return unit(b*z-c*y,c*x-a*z,a*y-b*x)
}

// Vertex positions are relative to the heel of the paw. The final three
// channels hold incident light, the angle around the arm and wrist height.
function mesh(p:Pose,t:number,triangle:(a:Vertex,b:Vertex,c:Vertex,part:number)=>void){
  const point=(x:number,y:number,z:number,normal:Vec,u=0,v=0):Vertex=>{
    const [dx,dy,dz]=p.rotate(...normal)
    // Bounce from the table, with the hall lights grazing the knuckles.
    const lit=-.344*dx-.708*dy+.616*dz+.149*(1-dz)**3
    return [...p.rotate(x,y,z),lit,u,v]
  }
  const link=(a:Vertex[],b:Vertex[],part:number)=>{
    for(let j=1;j<a.length;j++){
      triangle(a[j-1],a[j],b[j],part)
      triangle(a[j-1],b[j],b[j-1],part)
    }
  }
  // The same surface forms the back of the paw, palm and forearm.
  const palm=[
    [-1.035,.002,.001],[-.972,.716,.241],[-.793,1.09,.426],[-.524,1.217,.506],
    [-.196,1.293,.558],[.07,1.279,.592],[.44,1.212,.631],[.73,1.108,.671],
    [1.016,.967,.684],[1.248,.884,.691],[1.454,.878,.705],[1.93,.907,.74],
    [2.5,.96,.791],[4,1.106,.896],[6,1.161,.941],[13,1.302,1.035]
  ]
  let last:Vertex[]=[]
  for(let k=0;k<palm.length;k++){
    const [y,rx,rz]=palm[k],row:Vertex[]=[]
    const [a,b,c]=palm[Math.max(0,k-1)],[d,e,f]=palm[Math.min(palm.length-1,k+1)]
    for(let j=0;j<=40;j++){
      const phi=TAU*j/40,x=Math.sin(phi),z=Math.cos(phi)
      const slope=-((e-b)*x*x/rx+(f-c)*z*z/rz)/(d-a)
      row.push(point(rx*x,y,rz*z,unit(x/rx,slope,z/rz),phi,y))
    }
    link(last,row,1)
    last=row
  }

  // A stack of sections perpendicular to each joint, ending in a round
  // fingertip. All four sweep through depth with the same wrist rotation.
  for(let part=2;part<=fingers.length+2;part++){
    const isThumb=part===fingers.length+2,sections=isThumb?thumb(t):finger(part-2,t)
    let previous:Vertex[]=[]
    for(let i=0;i<sections.length;i++){
      const [x,y,z,r]=sections[i],tip=i===sections.length-1
      const [a,b,c]=sections[Math.max(i-1,0)],[d,e,f]=sections[Math.min(i+1,sections.length-1)]
      const axis=unit(d-a,e-b,f-c)
      const u=cross(axis,isThumb?along:across),v=cross(axis,u)
      for(let j=0;j<=(tip?6:0);j++){
        const q=Math.sin(Math.PI*j/12),l=Math.cos(Math.PI*j/12)
        const row:Vertex[]=[]
        for(let k=0;k<=20;k++){
          const h=l*Math.cos(TAU*k/20),g=l*Math.sin(TAU*k/20)
          const nx=h*u[0]+g*v[0]+q*axis[0],ny=h*u[1]+g*v[1]+q*axis[1],nz=h*u[2]+g*v[2]+q*axis[2]
          row.push(point(x+r*nx,y+r*ny,z+r*nz,[nx,ny,nz]))
        }
        link(previous,row,part)
        previous=row
      }
    }
  }
}

// A small, reusable depth buffer for this close-up. The film's canvas
// also works when hardware 3D is disabled. Keep the full ball in its own
// layer, and let only the surfaces in front of it cover the paint.
function surface(size:number,height:number){
  const c=sheet(size,height),pixels=c.createImageData(size,height)
  const z=new Float32Array(size*height),light=new Float32Array(size*height)
  const part=new Uint8Array(size*height)
  z.fill(-100)
  return {c,pixels,z,light,part,size,height,all:new Uint32Array(pixels.data.buffer),drawn:nowhere(),shown:nowhere()}
}
// Left, top, right and bottom of what isn't empty: in the arrays, and on the canvas.
type Box=[number,number,number,number]
const nowhere=():Box=>[1e9,1e9,-1,-1]
const both=([a,b,c,d]:Box,[x,y,X,Y]:Box):Box=>[Math.min(a,x),Math.min(b,y),Math.max(c,X),Math.max(d,Y)]
let buffer:ReturnType<typeof surface>|undefined

// Silver traces follow the same cylindrical coordinates as the forearm.
function trace(angle:number,y:number){
  // The rest of a division by half a turn, without the division: this is asked for each dot of the forearm.
  let from=angle+Math.PI/2
  if(from>=TAU)from-=TAU
  else if(from>=Math.PI)from-=Math.PI
  const x=(from-Math.PI/2)*.816
  const side=x<0?-1:1
  const slant=Math.min(.161,Math.max(0,y-1.83)*.81)
  const k=Math.round((Math.abs(x)-slant-.161)/.344)
  if(k<0||k>1)return false
  const v=y-(1.124+.127*k+.074*side)
  const dx=Math.abs(x)-k*.344-.161-slant
  if(v<.079)return Math.abs(dx*dx+v*v-.00385)<.0023
  return Math.abs(dx)<.022
}

export function glove(c:C,w:number,h:number,p:Pose,t:number){
  const {cx,cy,r,bx,by,bz}=p
  const scale=Math.min(121,Math.max(72,Math.ceil(Math.min(w*.163,h*.118)*1.63)))
  const size=scale*10,height=scale*(w<h?12:9)
  if(!buffer||buffer.size!==size||buffer.height!==height)buffer=surface(size,height)
  const {pixels,z,light,part}=buffer
  const ox=scale*4,oy=scale*4
  const x0=Math.max(1,Math.floor(ox-cx/r*scale)),x1=Math.min(size-2,Math.ceil(ox+(w-cx)/r*scale))
  const y0=Math.max(1,Math.floor(oy-cy/r*scale)),y1=Math.min(height-2,Math.ceil(oy+(h-cy)/r*scale))
  if(x1<x0||y1<y0)return
  // Only what the last picture has touched has to be emptied.
  const was=buffer.drawn,box=nowhere()
  for(let y=was[1];y<=was[3];y++){
    const from=y*size+was[0],to=y*size+was[2]+1
    z.fill(-100,from,to);part.fill(0,from,to);buffer.all.fill(0,from,to)
  }
  const rgb=pixels.data
  function triangle(a:Vertex,b:Vertex,d:Vertex,id:number){
    const ax=a[0]*scale+ox,ay=a[1]*scale+oy
    const bx=b[0]*scale+ox,by=b[1]*scale+oy
    const dx=d[0]*scale+ox,dy=d[1]*scale+oy
    const left=Math.max(x0,Math.ceil(Math.min(ax,bx,dx))),right=Math.min(x1,Math.floor(Math.max(ax,bx,dx)))
    const top=Math.max(y0,Math.ceil(Math.min(ay,by,dy))),bottom=Math.min(y1,Math.floor(Math.max(ay,by,dy)))
    if(right<left||top>bottom)return
    const det=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax)
    if(det<1e-7)return
    if(left<box[0])box[0]=left
    if(top<box[1])box[1]=top
    if(right>box[2])box[2]=right
    if(bottom>box[3])box[3]=bottom
    const i=(dy-ay)/det,j=(ax-dx)/det,k=(ay-by)/det,l=(bx-ax)/det
    const Z=z,L=light,P=part,az=a[2],bz=b[2],dz=d[2],al=a[3],bl=b[3],dl=d[3],au=a[4],bu=b[4],du=d[4],av=a[5],bv=b[5],dv=d[5]
    for(let y=top;y<=bottom;y++){
      let u=(left-ax)*i+(y-ay)*j,v=(left-ax)*k+(y-ay)*l,n=y*size+left
      const last=y*size+right
      while(n<=last&&(1-u-v<-.00001||u<-.00001||v<-.00001)){n++;u+=i;v+=k}
      for(;n<=last;n++,u+=i,v+=k){
        const m=1-u-v
        // A row crosses a triangle once.
        if(m<-.00001||u<-.00001||v<-.00001)break
        const depth=m*az+u*bz+v*dz
        const diff=depth-Z[n]
        // Blend at the knuckles, leaving separate ink contours on the
        // fingers. Only the back and heel of the paw are joined this way.
        const join=id>1&&P[n]===1&&Math.abs(diff)<.224&&L[n]<2
        if(diff<0&&!join)continue
        let value=m*al+u*bl+v*dl
        if(id===1){
          const y=m*av+u*bv+v*dv
          if(y>1&&trace(m*au+u*bu+v*du,y))value+=3
        }
        if(join){
          L[n]+=(value-L[n])*(.5+diff/.448)
          Z[n]+=Math.max(diff,0)+(.224-Math.abs(diff))**2/.896
        }else{
          P[n]=id;L[n]=value;Z[n]=depth
        }
      }
    }
  }
  mesh(p,t,triangle)
  if(t>=catchTime){
    const x=ox+bx*scale,y=oy+by*scale
    box[0]=Math.min(box[0],Math.max(x0,Math.ceil(x-scale)));box[2]=Math.max(box[2],Math.min(x1,Math.floor(x+scale)))
    box[1]=Math.min(box[1],Math.max(y0,Math.ceil(y-scale)));box[3]=Math.max(box[3],Math.min(y1,Math.floor(y+scale)))
    for(let j=Math.max(y0,Math.ceil(y-scale));j<=Math.min(y1,y+scale);j++){
      const d=Math.sqrt(scale*scale-(j-y)**2)
      for(let i=Math.max(x0,Math.ceil(x-d));i<=Math.min(x1,x+d);i++){
        const n=j*size+i,front=bz+Math.sqrt(d*d-(i-x)**2)/scale
        if(front>=z[n]){part[n]=7;z[n]=front}
      }
    }
  }
  // The silhouette and the creases between digits take the same dark
  // line as the rest of Skunky's illustration.
  const step=Math.round(scale*.035),stride=step*size
  const near=stride*2,far=stride*4
  for(let j=box[1];j<=box[3];j++){
    for(let n=j*size+box[0],end=j*size+box[2];n<=end;n++){
      if(!part[n])continue
      const index=n*4
      const d=z[n]
      if(part[n]===7){
        // A cast shadow on the ball should move with the covering digit,
        // even when just the pad of the thumb is visible on this side.
        rgb[index]=68;rgb[index+1]=45;rgb[index+2]=35
        let opacity=0
        for(let s=step;s<=step*4;s+=step){
          const q=n-s*size
          if(part[q+s]!==7&&z[q+s]>d-.09)opacity+=21
          if(part[q-s]!==7&&z[q-s]>d-.09)opacity+=11
        }
        rgb[index+3]=opacity
        continue
      }
      const gap=d-Math.min(z[n-step],z[n+step],z[n-stride],z[n+stride])
      const shade=Math.min(.36,Math.max(0,z[n-near-step]-d-.089,z[n-near+step]-d-.121))
      const silver=light[n]>1.5
      const f=light[n]-(silver?3:0)-shade
      const rim=z[n-near]<d-.39&&f>.39
      const peak=Math.max(0,f-.912),warm=Math.max(0,f-.536)
      const delta=26*Math.max(-.46,f)+19*warm+113*peak+(f>.83?6:0)+(f<.173?-5:0)
        +(rim?25:0)+(z[n-far]<d-.88&&f>.694?8:0)
      const line=gap>.222
      rgb[index]=line?23:silver?154+delta:41+delta*1.45
      rgb[index+1]=line?18:silver?149+delta:39+delta*1.09
      rgb[index+2]=line?27:silver?147+delta:46+delta*.706
      rgb[index+3]=255
    }
  }
  const sw=x1-x0+1,sh=y1-y0+1
  // The canvas changes where something was or is.
  buffer.drawn=box
  const seen=both(buffer.shown,box),inside=seen[0]>=x0&&seen[1]>=y0&&seen[2]<=x1&&seen[3]<=y1
  const a=Math.max(x0,seen[0]),b=Math.max(y0,seen[1])
  buffer.shown=inside?box:seen
  if(seen[2]>=a&&seen[3]>=b)buffer.c.putImageData(pixels,0,0,a,b,Math.min(x1,seen[2])-a+1,Math.min(y1,seen[3])-b+1)
  c.drawImage(buffer.c.canvas,x0,y0,sw,sh,cx+(x0-ox-.5)*r/scale,cy+(y0-oy-.5)*r/scale,sw*r/scale,sh*r/scale)
}
