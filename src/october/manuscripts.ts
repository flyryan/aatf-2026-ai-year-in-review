import {type C,type Point,ease,mix,paint,pulse,spot,tint,type as label,TAU} from '../overture/paint.ts'
import {alpha,at,edge,rand,star} from '../september/stage.ts'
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
    const high=cam.cy-cam.k*(.277+.064*Math.sin(k*4.7+2.8*age))
    const s=mix(x,lane,ease(0,.31,age))
    center.x=mix(mix(s,cam.cx+cam.k*(k-1)*.227,clearing),center.x,join)
    center.y=mix(mix(y,high,ease(0,.799-.054*k,age)),center.y,join)
    center.depth*=1+.537*ease(.137,.36,age)*(1-ease(.467,1.1,age))
    Object.assign(leaf,cam.unproject(center.x,center.y,center.depth))
  }
  return {p,leaf,at:center,radius:leaf.width*cam.f/Math.max(.15,center.depth)}
}
type Pose=ReturnType<typeof pose>

// Roll, pitch and yaw are independent. The paper bends along its moving
// centreline. Edges and ink share the same surface and lighting normal.
function page(c:C,cam:Camera,{p,leaf,at,radius:r}:Pose,t:number){
  const {width,roll,yaw,pitch,bend,light,set,lift}=leaf
  const ca=Math.cos(yaw),sa=Math.sin(yaw)
  const cp=Math.cos(pitch),sp=Math.sin(pitch)
  const cr=Math.cos(roll),sr=Math.sin(roll)
  function pos(u:number,v:number):Point{
    const b=bend*(1-4*v*v)
    const x=(u*ca+b*sa)*width
    const d=(-u*sa+b*ca)*width
    const y=-v*width*1.25*cp-d*sp
    const z=-v*width*1.25*sp+d*cp
    return point(cam.project(leaf.x+x*cr+y*sr,leaf.y+y*cr-x*sr,leaf.z+z))
  }
  const front=pos(-.5,-.5),top=pos(.5,-.5),right=pos(.5,.5),base=pos(-.5,.5)
  const beam=pulse(t,18.139+.105*p.slot.x,.168)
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
  const fill=tint(c,...front,...right,'#e3a55c','#fff1b4',gilded,'#fff8d4','#d79544')
  polygon(c,shape,fill,r*.012,'#744123')
  const weight=r*.017
  const color=light>0?'#703a2282':'#9b5b3033'
  for(let j=0;j<9;j++){
    const v=-.274+j*.084
    edge(c,pos(-.37,v),pos(.315+.048*Math.sin(p.seed+j*12),v),j===0?weight*1.71:weight,color)
  }
  edge(c,front,top,r*.019,'#fff4c5')
  if(leaf.alpha>.007&&r>41&&light>.013){
    const [x,y]=pos(0,-.359),[u,v]=pos(.5,-.359),[a,b]=pos(0,-.206)
    c.save()
    c.transform((u-x)/50,(v-y)/50,(a-x)/18,(b-y)/18,x,y)
    label(c,p.id,0,0,14,'#993920','700 Jet','center')
    edge(c,[-36,3],[36,3],.99,'#b28948')
    c.restore()
  }
}

function light(c:C,cam:Camera,t:number){
  const {cx,cy,k}=cam
  c.save()
  c.globalCompositeOperation='screen'
  const blast=pulse(t,16.214,.285)
  const hold=ease(16.8,17.82,t)*(1-ease(19.237,20.143,t))
  const dawn=pulse(t,20.27,.577)
  alpha(c,.189*hold+.716*blast+.291*dawn,()=>{
    spot(c,cx,cy,k*.814,k*.544,'#fff2ab','#f9ad4faa','#ed6f0600')
  })
  if(hold>.001){
    const focus=cam.project((t-18.139)/.105,3.59,0)
    alpha(c,hold*.436,()=>spot(c,focus.x,focus.y,.18*k,.41*k,'#ffdc74','#e7912700'))
  }
  if(t>=15.62&&t<17.88){
    const age=(t-15.62)/(17.88-15.62)
    const u=ease(0,.74,age)
    const p=cam.project(-.65,3.385,.94)
    alpha(c,Math.sin(age*Math.PI)**2*.67,()=>{
      const path=new Path2D()
      for(let i=0;i<128;i++){
        const a=i*TAU/128+rand(i)*.04
        const r=k*u*(.33+.86*rand(78*i))
        const x=r*Math.cos(a),y=r*Math.sin(a)
        path.moveTo(p.x+x,p.y+y)
        const k0=.641+.335*rand(74*i)
        path.lineTo(p.x+x*k0,p.y+y*k0)
      }
      paint(c,path,null,.00087*k,'#ffc77977')
    })
  }
  c.restore()
}

export function manuscripts(c:C,cam:Camera,t:number,balcony?:()=>void){
  if(t<14.618||t>22.29){balcony?.();return}
  const {w,h}=cam
  const visible:Pose[]=[]
  for(const p of papers){
    if(t<=p.release||t>21.73&&!p.hero)continue
    const m=pose(p,t,cam)
    const {x,y,depth}=m.at,r=m.radius
    if(depth<=.2||x<-r||x>w+r||y<-r||y>h+r||m.leaf.alpha<.002)continue
    visible.push(m)
  }
  visible.sort((a,b)=>b.at.depth-a.at.depth)
  light(c,cam,t)
  c.save()
  function draw(m:Pose){
    c.globalAlpha=m.leaf.alpha
    page(c,cam,m,t)
  }
  if(balcony){
    for(const m of visible)if(!m.p.hero)draw(m)
    c.globalAlpha=1
    balcony()
    for(const m of visible)if(m.p.hero)draw(m)
  }else for(const m of visible)draw(m)
  c.restore()
}
