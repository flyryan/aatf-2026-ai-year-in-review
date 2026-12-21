import {type C,ease,sheet,tint,pulse,windowed,TAU} from '../overture/paint.ts'
import {type Art} from './art.ts'
import {type View,dissolve,halo,line,sparkle} from './light.ts'
import {type Flight} from './causeway.ts'
import {rand} from '../stage/math.ts'

type Vapor={x:number,y:number,north:number,width:number,style:number,tilt:number}
// The first bank sits just beyond the crown of the causeway. Pass
// through its layers in depth as the airship joins the formation.
const banks:Vapor[]=[]
for(const [x,y,north,width,id] of [
  [-33,47,573,112,0],[60,51,607,101,1],[-6,55,621,51,0],
  [72,78,647,72,1],[-27,89,660,84,0],[9,87,667,43,1],
  [48,93,686,39,0],[2.17,106.36,678,41.7,1],[10.7,117.161,694,29,0],[35,99,701,40,0],[-68,84,736,117,1],[109,107,758,112,1],
  [-60,104,799,119,0],[-89,117,887,148,1],[222,96,918,196,1],
  [-287,88,1014,257,0],[207,54,1024,211,0],[-181,46,1098,156,1],
  [366,85,1139,168,1],[-237,47,1364,163,0]
]){
  for(let k=0;k<3;k++){
    const f=north+537*k
    const size=width*(k===0?1:.392+.42*rand(f*5))
    banks.push({
      x:x+(k===0?0:width*(rand(f*13)-.5)*.739),y:y+(k===0?0:width*(rand(f*73)-.87)*.086),
      north:north+(k===0?0:width*(rand(f*31)-.5)*.292),width:size,
      style:k===0?id:k%2,tilt:(rand(f*877)-.5)*.219
    })
  }
}
banks.sort((a,b)=>b.north-a.north)
const cloudlets:HTMLCanvasElement[]=[]
function bank(a:Art,id:number){
  if(cloudlets[id])return cloudlets[id]
  const input=a.highcloud,c=sheet(880,554)
  const u=id?.493:0,v=id?.212:.079
  c.drawImage(input,u*input.width,v*input.height,input.width*(id?.458:.46),input.height*.665,0,0,880,554)
  c.globalCompositeOperation='source-atop'
  c.fillStyle=tint(c,0,3,0,554,'#ffe4a043','#ffd2976a','#f0a76328','#f3ddcf31')
  c.fillRect(0,0,880,554)
  c.globalCompositeOperation='destination-in'
  c.fillStyle=tint(c,0,0,880,0,'#fff0','#fff2','#fff9','#fff','#fff','#fffc','#fff6','#fff0')
  c.fillRect(0,0,880,554)
  const mask=c.createLinearGradient(0,0,0,554)
  for(const [v,k] of [[0,0],[.106,1],[.571,.92],[.894,.21],[1,0]]){
    mask.addColorStop(v,'rgba(255,255,255,'+k+')')
  }
  c.fillStyle=mask;c.fillRect(0,0,880,554)
  return cloudlets[id]=c.canvas
}
export function clouds(c:C,v:View,t:number,g:Flight,a:Art,front:boolean){
  if(t<133.65)return
  for(const puff of banks){
    const {x,y,north,width,style,tilt}=puff
    const j=puff.x*.145
    const p=g.world([x+.56*Math.sin(j+t*.17),y+.382*Math.cos(t*.3+j),-north])
    if(p.z<=1.34||front!==(p.z<7.15))continue
    const w=g.f*width/p.z,h=w*.6295
    const xi=w*.476
    if(p.x+xi<-.14*w||p.x-xi>v.w+.14*w||p.y>v.h+.24*h||p.y+h<0)continue
    const alpha=ease(1.38,6,p.z)*ease(133.65,135.17,t)*(.936-.174*ease(55,385,p.z))
    dissolve(c,alpha,()=>{
      c.translate(p.x,p.y)
      c.rotate(g.bank+tilt)
      if(x>0)c.scale(-1,1)
      c.drawImage(bank(a,style),-xi,-.139*h,w,h)
    })
  }
}
