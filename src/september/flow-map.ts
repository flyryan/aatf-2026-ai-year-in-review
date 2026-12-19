import {core,elevation,streamlines} from './streamlines.ts'
import {sat,mix,smooth} from '../stage/math.ts'

// Same compact table for WebGL, software rendering, and attached point lights.
// Radius, azimuth since entry, height, entry angle. Interpolate in cylindrical
// space so small turns at the axis stay round at every output size.
export const segments=192
export const diameter=10.56
export function makeFlow(){
  const rows=streamlines()
  const data=new Float32Array(rows.length*(segments+1)*4)
  const clocks=new Float32Array(rows.length*(segments+1))
  const pen=new Float32Array(clocks.length)
  rows.forEach(({theta,points,time},row)=>{
    const end=points.length-1
    for(let j=0;j<=segments;j++){
      const p=j/segments*end,k=Math.min(end-1,Math.floor(p)),f=p-k
      const a=points[k],b=points[k+1]
      const i=(row*(segments+1)+j)
      data[4*i]=mix(Math.hypot(a[0],a[1]),Math.hypot(b[0],b[1]),f)
      data[4*i+1]=mix(theta[k],theta[k+1],f)-theta[0]
      data[4*i+2]=mix(a[2],b[2],f)
      data[4*i+3]=theta[0]
      pen[i]=mix(a[3],b[3],f)
      clocks[i]=mix(time[k],time[k+1],f)
    }
  })
  const labels=rows.map(({family,hue,speed})=>({family,hue,speed}))
  return {data,pen,clocks,labels,count:rows.length}
}
export type FlowMap=ReturnType<typeof makeFlow>
export function openingPose(t:number){
  const up=smooth(26.1,31,t)
  const reach=smooth(29,34.6,t)
  return {
    azimuth:.155*(t-34.1)-.82*(1-up),
    tilt:elevation+.54*(1-up)-.035*Math.sin((t-32)*.87)*up,
    tau:1.07-.07*reach,
    perspective:.14,
    clock:(t-26)*.34,
    reveal:(t-26.94)/2.65,
    power:.655
  }
}
export type FlowPose=ReturnType<typeof openingPose>
export function projector(map:FlowMap,pose:FlowPose){
  const ct=Math.cos(pose.tilt),st=Math.sin(pose.tilt),size=core(pose.tau)
  const data=map.data
  const point={x:0,y:0,z:0,r:0,depth:0}
  return (row:number,u:number,offset=0)=>{
    const s=sat(u)*segments,j=Math.min(segments-1,Math.floor(s)),f=s-j
    const k=(row*(segments+1)+j)*4
    const r=mix(data[k],data[k+4],f)*size.width/diameter
    const z=mix(data[k+2],data[k+6],f)*size.height/diameter
    const phi=mix(data[k+1],data[k+5],f)*size.angle+data[k+3]+pose.azimuth+offset
    const x=r*Math.cos(phi),y=r*Math.sin(phi)
    const d=y*ct-z*st,p=1/(1+pose.perspective*d)
    point.x=x*p;point.y=(z*ct+y*st)*p;point.z=d;point.r=r
    point.depth=sat(.5-d*1.22)
    return point
  }
}
