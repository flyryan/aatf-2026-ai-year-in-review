import {openingPose,projector,segments,type FlowMap} from '../september/flow-map.ts'
import {rand} from '../stage/math.ts'
import { camera, clamp, framing, lights, progress, smooth, type Block } from './vortex-city.ts'

const {abs,max,min}=Math
const order=new WeakMap<Block,number[]>()
const honey=['#6c4627','#a66c33','#df9a4c','#f9c46e','#ffdfa3']

// Canvas path for devices with no WebGL. Same addresses, lens, screen
// composition and flight times. Use narrow strokes for the streamlines.
export function drawFlat(c:CanvasRenderingContext2D,city:Block,sky:HTMLImageElement,t:number,map:FlowMap){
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
  const pose=openingPose(t),at=projector(map,pose)
  let side=0,r=0
  function orbit(u:number,row:number,offset=0){
    const q=at(row,u,offset)
    side=q.depth;r=q.r
    x=w*frame.x+sx*q.x
    y=h*frame.y-sy*q.y
  }
  const hue=()=> r>.236?'#ffad4b':r>.113?'#ffcd68':'#ffe7bc'
  if(t>26.94){
    c.lineJoin='round';c.lineCap='round'
    for(let i=0;i<map.count;i++){
      const row=map.labels[i],seed=rand(2234+17*i)
      const start=pose.reveal-.35*seed-.085*row.family
      for(let k=0;k<segments;k+=12){
        const show=smooth(0,.39,start-.72*(k+6)/segments)
        if(!show)break
        c.beginPath()
        for(let j=0;j<=12;j+=2){
          orbit((k+j)/segments,i)
          if(j)c.lineTo(x,y);else c.moveTo(x,y)
        }
        const addr=i*(segments+1)+k+6
        const stroke=sx*.19*map.pen[addr]*show
        c.globalAlpha=(.26+.55*side)*Math.min(1,stroke)
        c.strokeStyle=row.hue>.8?'#ffebc1':row.family===2?'#cd6723':hue()
        c.lineWidth=max(.64,stroke)
        c.stroke()
      }
    }
  }
  c.globalCompositeOperation='lighter'
  for(let i=0;i<lights*4;i+=4){
    const life=t-flight[i+1]
    if(life<=0)continue
    const u=progress(city.paths,i/4,life)
    if(u>=1)continue
    project(home[i],home[i+1],home[i+2])
    const x0=x,y0=y
    const p=smooth(.05,1.69,life*(.94+.16*flight[i+2]))
    const row=Math.floor(flight[i+3]*map.count)
    const offset=(variety[i+2]-.5)*(.35+.62*variety[i+1])
    orbit(u,row,offset)
    const endX=x,endY=y
    x=x0+(x-x0)*p;y=y0+(y-y0)*p-p*(1-p)*h*.18
    if(x<0||x>w||y<0||y>h)continue
    const size=max(.85,(.54+variety[i]**11*6)*sx*.0031)
    const dim=smooth(1.2,2.8,life)
    c.globalAlpha=(.81-.47*dim)*(.35+side*.61)*(1-smooth(.91,1,u))
    c.fillStyle=dim<.3?'#ffbe66':hue()
    if(size>2&&p>.25){
      const X=x,Y=y
      orbit(u+.003,row,offset)
      const mag=Math.hypot(x-endX,y-endY)
      if(mag>.0001){
        const a=(x-endX)/mag,b=(y-endY)/mag
        c.setTransform(a,b,-b,a,X,Y)
        c.fillRect(-size*.5,-size*.28,size,size*.56)
        c.resetTransform()
      }
    }else c.fillRect(x,y,size,size*.66)
  }
  c.restore()
}
