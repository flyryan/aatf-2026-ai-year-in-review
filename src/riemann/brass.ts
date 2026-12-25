import {type C,type Point,TAU,tint,oval} from '../overture/paint.ts'
import {line,pen,dissolve,halo,sparkle} from './light.ts'
import {whole} from '../stage/whole.ts'
import type {Art} from './art.ts'

export const metal=['#32191b','#845025','#ffc261','#ffefb2','#c68237','#52301d','#241619']
export function ring(c:C,art:Art,style:0|1|2,r:number,a:number,ratio=1){
  c.save()
  c.scale(1,ratio)
  c.rotate(a)
  const x=[410.5,1204.5,1999.5][style],k=style===1?378:377
  c.drawImage(art.orbits,x-k,517.5-k,2*k,2*k,-r,-r,2*r,2*r)
  c.restore()
}

// Each meridian is a solid band. Sweep a cross-section around a tilted
// circle in 3D and light its faces in camera space. Split at the equator
// to let the same band pass behind a plate and return across the front.
type Pair=[number,number,number]
export function armillary(c:C,r:number,incline:number,azimuth:number,front:boolean,thickness:number,phase:number,flame=0){
  const ci=Math.cos(incline),si=Math.sin(incline),u=Math.cos(azimuth),v=Math.sin(azimuth)
  const f=r*5.65
  const proj=(a:number,rho:number,z:number):Pair=>{
    const x=rho*Math.cos(a),w=rho*Math.sin(a),y=w*ci-z*si,d=f+w*si+z*ci,k=f/d
    return [(x*u-y*v)*k,(y*u+x*v)*k,k]
  }
  const n=88
  const golds=['#64361d','#824523','#ac6128','#bd7836','#dd9849','#f0ad56','#fbcb75','#ffe48f','#fff1b7']
  const from=front?Math.PI:0
  const vertex=(a:number)=>{
    const A=proj(a,r+thickness,0),B=proj(a,r-thickness,0),D=proj(a,r+thickness,2.16*thickness)
    return [A,B,D].map(([x,y])=>[x,y] as Point)
  }
  let last=vertex(from)
  c.save();c.lineCap='round';c.lineJoin='round'
  const start=front?Math.PI*1.5:Math.PI*.5
  for(let i=1;i<=n;i++){
    const a=from+i*Math.PI/n
    const [p,q,b]=vertex(a)
    const face=Math.sin(1.3*azimuth+a-.67)*.5+.5
    const j=Math.round(6*face+2*Math.abs(Math.sin(a-start)))
    const il=golds[j]
    pen(c,[last[0],p,b,last[2]],golds[Math.floor(.5*j)],.74,golds[Math.floor(.5*j)])
    pen(c,[last[0],p,q,last[1]],il,.63,il)
    line(c,last[2],b,1.12,'#20151c')
    line(c,last[1],q,1.38,'#5e3220')
    line(c,last[0],p,1.24,'#ffe999')
    if(i%3===0){
      const [x,y]=proj(a,r-.45*thickness,0)
      line(c,[x,y],p,1.35,'#814d2bca')
    }
    last=[p,q,b]
  }
  let lit=false
  for(let i=0;i<12;i++){
    const a=(phase+i*TAU/12+100*TAU)%TAU
    if(front!==(Math.sin(a)<0))continue
    const [x,y,k]=proj(a,r,0),s=thickness*k*.86
    oval(c,x,y,s,s,tint(c,x-s,y-s,x+s,y+s,...metal),0,.85,'#3e2121')
    oval(c,x,y,.5*s,.5*s,'#273446')
    if(flame>0)dissolve(c,flame,()=>{
      halo(c,x,y,s*5,s*5)
      // This pass began before the first lamp and is as tall as the ring. The star ends it.
      if(!lit)whole(c)
      lit=true
      sparkle(c,x,y,s*1.8)
    })
  }
  c.restore()
}
