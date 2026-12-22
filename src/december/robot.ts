import {type C,type Set,bench,camera,locate,dissolve,line,pen,spot,rect,tint,oval,bolt,brass,
  enamel,steel,halo,sparkle,indicator,pearl,paint,mix,ease,track,specks,windowed,edge,TAU} from './stage.ts'
import {type Project,box,plane,lens,transform} from './space.ts'
import {lab} from '../november/finale/lab.ts'

// The jaw and the block share a contact frame from lift to touchdown.
// Follow the red cube high enough for the three drawers to leave view.
export function pose(t:number){
  const up=ease(1.43,2.78,t)-ease(3.29,4.85,t)
  const x=track(t,[[0,98],[.97,0],[1.54,0],[2.91,410,122],[3.29,430],[4.72,0]])
  const fly=ease(5.45,6.54,t)
  const z=230*ease(.08,.87,t)
  const y=116-750*up
  const extension=z*(1-windowed(t,1.85,2.27,3.82,4.46))*(1-ease(5.45,6.16,t))
  return {up,x,y,z,fly,extension,
    grip:windowed(t,1.04,1.34,4.89,5.24),
    wrist:y-482*(1-windowed(t,.46,1.07,5.13,5.77))}
}
function gripper(c:C,p:Project,x:number,y:number,z:number,shut:number){
  const [u,v]=p(x,y,z)
  const unit=(p(x+100,y,z)[0]-u)/100
  c.save();c.translate(u,v);c.scale(unit,unit)
  // Steel sleeve, twin guides and a flexible conduit.
  paint(c,'M-56 -124 C-177 -272 132 -352 30 -524 L23 -2000',null,22,edge)
  paint(c,'M-56 -124 C-177 -272 132 -352 30 -524 L23 -2000',null,13,'#5a4341')
  rect(c,-40,-1800,80,1650,8,tint(c,-40,0,40,0,'#122739','#42727b','#678d8c','#1c3546','#091526'),4,edge)
  for(const side of [-1,1]){
    const x=side*62
    rect(c,x-10,-1430,20,1295,10,tint(c,x-10,0,x+10,0,'#5f4a3c','#ffe3a6','#996032','#432e25'),3,edge)
    for(let i=0;i<3;i++)line(c,[x-10,-236-i*8],[x+10,-236-i*8],2,edge)
  }
  rect(c,-82,-206,164,28,8,brass(c,-206,-178),3,edge)
  rect(c,-93,-184,186,68,17,enamel(c,-184,-116),4,edge)
  rect(c,-81,-123,162,19,5,steel(c,-123,-105),3,edge)
  rect(c,-93,-144,186,10,2,'#11232c',2,'#082835')
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    const reach=60+37*(1-shut)
    const theta=Math.asin((reach-50)/75)
    for(const a of [45,66]){
      const X=a+reach-50,Y=-126+75*Math.cos(theta)
      line(c,[a,-126],[X,Y],24,edge);line(c,[a,-126],[X,Y],16,brass(c,-126,Y))
      line(c,[a-3,-126],[X-3,Y],3,'#fff3b7')
      bolt(c,a,-126,9,theta)
    }
    const sy=-126+75*Math.cos(theta)
    rect(c,reach-13,sy-12,42,82,11,enamel(c,sy,sy+72),3,edge)
    for(const a of [-5,16])bolt(c,reach+a,sy,7,theta+.62)
    rect(c,reach-17,sy+24,14,42,3,'#31323b',2,edge)
    for(let j=0;j<5;j++)line(c,[reach-15,sy+28+j*8],[reach-7,sy+28+j*8],2,'#998c72')
    c.restore()
  }
  for(const x of [-79,79])bolt(c,x,-166,6,.3*x)
  indicator(c,0,-152,13,.23+.77*shut)
  c.restore()
}
function drawer(c:C,p:Project,i:number,z:number,t:number){
  const x=i*235
  const wood=['#efb065','#ac6034','#603727']
  for(const b of [-1,1]){
    const m=x+b*103
    box(c,p,m-5,102,z,10,99,Math.min(z+2,196),wood,'#fbd07f','#4a2c23')
  }
  if(z>180)box(c,p,x-110,94,z-173,220,105,17,wood,'#ffd38e','#553635')
  pen(c,planeFloor(p,x-101,178,z-4,202,Math.min(173,z)),'#6e3421')
  if(!i){
    const {x:u,y:v}=pose(t)
    const contact=1-ease(0,153,112-v)
    const [h,j]=p(x,166,z-81)
    spot(c,h,j,84*contact+.4,25*contact+.4,'#1a1319f1','#18131a00')
    if(v>31){
      c.save()
      if(z<237){
        const low=(z-110)/128
        const clip=new Path2D()
        const ceiling=mix(p(0,99,13)[1],-130,ease(0,1,low))
        clip.rect(-240,ceiling,480,500)
        c.clip(clip)
      }
      block(c,p,u,v,z-43,t)
      c.restore()
    }
  }
  box(c,p,x-110,98,z+9,220,104,20,['#f1b869','#c47535','#8a482b'],'#ffc886','#452f2b',3)
  pen(c,plane(p,x-100,107,z+10,200,85),null,2,'#f4b05b')
  const [h,j]=p(x,150,z+10)
  const col=['#28757a','#903328','#39466a'][i+1]
  const A=p(x+64,150,z+10),r=(A[0]-h)/64
  c.save();c.translate(h,j);c.scale(r,r)
  for(let a=-1;a<=1;a+=2)bolt(c,88*a,-1,5,.8)
  rect(c,-53,-28,106,60,13,'#392126',2.7,edge)
  rect(c,-53,-30,106,60,13,brass(c,-30,30),2.7,edge)
  rect(c,-43,-23,86,45,7,col,2.2,'#442a26')
  if(i<0)oval(c,0,0,13,13,pearl)
  else if(i)pen(c,[[0,-15],[15,12],[-15,12]],pearl)
  else rect(c,-12,-12,24,24,2,pearl)
  if(!i)dissolve(c,windowed(t,4,4.25,4.85,5.06)+ease(5.42,6.46,t),()=>{
    halo(c,0,0,49,42)
    sparkle(c,0,0,12,.13)
  })
  c.restore()
}
function planeFloor(p:Project,x:number,y:number,z:number,w:number,d:number){
  return [p(x,y,z),p(x+w,y,z),p(x+w,y,z-d),p(x,y,z-d)]
}
export function block(c:C,p:Project,x:number,y:number,z:number,t:number){
  const f=box(c,p,x-43,y-43,z,86,86,86,['#ffa053','#ea522c','#982828','#702024'],'#ffba70','#862327',2.5)
  const m=p(x,y,z)
  // Edge bevels converge to the same vanishing points as the cube.
  pen(c,plane(p,x-37,y-37,z,74,74),null,1.2,'#ffd69988')
  const k=(f[1][0]-f[0][0])/86
  c.save();c.translate(...m);c.scale(k,k)
  const light=.3+.64*windowed(t,1.2,1.5,1.77,2.4)+.61*ease(4.85,5.22,t)
  for(const dir of [-1,1])for(let n=0;n<4;n++){
    c.save();c.rotate(n*TAU/4)
    line(c,[dir*10,24],[dir*10,38],1,'#ffbf7275');c.restore()
  }
  const star='M0 -25 Q2 -2 23 0 Q2 3 0 25 Q-3 2 -23 0 Q-3 -3 0 -25Z'
  paint(c,star,'#ffe692',1,'#ac421e')
  dissolve(c,light,()=>{halo(c,0,0,38,39);sparkle(c,0,0,23)})
  c.restore()
}
export function robot(s:Set){
  const {w,h,c,t,k,a}=s
  const r=pose(t),{x,y,z,up,fly}=r
  const entry=ease(-.04,.77,t)
  if(entry<1)lab(c,w,h,340+t,a)
  if(t<=0)return
  c.save()
  // A cabinet upright carries the camera past the November station.
  if(entry<1){c.beginPath();c.rect(w*(1-entry),0,w,h);c.clip()}
  const tilt=-.43+.25*up+.42*fly
  const p=lens(transform(.12-.17*ease(.1,5,t),tilt))
  const mark=t>5.32?p(0,150,r.extension+20):p(x,y,z-33)
  const zc=mix(1,1.45,up)+6.5*fly**2
  const tx=-mark[0]*(up+fly),ty=-mark[1]*(Math.sqrt(up)+fly)+up*27
  camera(s,1+.18*up,tx*.13,ty*.204)
  bench(s,'lab',.735,141,.54,1.26)
  c.restore()
  c.save()
  if(entry<1){c.beginPath();c.rect(w*(1-entry),0,w,h);c.clip()}
  locate(s,zc,tx*zc,ty*zc)
  specks(c,t)
  spot(c,-50,263,508,130,'#2e231abd','#1a162b00')
  spot(c,5,225,440,39,'#15161bbf','#291c1a00')
  spot(c,5,268,459,70,'#0b1d2bf2','#111d2700')
  box(c,p,-380,221,14,760,19,248,['#976339','#ffda92','#794225'],'#b88240','#8a5d36',3)
  box(c,p,-374,62,2,748,165,220,['#13283a','#3a6072','#13273b'],'#598899','#142639',4)
  box(c,p,-382,53,13,764,40,253,['#213647','#40738a','#193646'],'#739797','#1a353c',3)
  for(let i=0;i<6;i++)line(c,p(-335+i*6,53,-58),p(-335+i*6,53,-126),3,'#344957')
  for(let i=0;i<6;i++)line(c,p(335-i*6,53,-58),p(335-i*6,53,-126),3,'#344957')
  for(let i of [-1,1,0]){
    pen(c,plane(p,i*235-112,93,3,224,117),'#17131c')
    drawer(c,p,i,i?10:r.extension+10,t)
  }
  if(y<=31)block(c,p,x,y,z-33,t)
  gripper(c,p,x,r.wrist,z-33,r.grip)
  c.restore()
  if(entry<1){
    const l=w*(1-entry)
    rect(c,l-36*k,0,72*k,h,0,tint(c,l-36*k,0,l+36*k,0,'#182231','#a66a3c','#ffd898','#5f483d','#111924'))
  }
}
