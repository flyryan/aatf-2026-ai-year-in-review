import {type C,sheet} from '../overture/paint.ts'
import type {Vec,Hand} from './gesture.ts'

// A small depth buffer shared by both hands. Drawing the fingers as
// ordered sprites would swap the front and back on the turn towards YOU.
// All dimensions in this file are relative to the 384-unit portrait.
const x0=25,y0=203,span=334,height=266
function renderer(scale:number){
  const w=span*scale,h=height*scale
  const c=sheet(w,h),pixels=c.createImageData(w,h),rgba=pixels.data
  const depth=new Float32Array(w*h),parts=new Uint8Array(w*h)
  const rows=new Int32Array(2*h)
  const empty=-1000
  // Front intersection with a tapered capsule. The projected tip becomes
  // round when the index points towards the camera, even exactly end-on.
  function stroke(a:Vec,b:Vec,r:number,s:number,part:number){
    const ax=(a[0]-x0)*scale,ay=(a[1]-y0)*scale,az=a[2]*scale
    const dx=(b[0]-a[0])*scale,dy=(b[1]-a[1])*scale,dz=(b[2]-a[2])*scale
    r*=scale;s*=scale
    const dr=s-r,A=dx*dx+dy*dy-dr*dr
    const zSlope=A>0?dz/Math.sqrt(A*(A+dz*dz)):0
    const xmin=Math.max(2*scale,Math.floor(ax+Math.min(-r,dx-s)))
    const xmax=Math.min(w-2*scale,Math.ceil(ax+Math.max(r,dx+s)))
    const ymin=Math.max(2*scale,Math.floor(ay+Math.min(-r,dy-s)))
    const ymax=Math.min(h-2*scale,Math.ceil(ay+Math.max(r,dy+s)))
    for(let j=ymin;j<ymax;j++){
      const y=j-ay,k=j*w
      rows[2*j]=Math.min(rows[2*j],xmin)
      rows[2*j+1]=Math.max(rows[2*j+1],xmax)
      for(let i=xmin;i<=xmax;i++){
        const x=i-ax,m=r*dr+x*dx+y*dy,q=r*r-x*x-y*y
        let z
        if(A>.00001){
          const u=m/A,f=q+u*m
          if(f<0)continue
          const t=Math.max(0,Math.min(1,u+zSlope*Math.sqrt(f)))
          const ray=q+t*(2*m-t*A)
          if(ray<0)continue
          z=az+dz*t+Math.sqrt(ray)
        }else{
          const end=q+2*m-A
          if(q<0&&end<0)continue
          z=az+Math.max(q<0?empty:Math.sqrt(q),end<0?empty:dz+Math.sqrt(end))
        }
        if(z>depth[k+i]){
          depth[k+i]=z
          parts[k+i]=part
        }
      }
    }
  }
  function skin({side,cuff,local,fingers,thumbJoints}:Hand){
    const first=side===1?1:8
    for(let j=-2;j<=2;j++){
      const wrist=local(1,j*2.7,0),heel=local(15,j*4.72,0),back=local(39-Math.abs(j),j*7,.26*j*j)
      stroke(cuff,wrist,13.8,10.1,first)
      stroke(wrist,heel,10.1,10.7,first)
      stroke(heel,back,10.7,8.58,first)
    }
    for(const [i,finger] of fingers.entries()){
      const radius=[6.34,6.4,6.12,5.44][i]
      const reach=Math.max(0,(finger[3][2]-97)/93)
      stroke(local(30,11.7-i*7.8,0),finger[0],8,radius,first)
      stroke(finger[0],finger[1],radius,.925*radius,first+i+1)
      stroke(finger[1],finger[2],.925*radius,.817*radius,first+i+1)
      stroke(finger[2],finger[3],.817*radius,(.743+.31*reach)*radius,first+i+1)
    }
    stroke(thumbJoints[0],thumbJoints[1],10.4,9.04,first)
    stroke(thumbJoints[1],thumbJoints[2],9.04,7.1,first+5)
    stroke(thumbJoints[2],thumbJoints[3],7.1,5.91,first+5)
  }
  function draw(dest:C,a:Hand,b:Hand){
    depth.fill(empty);rgba.fill(0)
    rows.fill(0)
    for(let i=0;i<rows.length;i+=2)rows[i]=w
    skin(a);skin(b)
    // Warm key light from above, a darker cut line only where a surface
    // occludes another, and a single outer contour at the silhouette.
    for(let y=scale;y<h-scale;y++)for(let x=rows[2*y];x<=rows[2*y+1];x++){
      const i=y*w+x,z=depth[i]
      if(z===empty)continue
      const l=depth[i-scale],r=depth[i+scale],u=depth[i-scale*w],d=depth[i+scale*w]
      const lo=Math.min(l,r,u,d),hi=Math.max(l,r,u,d)
      const outline=lo===empty
      const dx=(r-l)*.5/scale,dy=(d-u)*.5/scale
      const dot=(.32*dx+.77*dy+.57)/Math.sqrt(1+dx*dx+dy*dy)
      const v=Math.max(0,Math.min(1,.51+.44*dot))
      const part=parts[i]
      const seam=part!==parts[i-scale]||part!==parts[i+scale]||part!==parts[i-w*scale]||part!==parts[i+w*scale]
      const edge=Math.max(0,(hi-z)/scale-2.04)
      const alpha=outline?1:Math.min(.96,edge*.26+(seam?.16:0))
      const j=i*4
      rgba[j]=56+(132+71*v)*(1-alpha)
      rgba[j+1]=25+(58+98*v)*(1-alpha)
      rgba[j+2]=15+(35+72*v)*(1-alpha)
      rgba[j+3]=255
    }
    c.putImageData(pixels,0,0)
    dest.drawImage(c.canvas,x0,y0,span,height)
  }
  return {scale,draw}
}
let cache:ReturnType<typeof renderer>|undefined
export function inkHands(c:C,right:Hand,left:Hand){
  const scale=Math.min(3,Math.max(2,Math.ceil(c.getTransform().a)))
  if(!cache||cache.scale!==scale)cache=renderer(scale)
  cache.draw(c,right,left)
}
