import {type C,type Set,type Point,bench,camera,locate,dissolve,line,pen,spot,rect,tint,bolt,brass,
  enamel,steel,halo,sparkle,indicator,paint,mix,ease,track,specks,windowed,edge} from './stage.ts'
import {type Project,box,plane,lens,transform,seamless} from './space.ts'
import {lab} from '../november/finale/lab.ts'

// One arm shuts the block away. With all three drawers closed nothing in
// view gives the answer. A second arm has to remember it, take hold of the
// right handle and pull. Its jaws and that handle share a contact frame.
export const rest=136,pull=150
export function pose(t:number){
  const away=ease(1.5,2.62,t)
  const out=235*(ease(.08,.8,t)-ease(1.72,2.21,t)+ease(4.03,4.63,t))
  const leave=ease(4.92,5.55,t)
  const drop=1-ease(.42,1.06,t)
  const store={
    x:track(t,[[0,96],[1.02,0],[1.5,0],[2.62,310]]),
    y:rest-560*drop-1080*away*away,z:out-86,
    grip:1-.32*ease(1.27,1.43,t)-.5*away
  }
  const down=ease(3.29,3.86,t)
  const seek={
    x:track(t,[[2.4,-300],[2.98,-235],[3.17,-229,60],[3.62,0]]),
    y:track(t,[[2.4,-1050],[2.98,-68],[3.29,-55]])+(pull+62)*down-1250*leave*leave,
    z:track(t,[[2.4,70],[3.3,84],[3.86,33]])+(t<3.9?0:out)+70*leave,
    grip:.24+.76*windowed(t,3.86,4.02,4.7,4.88)
  }
  return {out,store,seek,recall:ease(3.05,3.3,t),fly:ease(5.16,6.52,t)}
}
function gripper(c:C,p:Project,{x,y,z,grip:shut}:{x:number,y:number,z:number,grip:number},recall=-1){
  const [u,v]=p(x,y,z)
  const unit=(p(x+100,y,z)[0]-u)/100
  c.save();c.translate(u,v);c.scale(unit,unit)
  // The arm that hides the block wears oxide red. The one that has to
  // find it is blue, with a readout for the three drawers on its wrist.
  const coat=(y:number,end:number)=>recall<0?
    tint(c,0,y,0,end,'#38171a','#a3553d','#7b3529','#4a1f20','#251419'):enamel(c,y,end)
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
  rect(c,-93,-184,186,68,17,coat(-184,-116),4,edge)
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
    rect(c,reach-13,sy-12,42,82,11,coat(sy,sy+72),3,edge)
    for(const a of [-5,16])bolt(c,reach+a,sy,7,theta+.62)
    rect(c,reach-17,sy+24,14,42,3,'#31323b',2,edge)
    for(let j=0;j<5;j++)line(c,[reach-15,sy+28+j*8],[reach-7,sy+28+j*8],2,'#998c72')
    c.restore()
  }
  for(const x of [-79,79])bolt(c,x,-166,6,.3*x)
  if(recall<0)indicator(c,0,-152,13,.23+.77*shut)
  else{
    rect(c,-68,-176,136,45,8,'#071722',3,'#d6a65a')
    for(let i=-1;i<2;i++){
      const u=i*42
      rect(c,u-17,-170,34,33,4,'#173543',1.8,'#54828a')
      line(c,[u-8,-149],[u+8,-149],3.4,'#6d989a')
      if(!i)dissolve(c,recall,()=>{
        rect(c,u-17,-170,34,33,4,tint(c,u,-170,u,-137,'#ff9a4f','#d4431f'),1.8,'#ffd698')
        sparkle(c,u,-153.5,12,0,'#fff3bd')
        halo(c,u,-153,44,39,'rose')
      })
    }
  }
  c.restore()
}
const wood=['#efb065','#ac6034','#603727']
function drawer(c:C,p:Project,i:number,out:number,inside?:()=>void){
  const x=i*235,z=out+10
  for(const b of [-1,1]){
    const m=x+b*103
    box(c,p,m-5,102,z,10,99,Math.min(z+2,196),wood,'#fbd07f','#4a2c23')
  }
  if(z>180)box(c,p,x-110,94,z-173,220,105,17,wood,'#ffd38e','#553635')
  pen(c,planeFloor(p,x-101,178,z-4,202,Math.min(173,z)),'#6e3421')
  inside?.()
  box(c,p,x-110,98,z+9,220,104,20,['#f1b869','#c47535','#8a482b'],'#ffc886','#452f2b',3)
  pen(c,plane(p,x-100,107,z+10,200,85),null,2,'#f4b05b')
  // All three faces match. A bar stands clear of each on two posts, with
  // room for the jaws to close behind its ends.
  const [h,j]=p(x,pull,z+10),r=(p(x+64,pull,z+10)[0]-h)/64
  c.save();c.translate(h,j);c.scale(r,r)
  for(const a of [-1,1])bolt(c,88*a,-1,5,.8)
  spot(c,0,19,72,25,'#2b1418c4','#2b141800')
  c.restore()
  for(const a of [-1,1])box(c,p,x+a*25-7,pull-8,z+26,14,16,17,['#8f5a2f','#5c3623'],'#c08a4b','#3c2520',2)
  box(c,p,x-41,pull-13,z+38,82,26,14,['#fff0b9','#e0a452','#9a5c2c'],'#fff4c4','#6d3d24',2.6)
}
// Dark at the feet, then softer as it runs towards us from the windows.
function grounded(c:C,p:Project,l:number,r:number,near:number,far:number,y:number,reach:number,ink:number){
  for(let i=0;i<9;i++){
    const u=i/8,d=reach*u*u
    const quad=[p(l-d*.34-3,y,far),p(r+d*.2+3,y,far),p(r+d*.13+3,y,near+d),p(l-d*.4-3,y,near+d)]
    dissolve(c,ink*(1-u*.8),()=>pen(c,quad,'#120d17'))
  }
}
function planeFloor(p:Project,x:number,y:number,z:number,w:number,d:number){
  return [p(x,y,z),p(x+w,y,z),p(x+w,y,z-d),p(x,y,z-d)]
}
export function block(c:C,p:Project,x:number,y:number,z:number,glow:number,d=86){
  const f=box(c,p,x-43,y-43,z,86,86,d,['#ffa053','#ea522c','#982828','#702024'],'#ff9a50','#862327',2.5)
  // Edge bevels converge to the same vanishing points as the cube.
  pen(c,plane(p,x-37,y-37,z,74,74),null,1.2,'#ffd69988')
  const star='M0 -25 Q2 -2 23 0 Q2 3 0 25 Q-3 2 -23 0 Q-3 -3 0 -25Z'
  const mark=(a:Point,b:Point,e:Point)=>{
    c.save();seamless(c,a,b,e,86,86);c.translate(43,43)
    paint(c,star,'#ffe692',1,'#ac421e')
    dissolve(c,glow,()=>{halo(c,0,0,38,39);sparkle(c,0,0,23)})
    c.restore()
  }
  mark(f[0],f[1],f[3])
  if(d<86)return
  const top=[p(x-43,y-43,z-86),p(x+43,y-43,z-86),p(x+43,y-43,z),p(x-43,y-43,z)]
  pen(c,[p(x-37,y-43,z-80),p(x+37,y-43,z-80),p(x+37,y-43,z-6),p(x-37,y-43,z-6)],null,1.2,'#ffe6b9a8')
  mark(top[0],top[1],top[3])
}
export function robot(s:Set){
  const {w,h,c,t,k,a}=s
  const {out,store,seek,recall,fly}=pose(t)
  const entry=ease(-.04,.77,t)
  if(entry<1)lab(c,w,h,340+t,a)
  if(t<=0)return
  c.save()
  // A cabinet upright carries the camera past the November station.
  if(entry<1){c.beginPath();c.rect(w*(1-entry),0,w,h);c.clip()}
  // Look down into the open drawer until the top of the block is square
  // to the lens. The first processor in orbit is waiting behind it.
  const p=lens(transform((.12-.2*ease(.1,5.3,t))*(1-fly),mix(-.47,-1.5,fly)))
  const mark=p(0,rest-43,out-86)
  const zc=Math.exp(mix(.03*ease(.4,5,t),1.36,fly))
  const tx=-mark[0]*fly,ty=-34*(1-fly)-mark[1]*fly
  camera(s,zc**.55,tx*.13,-330*fly)
  bench(s,'lab',.735,107,.54,1.26)
  c.restore()
  c.save()
  if(entry<1){c.beginPath();c.rect(w*(1-entry),0,w,h);c.clip()}
  locate(s,zc,tx*zc,ty*zc)
  specks(c,t)
  grounded(c,p,-380,380,14,-234,240,104,.25)
  if(out>1)grounded(c,p,-112,112,out+30,10,240,38+out*.14,.14)
  box(c,p,-380,221,14,760,19,248,['#976339','#ffda92','#794225'],'#b88240','#8a5d36',3)
  box(c,p,-374,62,2,748,165,220,['#13283a','#3a6072','#13273b'],'#598899','#142639',4)
  box(c,p,-382,53,13,764,40,253,['#213647','#40738a','#193646'],'#739797','#1a353c',3)
  for(let i=0;i<6;i++)line(c,p(-335+i*6,53,-58),p(-335+i*6,53,-126),3,'#344957')
  for(let i=0;i<6;i++)line(c,p(335-i*6,53,-58),p(335-i*6,53,-126),3,'#344957')
  const front=out-43,held=t<1.35
  const glow=.62*(1-ease(1.2,1.9,t))+.85*ease(4.3,4.75,t)
  for(const i of [-1,1,0]){
    const opening=plane(p,i*235-112,93,3,224,117)
    pen(c,opening,'#17131c')
    drawer(c,p,i,i?0:out,i?undefined:()=>{
      const y=held?Math.min(rest,store.y):rest
      const [u,v]=p(0,177,front-43)
      const contact=1-ease(0,140,rest-y)
      spot(c,u,v,92*contact+.4,35*contact+.4,'#1a1319f1','#18131a00')
      if(front<=88){
        // The lip of the cabinet hides whatever has gone back past it.
        c.save()
        const slot=new Path2D()
        opening.forEach(q=>slot.lineTo(...q));slot.closePath();c.clip(slot)
        if(front>-120)block(c,p,0,y,Math.min(front,2),glow,Math.min(front,2)-front+86)
        c.restore()
        if(front>4)block(c,p,0,y,front,glow,front-2)
      }else block(c,p,held?store.x:0,y,front,glow)
      if(t<2.75)gripper(c,p,store)
    })
  }
  if(t>2.38&&t<5.56)gripper(c,p,seek,recall)
  c.restore()
  if(entry<1){
    const l=w*(1-entry)
    rect(c,l-36*k,0,72*k,h,0,tint(c,l-36*k,0,l+36*k,0,'#182231','#a66a3c','#ffd898','#5f483d','#111924'))
  }
}
