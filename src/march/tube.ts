import {type C,type Point,ease,mix,spot} from '../overture/paint.ts'
import {pieces} from '../february/mosaic.ts'

export const colors=['#28403c','#ff835a','#fff7dc','#ffbd4f','#65cdc1','#ffd781']
type Project=(x:number,y:number)=>Point

// The inside lip of the CRT is bowed along both axes. The lower right
// corner turns away from us. Use the same phosphor coordinates for the
// incoming tiles, the sweep of the beam, the lettering and the trial lights.
export function glass(x:number,y:number):Point{
  const u=x/162.5,v=y/137.5
  const a=u*(1.044-.044*u*u),b=v*(1.061-.061*v*v)
  return [a*(180-19*b*b)+9*b-3, b*(165-17*a*a)-a*(7+8*b)-2]
}

export function line(y:number,x0=-163,x1=163){
  const p=new Path2D()
  for(let j=0;j<=28;j++)p.lineTo(...glass(mix(x0,x1,j/28),y))
  return p
}
export function curtain(c:C,y:number,lower:boolean){
  const p=line(y,-171,171),bound=lower?201:-201
  p.lineTo(196,bound);p.lineTo(-196,bound);p.closePath()
  c.clip(p)
}

export function rect(c:C,x:number,y:number,w:number,h:number,project:Project=glass){
  // Project every vertex. Even the dark gaps follow the curve of the glass.
  const p=new Path2D()
  p.moveTo(...project(x,y))
  p.lineTo(...project(x+w,y));p.lineTo(...project(x+w,y+h))
  p.lineTo(...project(x,y+h));p.closePath()
  c.fill(p)
}

const border=Array.from({length:26},(_,i)=>({x:i%13-6,y:i<13?-5:5,face:0}))
const field=[...pieces,...border]
export const ignition=-1.89
export function phosphor(c:C,t:number,from?:Project,bend=1){
  const map:Project=from?(x,y)=>{
    const [u,v]=from(x,y),[a,b]=glass(x,y)
    return [mix(u,a,bend),mix(v,b,bend)]
  }:glass
  const edge=mix(10.55,10.24,bend)
  const light=ease(-1,-.055,t)
  for(const {x,y,face} of field){
    const on=ignition+.087*Math.hypot(x,y)
    const rim=Math.abs(y)===5
    const power=rim?bend*bend:ease(on,on+(face?.38:.235),t)
    if(power<.001)continue
    c.save()
    c.globalAlpha*=power
    const color=colors[face],px=x*25,py=y*25
    if(!face){
      c.globalAlpha*=mix(1,.28,bend)
      c.fillStyle='#42605a'
      rect(c,px-edge,py-edge,2*edge,2*edge,map)
    }else{
      const [cx,cy]=map(px,py)
      c.fillStyle=color
      rect(c,px-edge,py-edge,2*edge,2*edge,map)
      c.globalCompositeOperation='screen'
      c.globalAlpha*=mix(.62,.33,light)
      spot(c,cx,cy,42,42,color,color+'68',color+'00')
    }
    c.restore()
  }
}
