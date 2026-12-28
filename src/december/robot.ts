import {type C,type Set,type Point,bench,camera,locate,dissolve,line,pen,spot,rect,tint,bolt,brass,
  enamel,steel,halo,sparkle,indicator,paint,mix,ease,sat,track,specks,windowed,edge} from './stage.ts'
import {type Project,box,plane,lens,transform,seamless,faces} from './space.ts'
import {lab} from '../november/finale/lab.ts'

// One arm sets the block down, goes over the front and pushes the drawer
// shut with its open jaws. With all three drawers closed nothing in
// view gives the answer. A second arm has to remember it, take hold of the
// right handle and pull. Its jaws and that handle share a contact frame.
export const rest=136,pull=150
// The runners stop the drawer while its back is still behind the cabinet's
// face. Front, sides, floor and back stay one box at every distance.
export const reach=178,deep=214,mouth=3
// How far a front's face is ahead of `out`, and where the open jaws press on
// it, one on each side of the handle.
export const face=19,press=160
export function pose(t:number){
  const out=reach*(ease(.08,.8,t)-ease(1.72,2.21,t)+ease(4.03,4.63,t))
  const leave=ease(4.92,5.55,t)
  const drop=1-ease(.42,1.06,t)
  const store={
    x:track(t,[[0,96],[1.02,0],[2.26,0],[2.74,310]]),
    y:track(t,[[1.36,rest],[1.55,24],[1.6,24],[1.74,press],[2.22,press],[2.74,press-1110,-3400]])-560*drop,
    z:out+track(t,[[1.43,-86],[1.66,face+7]]),
    grip:1-.32*ease(1.27,1.43,t)
  }
  const touch=windowed(t,1.62,1.74,2.21,2.3)
  const down=ease(3.29,3.86,t)
  const seek={
    x:track(t,[[2.4,-300],[2.98,-235],[3.17,-229,60],[3.62,0]]),
    y:track(t,[[2.4,-1050],[2.98,-68],[3.29,-55]])+(pull+62)*down-1250*leave*leave,
    z:track(t,[[2.4,70],[3.3,84],[3.86,33]])+(t<3.9?0:out)+70*leave,
    grip:.24+.76*windowed(t,3.86,4.02,4.7,4.88)
  }
  return {out,store,touch,seek,recall:ease(3.05,3.3,t),fly:ease(5.16,6.52,t)}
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
const opening=(p:Project,x:number)=>plane(p,x-112,93,mouth,224,117)
// The outline of a box on screen. Its corners are already in order around
// any face, so the hull needs only a turn test.
export function outline(points:Point[]){
  const sorted=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  const half=(list:Point[])=>{
    const h:Point[]=[]
    for(const q of list){
      while(h.length>1){
        const [a,b]=h.slice(-2)
        if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])>0)break
        h.pop()
      }
      h.push(q)
    }
    return h.slice(0,-1)
  }
  return [...half(sorted),...half(sorted.reverse())]
}
// The drawer is always drawn whole. What you see of it is whatever shows
// through the opening, plus the length that has come out past the face.
function past(p:Project,x:number,out:number){
  const near=Math.max(mouth,out+10),q:Point[]=[]
  for(const u of [x-111,x+111])for(const v of [92,203])for(const d of [mouth,near])q.push(p(u,v,d))
  return [opening(p,x),outline(q)]
}
function through(c:C,shapes:Point[][],pass:()=>void){
  const path=new Path2D()
  for(const q of shapes){
    const area=q.reduce((n,[x,y],i)=>{const [u,v]=q[(i+1)%q.length];return n+x*v-u*y},0)
    ;(area<0?[...q].reverse():q).forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y))
    path.closePath()
  }
  c.save();c.clip(path);pass();c.restore()
}
// Five boards share their corners. Light falls off with distance back from
// the opening, so the far end goes into the dark before it goes out of view.
export function drawer(c:C,p:Project,i:number,out:number,inside?:()=>void){
  const x=i*235,z=out+10,back=z-deep
  through(c,past(p,x,out),()=>{
    pen(c,opening(p,x),'#17131c')
    box(c,p,x-100,102,back+14,200,99,14,wood,'#ffd38e','#553635')
    const floor=[p(x-100,179,z),p(x+100,179,z),p(x+100,179,back+14),p(x-100,179,back+14)]
    pen(c,floor,tint(c,...p(x,179,z),...p(x,179,back+14),'#8a4a2c','#6e3421','#54281f'))
    for(const u of [-50,0,50])line(c,p(x+u,179,z),p(x+u,179,back+14),1.4,'#4a231b88')
    for(const b of [-1,1]){
      const m=x+b*105
      box(c,p,m-5,102,z,10,99,deep,wood,'#fbd07f','#4a2c23')
    }
    // Where the boards meet, and under the lip of the cabinet.
    const seam=[p(x-100,179,back+14),p(x-100,179,z),p(x+100,179,z),p(x+100,179,back+14)]
    for(let j=0;j<4;j++)line(c,seam[j],seam[(j+1)%4],5,'#2a141466')
    const far=p(x,100,back),lip=p(x,100,mouth+30)
    if(Math.hypot(far[0]-lip[0],far[1]-lip[1])>1)
      pen(c,outline([mouth+30,back].flatMap(d=>[p(x-112,94,d),p(x+112,94,d),p(x-112,203,d),p(x+112,203,d)])),
        tint(c,...lip,...p(x,100,back+30),'#140d1500','#140d1594','#140d15e6'))
    inside?.()
  })
}
function front(c:C,p:Project,i:number,out:number,touch=0){
  const x=i*235,z=out+10
  const face=box(c,p,x-110,98,z+9,220,104,20,['#f1b869','#c47535','#8a482b'],'#ffc886','#452f2b',3)
  // Bead, screws and the shadow of the handle lie flat on the wood. They
  // narrow with it as the camera climbs over.
  if(faces(face)&&faces(plane(p,x-110,98,z+9,220,104))){
    pen(c,plane(p,x-100,107,z+9,200,85),null,2,'#f4b05b')
    const [a,b,,d]=plane(p,x-110,98,z+9,220,104)
    c.save();seamless(c,a,b,d,220,104)
    for(const u of [-88,88])bolt(c,110+u,pull-99,5,.8)
    spot(c,110,pull-98+19,72,25,'#2b1418c4','#2b141800')
    // The jaws of the first arm darken the wood they press on.
    if(touch>0)dissolve(c,touch,()=>{for(const a of [-80,80])spot(c,110+a+4,press-98-20,34,56,'#2b1418d8','#2b141800')})
    c.restore()
  }
  // All three handles match. A bar stands clear of each front on two posts,
  // with room for the jaws to close behind its ends.
  for(const a of [-1,1])box(c,p,x+a*25-7,pull-8,z+26,14,16,17,['#8f5a2f','#5c3623'],'#c08a4b','#3c2520',2)
  box(c,p,x-41,pull-13,z+38,82,26,14,['#fff0b9','#e0a452','#9a5c2c'],'#fff4c4','#6d3d24',2.6)
}
// The block's own shadow lies on the boards. It tightens as the block
// comes down and keeps to its footprint when the camera looks straight in.
function footprint(c:C,p:Project,x:number,z:number,height:number){
  const ink=1-sat(height/150)
  const [a,b,,d]=[[-99,-140],[99,-140],[99,58],[-99,58]].map(([u,v])=>p(u,178.5,z+v)) as Point[]
  dissolve(c,ink,()=>{
    c.save();seamless(c,a,b,d,198,198)
    const r=96+height*.2
    c.beginPath();c.rect(0,0,198,198);c.clip()
    spot(c,99+x+5,99,r,r,'#14080fe0','#14080fd0','#14080f8a','#14080f3d','#14080f12','#14080f00')
    c.restore()
    // A crack of dark under its edges holds it down on the wood.
    for(const e of [3,2,1])pen(c,([[-1,1],[1,1],[1,-1],[-1,-1]] as const).map(([u,v])=>
      p(x+u*(43+e),178.5,z-43+v*(43+e))),'#14080f55')
  })
}
// Dark at the feet, then softer as it runs towards us from the windows.
function grounded(c:C,p:Project,l:number,r:number,near:number,far:number,y:number,spread:number,ink:number){
  for(let i=0;i<24;i++){
    const u=i/23,d=spread*u*u
    const quad=[p(l-d*.34-3,y,far),p(r+d*.2+3,y,far),p(r+d*.13+3,y,near+d),p(l-d*.4-3,y,near+d)]
    dissolve(c,ink*.4*(1-u*.8),()=>pen(c,quad,'#120d17'))
  }
}
export function block(c:C,p:Project,x:number,y:number,z:number,glow:number){
  const f=box(c,p,x-43,y-43,z,86,86,86,['#ffa053','#ea522c','#982828','#702024'],'#ff9a50','#862327',2.5)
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
  const top=[p(x-43,y-43,z-86),p(x+43,y-43,z-86),p(x+43,y-43,z),p(x-43,y-43,z)]
  pen(c,[p(x-37,y-43,z-80),p(x+37,y-43,z-80),p(x+37,y-43,z-6),p(x-37,y-43,z-6)],null,1.2,'#ffe6b9a8')
  mark(top[0],top[1],top[3])
}
export function robot(s:Set){
  const {w,h,c,t,k,a}=s
  const {out,store,touch,seek,recall,fly}=pose(t)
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
  if(out>1)grounded(c,p,-112,112,out+30,10,240,38+out*.14,.14*ease(1,32,out))
  box(c,p,-380,221,14,760,19,248,['#976339','#ffda92','#794225'],'#b88240','#8a5d36',3)
  box(c,p,-374,62,2,748,165,220,['#13283a','#3a6072','#13273b'],'#598899','#142639',4)
  const z=out-43,held=t<1.35
  const y=held?Math.min(rest,store.y):rest,hanging=y<rest
  const glow=.62*(1-ease(1.2,1.9,t))+.85*ease(4.3,4.75,t)
  const lid=()=>{
    box(c,p,-382,53,13,764,40,253,['#213647','#40738a','#193646'],'#739797','#1a353c',3)
    for(let i=0;i<6;i++)line(c,p(-335+i*6,53,-58),p(-335+i*6,53,-126),3,'#344957')
    for(let i=0;i<6;i++)line(c,p(335-i*6,53,-58),p(335-i*6,53,-126),3,'#344957')
  }
  for(const i of [-1,1]){
    drawer(c,p,i,0)
    front(c,p,i,0)
  }
  drawer(c,p,0,out,()=>{
    footprint(c,p,held?store.x:0,z,rest-y)
    if(!hanging)block(c,p,0,y,z,glow)
  })
  // The lid overhangs the drawers and covers everything below it. Whatever
  // hangs from an arm is in front of the lid and behind the drawer's face.
  const clear=out>60
  if(!clear)front(c,p,0,out,touch)
  lid()
  if(hanging)block(c,p,store.x,y,z,glow)
  // Once it is over the front edge, the arm is on our side of the drawer.
  const over=store.z>out+face
  if(!over)gripper(c,p,store)
  if(clear)front(c,p,0,out,touch)
  if(over&&t<2.78)gripper(c,p,store)
  if(t>2.38&&t<5.56)gripper(c,p,seek,recall)
  c.restore()
  if(entry<1){
    const l=w*(1-entry)
    rect(c,l-36*k,0,72*k,h,0,tint(c,l-36*k,0,l+36*k,0,'#182231','#a66a3c','#ffd898','#5f483d','#111924'))
  }
}
