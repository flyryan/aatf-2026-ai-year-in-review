import {type C,pulse,ease,mix,oval,paint,sheet,tint,type} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {check} from './printing.ts'

// Fractional inverse of the acceleration curve in the score. One impact
// opens the cascade. The final impact is exactly 3.75 seconds later.
export const mergeTime=(n:number)=>3.15+3.75*Math.log1p(250*(n-1)/999)/Math.log(251)
export function printed(t:number){
  const u=Math.max(0,Math.min(1,(t-3.15)/3.75))
  return Math.round(1+999*(251**u-1)/250)
}
export type Place={x:number,y:number,rank:number,at:number,style:number}

export function slots(tall:boolean):Place[]{
  const nx=tall?20:25,ny=1000/nx
  const cells=[]
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const x=i-Math.floor(nx/2),y=j-Math.floor(ny/2)
    const length=Math.hypot(x/nx,y/ny)
    cells.push({x:x*1.07,y:y*.658,score:length+.017*Math.sin(4*Math.atan2(y,x)+length*20)+.004*rand(i+19*j),style:(i*5+j)%4})
  }
  cells.sort((a,b)=>a.score-b.score)
  return cells.map(({x,y,style},i)=>({x,y,style,rank:i+1,at:mergeTime(i+1)}))
}
export const portrait=slots(true),landscape=slots(false)

export function lens(w:number,h:number,t:number){
  const mobile=w/h<1.12
  const a=mobile?20:25,b=1000/a
  const last=Math.min(w*(mobile?.839:.507)/(a*1.07+1.14),h*(mobile?.54:.824)/(b*.658+.85))
  const near=Math.min(w*(mobile?.815:.47),h*(mobile?1.03:.86))
  // A continuous pull reveals the real number of tickets. The lens brakes
  // just as the outside rows reach the edge of the case.
  let u=Math.min(1,Math.max(0,(t-2.98)/4.27))
  const blend=.172
  u=(u<blend?.5*u*u/blend:u>1-blend?1-blend-.5*(1-u)**2/blend:u-.5*blend)/(1-blend)
  const push=.942+.058*ease(0,2.62,t)
  const lift=ease(0,1,u)
  const size=near*push*Math.pow(last/near,u)
  const pitch=mix(.789,.245,lift)
  const spin=.329-.022*ease(0,2.3,t)-.365*lift
  const ox=w*(mobile?.5:.696+.012*lift)+size*(mobile?.535:0)*lift
  const oy=h*(mobile?.622+.011*lift:.636-.118*lift)+.329*size*lift
  const f=Math.max(w,h)*mix(9.5,1.79,lift)
  const a0=Math.cos(spin),a1=Math.sin(spin)
  const sy=Math.cos(pitch),sz=Math.sin(pitch)
  const project=(x:number,y:number,z=0)=>{
    const q=(x*a1+y*a0)
    const d=size/(1-(q*sz+z*sy)*size/f)
    return {x:ox+d*(x*a0-y*a1),y:oy+d*(q*sy-z*sz),d}
  }
  return {size,mobile,spin,lift,project,sy,sz,ox,oy,f}
}
export type View=ReturnType<typeof lens>

function ticket(art:HTMLImageElement,reviewed:boolean,modifier=0){
  const c=sheet(1200,730)
  c.lineJoin='round'
  const border=new Path2D('M95 9H1164L1191 36V696L1165 722H36L9 695V98Z')
  paint(c,border,'#f3d69f',9,'#55361c')
  c.save();c.clip(border)
  c.drawImage(art,0,0,1200,730)
  c.fillStyle=tint(c,68,0,1070,780,'#e5b565b3','#f6d9986a','#fff5ca59','#ebb56585')
  c.fillRect(0,0,1200,730)
  for(let i=0;i<22;i++){
    if(rand(17*i+.91*modifier)>.56&&i%3)continue
    for(const y of [49,646]){
      c.fillStyle='#b98a52'
      c.fillRect(137+45*i,y-2,23,36)
      c.fillStyle='#49301f'
      c.fillRect(137+45*i,y+2,23,32)
    }
  }
  paint(c,'M90 108V622M1119 106V625M95 223H1120M90 605H1118',null,3.7,'#935d358f')
  paint(c,'M52 326A23 23 0 1 1 52 372A23 23 0 1 1 52 326','#593922',3,'#be9466')
  // A typeset diff is illustrative. No invented Stripe code or IDs.
  type(c,'Pull request',135,193,69,'#34281e','700 Gotham')
  c.save();c.translate(1028,168)
  for(const [x,y] of [[-51,-31],[-51,34],[10,34]])oval(c,x,y,9,9,'#0000',0,7,'#604432')
  paint(c,'M-51 -19V23 M10 24V-6Q10 -28 -17 -28H-23M-10 -41L-25 -28L-10 -17',null,7,'#604432')
  c.restore()
  for(let j=0;j<7;j++){
    const y=256+47*j
    const hot=j===3||j===4,remove=j===3
    const ink=hot?(remove?'#a44428':'#315b44'):'#795942'
    if(hot){
      c.fillStyle=remove?'#b4341e1f':'#45977626'
      c.fillRect(100,y-15,984,44)
      paint(c,'M130 '+(y+7)+'h26'+(remove?'':'m-13 -13v26'),null,5,ink)
    }
    let x=186+([0,1,2,3,3,2,0][j])*28
    for(let k=0;k<5;k++){
      const width=34+rand(j*13+k+modifier)*86
      c.fillStyle=ink+(hot?'c5':'89')
      c.fillRect(x,y,width,14)
      x+=width+16
      if(x>940)break
    }
  }
  if(reviewed){
    c.save();c.translate(579,406);c.rotate(-.021)
    c.globalAlpha=.96
    const seal=new Path2D()
    seal.roundRect(-15,-114,536,230,14)
    paint(c,seal,'#ffedc3de',12,'#236046')
    check(c,55,0,2.7)
    type(c,'REVIEWED',118,25,73,'#20573c','900 Gotham','left',378)
    c.restore()
  }
  c.restore()
  return c.canvas
}

// The front of the drawer, rails and ticket corners share one projection.
// A rail is clipped before it reaches the near plane, including when the
// camera is close enough to see just a single code review.
function cabinet(c:C,v:View,wood:HTMLCanvasElement){
  const nx=v.mobile?20:25,ny=v.mobile?50:40
  const x0=-(Math.floor(nx/2)+.5)*1.07, y0=-(ny/2+.5)*.658
  const x1=x0+nx*1.07,y1=y0+ny*.658
  const limit=Math.max(c.canvas.width,c.canvas.height)*1.4/v.size
  const project=v.project
  const band=(l:number,r:number,back:number,front:number,z:number,color:string|CanvasGradient)=>{
    l=Math.max(l,-limit);r=Math.min(r,limit)
    back=Math.max(back,-limit);front=Math.min(front,limit)
    if(r<=l||front<=back)return
    const a=project(l,back,z),b=project(r,back,z)
    const d=project(l,front,z),e=project(r,front,z)
    if(Math.min(a.d,b.d,d.d,e.d)<0)return
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(e.x,e.y);c.lineTo(d.x,d.y)
    c.closePath()
    c.fillStyle=color;c.fill()
  }
  const frame=(a:number,b:number,col:string|CanvasGradient,z=.018)=>{
    band(x0-b,x1+b,y0-b,y0-a,z,col)
    band(x0-b,x1+b,y1+a,y1+b,z,col)
    band(x0-b,x0-a,y0-a,y1+a,z,col)
    band(x1+a,x1+b,y0-a,y1+a,z,col)
  }
  const {width:w,height:h}=c.canvas
  const brass=tint(c,0,h*.4,w,h*.65,'#733d1a','#ba8e49','#ffe7a7','#a46526','#ffdc8f','#7b431d')
  const varnish=tint(c,w*.38,0,w*.59,h,'#603a1a','#b46534','#ecaf63','#97532e','#593123')
  const enamel=tint(c,w*.47,0,w,h,'#272a20','#344939','#1e392e','#0b181b')
  // The slots show the grain of the same wood at a different scale.
  c.save()
  if(limit<Math.abs(x0)*.82&&limit<y1*.95){
    c.fillStyle='#39241e';c.fillRect(0,0,w,h)
  }else{
    const a=project(x0,y0),b=project(x1,y0),d=project(x1,y1),e=project(x0,y1)
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.lineTo(e.x,e.y)
    c.closePath();c.clip()
  }
  c.translate(v.ox,v.oy);c.scale(v.size,v.size*v.sy);c.rotate(v.spin)
  const sw=6.2,sh=4.1
  for(let i=Math.floor(-limit/sw);i<Math.ceil(limit/sw);i++)for(let j=Math.floor(-limit/sh);j<Math.ceil(limit/sh);j++){
    const flipX=i&1,flipY=j&1
    c.save()
    c.translate((i+flipX)*sw,(j+flipY)*sh)
    c.scale(flipX?-1:1,flipY?-1:1)
    c.drawImage(wood,wood.width*.281,wood.height*.41,wood.width*.59,wood.height*.52,0,0,sw+.02,sh+.02)
    c.restore()
  }
  c.fillStyle='#28160c7b';c.fillRect(-limit,-limit,2*limit,2*limit)
  c.restore()
  if(limit>Math.min(-x0,y1)-1){
    frame(0,1.01,'#2a1412',-.25)
    frame(0,.96,enamel)
    frame(.83,.876,brass)
    frame(.24,.67,varnish)
    frame(.27,.298,'#ffcd86')
    frame(.15,.245,brass)
    frame(0,.151,'#32180c')
    for(const [x,side] of [[x0,-1],[x1,1]])for(const [y,end] of [[y0,-1],[y1,1]]){
      const u=x+side*.795,q=y+end*.79
      band(Math.min(x-1.31*side,u),Math.max(x-1.31*side,u),Math.min(y+end*.136,q),Math.max(y+end*.136,q),.026,brass)
      band(Math.min(x+side*.136,u),Math.max(x+side*.136,u),Math.min(y-end*1.47,q),Math.max(y-end*1.47,q),.026,brass)
      for(const a of [-.95,.53]){
        const p=project(x+a*side,y+.43*end,.07)
        oval(c,p.x,p.y,Math.abs(p.d)*.088,Math.abs(p.d)*v.sy*.088,'#45301f')
      }
    }
  }
  for(let i=0;i<nx;i++){
    const x=x0+i*1.07
    if(Math.abs(x)>limit)continue
    const strong=i%5===0
    band(x-.028,x+.028,y0,y1,.008,'#22140e')
    band(x-.024,x+.014,y0,y1,.02,strong?brass:'#8f5a33')
    band(x-.004,x+.008,y0,y1,.02,'#ffe3979a')
  }
  for(let j=0;j<ny;j++){
    const y=y0+j*.658
    if(Math.abs(y)>limit)continue
    band(x0,x1,y-.033,y+.038,.012,'#24120ea2')
    band(x0,x1,y-.023,y+.014,.019,j%10?'#6b4428':brass)
    band(x0,x1,y-.014,y-.005,.02,'#ffd19166')
  }
}
export class Drawer {
  readonly first:HTMLCanvasElement
  readonly ink:HTMLCanvasElement
  readonly stack:HTMLCanvasElement[]=[]
  private wood:HTMLCanvasElement
  constructor(wood:HTMLImageElement,paper:HTMLImageElement){
    this.first=ticket(paper,false)
    this.ink=ticket(paper,true)
    for(let i=0;i<4;i++){
      const small=sheet(182,112)
      small.drawImage(i?ticket(paper,true,i):this.ink,0,0,182,112)
      this.stack.push(small.canvas)
    }
    const grain=sheet(768,432)
    grain.drawImage(wood,0,0,768,432)
    this.wood=grain.canvas
  }
  draw(c:C,v:View,t:number){
    const data=v.mobile?portrait:landscape
    cabinet(c,v,this.wood)
    const n=printed(t)
    for(const cell of data){
      const {rank,style,x,y,at}=cell
      if(rank!==1&&at>t+.245)break
      const clock=t-at
      const z=rank===1?0:1-ease(-.223,0,clock)
      const u=rank===1?1:ease(-.221,-.093,clock)
      const p=v.project(x,y-z*.21,.031+z*.21)
      if(p.d<=0||p.x<-.88*p.d||p.x>c.canvas.width+p.d||p.y<-p.d||p.y>c.canvas.height+p.d)continue
      const first=rank===1
      const sheet=first?(t>=2.633?this.ink:this.first):this.stack[style]
      const lift=1.31*z
      const s=p.d
      const cs=Math.cos(v.spin),sn=Math.sin(v.spin)
      const press=first?pulse(t,2.55,.051):pulse(t,at+.06,.046)
      c.save()
      c.globalAlpha*=u
      c.translate(p.x,p.y+s*.01*press)
      // Perspective derivative at the card center. This keeps the printed
      // rows aligned with their compartments when the camera is tilted.
      const f=v.f
      const l=(p.x-v.ox)*v.sz/f, m=(p.y-v.oy)*v.sz/f
      const size=first?1:.968
      c.transform((cs+l*sn)*s*size,sn*(v.sy+m)*s*size,(-sn+l*cs)*s*Math.cos(lift),
        s*(Math.cos(lift)*cs*(v.sy+m)+v.sz*Math.sin(lift)),0,0)
      c.fillStyle='#271510a8';c.fillRect(-.51,.258,1,.078)
      c.drawImage(sheet,-.501,-.304,1.002,.608)
      if(clock>=-.04&&clock<.39){
        c.globalCompositeOperation='screen'
        c.globalAlpha*=.54*ease(-.04,.075,clock)*(1-ease(.075,.39,clock))
        c.fillStyle=rank===n?'#ffe8ab':'#ffc367'
        c.fillRect(-.49,-.291,.976,.58)
      }
      c.restore()
    }
  }
}
