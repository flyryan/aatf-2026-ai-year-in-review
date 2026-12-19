import { camera, clamp, framing, lights, progress, smooth, type Block } from './vortex-city.ts'

import {openingFlow,openingPose,projector} from '../september/flow-map.ts'

const {floor,max,min}=Math
const order=new WeakMap<Block,number[]>()
const honey=['#6c4627','#a66c33','#df9a4c','#f9c46e','#ffdfa3']

// Canvas path for devices with no WebGL. Same addresses, lens, screen
// composition and flight times. Draw only the panes and their recent paths.
export function drawFlat(c:CanvasRenderingContext2D,city:Block,sky:HTMLImageElement,t:number){
  const {width:w,height:h}=c.canvas, aspect=w/h
  const cam=camera(t,aspect), frame=framing(t,aspect)
  const sx=frame.sx*w,sy=frame.sy*h
  const {home,flight,variety}=city
  const night=smooth(27.74,32.08,t)
  const dx=w*(frame.center-.5/frame.cropX),dy=h*(frame.horizon-.55/frame.cropY)
  c.save()
  c.fillStyle='#0a1b23'
  c.fillRect(0,0,w,h)
  c.drawImage(sky,0,0,sky.width,sky.height*.49,dx,dy,w/frame.cropX,h*.55/frame.cropY)
  const rim=h*frame.horizon
  const haze=c.createLinearGradient(0,rim-h*.24,0,rim)
  haze.addColorStop(0,'#13263200')
  haze.addColorStop(.88,'#24383efa')
  haze.addColorStop(.99,'#24383e')
  c.fillStyle=haze
  c.fillRect(0,0,w,h)

  // Project an address in the city into pixels.
  let x=0,y=0,scale=0
  function project(px:number,py:number,pz:number){
    px-=cam.x;py-=cam.y;pz-=cam.z
    const z=px*cam.sy+pz*cam.cy,depth=z*cam.ct-py*cam.st
    scale=depth>.4?w*cam.lens/depth:0
    x=w*.5+(px*cam.cy-pz*cam.sy)*scale
    y=h*.5-(py*cam.ct+z*cam.st)*scale
  }
  function light(i:number){
    const on=smooth(-.1,.16,t-flight[i])
    if(on<=0||flight[i+1]<t)return
    const side=home[i+3]
    project(home[i],home[i+1],home[i+2])
    if(!scale||x<0||x>w||y<0||y>h||side*(home[i]-cam.x)>0)return
    const first=flight[i]<19
    const wide=(side?.205:.733)*scale, high=.475*scale
    c.globalAlpha=(first?1:.37+.51*variety[i+3])*on
    c.fillStyle=variety[i+3]>.955&&!first?'#529299':first?'#ffcf74':honey[(variety[i+2]*4)|0]
    if(first&&t<23.5){c.shadowBlur=wide*.49;c.shadowColor='#f96e2196'}
    c.fillRect(x-wide*.5,y-high*.5,max(.89,wide),max(.75,high))
    if(first)c.shadowBlur=0
    if(wide>8){
      c.globalAlpha*=.34*smooth(21.5,22.3,t)
      c.fillStyle='#5e4b39'
      c.fillRect(x-wide*.5,y+.24*high,wide,high*.044)
      c.fillRect(x+.16*wide,y-high*.5,wide*.024,high)
    }
  }
  {
    const v=city.vert,faces=order.get(city)??[]
    if(!faces.length){
      for(let i=0;i<city.vert.length-12;i+=12)faces.push(i)
      faces.sort((a,b)=>v[b+2]+v[b+11]-v[a+2]-v[a+11])
      order.set(city,faces)
    }
    const corners=[0,3,9,6],cx=[0,0,0,0],cy=[0,0,0,0]
    faces:for(const i of faces) {
      if(v[i+2]-cam.z<.5)continue
      if(v[i+1]===v[i+7] && v[i+1]>cam.y)continue
      project(v[i],v[i+1],v[i+2])
      if(!scale)continue
      if(x<-.02*w-16*scale||x>1.02*w+16*scale||y>h+.14*h||scale===0)continue
      const projected=scale
      for(let n=0;n<4;n++){
        const j=i+corners[n]
        project(v[j],v[j+1],v[j+2])
        // The camera is in the clear lane above the low roofs. A wall
        // straddling the near plane is behind us or outside the viewport.
        if(!scale)continue faces
        cx[n]=x;cy[n]=y
      }
      const kind=city.trim[i/3*2+1],shade=city.trim[i/3*2]
      c.globalAlpha=1
      c.beginPath()
      c.moveTo(cx[0],cy[0])
      for(let n=1;n<4;n++)c.lineTo(cx[n],cy[n])
      c.closePath()
      c.fillStyle=kind===1?'#223845':shade<.69?'#0c1720':kind===3?'#10202b':'#102632'
      c.strokeStyle='#081823'
      c.fill()
      c.stroke()
      if((kind===0||kind===3)&&projected>3.3){
        const width=city.wall[i/3*4+2],height=city.wall[i/3*4+3]
        c.lineWidth=max(.53,projected*.122)
        c.strokeStyle='#07161e'
        c.beginPath()
        for(let j=1;j<width;j++){
          const p=j/width
          c.moveTo(cx[0]+(cx[1]-cx[0])*p,cy[0]+(cy[1]-cy[0])*p)
          c.lineTo(cx[3]+(cx[2]-cx[3])*p,cy[3]+(cy[2]-cy[3])*p)
        }
        for(let j=1;j<height;j++){
          const p=j/height
          const from=cy[0]+(cy[3]-cy[0])*p,to=cy[1]+(cy[2]-cy[1])*p
          if(min(from,to)>h)break
          c.moveTo(cx[0]+(cx[3]-cx[0])*p,from)
          c.lineTo(cx[1]+(cx[2]-cx[1])*p,to)
        }
        c.stroke();c.lineWidth=1
      }
      const range=city.addresses.get(i)
      if(range)for(let j=range[0];j<range[1];j+=4)light(j)
    }
  }
  if(t<=25.92){c.restore();return}
  c.globalAlpha=.68*night
  c.fillStyle='#03080c'
  c.fillRect(0,0,w,h)
  c.globalAlpha=.66*smooth(27.56,32.18,t)
  const glow=c.createRadialGradient(w*frame.x,h*frame.y,0,w*frame.x,h*frame.y,.44*sx)
  glow.addColorStop(0,'#ef852340');glow.addColorStop(1,'#db761300')
  c.fillStyle=glow
  c.fillRect(0,0,w,h)
  const map=openingFlow()
  // Cache a small number of previous camera poses. This also makes a
  // freshly sought frame independent of the playback history.
  const view=(seconds:number)=>projector(map,openingPose(seconds))
  const poses=[view(t)]
  let r=0,side=0
  function orbit(u:number,a:number,b:number,d:number,e:number,offset=0){
    const scale=a<=.453?1.07+1.2*e:.63+.32*e
    const row=min(map.count-1,floor(a*map.count))
    const project=poses[offset]??=view(t-offset/30)
    const p=project(row,clamp(u*.938)**scale,(b-.5)*(.71+1.94*d))
    r=p.r*1.034
    side=clamp(.5-p.z*1.034*1.23)
    x=w*frame.x+sx*p.x*1.034
    y=h*frame.y-sy*p.y*1.034
  }
  const hue=()=> r>.236?'#ff7625':r>.113?'#ffb84e':'#ffe2ab'
  c.globalCompositeOperation='lighter'
  if(t>=27.14){
    for(let i=0;i<lights*4;i+=4){
      if(variety[i]<.816&&flight[i]>=19)continue
      const age=t-flight[i+1]
      if(age<1.62)continue
      const life=progress(city.paths,i/4,age)
      if(life>=1.058)continue
      const interval=.195+.65*variety[i+3]+(variety[i]>=.966?1.02:0)
      const count=variety[i]>.966?18:8
      const hot=variety[i]**14
      c.lineWidth=max(.44,sx*(.00071+.00064*hot))
      c.beginPath()
      for(let j=0;j<=count;j++){
        const offset=Math.round(j*interval*30/count)
        if(age-offset/30<1.62)break
        const u=progress(city.paths,i/4,age-offset/30)
        orbit(u,flight[i+3],variety[i+1],variety[i+2],flight[i+2],offset)
        if(!j){
          c.moveTo(x,y)
          c.strokeStyle=hue()
          c.globalAlpha=(.14+.18*hot)*(.34+.68*side)*smooth(1.62,2.13,age)*(1-smooth(.96,1.058,life))
        }else c.lineTo(x,y)
        if(j===count/2){
          c.stroke();c.globalAlpha*=.27
          c.beginPath();c.moveTo(x,y)
        }
      }
      c.stroke()
    }
  }
  c.globalAlpha=1
  for(let i=0;i<lights*4;i+=4){
    const life=t-flight[i+1]
    if(life<=0)continue
    const u=progress(city.paths,i/4,life)
    if(u>=1.06)continue
    project(home[i],home[i+1],home[i+2])
    const x0=x,y0=y
    const p=smooth(.05,1.69,life*(.94+.16*flight[i+2]))
    orbit(u,flight[i+3],variety[i+1],variety[i+2],flight[i+2])
    const endX=x,endY=y
    x=x0+(x-x0)*p;y=y0+(y-y0)*p-p*(1-p)*h*.18
    if(x<0||x>w||y<0||y>h)continue
    const dim=smooth(.7,2.2,life)
    const boost=(flight[i]<19?1.15:0)+variety[i]**15
    const size=max(.82,2*sx*(.00101+.00198*variety[i]+.015*boost)*
      (.366+side*.693)*(1-.35*dim*(1-smooth(.063,.25,r))))
    const bank=.36+.64*Math.abs(Math.cos(.967*Math.sin(flight[i+3]*6.28+life*2.58+variety[i+2]*2.25)))
    c.globalAlpha=(.7-.22*dim)*(.39+side*.68)*(1-smooth(.94,1.06,u))
    c.fillStyle=dim<.3?'#ffbe66':hue()
    if(size>2&&p>.25){
      const X=x,Y=y
      orbit(u+.003,flight[i+3],variety[i+1],variety[i+2],flight[i+2])
      const mag=Math.hypot(x-endX,y-endY)
      if(mag>.0001){
        const a=(x-endX)/mag,b=(y-endY)/mag
        c.setTransform(a,b,-b,a,X,Y)
        c.fillRect(-size*.5,-size*.28*bank,size,size*.56*bank)
        c.resetTransform()
      }
    }else c.fillRect(x-size*.5,y-size*.33,size,size*.66*bank)
  }
  c.restore()
}
