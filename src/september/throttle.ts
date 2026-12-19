import {type C,type Point,TAU,paint,spot,tint} from '../overture/paint.ts'
import {edge,ink} from './stage.ts'
import {type Vec,travel} from './camera.ts'

// Measured intersections of the console trim in the 600-wide cab. The
// handle's axis and all the transverse marks converge on the same point.
export function consolePoint([x,y,z]:Vec):Point{
  const side=-x/304,fore=-y/1160,up=z/1580
  const k=1/(1+side+fore+up)
  return [(304+35*side+997*fore+177*up)*k,(237+135*side-405*fore-1170*up)*k]
}
export function throttle(t:number){
  const a=travel(t,[[105.16,0],[105.48,.09],[106.41,1],[106.5,.975],[106.64,1]])
  // A fixed pivot below the deck, a rigid rod and a transverse spindle.
  const angle=.79*(a-.5),sin=Math.sin(angle),cos=Math.cos(angle)
  const pivot=80,length=172
  const shaft=(r:number,x=0,z=0):Vec=>[x,r*sin+z*cos,r*cos-pivot-z*sin]
  const deck=pivot/cos
  return {shaft,deck,length}
}
export const shadow=([x,y,z]:Vec):Vec=>[x-.29*z,y+.38*z,0]

function outline(points:Point[]){
  const p=new Path2D()
  p.moveTo(...points[0])
  for(let i=1;i<points.length;i++)p.lineTo(...points[i])
  p.closePath()
  return p
}
const arc=(f:(a:number)=>Vec,n=36)=>Array.from({length:n},(_,j)=>f(TAU*j/n))

// The front and back lips of a projected cylinder are both ellipses.
// Their common tangent gives the bevel its silhouette even at the stops.
function hull(points:Point[]){
  function side(a:Point[],b:Point){
    while(a.length>=2){
      const [x,y]=a[a.length-2],[u,v]=a[a.length-1]
      if((u-x)*(b[1]-y)>(v-y)*(b[0]-x))break
      a.pop()
    }
    a.push(b)
    return a
  }
  const sorted=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  return outline([...sorted.reduce(side,[]),...sorted.reverse().reduce(side,[])])
}

const brass=['#593221','#f6c171','#fff0b2','#b27a3d','#87502c','#432323','#2b1920','#74442d']
const cherry=['#592420','#d76e38','#f79b58','#bf492a','#972522','#70181c','#49151e','#32121d','#721e1b']
type Ring=Vec[]
function barrel(c:C,a:Ring,b:Ring,colors:string[],pen=1){
  const aa=a.map(consolePoint),bb=b.map(consolePoint)
  const center=(ring:Point[])=>ring.reduce(([x,y],[i,j]):Point=>[x+i/ring.length,y+j/ring.length],[0,0] as Point)
  const [x,y]=center(aa),[u,v]=center(bb)
  const nx=y-v,ny=u-x
  const offset=aa.map(([i,j])=>nx*(i-x)+ny*(j-y))
  const extent=Math.max(...offset)/(nx*nx+ny*ny)
  const grad=tint(c,x-nx*extent,y-ny*extent,x+nx*extent,y+ny*extent,...colors)
  paint(c,hull([...aa,...bb]),grad,pen,ink)
}

function socket(c:C){
  const slot=(r:number,span:number,z:number)=>outline(arc(a=>[
    r*Math.cos(a),span*(a<Math.PI?1:-1)+r*Math.sin(a),z
  ]).map(consolePoint))
  paint(c,slot(18,38,0),'#371e19',1.33,ink)
  paint(c,slot(18,38,2),tint(c,245,243,340,274,'#654326','#f8d487','#77442a','#ffdf93','#61351e'),1,ink)
  paint(c,slot(13.3,37,2),tint(c,278,226,314,247,'#241819','#765339','#372624'),1,'#ffdd90')
  paint(c,slot(10,35,2),tint(c,310,210,279,256,'#0c0d14','#191c22','#0b0f15'),.79,ink)
}
export function lever(c:C,t:number){
  const {shaft,deck,length}=throttle(t)
  const shaftRing=(h:number,r:number)=>arc(a=>shaft(h,r*Math.cos(a),r*Math.sin(a)))
  const grip=(x:number,r:number)=>arc(a=>shaft(length+r*Math.cos(a),x,r*Math.sin(a)))
  c.save()
  // Project the actual spindle onto the sloping console. The upper grip
  // casts a broader penumbra than the rod at its point of contact.
  c.clip(new Path2D('M195 233L272 171L538 211L444 340H358Z'))
  socket(c)
  for(let i=-4;i<=4;i++){
    const p=consolePoint([23,i*10,0]),q=consolePoint([i%2?26:30,i*10,0])
    edge(c,p,q,i%2?1.32:2.01,'#f3bc6f')
  }
  for(const spread of [8,5,3,1,0]){
    const cast=(...rings:Ring[])=>paint(c,hull(rings.flat().map(p=>consolePoint(shadow(p)))),'#130f1d22')
    cast(shaftRing(deck,5),shaftRing(length,5+spread))
    cast(grip(-41,13+spread),grip(41,13+spread))
  }
  c.restore()

  const [x,y]=consolePoint(shaft(deck))
  spot(c,x-3,y+2,20,10,'#1c0f15ba','#190f1800')
  const base=(r:number,h:number)=>arc(a=>[r*Math.cos(a),shaft(deck)[1]+r*Math.sin(a),h])
  barrel(c,base(12,0),base(11.6,4),brass,1.25)
  paint(c,outline(base(11.6,4).map(consolePoint)),tint(c,x-3,y-8,x+3,y+2,'#ffe6a9','#bf8f4e','#73422b'),.83)
  paint(c,outline(base(9.3,4).map(consolePoint)),'#321c1a',.68,'#ffd889')
  for(const [h,r,d] of [[deck+4,8.2,5.2],[length-20,8.5,8],[length-14,10,7]]){
    barrel(c,shaftRing(h,r),shaftRing(h+d,r-.8),brass,1.12)
    if(h<deck+8){
      const rim=outline(shaftRing(h+d,r-.8).map(consolePoint))
      paint(c,rim,tint(c,x-4,y-12,x+4,y-7,'#ffdb8d','#754025'),.72)
      barrel(c,shaftRing(h+d,6.5),shaftRing(length-18,5.7),brass,1.08)
    }
  }
  barrel(c,grip(-42,10),grip(-38,11),cherry,1.22)
  barrel(c,grip(-39,13.8),grip(-33,13.8),brass,1.12)
  barrel(c,grip(-33,13),grip(34,13),cherry,1.59)
  barrel(c,grip(33,13.8),grip(39,13.8),brass,1.06)
  const [cx,cy]=consolePoint(shaft(length,39))
  paint(c,outline(grip(39,13.8).map(consolePoint)),tint(c,cx-2,cy-13,cx+3,cy+13,'#f0b66a','#884327','#32171b'),.96)
  barrel(c,grip(39,10.8),grip(42,10),cherry,.84)
  paint(c,outline(grip(42,10).map(consolePoint)),tint(c,cx,cy-10,cx,cy+11,'#b44927','#642222','#2b151e'),.86)
  paint(c,outline(grip(42.25,4).map(consolePoint)),tint(c,cx,cy-5,cx,cy+3,'#ffedaa','#875329'),.76)
  // A reflected streak of sky in the lacquer.
  const [,depth,z]=shaft(length)
  const streak=(x:number,r:number)=>consolePoint([x,depth+2,z+9+r])
  const end=streak(30,0),p=streak(-23,0)
  const glint=new Path2D()
  glint.moveTo(...p)
  glint.quadraticCurveTo(...streak(10,2),...end)
  glint.quadraticCurveTo(...streak(4,-2),...p)
  paint(c,glint,'#fff0b8a0')
}
