import {type C, type Point,paint,tint,spot,type as label} from '../overture/paint.ts'
import {edge,alpha,rand,star} from '../september/stage.ts'
import {polygon} from './studio.ts'


// Project a hinged, two-leaf folio onto the same plane as the lamp base.
// Sheets and lettering travel with the spine until the cover opens.
function folio(c:C,i:number,x:number,y:number,cover:number){
  const color=i===2?'#246761':'#144752'
  alpha(c,.94,()=>spot(c,x+11,y+37,176,50,'#170c09dc','#1f0d0b82','#33100a00'))
  c.save()
  c.translate(x,y)
  const left=-61,mid=66
  const angle=cover*Math.PI
  const local=(x:number,y:number,z=0):Point=>[left+x-.39*y,.145*(left+x)+.365*y-z]
  const flat=(x:number,y:number)=>local(x,y)
  const hinge=(x:number,y:number)=>local(x*Math.cos(angle),y,7.9+x*.941*Math.sin(angle))
  const folder=(p:(x:number,y:number)=>Point)=>[p(0,0),p(14,0),p(18,-9),p(63,-9),p(70,0),p(130,0),p(130,164),p(0,164)]
  polygon(c,folder(flat),'#103b39',2.1,'#2a201b')
  polygon(c,[flat(0,165),flat(130,165),local(130,165,3),local(0,165,3)],'#d49748',1.7)
  const remaining=i?3:1
  for(let j=0;j<remaining;j++){
    const lift=3.45+j*1.64
    polygon(c,[[4,3],[127,3],[127,161],[4,161]].map(([x,y])=>local(x,y,lift)),'#fff0bd',1,'#966d46')
  }
  if(cover>.02&&remaining){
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

export function folders(c:C){
  folio(c,0,801,608,0)
  folio(c,1,710,599,0)
  folio(c,2,619,591,1)
  c.save()
  c.globalCompositeOperation='screen'
  spot(c,590,610,153,63,'#ffe793b1','#ffad3a00')
  star(c,603,602,5)
  c.restore()
}
