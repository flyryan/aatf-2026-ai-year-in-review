import {type C,type Point,TAU,ease,oval,paint,spot,tint} from '../../overture/paint.ts'
import {box} from '../../august/stage.ts'
import {bone,brass,copper,edge,ink,jade,ring,screw,steel} from './stage.ts'

// Intersect rigid links in their shared plane, choosing the side of the
// joint once for the entire move. The outer bones never change length.
export function elbow(a:Point,b:Point,upper:number,lower:number,side=1):Point{
  const x=b[0]-a[0],y=b[1]-a[1]
  const d=Math.hypot(x,y)
  const along=(d*d+upper*upper-lower*lower)/(2*d)
  const out=side*Math.sqrt(Math.max(0,upper*upper-along*along))
  return [a[0]+(along*x-out*y)/d,a[1]+(along*y+out*x)/d]
}
export function joint(c:C,p:Point,r:number,a=0,machine=false){
  c.save();c.translate(...p);c.scale(r/32,r/32)
  oval(c,0,2,33,33,'#191820',0,1.7,ink)
  oval(c,0,0,32,32,steel(c,-22,-25,25,27),0,1.6,ink)
  ring(c,0,0,28,1.1,'#faf4d8')
  oval(c,0,0,24,24,tint(c,-19,-18,21,17,'#303a45','#3d4651','#171c25'),0,1.77,ink)
  c.rotate(a)
  for(let i=0;i<6;i++){
    const theta=i*TAU/6
    screw(c,18.8*Math.cos(theta),18.8*Math.sin(theta),2.35,i)
  }
  const accent=machine?'#ffb94f':jade
  ring(c,0,0,13.5,2.1,accent)
  spot(c,0,0,19,19,accent+'49',accent+'00')
  oval(c,0,0,10.8,10.8,machine?copper(c,-8,-9,9,4):steel(c,-9,-9,8,8),0,1.42,ink)
  paint(c,'M-4 -6H4L7 0L4 6H-4L-7 0Z','#30333c',1.31,ink)
  c.restore()
}

export function link(c:C,a:Point,b:Point,r:number,machine=false){
  const x=b[0]-a[0],y=b[1]-a[1],d=Math.hypot(x,y)
  c.save();c.translate(...a);c.rotate(Math.atan2(y,x))
  c.scale(d/160,r/22)
  // The pressure tube runs from the proximal pin to its counterpart
  // inside the distal cuff. Only the chrome rod projects beyond it.
  box(c,6,10,149,12,5,steel(c,0,10,0,22),1.56,ink)
  box(c,10,7,69,17,3,tint(c,0,7,0,26,'#324d55','#658892','#17212c'),1.81,ink)
  for(const px of [16,68])box(c,px,6,6,19,1,brass(c,0,6,0,25),1.27,ink)
  box(c,8,-20,146,33,12,tint(c,0,-20,0,18,'#526475','#324450','#141b25'),2.3,ink)
  const finish=machine?
    tint(c,0,-26,0,17,'#a19993','#fff4d1','#e4dbbf','#b6bac3','#76778b'):
    tint(c,0,-25,0,17,'#526675','#d6e0d0','#efeddc','#91a8ad','#345563')
  paint(c,'M-1 -22Q8 -34 33 -30L129 -23Q149 -22 159 -13V7Q137 13 105 14L42 17Q10 20 0 11Z',
    finish,1.88,ink)
  paint(c,'M23 -26L129 -19L109 -14L21 -19Z','#fff9dd9c')
  paint(c,'M16 3L33 -4H112L127 4L108 7L34 10Z','#2c4552',1.26,ink)
  edge(c,[41,2],[99,1],2.48,machine?'#e7ab64':'#88ebd3')
  for(let i=0;i<4;i++)edge(c,[43+i*7,-15],[46+i*7,-10],1.48,'#25323e')
  edge(c,[100,-20],[103,-8],1.01,'#283947')
  edge(c,[14,12],[121,7],.94,bone)
  c.restore()
}

export function jaw(c:C,side:number,gap:number){
  c.save();c.scale(side,1)
  const a:Point=[34,-79],b:Point=[gap+7,-15]
  const bend=elbow(a,b,48,41,-1)
  for(const [p,q] of [[a,bend],[bend,b]]){
    edge(c,p,q,16.7,ink)
    edge(c,p,q,13.7,steel(c,p[0]-6,p[1],p[0]+7,p[1]+7))
    edge(c,p,q,3.1,'#465b68')
  }
  box(c,gap,-28,14,50,4,tint(c,gap,0,gap+14,0,'#516875','#fff6d9','#6e7886'),1.52,ink)
  box(c,gap,-16,4.8,34,1.1,'#213341',1,ink)
  for(let i=0;i<6;i++)edge(c,[gap+1,14-i*5],[gap+4,13-i*5],1,'#638383')
  for(const p of [a,bend,b]){
    oval(c,...p,8.8,8.8,'#243744',0,1.75,ink)
    screw(c,...p,5.15,side*Math.atan2(b[1]-a[1],b[0]-a[0]))
  }
  c.restore()
}
