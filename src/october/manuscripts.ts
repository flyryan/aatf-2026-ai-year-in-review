import {type C,type Point,ease,mix,pulse,tint,type as label,TAU} from '../overture/paint.ts'
import {alpha,at,edge,rand,star,portrait} from '../september/stage.ts'
import {backlight,afterglow,ignition} from './light.ts'
import {polygon} from './studio.ts'
import {type Camera,crane,deskCamera,point} from './cupola.ts'
import {type Paper,papers,manuscript} from './catalogue.ts'

// The first three leaves are the actual pages on the table. Cast a ray
// through the open folder once at each release so they aren't tethered to
// the moving desk after that frame. Seeking to any frame uses the same ray.
export function releasePoint(p:Paper,w:number,h:number){
  if(!p.hero)return p.start
  const eye=crane(w,h,p.release)
  const desk=deskCamera(w,h,p.release)
  return eye.unproject(...at(desk,589,613+1.3*p.k),eye.f*p.size/(114*w/desk.width))
}
export function pose(p:Paper,t:number,cam:Camera){
  const leaf=manuscript(p,t,releasePoint(p,cam.w,cam.h))
  const center=cam.project(leaf.x,leaf.y,leaf.z)
  if(p.hero&&t<16.61){
    // Guide the sheets through the narrow opening between the reader
    // and the lamp. Release that constraint once they clear his ears.
    const desk=deskCamera(cam.w,cam.h,t)
    const [x,y]=at(deskCamera(cam.w,cam.h,p.release),589,613+1.3*p.k)
    const age=t-p.release,k=p.k
    const lane=at(desk,499+3.1*k,391)[0]
    const clearing=ease(.568-.056*k,1.111-.07*k,age)
    const join=ease(15.63+.14*k,16.61,t)
    const headroom=portrait(cam.w,cam.h)?Math.min(cam.k,.469*cam.h):cam.k
    const high=cam.cy-headroom*(.277+.064*Math.sin(k*4.7+2.8*age))
    const s=mix(x,lane,ease(0,.31,age))
    center.x=mix(mix(s,cam.cx+cam.k*(k-1)*.227,clearing),center.x,join)
    center.y=mix(mix(y,high,ease(0,.799-.054*k,age)),center.y,join)
    center.depth*=1+.537*ease(.137,.36,age)*(1-ease(.467,1.1,age))
    Object.assign(leaf,cam.unproject(center.x,center.y,center.depth))
  }
  return {p,leaf,at:center,radius:leaf.width*cam.f/Math.max(.15,center.depth)}
}
export type Pose=ReturnType<typeof pose>
type Face=(u:number,v:number)=>Point

function colophon(c:C,f:Face,r:number,id:string){
  const [x,y]=f(0,-.272),[u,v]=f(.389,-.272),[a,b]=f(0,-.121)
  const area=(u-x)*(b-y)-(v-y)*(a-x)
  if(area<r*r*.017)return
  c.save()
  c.transform((u-x)/38.9,(v-y)/38.9,(a-x)/18.9,(b-y)/18.9,x,y)
  label(c,id,0,0,19,'#8e321f','700 Jet','center')
  c.restore()
  const copper='#a8642d'
  edge(c,f(-.391,-.424),f(.391,-.424),r*.009,copper)
  edge(c,f(-.391,-.224),f(.391,-.224),r*.009,copper)
  for(const sign of [-1,1]){
    const x=sign*.326
    polygon(c,[f(x,-.358),f(x-.026,-.321),f(x,-.29),f(x+.026,-.321)],copper)
  }
}

// The folio is branded with the same narrow brass lens that the camera
// passes into a beat later. Its engraved thread stays on the centreline.
function plate(c:C,f:Face,r:number){
  const xy=(a:number,s:number)=>f(s*Math.cos(a),.049+.8*s*Math.sin(a))
  const rim=(s:number)=>Array.from({length:48},(_,i)=>xy(i*TAU/48,s))
  polygon(c,rim(.251),'#eed49e73',r*.009,'#a96c39')
  polygon(c,rim(.225),'#103b42',r*.011,'#ce9656')
  for(let i=0;i<24;i++)edge(c,xy(i*TAU/24,.225),xy(i*TAU/24,.249),r*.007,'#925329')
  for(const sign of [-1,1])edge(c,f(.096*sign,-.111),f(.096*sign,.21),r*.0061,'#7fe0d2')
  edge(c,f(0,-.126),f(0,.224),r*.009,'#fff7be')
  for(const y of [-.05,.021,.075,.143])star(c,...f(0,y),r*.014)
  for(let i=0;i<3;i++){
    const w=[.37,.354,.293][i]
    edge(c,f(-w,.32+.041*i),f(w,.32+.041*i),r*.011,'#82512694')
  }
}

// Roll, pitch and yaw are independent. The paper bends along its moving
// centreline. Edges and ink share the same surface and lighting normal.
function page(c:C,cam:Camera,{p,leaf,radius:r}:Pose,t:number){
  const {width,roll,yaw,pitch,bend,light}=leaf
  const ca=Math.cos(yaw),sa=Math.sin(yaw)
  const cp=Math.cos(pitch),sp=Math.sin(pitch)
  const cr=Math.cos(roll),sr=Math.sin(roll)
  const fan=p.hero&&p.k?(.219*(p.k===1?-1:1))*ease(20.31,20.944,t)*(1-ease(21.361,21.761,t)):0
  const cf=Math.cos(fan),sf=Math.sin(fan)
  function pos(u:number,v:number):Point{
    const b=bend*(1-4*v*v)
    const U=u*cf-v*1.25*sf,V=v*1.25*cf+u*sf
    const x=(U*ca+b*sa)*width
    const d=(-U*sa+b*ca)*width
    const y=-V*width*cp-d*sp
    const z=-V*width*sp+d*cp
    return point(cam.project(leaf.x+x*cr+y*sr,leaf.y+y*cr-x*sr,leaf.z+z))
  }
  const front=pos(-.5,-.5),top=pos(.5,-.5),right=pos(.5,.5),base=pos(-.5,.5)
  const beam=pulse(t,ignition(p),.128)
  const shade=light*.3+.5+.17*Math.sin(p.spin+2.4*t)+beam
  const gilded=shade>.932?'#fffddc':shade>.79?'#ffe7a7':shade>.65?'#ffd474':shade>.393?'#d9994f':'#aa653d'
  const size=r/cam.k
  if(size<.033){
    c.fillStyle=gilded
    c.beginPath();c.moveTo(...front);c.lineTo(...top);c.lineTo(...right);c.lineTo(...base);c.closePath();c.fill()
    if(size>.012){
      const k=(size-.012)*64
      c.strokeStyle='rgba(111,56,20,'+Math.min(.47,k)+')'
      c.lineWidth=.055*r
      c.beginPath()
      for(let j=-1;j<=1;j++){
        c.moveTo(...pos(-.34,j*.21));c.lineTo(...pos(.285,j*.21))
      }
      c.stroke()
    }
    if(beam>.84&&rand(p.seed*71)>.864)star(c,...top,r*.739*beam)
    return
  }
  const shape:Point[]=[front,top]
  for(let i=1;i<=6;i++)shape.push(pos(.5,i/6-.5))
  shape.push(base)
  for(let i=1;i<6;i++)shape.push(pos(-.5,.5-i/6))
  const fill=p.hero?tint(c,...front,...right,'#efc281','#fff9de','#feefc5','#f4d5a4','#cb8847'):
    tint(c,...front,...right,'#c78e4c','#fcebb8',gilded,'#fbdda2','#ba7c43')
  polygon(c,shape,fill,r*.011,p.hero?'#64311d':'#9e683a')
  edge(c,front,top,r*.019,'#fff4c5')
  const seal=p.hero&&p.k===0?ease(20.441,20.894,t):0
  if(p.hero){
    alpha(c,ease(.02,.31,light),()=>colophon(c,pos,r,p.id))
    alpha(c,seal*(1-ease(21.951,22.256,t)),()=>plate(c,pos,r))
  }
  const weight=r*.015
  alpha(c,(1-seal)*(.43+.57*ease(-.31,.16,light)),()=>{
    const head=p.hero?-.151:-.392
    const rows=p.hero?9:13
    for(let j=0;j<rows;j++){
      const v=head+j*.067
      const end=j%4===3?.147:.32+.051*Math.sin(p.seed+j*12)
      edge(c,pos(-.37,v),pos(end,v),j===0?weight*1.77:weight,j===0?'#773524aa':'#6339226b')
    }
  })
}

export function manuscripts(c:C,cam:Camera,t:number,balcony?:()=>void){
  if(t<14.618||t>22.29){balcony?.();return}
  const {w,h}=cam,narrow=portrait(w,h)
  const visible:Pose[]=[]
  for(const p of papers){
    if(t<=p.release||t>21.73&&!p.hero)continue
    const m=pose(p,t,cam)
    const {x,y,depth}=m.at,r=m.radius
    // Attenuate the far side of the swarm before any bright page can
    // cross the lettering. Keep the lower left open below the headline.
    const shade=narrow?ease(.314,.425,(y-r)/h):
      Math.max(ease(.376,.459,(x-r)/w),ease(.462,.601,(y-r)/h))
    if(!p.hero)m.leaf.alpha*=shade
    if(depth<=.2||x<-r||x>w+r||y<-r||y>h+r||m.leaf.alpha<.002)continue
    visible.push(m)
  }
  visible.sort((a,b)=>b.at.depth-a.at.depth)
  backlight(c,cam,t,visible)
  c.save()
  function draw(m:Pose){
    c.globalAlpha=m.leaf.alpha
    page(c,cam,m,t)
  }
  if(balcony){
    for(const m of visible)if(!m.p.hero)draw(m)
    c.globalAlpha=1
    afterglow(c,cam,t)
    balcony()
    for(const m of visible)if(m.p.hero)draw(m)
  }else{
    for(const m of visible)draw(m)
    c.globalAlpha=1
    afterglow(c,cam,t)
  }
  c.restore()
}
