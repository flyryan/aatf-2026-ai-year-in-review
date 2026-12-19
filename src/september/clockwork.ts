import {type C,type Point,type Ink,paint,oval,spot,ease,tint,TAU} from '../overture/paint.ts'
import {alpha,star} from './stage.ts'
import type {Vec} from './camera.ts'
import type {Flight} from './firefly.ts'

const dark='#301b19',copper=['#ffdc98','#ca7348','#8e3f2c','#48201c','#ab6233']
const metal=['#ffe7aa','#d7964e','#9c612f','#5b311f','#995421']

function outline(points:Point[]){
  const p=new Path2D()
  p.moveTo(...points[0])
  for(let i=1;i<points.length;i++)p.lineTo(...points[i])
  return p
}
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=([x,y,z]:Vec):Vec=>{const k=1/Math.hypot(x,y,z);return [k*x,k*y,k*z]}
const cross=([x,y,z]:Vec,[u,v,w]:Vec):Vec=>[y*w-z*v,z*u-x*w,x*v-y*u]

// A mechanical firefly in body coordinates. The eye, bulb, wing roots,
// tarsi and antennae all turn through the same basis. No reflected cel.
export function clockwork(c:C,f:Flight,t:number){
  const {map,eye,range,wing,phase,scale:k}=f
  const project=(x:number,y:number,z:number)=>map([x,y,z])
  const lens:Vec=[eye[0]*range,eye[1]*range,eye[2]*range]
  const bulb=project(-10,0,0)
  const power=.87+.13*Math.sin(10.5*t)
  const radius=29*k*power
  c.save()
  c.globalCompositeOperation='screen'
  spot(c,...bulb,radius,radius,'#ffed92dc','#ffba5651','#ff962300')
  c.restore()

  // The ellipse is the tangent cone of the eye ray against the shell,
  // solved on a unit sphere. Use the same visibility test for the ribs.
  function shell(cx:number,r:number,h:number,colors:string[],stroke=.33){
    const view:Vec=[(lens[0]-cx)/r,lens[1]/h,lens[2]/h]
    const normal=unit(view),u=unit(cross(normal,[0,1,0])),v=cross(normal,u)
    const offset=1/Math.sqrt(dot(view,view)),span=Math.sqrt(1-offset**2)
    const projected=([i,j,m]:Vec)=>project(cx+i*r,j*h,m*h)
    const rim=outline(Array.from({length:44},(_,i)=>{
      const a=i*TAU/44,b=Math.cos(a)*span,d=Math.sin(a)*span
      return projected([u[0]*b+v[0]*d+offset*normal[0],u[1]*b+v[1]*d+offset*normal[1],u[2]*b+v[2]*d+offset*normal[2]])
    }))
    rim.closePath()
    const [x,y]=project(cx,0,0)
    paint(c,rim,tint(c,x-.15*r*k,y-k*h,x+.15*r*k,y+k*h,...colors),stroke*k,dark)
    const chart=(angle:number,spin:number):Vec=>[Math.cos(angle),Math.sin(angle)*Math.cos(spin),Math.sin(angle)*Math.sin(spin)]
    function curve(a:number,b:number,from:number,to:number,width:number,color:Ink,pen=0){
      const p=new Path2D()
      let join=false
      for(let i=0;i<=36;i++){
        const s=i/36
        const unit=chart(a+(b-a)*s,from+(to-from)*s)
        if(dot(unit,view)<.52){join=false;continue}
        if(join)p.lineTo(...projected(unit))
        else p.moveTo(...projected(unit))
        join=true
      }
      if(pen)paint(c,p,null,(width+pen)*k,dark)
      paint(c,p,null,width*k,color)
    }
    return {x,y,rim,curve}
  }
  function wire(points:Vec[],width:number,fill:string,pen=.22){
    const p=outline(points.map(map))
    if(pen)paint(c,p,null,k*(width+pen),dark)
    paint(c,p,null,k*width,fill)
    return p
  }
  function bead(center:Vec,r:number,colors=metal){
    const [x,y]=map(center)
    const v=r*k
    oval(c,x,y,v,v,tint(c,x-.3*v,y-v,x+.05*v,y+v,...colors),0,.19*k,dark)
    oval(c,x-v*.27,y-v*.44,v*.36,v*.18,'#fff4c7ae',-.51)
  }
  function lantern(){
    const {x,y,rim,curve}=shell(-10.4,11.56,6.84,['#fff8dc','#f0c482','#ffeaad','#e0af66','#91612d'])
    c.save()
    c.clip(rim)
    spot(c,x,y,12*k,8*k,'#fffef0','#ffef99cf','#ffb23900')
    for(const s of [-1,1]){
      wire([[-.4,0,0],[-5,s*.52,0],[-13,s*1.58,0]],.119,'#ba772987',0)
    }
    wire(Array.from({length:24},(_,i)=>[-13+.53*Math.sin(i*1.06),i*.136-1.55,0]),.28,'#fffef2',0)
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      curve(.38,2.87,a,a,.34,'#c18745',.22)
      curve(.77,2.42,a+.008,a+.008,.121,'#ffe597')
      curve(.42,.83,a+.4,a+.069,.18,'#8e5d2b')
      curve(2.48,2.72,a+.069,a+.4,.17,'#8e5d2b')
    }
    for(const a of [.42,2.68])curve(a,a,0,TAU,.44,'#b48247',.23)
    oval(c,x-1.35*k,y-4.24*k,3.33*k,.68*k,'#fffeecae',-.22)
    c.restore()
  }
  function thorax(){
    const {curve}=shell(5.8,5.86,4.29,copper,.47)
    for(const angle of [.51,.81,1.69,2.29,2.58]){
      curve(angle,angle,0,TAU,angle===1.69?.56:.26,'#d09148',.23)
    }
    for(const side of [-1,1]){
      curve(.67,2.4,side*1.6,side*1.12,.23,'#e3a561',.22)
      const fade=ease(.14,.45,eye[2]*side)
      alpha(c,fade,()=>{
        bead([5.59,-.9,4.01*side],1.37)
        bead([5.59,-.9,4.21*side],.77)
        wire([[5.18,-1.36,4.62*side],[6.03,-.43,4.62*side]],.22,dark,0)
      })
    }
  }
  function head(){
    const {curve}=shell(13,3.18,3.1,copper,.39)
    curve(2.01,2.01,0,TAU,.29,'#c58346',.12)
    for(const s of [-1,1]){
      const side=ease(.03,.37,.51*eye[0]+s*.91*eye[2])
      alpha(c,side,()=>{
        const [x,y]=project(14.49,-.42,s*2.28)
        const width=(.77+.69*side)*k
        oval(c,x,y,width,1.66*k,tint(c,x,y-1.3*k,x,y+1.54*k,'#fadea0','#8c5a32'),0,.32*k,dark)
        oval(c,x,y,width*.8,1.36*k,tint(c,x,y-k,x,y+1.4*k,'#62514a','#2a1816','#100d10'),0,.14*k,dark)
        oval(c,x-.33*k,y-.57*k,.49*k,.31*k,'#fffce5',-.81)
        oval(c,x+.26*k,y+.5*k,.2*k,.17*k,'#b59d79')
      })
      if(eye[0]>-.45){
        wire([[14.7,1.26,s*1.13],[15.94,1.94,s*.66],[15.6,2.29,s*.2]],.39,'#b6753b')
      }
    }
  }
  function feeler(s:number){
    const points:Vec[]=[]
    for(let i=0;i<=12;i++){
      const u=i/12
      points.push([15.07+8.61*u,-1.46-4.19*u-6.21*u*(1-u)+1.2*u*u*Math.sin(phase*.36+s),s*(.7+6.2*u)])
    }
    wire(points,.24,'#d79041')
    bead(points[12],.28)
  }
  function legs(s:number){
    for(let i=0;i<3;i++){
      const x=8.7-3.12*i,m=Math.sin(phase*.61+i+s)
      const hip:Vec=[x,2.51,s*2.7]
      const joint:Vec=[x-1.41+m*.26,4.42,s*(4.25+.7*i)]
      const knee:Vec=[x+1.29-2.53*i,4.15+m*.59,s*(5.23+.48*i)]
      const ankle:Vec=[x-1.28-3.25*i+m*.54,6.33-i*.41+.41*m,s*(4.83+i*.61)]
      const toe:Vec=[ankle[0]-2.03,ankle[1]+.37,ankle[2]]
      const limb=wire([hip,joint,knee,ankle],.66,'#bb6e37',.32)
      paint(c,limb,null,.16*k,'#ffcf78')
      bead(hip,.79)
      bead(knee,.46)
      wire([ankle,toe,[toe[0]-.66,toe[1]-.31,toe[2]]],.23,'#dba55f')
    }
  }
  function wingCase(s:number){
    const loc=(u:number,v:number)=>wing(s,u,v)
    const edge=(a:number)=>loc(.5-.5*Math.cos(a),.75*Math.sin(a)+.32*(1-Math.cos(a)))
    const surface=outline(Array.from({length:40},(_,i)=>map(edge(i*TAU/40))))
    surface.closePath()
    const root=map(loc(0,0)),tip=map(loc(1,.62))
    const g=tint(c,...root,...tip,'#ffe9a6b8','#e1f4fe88','#b2edff53','#fffad7bf')
    paint(c,surface,g,k*.35,'#664020')
    paint(c,surface,null,k*.13,'#fff7c5')
    c.save()
    c.clip(surface)
    for(const v of [-.27,.05,.39]){
      wire([loc(0,0),loc(.31,v),loc(.54,v+.07),loc(.88,v+.37),loc(1.01,v+.49)],.114,'#a07b4a',0)
      wire([loc(.53,v+.08),loc(.78,v+.62)],.103,'#fdf6bc',0)
    }
    wire([loc(.1,-.29),loc(.45,-.37),loc(.75,-.084)],.23,'#fff8dc',0)
    c.restore()
    bead(loc(0,0),.67)
  }
  const layers:{d:number,draw:()=>void}[]=[]
  const layer=(center:Vec,draw:()=>void)=>layers.push({d:dot(center,eye),draw})
  layer([-10,0,0],lantern)
  layer([-21.7,0,0],()=>bead([-21.7,0,0],.91))
  layer([5.8,0,0],thorax)
  layer([13,0,0],head)
  for(const s of [-1,1]){
    layer([18,-3,s*1.77],()=>feeler(s))
    layer([5,4.7,s*4.8],()=>legs(s))
    layer(wing(s,.37,.39),()=>wingCase(s))
  }
  layers.sort((a,b)=>a.d-b.d)
  for(const layer of layers)layer.draw()
  c.save()
  c.globalCompositeOperation='screen'
  // The filament is behind the thorax as the courier comes head-on.
  // Let the silhouette occlude that light until we see the side again.
  alpha(c,1-.97*ease(.43,.92,eye[0]),()=>spot(c,...bulb,13*k,12*k,'#fff8c3bd','#ffce6254','#ed9c2100'))
  const glint=ease(120.75,121.08,t)*(1-ease(121.09,121.48,t))
  if(glint>0)star(c,bulb[0]+2*k,bulb[1]-3.4*k,glint*2.83*k)
  c.restore()
}
