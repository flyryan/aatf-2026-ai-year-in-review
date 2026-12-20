import {type C,type Point,ease,mix,tint,paint,oval,spot,pulse,TAU} from '../overture/paint.ts'
import {alpha,at,edge,star,flecks,rand,rem} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {enter,room,polygon,bezier} from './studio.ts'
import {archive,binding,hall} from './archive.ts'
import {leave,axis,target,thickness,height as bookHeight,top} from './bindings.ts'
import {silk,center} from './ribbons.ts'
import {marked} from './cases.ts'
import {arcticFrame,curtainEdge} from './sky/aurora.ts'
import {atDesk} from './reader.ts'
import type {Shot} from './art.ts'

function desk(w:number,h:number,t:number){
  const zoom=travel(t,[[202.38,1.18],[203.92,1],[204.71,1.018],[206.93,1.34]])
  return room(w,h,609,421-117*ease(204.2,206.42,t),649,556,zoom,.705,.503,.623)
}
export function fabric(w:number,h:number,t:number,u:number):Point{
  const f=desk(w,h,t)
  const v=Math.min(1,Math.max(0,u))
  const [x,y]=bezier([572,619],[202,574],[518,258],[1031,156],v)
  const sway=Math.sin(v*Math.PI)
  return at(f,x-28*sway*Math.sin(22*v-4*t),y+sway*(54*Math.sin(14*v-3.97*t)))
}
// Keep the moving hem in world coordinates. The free end catches the
// light first, then the trailing edge rises off the book to meet it.
export function hem(w:number,h:number,t:number){
  const frame=arcticFrame(w,h,t).f
  return (p:number):Point=>{
    const [x,y]=fabric(w,h,t,p)
    const a=mix(514,937,p)
    const [tx,ty]=at(frame,a,curtainEdge(a,t)-11)
    const rise=ease(204.91-.41*p,205.91-.34*p,t)
    // Carry the bright point above Skunky's eyeline before it turns
    // right. Gravity gives way to the curtain's motion along its length.
    const loft=Math.min(.8*w,h)*ease(.15,.56,p)*(1-ease(.6,.96,p))*(1-ease(205.2,205.85,t))
    return [mix(x,tx,rise)-.074*loft,mix(y,ty,rise)-.199*loft]
  }
}

export function auroralSilk(c:C,w:number,h:number,t:number){
  const length=ease(203.91,205.81,t)
  if(!length||t>206.76)return
  const begin=ease(204.57,206.64,t)
  const scale=Math.min(w*.00092,h*.00152)
  const sky=ease(204.68,205.68,t)
  const path=hem(w,h,t)
  const point=(u:number,r:number):Point=>{
    const p=mix(begin,length,u)
    const [x,y]=path(p)
    const width=(8+5*Math.cos(17*p-3*t))*(1-sky)+sky*(24+14*Math.sin(25*p-3*t))
    const edge=r*scale*width*Math.max(0,Math.sin(Math.PI*u))**.69*Math.min(1,length*6)
    return [x+edge*(.52-.37*sky),y-edge]
  }
  const edgeColor=tint(c,0,h*.83,0,.16*h,'#d84f18','#ffd574','#f8ffd2','#93ffde','#71fde1')
  alpha(c,(1-ease(205.48,206.55,t))*.96,()=>{
    c.globalCompositeOperation='screen'
    // Separate strands of silk soften into vertical rays of the aurora.
    for(const [r,tone] of [[-.31,'#d230168e'],[.11,'#ffab5470'],[.44,'#ffc4649f'],[1,'#fff4c33d']] as const){
      const upper=r+.56+sky*.27
      const line:Point[]=[]
      for(let j=0;j<=112;j++)line.push(point(j/112,r))
      for(let j=112;j>=0;j--)line.push(point(j/112,upper))
      const colour=tint(c,0,h*.83,0,h*.28,tone,'#ffc77560','#65ffd853',r>.35?'#6973d81b':'#4ffbda5a')
      polygon(c,line,colour)
    }
    const line=new Path2D()
    for(let i=0;i<=112;i++)line.lineTo(...point(i/112,0))
    paint(c,line,null,2.36*scale,edgeColor)
    const [X,Y]=path(length)
    star(c,X,Y,scale*(7+6*(1-sky))*ease(.04,.27,length))
    for(let j=1;j<=62;j++){
      const phase=rem(t*.48+rand(j))
      const [x,y]=point(phase,rand(j*83)*1.85-.34)
      const r=scale*Math.sin(phase*Math.PI)*(.78+.8*rand(j+7))*ease(0,.18,length)
      oval(c,x,y,r,r,'#fffeedbe')
    }
  })
}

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

export const leaves=Array.from({length:4},(_,i)=>({from:203.54+i*.064,to:204.08+i*.052}))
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

// Start on the actual red volume at (524, 488). The camera passes
// its gold rosette as it turns from spine to cover. The next set is
// already behind it when all four corners clear the viewport.
export const change=202.959,landing=203.47,coverRest=203.98
export function folioPose(w:number,h:number,t:number){
  const flight=ease(leave,change,t),land=ease(change,landing,t)
  const f=desk(w,h,t)
  const [X,Y]=at(f,625,627)
  const [sx,sy]=binding(w,h,t)
  const bookScale=w/hall(w,h,t).width
  const size=w/f.width
  const big=Math.max(w/158,h/204)*1.18
  const ratio=mix(.0015,1,ease(202.38,202.84,t))
  const fit=bookHeight/230
  const x=t<change?mix(sx+(thickness/2+90*ratio*fit)*bookScale,w/2,flight):mix(w/2,X,land)
  const y=t<change?mix(sy+(top-target+112*fit)*bookScale,h/2,flight):mix(h/2,Y,land)
  const unit=mix(mix(fit*bookScale,big,flight**3),size,land)
  return {f,x,y,unit,ratio,land,flight}
}
export const bookmarks:Shot=(c,w,h,t,a,low)=>{
  if(t<change)archive(c,w,h,t,a,low)
  const {f,x,y,unit,ratio,land,flight}=folioPose(w,h,t)
  if(t<leave)return
  if(t>=change){
    enter(c,f,a.desk)
    const read=t>204.44
    atDesk(c,a,read?14.81+t-204.44:t,read)
    spot(c,614,641,238,56,'#201011db','#1e0b0b00')
    flecks(c,t,508,467,626,604,60)
    c.restore()
  }
  c.save()
  c.translate(x,y)
  c.scale(unit,unit)
  c.transform(1,land*.14,-.342*land,1-.653*land,0,0)
  c.translate(-90*ratio,-112)
  const angle=Math.PI*ease(203.31,coverRest,t)
  if(flight<.94){
    const spine=-thickness*230/bookHeight*(1-flight)
    c.drawImage(marked(a.shelf),spine,0,-spine,230)
    c.save()
    c.translate(spine*.5,0);c.scale((1-flight)*230/bookHeight,230/bookHeight)
    silk(c,center,t,(x,y)=>[x-axis,y-top],1)
    c.restore()
  }
  c.scale(ratio,1)
  paint(c,'M0 -2H180V236H0Z','#902e20',3,'#39150c')
  paint(c,'M3 0H177V229H3Z','#fff2ce',2,'#8e683d')
  for(let i=0;i<18;i++)edge(c,[18,24+i*9],[122+28*rand(i),24+i*9],2.44,'#85664596')
  // The cover is nearer than the sheets until it passes the line of sight.
  const over=angle<Math.PI*.76
  if(!over)front(c,angle)
  if(angle>.02)for(let i=0;i<leaves.length;i++)inside(c,i,t)
  if(over)front(c,angle)
  c.restore()
  if(land===1){
    const [x,y]=at(f,570,620)
    const glow=ease(203.39,204.06,t)
    const r=unit*(.8+.21*pulse(t,203.91,.27))
    alpha(c,glow,()=>{
      c.globalCompositeOperation='screen'
      spot(c,x,y,195*r,112*r,'#ffdc8ddf','#ffba5000')
      star(c,x,y,24*r)
    })
  }
}
