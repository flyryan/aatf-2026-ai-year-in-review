// Bake poses of the September model once. The film only samples their
// camera angle, so it stays deterministic on rewind and without WebGL.
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {mix as lerp} from '../src/stage/math.ts'
export {sat,mix as lerp,smooth as blend} from '../src/stage/math.ts'

export const root=fileURLToPath(new URL('../',import.meta.url))
export const bell=(x,y)=>Math.exp(-x*x-y*y)
export const color=(a,b,f)=>[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)]

export async function texture(path,units,axis='width'){
  const {data,info}=await sharp(resolve(root,path)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const scale=info[axis]/units
  return (u,v,fallback=null)=>{
    const x=Math.floor(u*scale),y=Math.floor(v*scale)
    if(x<0||x>=info.width||y<0||y>=info.height)return fallback
    const i=(x+info.width*y)*4
    return data[i+3]>126?[data[i],data[i+1],data[i+2]]:fallback
  }
}

// A monotone cubic loft keeps the muzzle, toes and the thin ends of each
// forelock within the artist's measured cross-sections.
export function model(){
  const shapes=[]
  function loft(name,sections,around,rows,vertex){
    const points=[],tris=[]
    const n=around
    const tangent=(a,b,c)=>b.map((v,i)=>{
      if(i===0)return 1
      const l=(b[i]-a[i])/(b[0]-a[0]),r=(c[i]-b[i])/(c[0]-b[0])
      return l*r>0?2*l*r/(l+r):0
    })
    const slopes=sections.map((p,i)=>!i||i===sections.length-1?p.map(()=>0):tangent(sections[i-1],p,sections[i+1]))
    for(let i=0;i<=rows;i++){
      const d=Math.min(sections.length-1-1e-8,(sections.length-1)*i/rows)
      const j=d|0,t=d-j,b=t*(1-t),a=sections[j],c=sections[j+1],delta=c[0]-a[0]
      const ring=a.map((v,k)=>!k?lerp(v,c[k],t):lerp(v,c[k],t*t*(3-2*t))+
        delta*b*((1-t)*slopes[j][k]-t*slopes[j+1][k]))
      for(let m=0;m<n;m++){
        const q=Math.PI*2*m/n
        const [x,y,z]=vertex(ring,Math.sin(q),Math.cos(q))
        points.push([x,y,z,Math.sin(q),Math.cos(q)])
        if(!i)continue
        const a=(i-1)*n+m,b=(i-1)*n+(m+1)%n
        tris.push([a,b,a+n],[b,b+n,a+n])
      }
    }
    const lo=rows*n
    for(let j=1;j<n-1;j++)tris.push([0,j+1,j],[lo,lo+j,lo+j+1])
    shapes.push({name,points,tris})
  }
  return {loft,shapes}
}

// Rasterize the nearest surface. Pass its local point and angular UV to the
// material so seams, markings and highlights turn with the solid mesh.
function render(shapes,span,angle,size,project,paint,outline){
  const S=size/span
  const buffer=Buffer.alloc(size*size*4)
  const depth=new Float32Array(size*size);depth.fill(-1e3)
  const group=new Uint8Array(size*size)
  for(let idx=0;idx<shapes.length;idx++){
    const {points,tris,name}=shapes[idx]
    const projected=points.map(point=>{
      const [x,y,z]=project(point)
      return [size/2+x*S,size/2+y*S,z]
    })
    for(const [i0,i1,i2] of tris){
      const P=projected[i0],Q=projected[i1],R=projected[i2],B=points[i0],C=points[i1],D=points[i2]
      const ax=Q[0]-P[0],ay=Q[1]-P[1],bx=R[0]-P[0],by=R[1]-P[1]
      const det=ax*by-ay*bx
      if(Math.abs(det)<1e-9)continue
      const l=Math.max(0,Math.ceil(Math.min(P[0],Q[0],R[0]))),r=Math.min(size-1,Math.max(P[0],Q[0],R[0]))
      const low=Math.max(0,Math.ceil(Math.min(P[1],Q[1],R[1]))),high=Math.min(size-1,Math.max(P[1],Q[1],R[1]))
      for(let y=low;y<=high;y++)for(let x=l;x<=r;x++){
        const m=x-P[0],n=y-P[1],j=(m*by-n*bx)/det,k=(n*ax-m*ay)/det,i=1-j-k
        if(i< -1e-7||j< -1e-7||k< -1e-7)continue
        const z=i*P[2]+j*Q[2]+k*R[2],pos=x+y*size
        if(z<depth[pos])continue
        const rgb=paint(name,i*B[0]+j*C[0]+k*D[0],i*B[1]+j*C[1]+k*D[1],i*B[2]+j*C[2]+k*D[2],angle,
          i*B[3]+j*C[3]+k*D[3],i*B[4]+j*C[4]+k*D[4])
        if(!rgb)continue
        depth[pos]=z
        group[pos]=idx+1
        for(let part=0;part<3;part++)buffer[pos*4+part]=rgb[part]
        buffer[pos*4+3]=rgb[3]??255
      }
    }
  }
  // Ink the silhouette, plus selected junctions between pieces.
  const pen=Math.max(1,Math.round(2.85*S))
  const offsets=[pen,-pen,size*pen,-size*pen]
  for(let i=size*pen;i<size*(size-pen);i++){
    const z=depth[i]
    if(z< -600)continue
    const name=shapes[group[i]-1].name
    const below=shapes[group[i+size*pen]-1]?.name
    let drop=0,edge=false
    for(const shift of offsets){
      const k=i+shift
      drop=Math.max(drop,z-depth[k])
      if(group[i]!==group[k]&&z>=depth[k]&&shapes[group[k]-1]?.name!==name)edge=true
    }
    const rgb=outline(name,drop,edge,below,angle)
    if(rgb)for(let k=0;k<3;k++)buffer[4*i+k]=rgb[k]
  }
  return sharp(buffer,{raw:{width:size,height:size,channels:4}})
}

export async function bake({name,sheet,shapes,project,paint,outline,maximum=1,quality}){
  const {cols,rows,tile,span}=sheet
  const proof=process.argv[2]!=='--bake'
  const count=proof?10:cols*rows,side=proof?236:tile,columns=proof?5:cols
  const views=[]
  for(let i=0;i<count;i++){
    const angle=maximum*i/(count-1)
    const layer=render(shapes,span,angle,side*2,project(angle),paint,outline)
    const input=await layer.resize(side).png().toBuffer()
    views.push({input,left:i%columns*side,top:Math.floor(i/columns)*side})
  }
  const page=sharp({create:{width:columns*side,height:count/columns*side,channels:4,background:proof?'#2b4c56':'#00000000'}}).composite(views)
  if(proof){
    const out=resolve(root,'working/qa/september/sculpt')
    await mkdir(out,{recursive:true})
    await page.png().toFile(resolve(out,name+'-proof.png'))
    return
  }
  const path=resolve(root,'public/september',name+'.webp')
  const {size}=await page.webp({quality,alphaQuality:100,effort:5,smartSubsample:true}).toFile(path)
  console.log(name,count,'views,',size,'bytes')
}
