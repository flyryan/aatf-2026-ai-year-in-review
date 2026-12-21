import {type C,type Point,TAU,paint,spot,tint} from '../../overture/paint.ts'
import {edge} from '../../august/stage.ts'
import {polygon} from '../studio.ts'
import {ebony,screw} from './stage.ts'

// Inches along the sloping deck, across it from the far edge, and above
// the gym floor. The low end rests on its apron. The high end is on legs.
const length=48,width=24,rise=8.5
const run=Math.sqrt(length**2-rise**2)/length
const cos=Math.cos(.435),sin=Math.sin(.435),up=Math.sin(.37),level=Math.cos(.37)
const height=(x:number)=>3.5+rise*x/length
export function deck(x:number,y:number,z=height(x)):Point{
  const along=(x-length/2)*run,across=y-width/2,down=height(length/2)-z
  const away=along*sin-across*cos
  const magnification=3.54/(1+(away*level+down*up)/385)
  return [787+magnification*(along*cos+across*sin),477+magnification*(down*level-away*up)]
}

// Project a six-inch circle, nine inches from the raised end. Its actual
// centre also controls the simulation, the slide and the falling bag.
export const target=length-9,center=width/2
export const hole=deck(target,center)
function circle(radius:number,depth=0){
  return Array.from({length:64},(_,i)=>{
    const angle=TAU*i/64,x=target+radius*Math.cos(angle)
    return deck(x,center+radius*Math.sin(angle),height(x)-depth)
  })
}
export const rim=circle(3)
const wall=circle(3,.65),bevel=circle(3.42)

// From the right tangent to the left, this is the part of the rim in
// front of the bag. Continue upwards so the back lip never cuts into it.
const right=rim.reduce((i,v,j)=>v[0]>rim[i][0]?j:i,0)
const left=rim.reduce((i,v,j)=>v[0]<rim[i][0]?j:i,0)
const lip:Point[]=[[rim[right][0],hole[1]-30],...rim.slice(right,left+1),[rim[left][0],hole[1]-30]]
export function behindLip(c:C){
  c.clip(polygon(c,lip,null))
}

export function ramp(c:C,practice:boolean){
  const a=deck(0,0),b=deck(0,width),d=deck(length,width),e=deck(length,0)
  const foot=deck(0,0,0),heel=deck(0,width,0)
  spot(c,782,505,133,25,'#381712bd','#5b260f66','#8e490900')
  edge(c,foot,heel,4,'#34151b7a')
  for(const y of [1,21]){
    const base=deck(45,y,0)
    spot(c,...base,17,4,'#2f1722db','#67392200')
    polygon(c,[deck(43,y),deck(43,y,0),deck(43,y+2,0),deck(43,y+2)],'#743c26',1.25,ebony)
    polygon(c,[deck(43,y+2),deck(43,y+2,0),deck(46,y+2,0),deck(46,y+2)],
      tint(c,0,base[1]-28,0,base[1],'#693323','#bd7640','#8b502d'),1.26,ebony)
  }
  polygon(c,[a,b,heel,foot],'#9d562e',1.52,ebony)
  polygon(c,[b,d,deck(length,width,rise),heel],tint(c,...b,...d,'#71331c','#bc6433','#874125'),1.53,ebony)
  for(const x of [3,44.5])screw(c,...deck(x,width,height(x)-1.75),1.51)
  const face=polygon(c,[a,b,d,e],tint(c,...b,...e,'#e89b4e','#ffdb88','#ffe8ac','#ffda88'))
  c.save()
  c.clip(face)
  for(let y=3;y<width;y+=3){
    edge(c,deck(0,y),deck(length,y),.61,'#9354205e')
    edge(c,deck(0,y+.47),deck(length,y+.47),.52,'#fff6cc83')
  }
  for(const x of [12,24]){
    polygon(c,[deck(x,0),deck(x,width),deck(x+2,width),deck(x+2,0)],practice?'#348296':'#aa3b32')
  }
  edge(c,b,d,2.67,'#fff0b7')
  c.restore()
  paint(c,face,null,1.5,ebony)
  polygon(c,bevel,'#fff0bb',.52,'#bc7434')
  c.save()
  c.clip(polygon(c,rim,'#955026',.87,'#61311b'))
  polygon(c,wall,tint(c,0,hole[1]-4,0,hole[1]+6,'#130f19','#382129'))
  c.restore()
}
