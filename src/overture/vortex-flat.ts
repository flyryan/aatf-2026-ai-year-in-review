import { camera, clamp, framing, lights, smooth, type Block } from './vortex-city.ts'
import { roofMatte } from './vortex-ink.ts'

const {abs,atan2,cos,exp,max,min,sin}=Math
const roof=roofMatte()
const honey=['#6c4627','#a66c33','#df9a4c','#f9c46e','#ffdfa3']

// Canvas path for devices with no WebGL. Same addresses, lens, screen
// composition and flight times. Use narrow strokes for the streamlines.
export function drawFlat(c:CanvasRenderingContext2D,city:Block,sky:HTMLImageElement,t:number){
  const {width:w,height:h}=c.canvas, aspect=w/h
  const cam=camera(t,aspect), frame=framing(t,aspect)
  const sx=frame.sx*w*.001,sy=frame.sy*h*.001
  const {home,flight,variety}=city
  const cityFade=smooth(21.66,22.64,t),back=1-smooth(26.4,28.65,t)
  const dx=w*(frame.center-.5/frame.cropX),dy=h*(frame.horizon-.55/frame.cropY)
  c.save()
  c.fillStyle='#0a1b23'
  c.fillRect(0,0,w,h)
  c.globalAlpha=cityFade
  c.drawImage(sky,dx,dy,w/frame.cropX,h/frame.cropY)

  // Project an address in the city into pixels.
  let x=0,y=0,scale=0
  function project(px:number,py:number,pz:number){
    px-=cam.x;py-=cam.y;pz-=cam.z
    const z=px*cam.sy+pz*cam.cy,depth=z*cam.ct-py*cam.st
    scale=depth>.4?w*cam.lens/depth:0
    x=w*.5+(px*cam.cy-pz*cam.sy)*scale
    y=h*.5-(py*cam.ct+z*cam.st)*scale
  }
  if(t<28.65){
    c.globalAlpha=cityFade*back
    const faces:number[]=[]
    for(let i=0;i<city.vert.length;i+=12)faces.push(i)
    const v=city.vert
    faces.sort((a,b)=>v[b+2]-v[a+2])
    for(const i of faces) {
      if(v[i+2]-cam.z<.5)continue
      project(v[i],v[i+1],v[i+2])
      if(!scale)continue
      c.beginPath()
      c.moveTo(x,y)
      for(const j of [3,9,6]){
        project(v[i+j],v[i+j+1],v[i+j+2])
        c.lineTo(x,y)
      }
      c.closePath()
      c.fillStyle=city.trim[i/3*2]<.69?'#0c1e26':city.trim[i/3*2+1]?'#243e47':'#142e3a'
      c.strokeStyle='#091d24'
      c.fill()
      c.stroke()
    }
  }
  if(t>27.3){
    c.beginPath();c.moveTo(-w,-h)
    for(let i=0;i<roof.length;i+=3){
      c.lineTo(dx+w*i/(roof.length*frame.cropX),dy+roof[i]*h/(255*frame.cropY))
    }
    c.lineTo(2*w,-h);c.closePath();c.clip()
  }
  let angle=0
  // Trace an orbit through the mouth and around the narrowing eye.
  function orbit(phase:number,seed:number,shell:number){
    const k=max(0,phase-2),v=max(0,k-2.625)
    const theta=-.273+1.218*k+.214*k*k+.645*v*v
    const radius=249*exp(-.232*(theta+.021))
    const ax=sin(theta),ay=cos(theta)
    const r=radius*(1+.44*shell*cos(seed*6.283+phase*1.34+theta*.31+t*.127))
    let cx=ax*r*1.082,cy=ay*r
    angle=atan2(-ax-.23*ay,ay-.23*ax)
    if(phase<2){
      const p=phase*.5,q=1-p
      cx=-369*q*q*q-1647*p*q*q-1017*p*p*q+cx*p*p*p
      cy=116*q*q*q+534*p*q*q+732*p*p*q+cy*p*p*p
      angle=3.1*(1-smooth(.17,1,phase))
    }
    x=w*frame.x+sx*cx;y=h*frame.y+sy*cy
  }
  c.globalCompositeOperation='lighter'
  if(t>=26.8){
    for(let i=0;i<50;i++){
      c.lineWidth=(i%8===0?4.5:.52)*sx
      c.globalAlpha=i%8===0?.04:.22
      c.strokeStyle=i%6===0?'#70cfba':'#ffab4c'
      c.beginPath()
      const end=min(6.8,t-26.61-variety[i]*.62)
      for(let p=.36;p<end;p+=.053){
        orbit(p,variety[i],variety[400+i])
        c.lineTo(x,y)
      }
      c.stroke()
    }
  }
  for(let i=0;i<lights*4;i+=4){
    const on=smooth(-.10,.16,t-flight[i])
    if(on<=0)continue
    const phase=(t-flight[i+1])*(.93+.176*flight[i+2])
    if(phase>7.5 || (phase<=0 && !back))continue
    project(home[i],home[i+1],home[i+2])
    const side=home[i+3]
    if(phase<=0&&(!scale||x<0||x>w||y<0||y>h||side*(home[i]-cam.x)>0))continue
    const first=flight[i]<19
    let width=(side?.205:.733)*scale
    let height=.475*scale
    let bright=(first?1:.295+.41*variety[i+3])*on*back
    const color=variety[i+3]>.955&&!first?'#8acbd1':first?'#ffcf74':honey[(variety[i+2]*4)|0]
    angle=0
    if(phase>0) {
      const x0=x,y0=y,p=smooth(0,1.45,phase)
      orbit(phase,flight[i+3],Math.sqrt(variety[i+1]))
      x=x0+(x-x0)*p;y=y0+(y-y0)*p
      y-=p*(1-p)*h*.14
      const size=(1+19*variety[i]**8)*sx*exp(-.14*max(0,phase-2)**1.61)
      width+=(size-width)*p
      height+=(size*.425-height)*p
      bright+=(.59-bright)*p
      bright*=1-smooth(6.12,7.5,phase)
    }
    if(bright<.01||x<0||x>w||y<0||y>h)continue
    c.globalAlpha=clamp(bright)
    c.fillStyle=color
    if(first&&t<23.5) {
      c.shadowBlur=width*.47;c.shadowColor='#f96e21'
    }
    if(phase>0&&width>1.8){
      const rot=cos(angle),s=sin(angle)
      c.setTransform(rot,s,-s,rot,x,y)
      c.fillRect(-width*.5,-height*.5,width,height)
      c.resetTransform()
    } else c.fillRect(x-width*.5,y-height*.5,max(.85,width),max(.76,height))
    if(first)c.shadowBlur=0
  }
  c.restore()
}