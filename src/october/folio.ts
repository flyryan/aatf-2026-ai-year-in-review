import {type C,type Point,ease,mix,tint,paint,oval,spot,pulse,TAU} from '../overture/paint.ts'
import {alpha,at,edge,star,flecks,rand} from '../september/stage.ts'
import {desk,plane,delay,departure} from './leaf.ts'
import {lift} from './postcard.ts'
import {enter,polygon} from './studio.ts'
import {archive,binding,hall} from './archive.ts'
import {leave,axis,target,thickness,height as bookHeight,top} from './bindings.ts'
import {silk,center,rise} from './ribbons.ts'
import {marked} from './cases.ts'
import {atDesk} from './reader.ts'
import type {Shot} from './art.ts'

function front(c:C,angle:number){
  c.save()
  c.transform(Math.cos(angle),-1.14*Math.sin(angle),0,1,0,-8)
  const book=tint(c,-12,14,174,228,'#642216','#a0361b','#6a1f14','#501825')
  paint(c,'M0 0H172Q180 0 180 9V222Q180 231 172 231H0Z',book,2.41,'#311518')
  edge(c,[11,0],[11,231],3.2,'#391011')
  edge(c,[14,0],[14,231],1.35,'#cc843d')
  paint(c,'M18 17Q29 17 29 7H158Q158 21 172 21V209Q158 209 158 223H29Q29 210 18 210Z',
    null,1.2,'#f4b860')
  if(angle<=Math.PI*.5){
    c.translate(94,110)
    const gilt=tint(c,-52,-33,43,46,'#eaa650','#ffecb2','#d78635')
    for(let j=0;j<8;j++){
      c.rotate(TAU/8)
      paint(c,'M0 0Q-36 -30 0 -62Q35 -30 0 0Z',null,1.28,gilt)
      oval(c,0,-68,2.11,2.11,gilt)
    }
    oval(c,0,0,8,8,'#d29651')
    star(c,0,0,10)
    oval(c,0,0,50,50,'#ffffff00',0,1.14,gilt)
  }
  c.restore()
}

export const leaves=Array.from({length:4},(_,i)=>({from:183.9+i*.064,to:184.44+i*.052}))
function inside(c:C,i:number,t:number){
  const {from,to}=leaves[i]
  const u=ease(from,to,t)
  const wx=Math.cos(Math.PI*u)
  const bend=-30*Math.sin(Math.PI*u)
  c.save()
  c.translate(0,-7)
  const z=(v:number,y:number):Point=>[174*v*wx,y+bend*(3.71*v+Math.sin(Math.PI*v))]
  const sheet:Point[]=[]
  for(let j=0;j<=14;j++)sheet.push(z(j/14,5))
  for(let j=14;j>=0;j--)sheet.push(z(j/14,224))
  polygon(c,sheet,tint(c,0,0,wx*175,7,'#b58c59','#fff5cb','#fff9de','#e7cfa0'),1.27,'#885631')
  for(let j=0;j<21;j++){
    const a=18+9.15*j
    const f=rand(i*100+j)
    const p=new Path2D()
    for(let m=0;m<=12;m++)p.lineTo(...z(.11+m/12*(.54+.27*f),a))
    paint(c,p,null,j===0?5.2:1.86,j===0?'#86471e':'#71644aaf')
  }
  c.restore()
}

// Start on the actual red volume three tiers above ETH. The camera passes
// its gold rosette as it turns from spine to cover. The next set is
// already behind it when all four corners clear the viewport.
export const change=183.319,landing=183.83,coverRest=184.34
export function folioPose(w:number,h:number,t:number){
  const flight=ease(leave,change,t),land=ease(change,landing,t)
  const f=desk(w,h,t)
  const [X,Y]=at(f,625,627)
  const [sx,sy]=binding(w,h,t)
  const bookScale=w/hall(w,h,t).width
  const size=w/f.width
  const big=Math.max(w/158,h/204)*1.18
  const ratio=mix(.0015,1,ease(182.74,183.2,t))
  const fit=bookHeight/230
  const x=t<change?mix(sx+(thickness/2+90*ratio*fit)*bookScale,w/2,flight):mix(w/2,X,land)
  const y=t<change?mix(sy+(top-target+112*fit)*bookScale,h/2,flight):mix(h/2,Y,land)
  const unit=mix(mix(fit*bookScale,big,flight**3),size,land)
  return {f,x,y,unit,ratio,land,flight}
}
export const eth:Shot=(c,w,h,t,a,low)=>{
  if(t<change)archive(c,w,h,t,a,low)
  if(t<leave)return
  const {f,x,y,unit,ratio,land,flight}=folioPose(w,h,t)
  if(t>=change){
    enter(c,f,a.desk)
    atDesk(c,a,14.81+t-184.8,true)
    spot(c,614,641,238,56,'#201011db','#1e0b0b00')
    flecks(c,t,508,467,626,604,60)
    c.restore()
  }
  c.save()
  c.translate(x,y)
  c.scale(unit,unit)
  c.transform(plane.xx,land*plane.xy,plane.yx*land,mix(1,plane.yy,land),0,0)
  c.translate(-90*ratio,-112)
  const angle=Math.PI*ease(183.67,coverRest,t)
  if(flight<.94){
    const spine=-thickness*230/bookHeight*(1-flight)
    c.drawImage(marked(a.shelf),spine,0,-spine,230)
    c.save()
    c.translate(spine*.5,0);c.scale((1-flight)*230/bookHeight,230/bookHeight)
    silk(c,center,t,(x,y)=>[x-axis,y-top+rise],1)
    c.restore()
  }
  c.scale(ratio,1)
  paint(c,'M0 -2H180V236H0Z','#902e20',3,'#39150c')
  paint(c,'M3 0H177V229H3Z','#fff2ce',2,'#8e683d')
  for(let i=0;i<18;i++){
    const y=24+i*9
    if(i!==6&&i!==13)edge(c,[i===7||i===14?31:18,y],[i===5||i===12?96:134+29*rand(i),y],2.2,'#7056389e')
  }
  const flying=t-delay-departure
  if(land===1&&flying<0){
    // The printed leaf rests under the four turning pages. Draw it in
    // the same lens as the meadow, then return to the plane of the desk.
    c.restore()
    lift(c,w,h,t-delay)
    c.save()
    c.translate(x,y);c.scale(unit,unit)
    c.transform(plane.xx,plane.xy,plane.yx,plane.yy,0,0)
    c.translate(-90,-112)
  }
  if(flying>=0)alpha(c,ease(0,.12,flying)*(1-ease(.12,.6,flying)),()=>spot(c,88,136,134,186,'#471e11a1','#69371200'))
  // The cover is nearer than the sheets until it passes the line of sight.
  const over=angle<Math.PI*.76
  if(!over)front(c,angle)
  if(angle>.02)for(let i=0;i<leaves.length;i++)inside(c,i,t)
  if(over)front(c,angle)
  // The red marker stays with the volume as the leaf flies free.
  const ribbon=ease(184.23,184.63,t)
  if(ribbon>0){
    const sway=18*Math.sin(4*t)*Math.exp(-Math.max(0,t-184.53)*2)-7
    c.save()
    c.scale(1,ribbon)
    const path=new Path2D('M-5 -4Q-17 68 -9 145T'+(sway-5)+' 259l5 -9 6 9Q-1 201 1 139T5 -4Z')
    c.save();c.translate(3,5);paint(c,path,'#55271266');c.restore()
    paint(c,path,tint(c,0,0,0,260,'#670d0d','#ee5732','#cd2113','#97231d','#f95122'),1.15,'#5d1310')
    c.restore()
  }
  c.restore()
  if(land===1){
    const [x,y]=at(f,570,620)
    const glow=ease(183.75,184.42,t)*(1-ease(185.08,185.65,t))
    const r=unit*(.8+.21*pulse(t,184.27,.27))
    alpha(c,glow,()=>{
      c.globalCompositeOperation='screen'
      spot(c,x,y,195*r,112*r,'#ffdc8ddf','#ffba5000')
      star(c,x,y,24*r)
    })
    if(flying>=0)lift(c,w,h,t-delay)
  }
}
