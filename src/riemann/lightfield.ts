import {type C,type Point,sheet,mix,ease,windowed,pulse} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {type View,halo,sparkle,track,dissolve} from './light.ts'
import {impression,lockup,type Impression} from './verdict.ts'
import {type Stars,lattice,fileCount,windowRadius} from './tracery.ts'

export function aisle(v:View,t:number){
  const {w,h,portrait:p}=v
  const center=ease(96.44,98.41,t)
  const x=w*(.5+(p?0:.179+.014*ease(89,95,t))*(1-center))
  const y=h*(.5+(p?.123:.015)*(1-center))+
    track(t,[[73,0],[78,-29],[81,12,16],[86,111],[88.43,77,-43],[91,0]])*Math.min(w,h)/900
  // We start high and slightly outside. By the time we are between
  // the piers there's already a clear line of sight along the nave.
  const distance=track(t,[[72,1600,-180],[75,961,-174],[78,581,-81],
    [80.7,437,-46],[84.2,303,-36],[87.6,194,-23],[90.65,151,-9],
    [94.5,126,-5],[97.24,108,-14],[98.62,77,-12],[102.38,64,-3.7],[105.6,16,-31]])
  const focal=Math.min(p?w*1.14:h*.99,p?h*.94:w*.691)*(p?1-.126*ease(89,96,t)*(1-center):1)
  const yaw=track(t,[[72,-.587,.01],[76,-.427,.074],[80,-.124,.072],[84,.017],[89,0]])
  const pitch=track(t,[[72,.217],[77,.114,-.057],[80,-.029,-.051],[84,-.078,.012],[88,0]])
  const bank=track(t,[[72,.139],[76,.074,-.046],[80,-.067],[86,.034],[89.44,0]])
  const cb=Math.cos(bank),sb=Math.sin(bank),cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  // Yaw, pitch, roll. One perspective divide after all three rotations.
  const a=cy*cb+sy*sp*sb,b=cp*sb,d=sy*cb-cy*sp*sb
  const e=cy*sb-sy*sp*cb,f=-cp*cb,g=sy*sb+cy*sp*cb
  const j=-sy*cp,k=sp,l=cy*cp
  const image=(X:number,Y:number,Z=0):Point=>{
    const gain=focal/(distance+j*X+k*Y+l*Z)
    return [x+gain*(a*X+b*Y+d*Z),y+gain*(e*X+f*Y+g*Z)]
  }
  return {x,y,focal,distance,yaw,pitch,bank,image,r:windowRadius*focal/distance,a,b,d,e,f,g,j,k,l}
}
export type Aisle=ReturnType<typeof aisle>

// Fronts of light, in world units from the central window. Each wave
// traverses the entire structure before the joint letter appears.
export function waves(t:number){
  const reveal=track(t,[[72.16,0,20],[74.8,99,47],[78.4,282,56],[80.83,435,45]])
  const outbound=(t-83.93)*166
  const inbound=(89.51-t)*145
  return {reveal,outbound,inbound}
}
type Dots={w:number,h:number,samples:Uint32Array,image:ImageData,pixels:Uint32Array,full:C,half:C,small:C,mist:C}
function surface(w:number,h:number):Dots{
  const full=sheet(w,h),half=sheet(w>>1,h>>1),small=sheet(w>>2,h>>2),mist=sheet(w>>4,h>>4)
  const samples=new Uint32Array(w*h),image=full.createImageData(w,h)
  const pixels=new Uint32Array(image.data.buffer)
  return {w,h,samples,image,pixels,full,half,small,mist}
}
function emit(dest:Uint32Array,index:number,amount:number,warm:number){
  const yellow=amount*warm|0
  dest[index]+=((yellow<<16)+((amount|0)-yellow))
}
export class Lights{
  private stars?:Stars
  private dots?:Dots
  private imprint?:Impression
  lettering(){return this.imprint??=impression()}
  prepare(){this.stars??=lattice();this.lettering()}
  dispose(){this.dots=undefined;this.stars=undefined;this.imprint=undefined}
  draw(c:C,v:View,t:number,cam:Aisle){
    if(t<=72.22||t>100.42)return
    this.prepare()
    const {xyz,seed,heat,order}=this.stars!
    const stamp=this.lettering()
    const target=lockup(v,t,stamp)
    const settling=t>=97.31
    const {x,y,distance,focal,a,b,d,e,f,g,j,k,l}=cam
    const {reveal,outbound,inbound}=waves(t)
    const q=Math.min(Math.max(.82,v.q),1600/Math.max(v.w,v.h),960/Math.min(v.w,v.h))
    const w=Math.round(v.w*q),h=Math.round(v.h*q)
    const layer=this.dots?.w===w&&this.dots?.h===h?this.dots:this.dots=surface(w,h)
    const {samples,pixels,image,full,half,small,mist}=layer
    const sparkleAge=t*4.32
    const exposure=.87+.24*ease(77,81,t)
    const arrival=windowed(t,72.22,73.1,99.44,100.39)
    if(arrival===0)return
    c.save()
    c.globalCompositeOperation='screen'
    samples.fill(0)
    const centerX=q*x,centerY=q*y
    const marked=pulse(t,89.54,.49)
    const amp=sat((t-72.16)*.51)
    for(let i=0;i<fileCount;i++){
      const o=order[i],s=seed[i]
      const u=reveal-o-s*17
      if(u<=0)continue
      const X=xyz[3*i],Y=xyz[3*i+1],Z=xyz[3*i+2]
      const depth=distance+j*X+k*Y+l*Z
      if(depth<19&&!settling)continue
      const scale=focal/Math.max(depth,19)
      const lag=sat(1-u/45)
      const unstable=1+lag*lag*.153
      let x0=centerX+(a*X+b*Y+d*Z)*scale*q*unstable
      let y0=centerY+(e*X+f*Y+g*Z)*scale*q*unstable
      let resolve=0
      if(settling){
        const px=stamp.px[i],py=stamp.py[i]
        const start=97.31+s*.5
        const end=99.22+.56*(px/stamp.emWidth)+.18*heat[i]
        const u=ease(start,end,t)
        const drift=u*(1-u)
        resolve=u
        // Float the same point off its vault into a slowly turning
        // stream. As it settles the last arc is tangent to its letter.
        const ax=q*(target.x+target.s*px),ay=q*(target.y+target.s*py)
        const len=Math.max(.001,Math.sqrt(X*X+Y*Y))
        const whirl=Math.min(w,h)*drift*(.54+.94*s)
        x0=mix(x0,ax,u)-whirl*Y/len
        y0=mix(y0,ay,u)+whirl*X/len
      }
      if(x0<0||x0>=w-1||y0<0||y0>=h-1)continue
      const relight=outbound-o,replay=o-inbound
      const wave=Math.max(0,1-Math.min(Math.abs(relight),Math.abs(replay))/32)
      const passed=sat((relight+7)/19),retreat=sat((replay+7)/19)
      const warmth=mix(heat[i]*.56,.89,passed*.63+retreat*.37)
      const warm=mix(mix(warmth,.65,lag),1,resolve)
      const flicker=Math.cos(s*1382+sparkleAge+o*.14)
      const energy=(.37+s*s*1.22)*(.91+.43*flicker)
      const power=energy*mix((.63+wave*wave*3.91+1.35*lag+marked*.96)*sat(u*.33)*sat((depth-19)/58),.31,resolve)
      const amount=Math.min(1103,69*power*Math.min(5.44,scale*q)*exposure)*(1-.93*resolve*(1-resolve))
      const ix=x0|0,iy=y0|0
      const idx=iy*w+ix
      const dx=x0-ix,dy=y0-iy
      emit(samples,idx,amount*(1-dx)*(1-dy),warm)
      emit(samples,idx+1,amount*dx*(1-dy),warm)
      emit(samples,idx+w,amount*(1-dx)*dy,warm)
      emit(samples,idx+w+1,amount*dx*dy,warm)
      if(s>.9948&&power>.19){
        const r=Math.min(20,scale**.52*(1.21+power*2))
        c.globalAlpha=arrival*amp*Math.min(1,.17+.35*power)
        const i=x0/q,o=y0/q
        halo(c,i,o,r*3.54,r*3.54,warm>.5?'gold':'cyan')
        if(flicker>.42)sparkle(c,i,o,1.57*r,cam.bank)
      }
    }
    c.restore()
    for(let i=0;i<pixels.length;i++){
      const pair=samples[i]
      if(!pair){pixels[i]=0xff000000;continue}
      const cool=pair&65535,warm=pair>>>16
      const r=Math.min(255,warm*1.37+cool*.32)
      const g=Math.min(255,warm*.92+cool*.91)
      const b=Math.min(255,warm*.31+cool*1.47)
      pixels[i]=0xff000000|r|(g<<8)|(b<<16)
    }
    full.putImageData(image,0,0)
    half.drawImage(full.canvas,0,0,w>>1,h>>1)
    small.drawImage(half.canvas,0,0,w>>2,h>>2)
    mist.drawImage(small.canvas,0,0,w>>4,h>>4)
    c.save()
    c.globalCompositeOperation='screen'
    dissolve(c,arrival,()=>{
      c.drawImage(mist.canvas,0,0,v.w,v.h)
      c.drawImage(small.canvas,0,0,v.w,v.h)
      c.drawImage(half.canvas,0,0,v.w,v.h)
      c.drawImage(full.canvas,0,0,v.w,v.h)
    })
    c.restore()
  }
}
