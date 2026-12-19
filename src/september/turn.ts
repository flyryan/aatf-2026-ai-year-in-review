import {type C,paint,oval,tint,mix,ease} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import {type Stance,pawSheet,type coatSheet} from './pose.ts'

type Joint={x:number,y:number}
const ink='#171117'

// Always select one angle. Blending adjacent faces or arms leaves double
// outlines, especially when the user scrubs around the end of the arc.
export function viewAt(c:C,image:HTMLImageElement,sheet:typeof coatSheet,angle:number,x:number,y:number,k=1){
  const {cols,rows,tile,span}=sheet
  const index=Math.round(angle*(cols*rows-1)),d=span*k
  c.drawImage(source(image),index%cols*tile,Math.floor(index/cols)*tile,tile,tile,x-d/2,y-d/2,d,d)
}

function sleeve(c:C,s:Joint,e:Joint,hand:Joint){
  const a=s.x,b=s.y,x=e.x,y=e.y
  const k=.92
  const line=new Path2D()
  line.moveTo(a,b)
  line.bezierCurveTo(mix(a,x,.54),mix(b,y,.4),mix(a,x,.72),y,x,y)
  line.quadraticCurveTo(mix(x,hand.x,.43),y+2,hand.x,hand.y-2)
  const cloth=tint(c,x-14,b-17,x+19,y+25,'#634c39','#4b3c31','#3c322e','#332d2b','#242229')
  c.save()
  for(const border of [7.2,0]){
    const tone=border?ink:cloth
    paint(c,line,null,41*k+border,tone)
    const upper=new Path2D()
    upper.moveTo(a,b)
    upper.bezierCurveTo(mix(a,x,.54),mix(b,y,.4),mix(a,x,.72),y,x,y)
    paint(c,upper,null,55*k+border,tone)
    oval(c,a,b,35*k,35*k,tone,0,border,tone)
  }
  const dx=x-a,dy=y-b,d=Math.hypot(dx,dy)||1
  c.translate(a,b)
  c.rotate(Math.atan2(-dx,dy))
  c.globalAlpha*=.81
  paint(c,`M-12 -9V${d*.24}L-17 ${d*.32}V${d*.71}
    M2 6V${d*.49}L-5 ${d*.6}V${d*.87}
    M15 -8V${d*.23}L10 ${d*.31}V${d*.61}`,null,1.92,'#b5afa4')
  for(const [u,v] of [[-12,-9],[2,6],[15,-8]])oval(c,u,v,3.6,3.6,'#372f30',0,2.1,'#b5afa4')
  c.restore()
}

// Both grips use the same fingers that were depth-rendered with the
// sleeve. The far paw is slightly foreshortened around the curved railing.
function outsideGrip(c:C,r:Stance,paw:HTMLImageElement){
  c.save()
  c.translate(r.other.x,r.other.y)
  c.rotate(mix(-.09,.09,ease(0,.6,r.orbit)))
  viewAt(c,paw,pawSheet,Math.min(1,r.yaw+.035),0,0,.924)
  c.restore()
}

export function outsideArm(c:C,r:Stance,paw:HTMLImageElement){
  sleeve(c,r.far,r.farElbow,r.other)
  outsideGrip(c,r,paw)
}

export function grips(c:C,r:Stance,paw:HTMLImageElement){
  outsideGrip(c,r,paw)
  viewAt(c,paw,pawSheet,r.yaw,0,0)
}
