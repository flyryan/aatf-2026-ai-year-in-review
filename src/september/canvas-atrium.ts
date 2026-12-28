import {sheet,type C} from '../overture/paint.ts'
import {apex,slope,wall} from './observatory.ts'
import {horizon,level,lens,reach,surfaceTime,homing,type Ascent} from './ascent.ts'
import {mix,smooth,TAU} from '../stage/math.ts'

// Same ray intersections and camera as the WebGL room. The software
// path samples the painted glass and the spinning water at reduced
// resolution, then the figure and railing go on at full resolution.
export class CanvasAtrium {
  private image=sheet(1,1)
  private pixels=this.image.createImageData(1,1)
  private glass:Uint8ClampedArray
  constructor(art:HTMLImageElement){
    const c=sheet(1000,563)
    c.drawImage(art,0,0,1000,563)
    this.glass=c.getImageData(0,0,1000,563).data
  }
  draw(c:C,t:number,p:Ascent,water:HTMLCanvasElement){
    const {w,h,x,y,z,cp,sp,cy,sy,u,v,f}=p
    const s=Math.min(1,Math.sqrt(258000/(w*h)))
    const W=Math.ceil(w*s),H=Math.ceil(h*s)
    if(W!==this.image.canvas.width||H!==this.image.canvas.height){
      this.image.canvas.width=W;this.image.canvas.height=H
      this.pixels=this.image.createImageData(W,H)
    }
    const dst=this.pixels.data,glass=this.glass
    const n=water.width,pool=y>0?water.getContext('2d')!.getImageData(0,0,n,n).data:null
    const wet=1-smooth(surfaceTime-.26,surfaceTime+.125,t)
    const transmission=1-smooth(29.78,30.47,t)
    const radius=x*x+z*z
    const roof=apex-y,s2=slope*slope,cone=roof*roof-s2*radius
    const slide=smooth(31.95,33.26,t),home=smooth(...homing,t)
    const turn=p.q.turn+.085*(33.31-t)
    const co=Math.cos(turn),si=Math.sin(turn)
    const step=w/(W*f),dx=step*cy,dz=step*sy
    for(let row=0,k=0;row<H;row++){
      const up=(v-(row+.5)*h/H)/f
      const forward=cp-up*sp,DY=sp+up*cp
      let X=(.5*step-u/f)*cy+forward*sy,Z=(.5*step-u/f)*sy-forward*cy
      for(let i=0;i<W;i++,X+=dx,Z+=dz,k+=4){
        const a=X*X+Z*Z,b=x*X+z*Z
        const d=(-b+Math.sqrt(b*b+a*(wall*wall-radius)))/Math.max(.0000001,a)
        const Y=y+DY*d
        let red=0,green=0,blue=0
        if(Y<0&&pool){
          const gx=x-X*y/DY,gz=z-Z*y/DY
          const denom=lens/Math.max(.001,reach-gz)
          const U=gx*denom,V=horizon+level*denom-468
          const r=U*U/(278*278)+V*V/(36*36)
          if(r<1){
            const J=(n*.5*(1+U*co/278+V*si/36))|0
            const K=(n*.5*(1+V*co/36-U*si/278))|0
            const j=4*(K*n+J)
            const dt=t-surfaceTime
            const wave=138*Math.exp(-13*Math.abs(Math.sqrt(gx*gx+gz*gz)-.67*dt))*(1-smooth(.76,1.56,dt))
            red=pool[j]+wave;green=pool[j+1]+wave;blue=pool[j+2]+wave
          }else{
            const j=offset(500+U,468+V)
            const band=gx*gx+gz*gz<1.13
            red=mix(band?108:37,glass[j]*.78,slide)
            green=mix(band?73:40,glass[j+1]*.78,slide)
            blue=mix(band?39:45,glass[j+2]*.78,slide)
          }
        }else{
          let l=d
          if(Y>apex-slope*wall){
            const e=DY*roof+s2*b
            l=cone/(e+Math.sqrt(Math.max(0,e*e-(DY*DY-a*s2)*cone)))
          }
          const px=x+l*X,pz=z+l*Z,py=y+l*DY
          const r=Math.sqrt(px*px+pz*pz)
          const angle=Math.atan2(px,-pz)
          let j
          if(Math.abs(angle)<.71){
            j=offset(500+lens*px/(reach-pz),horizon+lens*(level-py)/(reach-pz))
          }else if(r<1.2){
            j=offset(500+px*132,60+Math.abs(pz)*103)
          }else{
            const arc=angle*18/TAU
            const tile=2*(arc-Math.floor(arc+.5))
            const height=.65*Math.min(1,py/(apex-wall*slope))+.35*Math.min(1,(wall-r)/(wall-1.34))
            j=offset(500+tile*(72-16*height),409-185*height)
          }
          const sun=Math.max(0,DY)/Math.sqrt(a+DY*DY)
          const glow=(.42*wet+transmission*(1+1.1*sun**60))*sun**12
          const near=Math.max(.02,reach-pz),q=home?offset(500+lens*px/near,horizon+lens*(level-py)/near):j
          red=mix(glass[j],glass[q],home)*.78+glow*255
          green=mix(glass[j+1],glass[q+1],home)*.78+glow*173+wet*32
          blue=mix(glass[j+2],glass[q+2],home)*.78+glow*81+wet*38
        }
        dst[k]=red;dst[k+1]=green+2;dst[k+2]=blue+4;dst[k+3]=255
      }
    }
    this.image.putImageData(this.pixels,0,0)
    c.drawImage(this.image.canvas,0,0,w,h)
    return c.canvas
  }
}

function offset(x:number,y:number){
  return 4*(Math.max(0,Math.min(999,x|0))+1000*Math.max(0,Math.min(562,y|0)))
}
