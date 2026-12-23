import {Group,Mesh,ShapeUtils,Vector2,type BufferAttribute,type Object3D} from 'three'
import {Sheets,stock,type Stock,type V2,type V3} from '../../opus/kit.ts'
import {type Paper} from '../../opus/paper.ts'
import {type Inks} from '../../opus/town.ts'
import {ramp,snap} from '../../opus/clock.ts'
import type {Colour} from '../known.ts'

// The film's own card, and a few sheets more of the same make.
export {red,teal,gold,plum,greens,spring} from '../../opus/town.ts'
export {stock,Sheets,type Colour,type Stock,type V2,type V3,type Inks,type Paper}
export const cream=stock(0xfff3da,0xc08a55),white=stock(0xfff6e2,0xb98a5a),dark=stock(0x33241f,0x120c0c)
export const bark=stock(0x9a6640,0x4a2817),wood=stock(0xc88548,0x5b2f16),iron=stock(0x2a3f49,0x14222b),stone=stock(0x9a9aa0,0x55545f)
export const water=stock(0x4fa9bd,0xe4fbff),foam=stock(0xd9f3f6,0x5fa9bb)
// Lit from inside, like the windows in the town.
export const pane=stock(0xffc65c,0,0,1),ember=stock(0xffb347,0,0,1)
export const warm=(s:Stock,glow=.32):Stock=>({...s,glow})
export const dim=(s:Stock,k=.84):Stock=>({...s,paper:[16,8,0].reduce((v,n)=>v|Math.round(((s.paper>>n)&255)*k)<<n,0)})

// Paper for the colours somebody can ask for, and the ink that reads on it.
// White is written on in slate, so that it keeps its shape against the snow,
// and black is charcoal card in faint chalk: any brighter and a black cat is a
// tabby from across the town.
const papers:Record<Colour,[number,number]>={
  red:[0xdc3f2b,0x74160f],orange:[0xf07f2e,0x86360c],yellow:[0xf7cf45,0x93610f],gold:[0xe0a02c,0x74430a],green:[0x4c9d57,0x164426],
  blue:[0x3b72c6,0x12285c],purple:[0x8552ab,0x33164b],pink:[0xf392b4,0x9b2c57],brown:[0x8f5c36,0x3a1e0e],black:[0x35333e,0x857f92],
  white:[0xfffcf4,0x8494ac],grey:[0xa6aab1,0x4c525c],silver:[0xcbd9e8,0x5f7690]
}
// The colour that was asked for, or the one it has anyway.
export const asked=(own:Stock,colour?:Colour):Stock=>colour?{...own,paper:papers[colour][0],ink:papers[colour][1]}:own
// The pale paper next to it, which has to be another paper.
export const beside=(own:Stock,colour?:Colour):Stock=>colour==='white'?{...own,paper:0xb4c6d6,ink:0x55657a}:own

// Between two papers, or an ink on its way to its paper.
export const blend=(a:number,b:number,k:number)=>[16,8,0].reduce((v,n)=>v|Math.round(mix((a>>n)&255,(b>>n)&255,k))<<n,0)

export type Fold=(k:number,b:number,wind:number)=>void
export type Made={parts:Object3D[],pose:Fold}
export const {sin,cos,PI,hypot,max,min,exp,abs}=Math
export const TAU=PI*2
export const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export const lerp=(a:V3,b:V3,k:number):V3=>[mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]
export {ramp}
export const range=(n:number)=>Array.from({length:n},(_,i)=>i)

// Small things are written in a smaller hand, so that a line still reads as a
// line. Snow settles on them as thinly as they need to keep their colours.
export function hand(p:Paper,small=1,snow=1){
  p.uniforms.scale={value:p.uniforms.scale.value.clone().multiplyScalar(small)}
  const fall=p.uniforms.snow
  if(snow<1)p.uniforms.snow={get value(){return fall.value*snow}}
  return p
}

// One crease of many. It passes its mark and settles, the way the houses do,
// and stands exactly on it when the whole model is up.
export function pop(a:number,b:number,k:number,give=.14){
  const v=snap(a,b,k,give)
  return v+(1-v)*ramp(.86,1,k)
}
// A slower fold that can be followed by eye. It ends with a little spring.
export function crease(a:number,b:number,k:number,give=.1){
  const t=(k-b)/(b-a)
  return ramp(a,b,k)+(t>0?give*exp(-t*4.5)*sin(t*11)*(1-ramp(.86,1,k)):0)
}

// A piece of its own, on its own hinge.
export function piece(paint:Paper,at:V3,draw:(s:Sheets)=>void,casts=true){
  const g=new Group(),s=new Sheets()
  draw(s);const m=new Mesh(s.geometry(),paint)
  if(casts)m.layers.enable(1)
  g.position.set(...at);g.add(m)
  return g
}
export const show=(o:Object3D,k:number)=>{o.visible=k>.004;return o.visible}
export function size(o:Object3D,x:number,y=x,z=x){o.scale.set(max(.004,x),max(.004,y),max(.004,z))}

// A flat sheet with any outline, counterclockwise from the front. Only the
// outline is a cut edge, and the writing runs across the whole sheet.
export function cutout(s:Sheets,outline:V2[],ink:Stock,{depth=.045,back=ink,edge=stock(0xfff4dc,0xfff4dc,ink.glow),at=(x:number,y:number,z:number):V3=>[x,y,z]}={}){
  const n=outline.length,next=(i:number,j:number)=>(i+1)%n===j
  for(let [i,j,k] of ShapeUtils.triangulateShape(outline.map(p=>new Vector2(...p)),[])){
    const [a,b,c]=[outline[i],outline[j],outline[k]]
    if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)[j,k]=[k,j]
    const t=[i,j,k],open=[0,1,2].filter(e=>!next(t[e],t[(e+1)%3])),uv=t.map(q=>outline[q])
    s.leaf(t.map(q=>at(...outline[q],0)),ink,open,uv)
    if(depth)s.leaf([...t].reverse().map(q=>at(...outline[q],-depth)),back,open.map(e=>[1,0,2][e]),[...uv].reverse())
  }
  if(depth)for(let i=0;i<n;i++){
    const p=outline[i],q=outline[(i+1)%n]
    s.leaf([at(...p,-depth),at(...q,-depth),at(...q,0),at(...p,0)],edge,[0,1,2,3])
  }
}
// A small flat shape with a corner at each step around c.
export function disc(s:Sheets,c:V3,u:V3,v:V3,n:number,ink:Stock,turn=0){
  s.leaf(range(n).map((i):V3=>{const a=turn+i/n*TAU,p=cos(a),q=sin(a);return [c[0]+u[0]*p+v[0]*q,c[1]+u[1]*p+v[1]*q,c[2]+u[2]*p+v[2]*q]}),ink,[0,1,2,3])
}
// A strip bent along a line, with the same width everywhere or its own at each step.
export function strip(s:Sheets,line:V3[],side:V3|((i:number)=>V3),ink:Stock|((i:number)=>Stock)){
  const w=typeof side==='function'?side:()=>side;let u=0
  for(let i=0;i<line.length-1;i++){
    const [a,b,p,q]=[line[i],line[i+1],w(i),w(i+1)],l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=hypot(...p),j=hypot(...q)
    const one=(c:V3,d:V3,k:number):V3=>[c[0]+d[0]*k,c[1]+d[1]*k,c[2]+d[2]*k]
    s.leaf([one(a,p,-1),one(b,q,-1),one(b,q,1),one(a,p,1)],typeof ink==='function'?ink(i):ink,[1,3].filter(e=>e===1?i<line.length-2:i>0),[[u,-h],[u+l,-j],[u+l,j],[u,h]])
    u+=l
  }
}

// Paper wrapped over a row of ribs. Each rib has the same number of corners.
// They run from the front to the right for a tower, and from the top to the
// front for an animal that lies along x.
export type Face=[corners:number[],ink:Stock,open?:number[],uv?:V2[]]
export function skin(ribs:V3[][],ink:Stock|((row:number,side:number)=>Stock),{along=false,closed=true,ends=[false,false],folds=true}:{along?:boolean,closed?:boolean,ends?:[boolean,boolean],folds?:boolean}={}){
  const n=ribs[0].length,points=ribs.flat(),faces:Face[]=[],of=typeof ink==='function'?ink:()=>ink
  const far=(a:V3,b:V3)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  const wide=max(...ribs.map(r=>r.reduce((l,p,i)=>l+(i||closed?far(p,r[(i||n)-1]):0),0)))/n
  let v=0
  const uv=(u:number,w:number):V2=>along?[w,-u]:[u,w]
  for(let i=0;i<ribs.length-1;i++){
    const h=ribs[i].reduce((l,p,j)=>l+far(p,ribs[i+1][j]),0)/n
    for(let j=0;j<(closed?n:n-1);j++){
      const k=(j+1)%n,[a,b,c,d]=[i*n+j,i*n+k,i*n+n+k,i*n+n+j],s=of(i,j)
      const at=[uv(j*wide,v),uv(j*wide+wide,v),uv(j*wide+wide,v+h),uv(j*wide,v+h)]
      const same=(p:number,q:number)=>far(points[p],points[q])<1e-4,open=folds?[]:[0,1,2,3]
      if(same(a,b)){if(!same(c,d))faces.push([[a,c,d],s,open,[at[0],at[2],at[3]]])}
      else if(same(c,d))faces.push([[a,b,c],s,open,[at[0],at[1],at[2]]])
      else faces.push([[a,b,c,d],s,open,at])
    }
    v+=h
  }
  const row=range(n)
  if(ends[0])faces.push([[...row].reverse(),of(0,0),[0,1,2,3]])
  if(ends[1])faces.push([row.map(j=>(ribs.length-1)*n+j),of(ribs.length-2,0),[0,1,2,3]])
  return {points,faces}
}
export function lay(s:Sheets,{points,faces}:{points:V3[],faces:Face[]}){
  for(const [c,ink,open,uv] of faces)s.leaf(c.map(i=>points[i]),ink,open,uv)
}
// A sheet that bends while it is on stage. It is cut to its finished shape,
// and every pose says where its corners are.
export class Flex{
  readonly mesh:Mesh
  private order:[number,number[]][]=[]
  private place:BufferAttribute;private normal:BufferAttribute
  constructor(paint:Paper,{points,faces}:{points:V3[],faces:Face[]},casts=true){
    const s=new Sheets()
    lay(s,{points,faces})
    faces.forEach(([c],f)=>{for(let i=1;i<c.length-1;i++)this.order.push([f,[c[0],c[i],c[i+1]]])})
    const g=s.geometry();g.boundingSphere!.radius*=1.6
    this.normals=faces.map(([c])=>c)
    this.place=g.getAttribute('position') as BufferAttribute;this.normal=g.getAttribute('normal') as BufferAttribute
    this.mesh=new Mesh(g,paint);if(casts)this.mesh.layers.enable(1)
  }
  private normals:number[][]
  bend(p:V3[]){
    const xyz=this.place.array as Float32Array,n=this.normal.array as Float32Array
    const up=this.normals.map((c):V3=>{
      const [a,b,q,d]=c.length>3?[p[c[0]],p[c[2]],p[c[1]],p[c[3]]]:[p[c[0]],p[c[1]],p[c[0]],p[c[2]]]
      const [x,y,z,u,v,w]=[b[0]-a[0],b[1]-a[1],b[2]-a[2],d[0]-q[0],d[1]-q[1],d[2]-q[2]]
      const m:V3=[y*w-z*v,z*u-x*w,x*v-y*u],l=hypot(...m)
      return l>1e-9?[m[0]/l,m[1]/l,m[2]/l]:[0,1,0]
    })
    let o=0
    for(const [f,t] of this.order)for(const i of t){xyz.set(p[i],o);n.set(up[f],o);o+=3}
    this.place.needsUpdate=this.normal.needsUpdate=true
  }
}
// A row of ribs around the upright axis, or along x.
export const round=(y:number,r:number,n:number,turn=0,z=r):V3[]=>range(n).map(i=>{const a=turn+i/n*TAU;return [sin(a)*r,y,cos(a)*z]})
