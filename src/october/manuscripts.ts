import {type C,type Point,ease,mix,pulse,tint,paint,type as label,TAU} from '../overture/paint.ts'
import {alpha,edge,rand,star} from '../september/stage.ts'
import {backlight,afterglow,ignition,surf} from './light.ts'
import {polygon,facet} from './studio.ts'
import {type Camera,point,crown} from './cupola.ts'
import {hole} from './iris.ts'
import {focus,illustration} from './witness.ts'
import {type Paper,papers,manuscript} from './catalogue.ts'

export function pose(p:Paper,t:number,cam:Camera){
  const leaf=manuscript(p,t)
  const detail=focus(cam,t,p,leaf)
  const center=cam.project(leaf.x,leaf.y,leaf.z)
  return {p,leaf,detail,at:center,radius:leaf.width*cam.f/Math.max(.15,center.depth)}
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

// The three manuscripts in family 003 lead the wave. The brass engraving
// on the first foreshadows the shutters later in the observatory.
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

// With the lamps out, the loose pages are dark as well. They catch the light
// again under the opening. In steps, so that every colour is mixed only once.
export const dusk=(t:number)=>Math.round(12*ease(67.5,69.3,t)*(1-ease(74.3,75.45,t)))
const dimmed=new Map<string,string>()
function dim(colour:string,k:number){
  if(!k)return colour
  const key=colour+k
  let value=dimmed.get(key)
  if(!value){
    const part=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
    const from=part(colour),to=part('#0c1a2b'),amount=k/12*.66
    dimmed.set(key,value='#'+from.map((v,i)=>Math.round(mix(v,to[i],amount)).toString(16).padStart(2,'0')).join(''))
  }
  return value
}

const drawn=(c:C,width:number,color:string)=>{
  c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.stroke()
}

// Roll, pitch and yaw are independent. The paper bends along its moving
// centreline. Edges and ink share the same surface and lighting normal.
function page(c:C,cam:Camera,{p,leaf,radius:r,detail}:Pose,t:number){
  const {width,roll,yaw,pitch,bend,light,x:lx,y:ly,z:lz}=leaf
  const ca=Math.cos(yaw),sa=Math.sin(yaw)
  const cp=Math.cos(pitch),sp=Math.sin(pitch)
  const cr=Math.cos(roll),sr=Math.sin(roll)
  function pos(u:number,v:number):Point{
    const b=bend*(1-4*v*v)
    const U=u,V=v*1.25
    const x=(U*ca+b*sa)*width
    const d=(-U*sa+b*ca)*width
    const y=-V*width*cp-d*sp
    const z=-V*width*sp+d*cp
    return cam.place(lx+x*cr+y*sr,ly+y*cr-x*sr,lz+z)
  }
  const front=pos(-.5,-.5),top=pos(.5,-.5),right=pos(.5,.5),base=pos(-.5,.5)
  const beam=pulse(t,ignition(p),.128)
  const shade=light*.31+.481+.172*Math.sin(p.spin+2.4*t)+beam
  const night=detail>0?0:dusk(t)
  const gilded=dim(shade>.932?'#fffddc':shade>.79?'#ffe7a7':shade>.65?'#ffd474':shade>.393?'#d9994f':'#aa653d',night)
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
  const fill=p.hero||detail>.1?tint(c,...front,...right,'#efc281','#fff9de','#feefc5','#f4d5a4','#cb8847'):
    tint(c,...front,...right,dim(light<0?'#927773':'#c78e4c',night),dim(shade<.49?'#b9b0a4':'#fcebb8',night),gilded,dim(shade<.38?'#a19d99':'#fbdda2',night),dim('#ba7c43',night))
  facet(c,shape,fill,r*.011,p.hero?'#64311d':dim('#9e683a',night))
  edge(c,front,top,r*.019,dim('#fff4c5',night))
  if(detail>.001)alpha(c,detail,()=>illustration(c,pos,p,r,t))
  if(detail===1)return
  const seal=p.hero&&p.k===0?ease(26,28,t)*(1-ease(34.2,36.9,t)):0
  if(p.hero){
    alpha(c,ease(-.29,.08,light),()=>colophon(c,pos,r,p.id))
    alpha(c,seal,()=>plate(c,pos,r))
  }
  // Small type breaks into several arrangements of headings, parallel
  // columns, tiny plots and short paragraphs. Draw strokes in batches.
  if(seal>.999)return
  const paper=p.seed%6,twins=paper===0||paper===3
  const head=p.hero?-.151:-.364
  const rows=p.hero?10:15
  const chart=!p.hero&&(paper===1||paper===2||paper===4)&&size>.04
  const start=p.hero?-.165:-.397
  const colour=['#67321f','#075568','#8e3920','#61412c','#18554b','#7c3726'][paper]
  const opacity=c.globalAlpha
  c.globalAlpha=opacity*(1-detail)*(1-seal)*(.49+.5*ease(-.31,.16,light))
  if(!p.hero){
    const line=paper===3?.324:.241
    edge(c,pos(-line,start),pos(line,start),r*.031,colour)
  }
  const move=([x,y]:Point)=>c.moveTo(x,y),draw=([x,y]:Point)=>c.lineTo(x,y)
  c.beginPath()
  for(let j=0;j<rows;j++){
    const v=head+j*.056
    if(chart&&j>=4&&j<10)continue
    const width=j%5===4?.147:.327+.046*Math.sin(p.seed+j*12)
    move(pos(j%5===0?-.304:-.37,v))
    if(twins&&j>1){
      draw(pos(-.041,v))
      move(pos(.035,v))
    }
    draw(pos(width,v))
  }
  drawn(c,r*.015,'#54332493')
  if(chart){
    if(paper===1){
      edge(c,pos(-.35,.111),pos(.35,.111),r*.014,colour)
      c.beginPath()
      for(let i=0;i<=22;i++){
        const x=i/22
        draw(pos(-.32+.64*x,.006+.082*Math.sin(x*10+p.spin)))
      }
      drawn(c,r*.019,colour)
    }else{
      c.beginPath()
      const d=paper===2?3:2
      for(let i=0;i<=36;i++){
        const a=i*TAU/36
        draw(pos(.271*Math.sin(d*a),.014+.113*Math.sin((d+1)*a+.74)))
      }
      drawn(c,r*.019,colour)
    }
  }
  c.globalAlpha=opacity
}

export function manuscripts(c:C,cam:Camera,t:number,dial:()=>void){
  if(t<27.63||t>75.64)return
  const {w,h}=cam
  const visible:Pose[]=[]
  for(const p of papers){
    if(t<=p.release-1)continue
    const m=pose(p,t,cam)
    const {x,y,depth}=m.at,r=m.radius
    if(depth<.24||x<-r||x>w+r||y<-r||y>h+r||m.leaf.alpha<.002)continue
    m.leaf.alpha*=ease(.21,m.leaf.width*.56+.31,depth)
    visible.push(m)
  }
  visible.sort((a,b)=>b.at.depth-a.at.depth)
  backlight(c,cam,t,visible)
  c.save()
  const above:Pose[]=[]
  let mask:Path2D|undefined
  for(const m of visible){
    if(m.detail>0){above.push(m);continue}
    c.globalAlpha=m.leaf.alpha
    if(m.leaf.y>crown){
      c.save()
      c.clip(mask??=hole(cam,t))
      page(c,cam,m,t)
      c.restore()
    }else page(c,cam,m,t)
  }
  c.restore()
  dial()
  for(const m of above)alpha(c,m.leaf.alpha,()=>page(c,cam,m,t))
  surf(c,cam,t,visible)
  afterglow(c,cam,t)
}
