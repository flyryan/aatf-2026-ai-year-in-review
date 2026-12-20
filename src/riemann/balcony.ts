import {reach,shoulders,inlay,refraction,lightCoat} from './catch.ts'
import {type C,type Point,TAU,spot,tint,paint,ease,oval} from '../overture/paint.ts'
import {dissolve,halo,line,pen,sparkle} from './light.ts'
import type {Art,Cel} from './art.ts'

// Skunky's rear view, registered on the two soles. The neck sits behind
// the scarf. Each shoulder and the base of the tail stay on the torso.
const upper='M120 28H515V264H362Q305 280 247 257H120Z'
const left='M110 240L225 237L274 281L254 335L247 360L207 370L156 344H110Z'
const right='M505 240L403 237L353 281L372 335L381 360L420 370L470 344H505Z'
const brush='M32 345H156Q205 358 242 421Q268 458 297 433Q320 428 310 469Q312 526 226 529L75 540L32 488Z'
const inner='M258 256Q309 271 362 253L377 278L353 284L373 333L381 359L460 472V610H182L214 524L221 529L241 502L251 429L231 405L244 360L252 340L274 284L242 272Z'
const paths=new Map<string,Path2D>()
function cut(c:C,art:Cel,shape:string,x=0,y=0,roll=0){
  let mask=paths.get(shape)
  if(!mask){mask=new Path2D(shape);paths.set(shape,mask)}
  c.save()
  if(roll){c.translate(x,y);c.rotate(roll);c.translate(-x,-y)}
  c.clip(mask)
  c.drawImage(art,0,0,627,627)
  c.restore()
}
function witness(c:C,art:Art,t:number,arms:number,tilt:number,lit:number){
  const a=art.lookout
  c.save()
  c.translate(-314,-576)
  const lift=reach(t)
  // Hide the pivot at each joint with the dark fur beneath the ruff.
  paint(c,'M247 323Q225 269 312 241Q388 254 381 321L351 385L353 481L303 491L236 503L224 479L277 331Z','#28272b')
  oval(c,313,241,49,45,'#211f24')
  cut(c,a,left,...shoulders[0],lift)
  cut(c,a,right,...shoulders[1],-lift)
  cut(c,a,upper,314,257,tilt)
  cut(c,a,inner)
  lightCoat(c,t)
  cut(c,a,brush,282,469,.061*Math.sin(t*2.07)-.034*arms)
  c.save();c.globalCompositeOperation='screen'
  dissolve(c,.12+lit*.64,()=>{
    halo(c,315,109,124,62)
    halo(c,372,132,51,40)
    halo(c,192,365,84,41)
    for(const side of [-1,1])halo(c,314+side*135,308-24*lift,105,41)
  })
  c.restore()
  c.restore()
}

const gold=['#29191b','#875528','#fed889','#ffedab','#bc752c','#46251a']
function baluster(c:C,x:number,y:number,height:number,wide:number){
  c.save()
  c.translate(x,y);c.scale(wide,height/126)
  const metal=tint(c,-5,0,5,0,...gold)
  c.fillStyle=metal;c.fillRect(-4,-124,8,123)
  for(const i of [-124,-10]){
    c.fillStyle=metal;c.fillRect(-6,i,12,10)
    oval(c,0,i,7,3,metal,0,1,'#20191a')
  }
  c.restore()
}

// The four rail mouldings and floor planks share a single curved
// vanishing line. Keep highlights continuous around the whole sweep.
function arc(c:C,top:number,curve:number,d:number,width:number){
  const x=2450,dy=x*x*curve
  const path=new Path2D()
  path.moveTo(-x,top+dy+d)
  path.quadraticCurveTo(0,top-dy+d,x,top+dy+d)
  const colors=['#21181a','#482723','#b97636','#ffda81','#ffe5a3','#b17032','#542a21']
  for(const [i,col] of colors.entries()){
    c.save();c.translate(0,width*[-.02,0,-.099,-.235,-.275,.16,.33][i])
    paint(c,path,null,width*[1.18,1,.75,.27,.15,.23,.148][i],col)
    c.restore()
  }
}
export function balcony(c:C,art:Art,t:number,u:number,lit:number,shoe:Point){
  const base=-96-12*(1-u),curve=.000021
  const y=(x:number)=>base+curve*x*x
  c.save()
  c.translate(0,87*(1-u))
  for(let i=-15;i<=15;i++){
    const x=i*151,a=y(x)
    const big=i%4===2
    baluster(c,x,a,153,big?1.87:1.26)
    if(big){
      oval(c,x,a-161,9,20,tint(c,x-9,a,x+9,a,...gold),0,1.5)
      oval(c,x,a-169,11,11,tint(c,x-9,a,x+9,a,...gold),0,1.3)
    }
    const b=y(x+151),m=y(x+75.5)
    const fork=new Path2D()
    fork.moveTo(x,a-102)
    fork.bezierCurveTo(x+54,a-102,x+75.5,m-76,x+75.5,m-57)
    fork.bezierCurveTo(x+75.5,m-76,x+97,b-102,x+151,b-102)
    fork.moveTo(x+75.5,m-57);fork.lineTo(x+75.5,m)
    paint(c,fork,null,8.5,'#251719')
    paint(c,fork,null,5.56,'#b46e34')
    paint(c,fork,null,2.28,'#edc179')
    const diamond=new Path2D('M0 -16 Q4 -5 10 0Q4 5 0 16Q-4 5 -10 0Q-4 -5 0 -16Z')
    c.save();c.translate(x+75.5,m-104)
    paint(c,diamond,'#28433d',3,'#cea566')
    c.restore()
  }
  for(const [d,w] of [[-145,16],[-106,6],[-8,9]])arc(c,base,curve,d,w)
  const floor=new Path2D()
  floor.moveTo(-2450,y(2450))
  floor.quadraticCurveTo(0,2*base-y(2450),2450,y(2450))
  floor.lineTo(2450,750);floor.lineTo(-2450,750);floor.closePath()
  c.save();c.clip(floor)
  c.fillStyle=tint(c,0,base,0,176,'#705440','#453944','#161b2c','#423645','#1b1724')
  c.fillRect(-2450,base,4900,880)
  for(let i=-25;i<=25;i++){
    const x=i*93
    const v=1.11+(u-1)*.22
    const q=x*(1+v),f=tint(c,x,base,q,196,'#9a663f5c','#d79c6c26','#67452c24')
    pen(c,[[x,base],[x+84,base],[q+168,196],[q,196]],f,1.76,'#180c19ae')
    line(c,[x+91,base],[q+180,196],2,'#efa65e75')
  }
  arc(c,base,curve,15,5)
  arc(c,base,curve,22,3)
  oval(c,0,1,603,75,tint(c,0,-75,0,76,'#63482e','#433037','#222230','#151426'),0,5,'#e6b771')
  oval(c,0,0,579,69,'#0000',0,2,'#94633e')
  for(let i=0;i<36;i++){
    const a=i*TAU/36,x=589*Math.sin(a),k=72*Math.cos(a)
    oval(c,x,k,4.5,2.4,'#f1cc8a')
  }
  spot(c,0,0,1138,185,'#e79f4166','#735f4233','#07071940')
  c.save();c.globalCompositeOperation='screen'
  dissolve(c,.42+lit*.48,()=>halo(c,0,-73,521,142))
  c.restore()
  inlay(c,t)
  spot(c,0,-1,249,34,'#140d12','#1b0d1190','#140c1400')
  for(const x of [-78,77]){
    pen(c,[[x-40,-4],[x+35,-4],[x*3+17,117],[x*3-98,117]],'#16121a9d')
    oval(c,x,-.4,50,8,'#100f17bb')
  }
  c.restore()
  refraction(c,t,shoe[0],shoe[1]-87*(1-u))
  witness(c,art,t,ease(31.8,33.51,t),-.093+.138*ease(31.67,33.86,t),lit)
  c.restore()

  const top=52,bend=.000057+.000033*u
  const wall=new Path2D()
  wall.moveTo(-2450,top+bend*2450**2)
  wall.quadraticCurveTo(0,top-bend*2450**2,2450,top+bend*2450**2)
  wall.lineTo(2450,780);wall.lineTo(-2450,780);wall.closePath()
  paint(c,wall,tint(c,0,25,0,342,'#231619','#353042','#0f1221','#151727'))
  for(let i=-9;i<=9;i++){
    const x=i*194,o=top+bend*x*x+22
    c.fillStyle=tint(c,x-12,o,x+13,o,...gold)
    c.fillRect(x-13,o,26,350)
    oval(c,x,o+56,23,23,tint(c,x-21,o,x+21,o,...gold),0,3)
    oval(c,x,o+56,15,15,'#091f2c',0,2,'#754d30')
    sparkle(c,x,o+56,10)
  }
  for(const [d,n] of [[0,24],[19,6],[112,10]])arc(c,top,bend,d,n)
}
