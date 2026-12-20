import {type C, type Point,ease,mix,paint,tint,spot,oval,type as label,pulse} from '../overture/paint.ts'
import {edge,alpha,rand,star} from '../september/stage.ts'
import {polygon} from './studio.ts'

// Project a hinged, two-leaf folio onto the same plane as the lamp base.
// Sheets and lettering travel with the spine until the cover opens.
function folio(c:C,t:number,i:number,x:number,y:number,cover:number){
  const dt=t-(12.4+.6*i)
  const arrival=ease(-.69,.01,dt)
  if(arrival<=0)return
  const high=1-arrival
  const X=x-high*(i===1?-154:123),Y=y+11*high
  const offset=310*high+3*pulse(dt,.059,.061)
  const color=i===2?'#246761':'#144752'
  alpha(c,.94*arrival,()=>spot(c,X+11,Y+37,176,50,'#170c09dc','#1f0d0b82','#33100a00'))
  c.save()
  c.globalAlpha*=ease(0,.57,arrival)
  c.translate(X,Y-offset)
  c.rotate(high*(i===1?.43:-.42))
  const left=-61,mid=66
  const angle=cover*Math.PI
  const local=(x:number,y:number,z=0):Point=>[left+x-.39*y,.145*(left+x)+.365*y-z]
  const flat=(x:number,y:number)=>local(x,y)
  const hinge=(x:number,y:number)=>local(x*Math.cos(angle),y,7.9+x*.941*Math.sin(angle))
  const folder=(p:(x:number,y:number)=>Point)=>[p(0,0),p(14,0),p(18,-9),p(63,-9),p(70,0),p(130,0),p(130,164),p(0,164)]
  polygon(c,folder(flat),'#103b39',2.1,'#2a201b')
  polygon(c,[flat(0,165),flat(130,165),local(130,165,3),local(0,165,3)],'#d49748',1.7)
  for(let j=0;j<(i?3:1);j++){
    const lift=3.45+j*1.64
    polygon(c,[[4,3],[127,3],[127,161],[4,161]].map(([x,y])=>local(x,y,lift)),'#fff0bd',1,'#966d46')
  }
  if(cover>.02){
    c.save()
    c.translate(left,.145*left-7)
    c.transform(1,.145,-.39,.365,0,0)
    edge(c,[15,23],[116,23],1.85,'#ae814b')
    label(c,'003',mid,54,30,'#9f452b','600 Jet','center')
    for(let j=0;j<8;j++)edge(c,[15,70+j*10],[94+21*rand(4*j),70+j*10],3.4,'#8e7153')
    c.restore()
  }
  const opening=Math.sin(angle)
  polygon(c,folder(hinge),tint(c,-120,-100,43,56,'#397d75',color,'#102c39'),2,'#311c18')
  const points=[[6,10],[123,10],[123,153],[6,153]].map(([x,y])=>hinge(x,y))
  polygon(c,points,null,1.52,'#dbb16a')
  const back=cover>.5
  if(!back){
    c.save()
    c.translate(left,.145*left-7.9)
    c.transform(Math.cos(angle),.145*Math.cos(angle)-.941*opening,-.39,.365,0,0)
    c.fillStyle='#f9e9c1'
    c.fillRect(24,35,83,77)
    label(c,'00'+(i+1),mid+(i===2?0:6),92,i===2?41:36,'#4a3028','700 Jet','center')
    c.restore()
  }
  edge(c,hinge(0,1),hinge(0,163),2.6,'#d89554')
  c.restore()
}

export function folders(c:C,t:number){
  const open=ease(13.83,14.75,t)
  folio(c,t,0,801,608,0)
  folio(c,t,1,710,599,0)
  folio(c,t,2,619,591,open)
  alpha(c,open,()=>{
    c.globalCompositeOperation='screen'
    const strength=.27+.73*ease(14.36,15.42,t)
    spot(c,590,610,153*strength,63*strength,'#ffe793b1','#ffad3a00')
    star(c,603,602,5+8*pulse(t,14.87,.214))
  })
}

// One real bend along the length of a page. Silhouette, ink, and the
// specular band follow the same evolving surface as it leaves the book.
export function leaf(c:C,x:number,y:number,w:number,h:number,tilt:number,curve:number,light:number,detail=true){
  c.save()
  c.translate(x,y);c.rotate(tilt)
  const pos=(u:number,v:number):Point=>[w*(u-.5)+curve*Math.sin(v*3.14),
    h*(v-.5)+curve*.72*(Math.cos(Math.PI*(v+.96*u))-.24)]
  const shape:Point[]=[]
  for(let j=0;j<=6;j++)shape.push(pos(j/6,0))
  for(let j=1;j<=9;j++)shape.push(pos(1,j/9))
  for(let j=5;j>=0;j--)shape.push(pos(j/6,1))
  for(let j=8;j>0;j--)shape.push(pos(0,j/9))
  const fill=light<0?tint(c,-w*.46,0,w*.32,h*.52,
    '#ba723a','#edd39b','#e1b472','#a06032'):tint(c,0,-h*.48,.22*w,.46*h,light>.4?'#ffe7a7':'#cb8d46','#fffde2',light>.53?'#fff1b2':'#daaf72')
  polygon(c,shape,fill,Math.min(2.7,Math.abs(w)*.02),'#8f552e')
  if(detail&&Math.abs(w)>6){
    const pen=Math.min(2.45,Math.abs(w)*.019)
    for(let j=0;j<8;j++){
      const v=.173+j*.091
      const mid=pos(.5,v)
      const p=new Path2D()
      p.moveTo(...pos(.128,v))
      p.quadraticCurveTo(mid[0],mid[1],...pos(j%3===2?.72:.86,v))
      paint(c,p,null,pen*(j===0?2:1),j===0?'#86512d93':'#7e583b51')
    }
  }
  c.restore()
}

export function lift(c:C,t:number){
  for(let i=2;i>=0;i--){
    const age=t-14.53-i*.246
    if(age<0)continue
    const p=ease(0,1.63,age),u=ease(0,.63,age)
    const x=590-165*Math.sin(p*3.06)+54*i*p
    const y=608-670*(.84*p**1.3+.16*p)
    const width=mix(114,80,p)*Math.cos(p*2.74+i*.305*p)
    const height=mix(57,130,u)
    const bend=-21*Math.sin(p*6.3)
    alpha(c,ease(0,.09,age),()=>leaf(c,x,y,width,height,.14-.63*u+1.66*p,bend,.72))
  }
}
