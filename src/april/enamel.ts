import {type C,type Point,type Ink,paint,oval,spot,tint,stops,TAU} from '../overture/paint.ts'
import {type Flight} from './glassMotion.ts'

const edge='#1d141c'
const gilding=(c:C,r:number)=>tint(c,-r,0,r,0,'#74422b','#f4cd86','#fff1c5','#ad7542','#5a382e')
const shell=(c:C,r:number)=>tint(c,-r,0,r,0,'#231b25','#5b4c49','#b8af99','#555766','#383849','#262332','#745744')

export function project(f:Flight,across:number,along:number,up:number):Point{
  const {base,axis,normal}=f
  return [base[0]*across+axis[0]*along+normal[0]*up,
    base[1]*across+axis[1]*along+normal[1]*up]
}

// A brass collar is a circle perpendicular to the spine. Its visible
// half bows towards the head or tail as the butterfly banks.
function collar(c:C,y:number,r:number,z:number,metal:Ink){
  const path=new Path2D()
  const bow=-z*r
  path.moveTo(-r,y)
  path.bezierCurveTo(-r,y+.552*bow,-r*.552,y+bow,0,y+bow)
  path.bezierCurveTo(r*.552,y+bow,r,y+.552*bow,r,y)
  paint(c,path,null,4.7,edge)
  paint(c,path,null,2.37,metal)
}

// All measurements are fixed on the 1000-unit wing drawing. Only the
// spacing of the collars foreshortens. Each segment keeps its diameter.
const rings=[[77,16],[109,18.3],[137,21],[164,21.7],[190,19.4],[211,13.8],[226,1.4]] as const
function abdomen(c:C,d:number,z:number){
  const metal=gilding(c,22)
  const outline=new Path2D()
  for(const side of [1,-1]){
    const station=(i:number)=>rings[side===1?i:rings.length-1-i]
    const [start,r]=station(0)
    outline.lineTo(side*r,start*d)
    for(let i=1;i<rings.length;i++){
      const [a,x]=station(i-1),[b,y]=station(i)
      outline.quadraticCurveTo(side*((x+y)/2+2.5),(a+b)*d/2,side*y,b*d)
    }
  }
  outline.closePath()
  paint(c,outline,shell(c,22),3.6,edge)
  for(const [at,r] of rings.slice(1,-1)){
    collar(c,at*d,r,z,metal)
    oval(c,-.71*r,(at-7)*d-z*r*.7,1.7,2.5,'#ffe1a6ba')
  }
}

// Brass inlays follow the curved chest. Clip each stroke at the actual
// horizon of the ellipsoid, so an engraving rolls out of view at the flank.
const decoration:Point[][]=[
  [[0,35],[0,-8],[9,-15],[21,-24],[36,-28],[50,-23],[47,-10],[39,5],[29,17],[15,25],[0,18]],
  [[0,35],[20,44],[39,42],[59,28],[69,4],[61,-12]],
  [[0,59],[15,53],[22,50],[39,51],[54,55],[66,54],[90,41],[120,37],[168,43]],
  [[74,-6],[81,-11],[86,-5],[94,-7],[97,1],[107,3],[103,10],[108,17],[97,20],[94,28],[85,24],[77,27],[74,20]]
]
function thorax(c:C,f:Flight,d:number,z:number){
  const [ax,ay]=f.axis
  const sin=d?ax/d:0,cos=d?ay/d:1
  const r=33,length=58,center=21
  const depth=Math.hypot(length*d,r*z)
  const gold=gilding(c,r)
  // Keep the light above the window when the spine passes through
  // the line of sight and the tail disappears behind the head.
  const hue=stops(c.createRadialGradient(-14*cos+23*sin,center*d-14*sin-23*cos,1,0,center*d,51),
    ['#fcf6da','#87929c','#434554','#302d3b','#161421'])
  const outline=oval(c,0,center*d,r,depth,hue,0,3.5,edge)
  c.save();c.clip(outline)
  spot(c,23*cos,center*d+23*sin,12,53,'#f8b66e65','#db8a4400')
  for(const sign of [-1,1]){
    const wire=new Path2D()
    for(const line of decoration){
      let drawing=false
      for(const [degrees,t] of line){
        const az=sign*degrees*TAU/360
        const level=(t-center)/length
        const radius=r*Math.sqrt(1-level*level)
        const x=radius*Math.sin(az),u=-radius*Math.cos(az)
        const outward=(f.base[2]*x+f.normal[2]*u)/(r*r)+level*z/length
        if(outward<0){drawing=false;continue}
        const [a,b]=project(f,x,t,u)
        const h=cos*a-sin*b,v=sin*a+cos*b
        if(drawing)wire.lineTo(h,v)
        else wire.moveTo(h,v)
        drawing=true
      }
    }
    paint(c,wire,null,4.7,'#221623')
    paint(c,wire,null,2,gold)
  }
  c.restore()
}

// Project a spherical cap on the head. If its rim wraps out of sight,
// join the visible arc to the silhouette of the head. The far eye passes
// behind the head naturally, without swapping drawings or fading eyes.
function cap(x:number,y:number,z:number,angle:number,r:number){
  const s=Math.sin(angle),k=Math.cos(angle)
  if(z<=-s)return
  const p=new Path2D()
  const span=Math.hypot(x,y),phi=Math.atan2(y,x)
  const limit=z>=s?Math.PI:Math.acos(-k*z/(s*span))
  const count=24
  let end=0
  for(let i=0;i<=count;i++){
    const a=limit*(2*i/count-1)
    const u=k*span-s*z*Math.cos(a),v=s*Math.sin(a)
    p.lineTo(r*(u*Math.cos(phi)-v*Math.sin(phi)),r*(v*Math.cos(phi)+u*Math.sin(phi)))
    if(i===count)end=Math.atan2(v,u)
  }
  if(limit<Math.PI)p.arc(0,0,r,phi+end,phi-end,true)
  p.closePath()
  return p
}

function head(c:C,f:Flight){
  const r=25.7,gold=gilding(c,r)
  const [cx,cy]=project(f,0,-55,-6)
  c.save();c.translate(cx,cy)
  const [u,v]=project(f,0,-17,-21)
  oval(c,u,v,7.3,6.6,gold,0,2.7,edge)
  const enamel=stops(c.createRadialGradient(-9,-13,1,0,0,r),['#ddd8bf','#6a7381','#383440','#16151f'])
  oval(c,0,0,r,r,enamel,0,3.1,edge)
  for(const sign of [-1,1]){
    // The two fixed eye centres are on opposite sides of the head.
    const sx=sign*.842,sy=-.335,sz=-Math.sqrt(1-sx*sx-sy*sy)
    const [x,y]=project(f,sx,sy,sz)
    const z=f.base[2]*sx+f.axis[2]*sy+f.normal[2]*sz
    const rim=cap(x,y,z,.899,r)
    if(!rim)continue
    paint(c,rim,gold,2.4,edge)
    const eye=cap(x,y,z,.664,r+.4)
    if(!eye)continue
    const a=19*x,b=19*y
    const lens=stops(c.createRadialGradient(a-6,b-7,0,a,b,17),['#c59d60','#553826','#15101b','#090c13'])
    paint(c,eye,lens,2.4,edge)
    c.save();c.clip(eye)
    oval(c,a-4,b-5,4.3,4,'#fff4cf')
    oval(c,a+6,b+4,1.74,1.68,'#ffdf93')
    c.restore()
  }
  c.restore()
}

function face(c:C,f:Flight,t:number){
  head(c,f)
  for(const sign of [-1,1]){
    const p=new Path2D()
    p.moveTo(...project(f,sign*7,-75,1))
    const wave=4.1*Math.sin(4.5*t+sign)
    const elbow=project(f,sign*65,-159,16)
    const tip=project(f,sign*(78+wave),-189-wave,29+.68*wave)
    p.bezierCurveTo(...project(f,sign*21,-124,9),...elbow,...tip)
    paint(c,p,null,4.3,'#311b16')
    paint(c,p,null,1.67,'#d5a36c')
    oval(c,...tip,2.75,10,'#d3a164',Math.atan2(tip[1]-elbow[1],tip[0]-elbow[0])+Math.PI/2,1.6,'#291912')
  }
}

export function body(c:C,f:Flight,t:number){
  const [ax,ay,z]=f.axis,d=Math.hypot(ax,ay)
  // Far to near, including the two head-on views during takeoff.
  if(z>0)face(c,f,t)
  c.save()
  if(d)c.rotate(Math.atan2(-ax,ay))
  if(z<=0)abdomen(c,d,z)
  thorax(c,f,d,z)
  if(z>0)abdomen(c,d,z)
  c.restore()
  if(z<=0)face(c,f,t)
}
