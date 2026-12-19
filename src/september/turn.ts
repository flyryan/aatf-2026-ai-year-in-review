import {type C,paint,oval,tint,mix,ease} from '../overture/paint.ts'
import {source} from '../overture/plates.ts'
import type {Stance,coatSheet} from './pose.ts'

type Joint={x:number,y:number}
const ink='#171117'

// Always select one angle. Blending adjacent faces or arms leaves double
// outlines, especially when the user scrubs around the end of the arc.
export function viewAt(c:C,image:HTMLImageElement,sheet:typeof coatSheet,angle:number,x:number,y:number,k=1){
  const {cols,rows,tile,span}=sheet
  const index=Math.round(angle*(cols*rows-1)),d=span*k
  c.drawImage(source(image),index%cols*tile,Math.floor(index/cols)*tile,tile,tile,x-d/2,y-d/2,d,d)
}

function sleeve(c:C,s:Joint,e:Joint,hand:Joint,far:boolean){
  const a=s.x,b=s.y,x=e.x,y=e.y
  const k=far?.92:1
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

function grip(c:C,p:Joint,far:boolean,side:number){
  c.save()
  c.translate(p.x,p.y)
  c.rotate((far?1:-1)*.11*side)
  c.scale(1,1-.29*side)
  if(far)c.scale(-.91,.93)
  const finger=tint(c,0,-20,0,21,'#836a4e','#4e4038','#3b322f','#24212a')
  const w=side*5
  const edge=`M${24+w} 16Q16 23 5 21Q0 21 -3 19Q-15 21 -19 14Q-31 16 -27 1
    Q-19 -18 -6 -17Q3 -28 23 -16Q${29+w} -10 ${32+w} -9`
  paint(c,edge+'Z',finger)
  paint(c,edge,null,3.4,ink)
  paint(c,`M-19 14Q-21 1 -10 -4Q-1 -7 3 -4M-3 19Q-8 6 2 3L11 2`,null,2.6,ink)
  paint(c,'M-22 -1Q-13 -14 -5 -9Q-15 -8 -22 -1M-5 -13Q7 -22 16 -13Q1 -18 -5 -13','#dcaf72')
  c.restore()
}


export function outsideArm(c:C,r:Stance){
  sleeve(c,r.far,r.farElbow,r.other,true)
  grip(c,r.other,true,ease(.06,.62,r.orbit))
}

export function grips(c:C,r:Stance){
  const side=ease(.06,.62,r.orbit)
  grip(c,r.other,true,side)
  grip(c,{x:0,y:0},false,side)
}
