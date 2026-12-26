import {Mesh,BufferAttribute,type BufferGeometry} from 'three'
import {mix,rand} from '../stage/math.ts'
import {parts} from '../december/fold.ts'
import {Sheets,stock,rgb,type V2,type V3,type Stock} from './kit.ts'
import {snap,ramp} from './clock.ts'
import {finish} from '../overture/steps.ts'

// The page is the paper plane, unfolded. Same sheet, same proportions.
export const unit=.06
export const page={w:600*unit,d:384*unit}
export const hill={x:7,z:-3}
const nx=60,nz=38
const dx=page.w/nx,dz=page.d/nz
const bumps:[number,number,number,number,number][]=[
  [hill.x,hill.z,3.7,4.35,2.9],[-1.6,-10.2,1.25,2.6,2.3],[15.4,4.1,.95,2.7,2.3],[2.6,-9.8,.6,2.1,2]
]
const swell=(r:number,i:number)=>{const [,,h,w,p]=bumps[i];return h*Math.exp(-((r/w)**p))}
const spread=(x:number,z:number,i:number)=>Math.hypot((x-bumps[i][0])*(i?1:.9),z-bumps[i][1])
export function rise(x:number,z:number){
  let y=0
  for(let i=0;i<bumps.length;i++)y+=swell(spread(x,z,i),i)
  return y
}
const edge=(x:number,z:number)=>Math.min(1,Math.min(page.w/2-Math.abs(x),page.d/2-Math.abs(z))/1.2)
const settled=new Float32Array((nx+1)*(nz+1))
const gx=(i:number)=>i*dx-page.w/2,gz=(j:number)=>j*dz-page.d/2
for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=gx(i),z=gz(j),y=rise(x,z)*edge(x,z)
  settled[j*(nx+1)+i]=y+Math.min(1,y*1.4)*(rand(i*7.3+j*91.7)-.5)*.13
}
// Height of the folded facet under a point.
export function ground(x:number,z:number,field:ArrayLike<number>=settled){
  const u=Math.min(nx-.001,Math.max(0,(x+page.w/2)/dx)),v=Math.min(nz-.001,Math.max(0,(z+page.d/2)/dz))
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const at=(p:number,q:number)=>field[(j+q)*(nx+1)+i+p]
  if((i+j)%2){
    return a+b<1?at(0,0)+(at(1,0)-at(0,0))*a+(at(0,1)-at(0,0))*b:
      at(1,1)+(at(0,1)-at(1,1))*(1-a)+(at(1,0)-at(1,1))*(1-b)
  }
  return a>b?at(0,0)+(at(1,0)-at(0,0))*a+(at(1,1)-at(1,0))*b:
    at(0,0)+(at(0,1)-at(0,0))*b+(at(1,1)-at(0,1))*a
}

// The sheet is folded a few rows a step.
export function* folding(green:Stock):Generator<void,{geometry:BufferGeometry,corners:number[]}>{
  const s=new Sheets(),corners:number[]=[]
  for(let j=0;j<nz;j++){
    if(j&&j%8===0)yield
    for(let i=0;i<nx;i++){
      const p=(a:number,b:number)=>{corners.push((j+b)*(nx+1)+i+a);return [gx(i+a),0,gz(j+b)] as V3}
      const uv=(a:number,b:number):V2=>[gx(i+a),-gz(j+b)]
      const tri=(...q:[number,number][])=>s.leaf(q.map(([a,b])=>p(a,b)),green,[],q.map(([a,b])=>uv(a,b)))
      if((i+j)%2){tri([0,1],[1,0],[0,0]);tri([0,1],[1,1],[1,0])}
      else{tri([0,1],[1,1],[0,0]);tri([1,1],[1,0],[0,0])}
    }
  }
  yield
  const geometry=s.geometry()
  geometry.boundingSphere!.radius=60
  return {geometry,corners}
}
export class Land{
  readonly geometry:BufferGeometry
  readonly field=new Float32Array(settled.length)
  private corners:number[]
  private last=NaN
  constructor(green:Stock,sheet=finish(folding(green))){
    this.geometry=sheet.geometry;this.corners=sheet.corners
  }
  // The hill arrives on its word. The swell runs outward through the sheet.
  pose(b:number){
    const at=Math.min(b,16)
    if(at===this.last)return false
    this.last=at
    const f=this.field
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const k=j*(nx+1)+i,x=gx(i),z=gz(j)
      const r=spread(x,z,0),late=r*.13
      const up=b>=16?1:snap(9.62+late,11.5+late,b,.22)
      const wave=b>=16?0:.16*Math.sin(Math.min(Math.PI*2,Math.max(0,(b-9.75-late)*3.4)))*Math.exp(-r*.13)*edge(x,z)
      f[k]=settled[k]*up+wave
    }
    const pos=this.geometry.getAttribute('position') as BufferAttribute
    const norm=this.geometry.getAttribute('normal') as BufferAttribute
    const y=pos.array as Float32Array,n=norm.array as Float32Array
    for(let v=0;v<this.corners.length;v+=3){
      const o=v*3
      for(let k=0;k<3;k++)y[o+k*3+1]=f[this.corners[v+k]]
      const ax=y[o+3]-y[o],ay=y[o+4]-y[o+1],az=y[o+5]-y[o+2]
      const bx=y[o+6]-y[o],by=y[o+7]-y[o+1],bz=y[o+8]-y[o+2]
      let p=ay*bz-az*by,q=az*bx-ax*bz,r=ax*by-ay*bx
      const l=(Math.hypot(p,q,r)||1)*(q<0?-1:1)
      p/=l;q/=l;r/=l
      for(let k=0;k<3;k++){n[o+k*3]=p;n[o+k*3+1]=q;n[o+k*3+2]=r}
    }
    pos.needsUpdate=norm.needsUpdate=true
    return true
  }
}
// Lay a strip of paper over the land as it is at the moment. Without a field
// it goes back to where it was cut, to the last digit.
export function drape(g:BufferGeometry,field?:ArrayLike<number>){
  const pos=g.getAttribute('position') as BufferAttribute,norm=g.getAttribute('normal') as BufferAttribute
  const p=pos.array as Float32Array,n=norm.array as Float32Array
  const rest:{p:Float32Array,n:Float32Array}=g.userData.rest??={p:p.slice(),n:n.slice()}
  p.set(rest.p);n.set(rest.n)
  if(field)for(let o=0;o<p.length;o+=9){
    for(let k=o;k<o+9;k+=3)p[k+1]+=ground(p[k],p[k+2],field)-ground(p[k],p[k+2])
    const ax=p[o+3]-p[o],ay=p[o+4]-p[o+1],az=p[o+5]-p[o+2],bx=p[o+6]-p[o],by=p[o+7]-p[o+1],bz=p[o+8]-p[o+2]
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=(Math.hypot(x,y,z)||1)*(y<0?-1:1)
    for(let k=o;k<o+9;k+=3){n[k]=x/l;n[k+1]=y/l;n[k+2]=z/l}
  }
  pos.needsUpdate=norm.needsUpdate=true
}

export type Path={points:V2[],s:number[],length:number,at:(s:number)=>{x:number,z:number,dx:number,dz:number}}
export function path(marks:V2[],step=.12):Path{
  const points:V2[]=[]
  for(let i=0;i<marks.length-1;i++){
    const [a,b,c,d]=[marks[Math.max(0,i-1)],marks[i],marks[i+1],marks[Math.min(marks.length-1,i+2)]]
    const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/step)
    for(let j=0;j<count;j++){
      const t=j/count,t2=t*t,t3=t2*t
      points.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t2+(3*b[k]-a[k]-3*c[k]+d[k])*t3)) as V2)
    }
  }
  points.push(marks[marks.length-1])
  const s=[0]
  for(let i=1;i<points.length;i++)s.push(s[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]))
  const length=s[s.length-1]
  const at=(v:number)=>{
    const q=Math.max(0,Math.min(length-.0001,v))
    let lo=0,hi=s.length-1
    while(hi-lo>1){const m=(lo+hi)>>1;if(s[m]<=q)lo=m;else hi=m}
    const [a,b]=[points[lo],points[hi]],k=(q-s[lo])/(s[hi]-s[lo]),l=Math.hypot(b[0]-a[0],b[1]-a[1])
    return {x:mix(a[0],b[0],k),z:mix(a[1],b[1],k),dx:(b[0]-a[0])/l,dz:(b[1]-a[1])/l}
  }
  return {points,s,length,at}
}
// A strip of paper laid over the folds.
export function ribbon(p:Path,width:number|((s:number)=>number),lift:number,s:Stock,height=(x:number,z:number)=>ground(x,z)){
  const out=new Sheets(),across=4
  const row=(i:number)=>{
    const a=p.points[Math.max(0,i-1)],b=p.points[Math.min(p.points.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    const wide=typeof width==='number'?width:width(p.s[i])
    const n=[-(b[1]-a[1])/l,(b[0]-a[0])/l]
    return Array.from({length:across+1},(_,k)=>{
      const v=(k/across-.5)*wide,x=p.points[i][0]+n[0]*v,z=p.points[i][1]+n[1]*v
      return {p:[x,height(x,z)+lift,z] as V3,uv:[p.s[i],v] as V2}
    })
  }
  let last=row(0)
  for(let i=1;i<p.points.length;i++){
    const next=row(i)
    for(let k=0;k<across;k++){
      out.leaf([last[k].p,next[k].p,next[k+1].p,last[k+1].p].reverse(),s,
        [k===across-1?-1:0,1,k===0?-1:2,3].filter(e=>e>=0),
        [last[k].uv,next[k].uv,next[k+1].uv,last[k+1].uv].reverse())
    }
    last=next
  }
  return out
}

export const door:V2=[6.35,-1.35]
export const road=path([[6.35,-1.5],[6.4,-.3],[7.7,.9],[9.6,1.1],[10.8,2.3],[9.6,3.7],[7,3.55],[4.6,2.75],[2.6,1.9],[.6,1.5],[-1,2.5],[-1.4,4.7],[-.2,6.9],[2.2,8.2],[3.7,9.9],[3.6,11.5]])
export const river=path([[3.6,-11.5],[2.2,-9.2],[1.4,-6.4],[1.9,-3.2],[1.6,-.4],[2.5,2.2],[4.7,4.9],[7.7,6.2],[11,6.35],[14,7.2],[16.3,8.7],[18,9]],.16)

// The creases left behind by the plane, still faintly in the sheet.
export function creases(){
  const out=new Sheets(),seen=new Set<string>()
  const dark=stock(0xe6d8bb,0xe6d8bb)
  for(const {uv} of parts)for(let i=0;i<uv.length;i++){
    const a=uv[i],b=uv[(i+1)%uv.length]
    if(a[0]===-300&&b[0]===-300||Math.abs(a[1])===192&&Math.abs(b[1])===192&&a[1]===b[1])continue
    const key=[a,b].map(p=>p.map(v=>Math.round(v)).join()).sort().join(' ')
    if(seen.has(key))continue
    seen.add(key)
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),count=Math.ceil(l*unit/.5)
    if(l<2)continue
    const n=[-(b[1]-a[1])/l*.018,(b[0]-a[0])/l*.018]
    for(let k=0;k<count;k++){
      const at=(q:number,side:number):V3=>{
        const x=mix(a[0],b[0],q)*unit+n[0]*side,z=mix(a[1],b[1],q)*unit+n[1]*side
        return [x,ground(x,z)+.014,z]
      }
      out.leaf([at(k/count,-1),at(k/count,1),at((k+1)/count,1),at((k+1)/count,-1)],dark)
    }
  }
  return out
}
export {ramp,rgb,Mesh}
