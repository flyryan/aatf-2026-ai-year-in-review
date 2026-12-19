import {mix,smooth} from '../stage/math.ts'
import {flume,depth,open,through} from './passage.ts'

// In software, trace each ray through horizontal slices of the funnel.
// The first crossing is the visible one, even with the lens below the lip.
const steps=256,limit=1.34
const profile=Array.from({length:steps+1},(_,i)=>flume(limit*i/steps))
export function waterWall(t:number,eyeY:number,water:Uint8ClampedArray,n:number,pixels:Uint8ClampedArray){
  const dip=depth(t),quiet=smooth(29.2,33.1,t)
  const rings=profile.map(({r,y},i)=>{
    const s=i*limit/steps
    const bend=dip*smooth(.24,.89,s)*(.023+.014*s)
    const a=3.7*s+t*.81
    const weight=dip*smooth(.08,.5,s)
    const turn=-(s*(5.6+1.1*s)-1.112*y+.217*Math.sin(-7.15*y+6.6*s-t*.79))*weight
    const shear=2*turn+7.113*y-2.6*t+.71*Math.sin(-9.8*y+t)
    const scale=mix(r,.74-.311*s,weight)/Math.max(.001,r)
    const gold=smooth(.5,1.18,s),fire=smooth(.78,1.15,s)
    return {r2:r*r,h:-y*dip,x:bend*Math.cos(a),z:bend*Math.sin(a),
      u:scale*Math.cos(turn),v:scale*Math.sin(turn),weight,
      c:Math.cos(shear),s:Math.sin(shear),gold,fire}
  })
  const start=eyeY>=0?0:Math.floor(steps*(-eyeY/(dip*1.83))**(1/3.39)/limit)
  const overhead=t<30.28,enter=smooth(open,through,t)
  const exposure=1-.81*quiet
  const half=n*.5
  const point=()=>({s:0,x:0,y:0,gate:0,gold:0,fire:0,crest:0})
  type Hit=ReturnType<typeof point>
  function hit(out:Hit,x:number,z:number,dx:number,dz:number){
    let lo=start,hi=overhead?steps:lo,inside=0,outside=0
    // Down the axis the ray crosses the wall once, so bisect directly.
    // As the camera tilts, first bracket the *nearest* crossing.
    while(hi<steps){
      hi=Math.min(steps,hi+12)
      const ring=rings[hi],X=x+dx*ring.h-ring.x,Z=z+dz*ring.h-ring.z
      outside=X*X+Z*Z-ring.r2
      if(outside>=0)break
      inside=-outside
      lo=hi
    }
    while(hi-lo>1){
      const i=(hi+lo)>>1,ring=rings[i],X=x+dx*ring.h-ring.x,Z=z+dz*ring.h-ring.z
      const f=X*X+Z*Z-ring.r2
      if(f>0){outside=f;hi=i}
      else{inside=-f;lo=i}
    }
    if(lo===start){
      const ring=rings[lo],X=x+dx*ring.h-ring.x,Z=z+dz*ring.h-ring.z
      inside=Math.max(0,ring.r2-X*X-Z*Z)
    }
    if(hi===steps){
      const ring=rings[hi],X=x+dx*ring.h-ring.x,Z=z+dz*ring.h-ring.z
      outside=X*X+Z*Z
    }
    const f=inside/Math.max(.00000001,inside+outside),a=rings[lo],b=rings[hi]
    const h=mix(a.h,b.h,f)
    const X=x+dx*h-mix(a.x,b.x,f),Z=z+dz*h-mix(a.z,b.z,f)
    const u=mix(a.u,b.u,f),v=mix(a.v,b.v,f)
    out.s=lo+f
    out.x=half+half*(u*X-v*Z)
    out.y=half+half*(v*X+u*Z)
    out.gate=mix(a.weight,b.weight,f)
    out.gold=mix(a.gold,b.gold,f)
    out.fire=mix(a.fire,b.fire,f)
    out.crest=((X*X-Z*Z)*mix(a.c,b.c,f)+2*X*Z*mix(a.s,b.s,f))/Math.max(.00001,X*X+Z*Z)
  }
  function paint(k:number,p:Hit,q:Hit,f:number){
    const tx=Math.min(n-1,Math.max(0,mix(p.x,q.x,f)|0))
    const ty=Math.min(n-1,Math.max(0,mix(p.y,q.y,f)|0))
    const j=4*(ty*n+tx)
    const gate=mix(p.gate,q.gate,f),crest=mix(p.crest,q.crest,f)
    const gold=mix(p.gold,q.gold,f),fire=mix(p.fire,q.fire,f)
    const shine=exposure*gate
    const foam=1/(1+34*(crest-.48-(water[j+1]-125)*.0045)**2)
    const energy=1+gate*(.43*crest+.41*foam-.38*gold+.0036*(water[j+1]-157))
    pixels[k]=water[j]*energy+shine*(27*foam+gold*(74+65*foam)+295*fire)
    pixels[k+1]=water[j+1]*energy+shine*(39*foam+gold*25+202*fire)
    pixels[k+2]=water[j+2]*energy+shine*(39*foam+7*gold+108*fire)
    const s=mix(p.s,q.s,f)*limit/steps
    pixels[k+3]=255*(1-enter*smooth(.988,1,s))
  }

  // Across a smooth span the texture coordinates vary very little.
  // Interpolate them, but still sample and light each pixel. Subdivide
  // where the lip hides the distant wall or the texture bends sharply.
  const left=point(),right=point(),single=point()
  return function span(k:number,x:number,z:number,dx:number,dz:number,last:number,ex:number,ez:number){
    hit(left,x,z,dx,dz)
    paint(k,left,left,0)
    if(last===0)return
    const du=ex-dx,dv=ez-dz
    hit(right,x+eyeY*du,z+eyeY*dv,ex,ez)
    const smoothRun=Math.abs(left.s-right.s)<2.8&&Math.abs(left.crest-right.crest)<.47
      &&Math.abs(left.x-right.x)+Math.abs(left.y-right.y)<38
    for(let i=1;i<last;i++){
      const u=i/last
      if(smoothRun)paint(k+4*i,left,right,u)
      else{
        hit(single,x+eyeY*du*u,z+eyeY*dv*u,dx+du*u,dz+dv*u)
        paint(k+4*i,single,single,0)
      }
    }
    paint(k+4*last,right,right,0)
  }
}
