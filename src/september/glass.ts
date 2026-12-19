import {type C,type Point,TAU,ease,oval,pulse,spot,tint} from '../overture/paint.ts'
import {cubic,filament} from '../july/frame.ts'
import {travel} from './camera.ts'
import type {Shot} from './art.ts'
import {alpha,layer,portrait,rand,rem,star} from './stage.ts'
import {bank} from './papers.ts'

function field(w:number,h:number,t:number){
  const [x,y]=bank(w,h)
  const unit=portrait(w,h)?Math.min(w/522,h/918):Math.min(w/961,h/536)
  const size=travel(t,[[144,2.35],[145,1.16],[146,.96],[148.33,.905],[150,1],[151.55,1.245],[152.62,2.69]])
  return {x,y,k:size*unit}
}
function cluster(t:number,i:number){
  if(!i)return {x:23*Math.sin(t*.78),y:19*Math.sin(t*.64),r:174,angle:.12*(t-146)}
  const a=i*TAU/4+t*.197
  const d=travel(t,[[144,506],[146.3,338],[148.24,212],[149.42,239],[153,262]])+16*Math.sin(3*a)
  const r=i===1||i===4?109:74
  return {x:d*Math.cos(a),y:d*.895*Math.sin(a),r,angle:-i*1.27-.277*(t-145)}
}
export function nucleus(w:number,h:number,t:number){
  const p=field(w,h,t),o=cluster(t,0)
  return [p.x+p.k*o.x,p.y+p.k*o.y] as Point
}

// The amber spark leaves one of the 1,024 pages. Each orbit has a
// different radius. The four paths share the moving centre of the glass.
function tendrils(c:C,t:number){
  const a=cluster(t,0)
  for(let i=1;i<=4;i++){
    const point=cluster(t,i)
    const path=(u:number)=>cubic([a.x,a.y],[a.x+.39*point.y,a.y-.39*point.x],
      [point.x-point.y*.29,point.y+point.x*.29],[point.x,point.y],u)
    const lead=ease(146.19+i*.19,148.24,t)
    const fade=1-ease(150.1,151.9,t)
    alpha(c,.94*fade,()=>{
      filament(c,path,0,lead,'#7bc9c2',1)
      for(let j=0;j<4;j++){
        const u=rem((t-148.24)*.73+.25*j)
        if(u>=lead)continue
        filament(c,path,Math.max(0,u-.183),u,'#ffbc4a',1.18)
        star(c,...path(u),4.7*Math.sin(u*Math.PI))
      }
    })
  }
}
function drops(c:C,t:number,depth:number){
  for(let j=0;j<114;j++){
    const k=rem(.0123*t*(.51+rand(32*j))+rand(43*j))
    const q=rand(j*3+depth*8)
    const x=1040*(q-.62)+Math.cos(1.27*t+j)*13,y=860*(k-.5)
    const r=rand(j+793)**5*depth*depth*2.8+.47
    alpha(c,(.24+.37*Math.sin(j+46)**2)*Math.sin(k*Math.PI),()=>{
      if(r>1.35){
        oval(c,x,y,r,r,'#0d42471d',0,.55,'#76d8d770')
        oval(c,x-r*.53,y-r*.61,r*.28,r*.13,'#e5f9fc',-.37)
        spot(c,x,y,r*2.7,r*2.45,'#3ac5c046','#1a99c900')
      }else oval(c,x,y,r,r,'#b6fff3')
    })
  }
}
export const discover:Shot=(c,w,h,t,a)=>{
  const {x,y,k}=field(w,h,t)
  const flash=pulse(t,148.24,.33)
  c.fillStyle=tint(c,0,0,w,h,'#041224','#073140','#071727')
  c.fillRect(0,0,w,h)
  c.save();c.translate(x,y);c.scale(k,k)
  spot(c,0,0,478,444,'#22948ba6','#066b735f','#0a366000')
  drops(c,t,1)
  for(let i=0;i<13;i++){
    const s=rand(i+87)
    const b=rem(.27*i+t*.013)
    alpha(c,.11+.115*s,()=>{
      c.save();c.translate(1204*s-776,915*b-442);c.rotate(i*3+t*.18)
      layer(c,a.blown,0,0,42+44*s)
      c.restore()
    })
  }
  tendrils(c,t)
  for(const i of [2,3,0,1,4]){
    const o=cluster(t,i)
    c.save();c.translate(o.x,o.y);c.rotate(o.angle);c.scale(o.r/300,o.r/300)
    const warm=ease(i?148.06:145.19,i?148.43:146.01,t)
    spot(c,2,0,340,348,'#53f2d541','#59becd00')
    layer(c,a.blown,0,0,600)
    c.globalCompositeOperation='screen'
    spot(c,3,1,106+flash*145,118+flash*154,'#fffac687','#ffb92e48','#fb971000')
    for(const [x0,y0] of [[158,126],[359,73],[413,104],[505,247],[527,350],[367,488],[223,435],[155,465],[82,344],[104,245]]){
      const lit=Math.sin(x0*17+t*2.41)**12
      star(c,x0-300,y0-300,lit*(3+6*warm),-o.angle)
    }
    star(c,6,4,(13+flash*44)*warm,.55-o.angle)
    c.restore()
  }
  drops(c,t,2)
  alpha(c,.34*flash,()=>{
    c.globalCompositeOperation='screen'
    spot(c,0,3,470,418,'#fff8c1','#ffac4928','#ffb34000')
  })
  c.restore()
}
