// Software renderer for devices without WebGL2. Sample the cylindrical
// book wall, roof and pool with rays through the same lens as the 3D scene.
// The lights, messages, figures and type are drawn at display resolution.
import {PerspectiveCamera} from 'three'
import {waterWall} from './canvas-passage.ts'
import {mouth,start,matrix,passageCamera} from './passage.ts'
import {type C,TAU,sheet,spot,tint,ease,mix,pulse} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {agents,bays,ceiling,dispatch,floorHeight,radius,station} from './camera.ts'
import {align} from './library.ts'

function spiral(n:number,seed:number){
  const c=sheet(n,n)
  c.translate(n/2,n/2);c.scale(n/2,n/2)
  c.globalCompositeOperation='lighter'
  for(let i=0;i<166;i++){
    const phase=TAU*rand(i+seed)
    const r=1.1*rand(i+431+seed)
    const thick=.0018+.141*rand(i*51)**3
    const angle=2.49+1.6*rand(i*9+55)
    c.lineWidth=thick
    const grad=tint(c,-1,0,1,0,'#21728025','#72bea839','#33628315')
    c.strokeStyle=grad
    c.beginPath()
    for(let j=0;j<=82;j++){
      const u=j/82,x=r*(1-u*.868)
      const a=phase-angle*Math.log(x+.073)
      c.lineTo(x*Math.cos(a),x*Math.sin(a))
    }
    c.stroke()
  }
  return c.canvas
}
const dim=640
function texture(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=dim
  return canvas.getContext('2d',{willReadFrequently:true})!
}
export class Pool {
  private wide=spiral(dim,851)
  private fine=spiral(dim,2271)
  private texture=texture()
  paint(t:number){
    const g=this.texture
    const now=Math.min(t,29)+.079*Math.max(t-29,0)+.737*(1-Math.exp(-1.25*Math.max(0,t-29)))
    const fade=ease(29.2,33.1,t)
    const boost=ease(33.68,36.48,t)*(1-ease(41,46.2,t))
    const heat=(.09+.947*ease(22.67,28.25,t))*(1-.98*fade)+.57*boost
    g.save()
    g.translate(dim*.5,dim*.5);g.scale(dim*.5,dim*.5)
    g.fillStyle='#071b28';g.fillRect(-1,-1,2,2)
    g.save()
    g.globalAlpha=.74*(1-.91*fade)
    spot(g,0,0,1,1,'#367d82','#10646e','#04404b','#0d2433')
    g.globalCompositeOperation='screen'
    g.rotate(1.39*now)
    g.drawImage(this.wide,-1,-1,2,2)
    g.rotate(.672*now)
    g.globalAlpha*=.718
    g.drawImage(this.fine,-1,-1,2,2)
    g.restore()
    spot(g,0,0,.55,.55,'#0a2632','#0a2835bd','#04213150','#00222a00')
    g.globalAlpha=heat
    g.globalCompositeOperation='lighter'
    spot(g,0,0,.658,.658,'#ffc659','#d97b244d','#63340506','#482e1c00')
    spot(g,0,0,.132,.132,'#ffec96','#ffbd4489','#ff760000')
    g.restore()
    return g.canvas
  }
}

function glow(){
  const g=sheet(56,56)
  spot(g,28,28,28,28,'#fffdea','#ffda95c4','#ff912538','#ffab210b','#f57e0900')
  return g.canvas
}

export class CanvasHall {
  private eye=new PerspectiveCamera(61,16/9,.05,135)
  private image=sheet(1,1)
  private pixels=this.image.createImageData(1,1)
  private books:Uint8ClampedArray
  private lamps=Array.from({length:agents},(_,i)=>({...station(i),strength:.72+.39*rand(i+39)}))
  private routes=Array.from({length:994},(_,i)=>({...dispatch(i),warm:rand(i*25+99)}))
  private light=glow()

  constructor(stack:HTMLImageElement){
    const g=sheet(512,512)
    g.drawImage(stack,0,0,512,512)
    this.books=g.getImageData(0,0,512,512).data
  }
  draw(c:C,t:number,pool:Pool){
    const w=c.canvas.width,h=c.canvas.height
    const scale=Math.min(1,Math.sqrt(254000/(w*h)))
    const W=Math.ceil(w*scale),H=Math.ceil(h*scale)
    if(this.image.canvas.width!==W||this.image.canvas.height!==H){
      this.image.canvas.width=W;this.image.canvas.height=H
      this.pixels=this.image.createImageData(W,H)
    }
    const target=this.pixels.data,books=this.books
    const water=t<19.7?null:pool.paint(t).getContext('2d')!.getImageData(0,0,dim,dim).data
    const eye=this.eye,exit=t>=29
    if(exit)passageCamera(eye,t,w,h)
    else{
      align(eye,t,w,h)
      eye.updateMatrixWorld()
    }
    const view=matrix(eye).elements
    const proj=eye.projectionMatrixInverse.elements,world=eye.matrixWorld.elements
    const {x:cx,y:cy,z:cz}=eye.position
    const ground=radius*radius-cx*cx-cz*cz
    const units=exit?1:1/mouth
    const wall=t>start&&water?waterWall(t,cy*units,water,dim,target):null
    const step=2*proj[0]/W
    const sx=step*world[0],sy=step*world[1],sz=step*world[2]
    for(let j=0,k=0;j<H;j++){
      const u=proj[12]+proj[0]*(1/W-1),v=proj[13]+proj[5]*(1-(2*j+1)/H)
      let x=world[0]*u+world[4]*v-world[8]
      let y=world[1]*u+world[5]*v-world[9]
      let z=world[2]*u+world[6]*v-world[10]
      for(let i=0;i<W;i++,x+=sx,y+=sy,z+=sz){
        if(wall&&y<0){
          const dx=-x/y,dz=-z/y
          const X=(cx+cy*dx)*units,Z=(cz+cy*dz)*units
          if(cy<=0||X*X+Z*Z<1){
            let span=Math.min(W-i-1,5)
            const ey=y+sy*span,ex=-(x+sx*span)/ey,ez=-(z+sz*span)/ey
            const U=(cx+cy*ex)*units,V=(cz+cy*ez)*units
            if(ey>=0||(cy>0&&U*U+V*V>=1))span=0
            wall(k,X,Z,dx,dz,span,ex,ez)
            i+=span;x+=sx*span;y+=sy*span;z+=sz*span
            k+=4*(1+span)
            continue
          }
        }
        if(exit){target[k+3]=0;k+=4;continue}
        const p=x*x+z*z,a=x*cx+z*cz
        const d=ground/(Math.sqrt(a*a+p*ground)+a)
        const vertical=cy+y*d
        if(vertical>ceiling){
          const q=(ceiling-cy)/y
          const X=cx+x*q,Z=cz+z*q
          const r=Math.sqrt(X*X+Z*Z)/radius
          const ribs=Math.abs(Math.sin(Math.atan2(X,Z)*16))*r
          const line=Math.abs((r*7.5)%1-.5)
          const value=(ribs<.011||line<.019?.387:1)
          const sun=1/(1+36*r*r)
          target[k++]=value*(39+261*sun)
          target[k++]=value*(72+231*sun)
          target[k++]=value*(89+211*sun)
        }else if(vertical<0){
          const q=-cy/y,X=(cx+x*q)/mouth,Z=(cz+z*q)/mouth
          const r=X*X+Z*Z
          if(r<1&&water){
            const id=4*(Math.floor((X+1)*dim*.5)+dim*Math.floor((Z+1)*dim*.5))
            target[k++]=water[id];target[k++]=water[id+1];target[k++]=water[id+2]
          }else{
            const ring=Math.abs(r-1.036)<.019||Math.abs(r-1.107)<.008
            target[k++]=ring?172:43;target[k++]=ring?108:35;target[k++]=ring?39:36
          }
        }else{
          const angle=Math.atan2(cx+x*d,cz+z*d)
          const U=(angle/TAU+.5)*bays,V=vertical/floorHeight
          const u=U-Math.floor(U),v=V-Math.floor(V)
          const index=((511-(v*512|0))*512+(u*512|0))*4
          const r=Math.abs(angle-.78)
          const lit=ease(-.06,.44,t-11.82-Math.min(r,TAU-r)*.91-Math.abs(vertical-19.68)*.104)
          const mist=Math.min(.5,.014*d)
          const light=(.46+.63*lit)*(1-mist)
          const stripe=v<.036||v>.972||u<.015
          target[k++]=(stripe?123:books[index])*light+19*mist
          target[k++]=(stripe?76:books[index+1])*(light*.76+.103)+38*mist
          target[k++]=(stripe?37:books[index+2])*(light*.45+.29)+56*mist
        }
        target[k++]=255
      }
    }
    this.image.putImageData(this.pixels,0,0)
    c.drawImage(this.image.canvas,0,0,w,h)
    if(exit)return c.canvas
    c.save()
    c.globalCompositeOperation='lighter'
    let X=0,Y=0
    const project=(x:number,y:number,z:number)=>{
      const d=view[3]*x+view[7]*y+view[11]*z+view[15]
      if(d<.05)return 0
      X=w*.5*(1+(view[0]*x+view[4]*y+view[8]*z+view[12])/d)
      Y=h*.5*(1-(view[1]*x+view[5]*y+view[9]*z+view[13])/d)
      return d
    }
    if(t>11.81&&t<28.57){
      const f=h*.39*eye.projectionMatrix.elements[5]
      for(const p of this.lamps){
        const age=t-p.trigger
        if(age<0)continue
        const d=project(p.x,p.y,p.z)
        if(!d||X< -60||Y< -60||X>w+60||Y>h+60)continue
        const fresh=pulse(age,.18,.28)
        const r=Math.max(2.1,(.325+.061*fresh)*f/d)
        c.globalAlpha=sat(p.strength*ease(0,.17,age)*(.63+.29*fresh)*(1-.66*ease(23.6,28,t)))
        c.drawImage(this.light,X-r,Y-r,2*r,2*r)
      }
    }
    if(t>15.2){
      const fade=1-ease(28.46,29,t)
      for(const {from,to,mid,start,duration,warm} of this.routes){
        const u=(t-start)/duration,len=.18+.29*warm
        if(u<0||u>1+len)continue
        const gain=fade*ease(0,.06,u)*(1-ease(.978,1+len,u))
        let x=0,y=0,valid=false
        c.strokeStyle=warm>.59?'#ffedd2':'#ffb74b'
        for(let i=0;i<=10;i++){
          const v=u-i*.1*len
          if(v<0)break
          if(v>1)continue
          const q=(1-v)*(1-v),a=2*v*(1-v),b=v*v
          const d=project(q*from[0]+a*mid[0]+b*to[0],q*from[1]+a*mid[1]+b*to[1],q*from[2]+a*mid[2]+b*to[2])
          if(!d){valid=false;continue}
          c.globalAlpha=gain*(1-i*.093)**2*(.45+.42*warm)
          if(valid){
            c.lineWidth=Math.max(.55,(.7+warm)*h/770)
            c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
          }else c.drawImage(this.light,X-5,Y-5,10,10)
          x=X;y=Y;valid=true
        }
      }
    }
    c.restore()
    return c.canvas
  }
}
