import {type C,type Ink,type Point,TAU,ease,mix,paint,tint} from '../../overture/paint.ts'
import {edge,ink,line,path,poly} from './stage.ts'

// x follows the belt, d runs towards its near edge, h is height above
// the pocket floor. One pinhole lens sees everything from rail to jaw.
export const floor=475
export function stationLens(t:number,focus:number){
  const rise=ease(45.59,46.96,t)
  const pitch=mix(.58,Math.PI/2,rise),yaw=-.158*(1-rise)
  const sx=Math.sin(yaw),cx=Math.cos(yaw),sy=Math.sin(pitch),cy=Math.cos(pitch)
  const distance=1670
  const depth=(x:number,d:number)=>(x-focus)*sx+d*cx
  const scale=(x:number,d:number,h:number)=>distance/(distance-depth(x,d)*cy-h*sy)
  // The held part starts at exactly the test piece's mark. The fixture
  // rim ends in the plane of the next shot's three-panel stationery.
  const base=floor+54*(cy*scale(focus,0,54)-1)*(1-rise)
  function project(x:number,d:number,h:number):Point{
    const k=scale(x,d,h)
    return [focus+k*((x-focus)*cx-d*sx),base+k*(depth(x,d)*sy-h*cy)]
  }
  return {project,scale,rise,principal:[focus,base] as Point,distance}
}
export type Project=ReturnType<typeof stationLens>['project']
export const local=(p:Project,x:number,d:number,h:number):Project=>
  (u,v,w)=>p(x+u,d+v,h+w)
export const panel=(x:number,d:number,w:number,b:number,r=0):Point[]=>r?
  [[x+r,d],[x+w-r,d],[x+w,d+r],[x+w,d+b-r],[x+w-r,d+b],[x+r,d+b],[x,d+b-r],[x,d+r]]:
  [[x,d],[x+w,d],[x+w,d+b],[x,d+b]]

function circle(x:number,d:number,r:number,n=36):Point[]{
  return Array.from({length:n},(_,i)=>[x+Math.cos(i*TAU/n)*r,d+Math.sin(i*TAU/n)*r])
}
export function face(c:C,p:Project,profile:Point[],h:number,fill:Ink,pen=0,color:Ink=ink){
  const shape=path(profile.map(([x,d])=>p(x,d,h)),true)
  paint(c,shape,fill,pen,color)
  return shape
}
export function finish(c:C,p:Project,x:number,d:number,w:number,b:number,h:number,...colors:string[]){
  return tint(c,...p(x,d,h),...p(x+w,d+b,h),...colors)
}

function facing([x,y]:Point,[u,v]:Point,[s,t]:Point){
  return (u-x)*(t-y)-(v-y)*(s-x)>0
}

// Extrude a clockwise profile between two physical levels. Collect each
// continuous visible wall into one path, so the bearing has no tessellation
// seams and no new outlines pop into existence near the vertical view.
export function solid(c:C,p:Project,profile:Point[],lo:number,hi:number,top:Ink,wall:Ink,pen=1.2){
  const a=profile.map(([x,d])=>p(x,d,lo)),b=profile.map(([x,d])=>p(x,d,hi))
  const n=a.length
  const visible=a.map((v,i)=>facing(v,a[(i+1)%n],b[i]))
  const start=visible.indexOf(false)
  for(let k=1;k<=n;k++){
    const i=(start+k)%n
    if(!visible[i])continue
    const lower=[a[i]],upper=[b[i]]
    do{
      k++
      const j=(start+k)%n
      lower.push(a[j]);upper.push(b[j])
    }while(k<=n&&visible[(start+k)%n])
    poly(c,[...lower,...upper.reverse()],wall,pen)
  }
  poly(c,b,top,pen)
}

const steel=['#79899a','#c2cdd0','#f6edcf','#b7c4c8','#78899b']
const edgeSteel=['#2d3946','#71808d','#304050','#839098','#253141']
const bronze=['#804128','#f6ba6c','#fff1b9','#cf8a42','#94542d']
function bore(c:C,p:Project,x:number,d:number,h:number,r:number,deep:number){
  const lip=circle(x,d,r,r>10?40:20)
  c.save()
  const hole=face(c,p,lip,h,finish(c,p,x-r,d,2*r,0,h,...edgeSteel),.95,'#23303c')
  c.clip(hole)
  face(c,p,lip,h-deep,'#0b1924',.96,'#98a5a7')
  c.restore()
  line(c,lip.slice(1,Math.ceil(lip.length/2)).map(([u,v])=>p(u,v,h)),.99,'#fff2cb')
}

// A cast bearing carrier. The two central flats, locating holes, boss
// and ribs are the same geometry in the hand and in all three pockets.
export const flat=48
export const casting:Point[]=[
  [-26,-74],[26,-74],[36,-64],[36,-35],[flat,-20],[flat,20],
  [36,35],[36,64],[26,74],[-26,74],[-36,64],[-36,35],[-flat,20],[-flat,-20],[-36,-35],[-36,-64]
]
const foot=circle(0,0,38,44),hub=circle(0,0,34,44),race=circle(0,0,26,44)
export function carrier(c:C,p:Project){
  const metal=finish(c,p,-45,-47,96,61,17,...steel)
  const side=finish(c,p,-50,0,100,0,9,...edgeSteel)
  solid(c,p,casting,0,18,metal,side,1.48)
  line(c,casting.slice(5,12).map(([x,d])=>p(x,d,18)),1.19,'#fff6da')
  for(const dir of [-1,1]){
    const end:Project=(x,d,h)=>p(dir*x,dir*d,h)
    const shelf=panel(-31,44,62,25,6)
    face(c,end,shelf,18,'#596979',1,'#f9edcd')
    face(c,end,panel(-29,45,58,21,5),18,metal)
    for(const x of [-19,19]){
      face(c,end,circle(x,56,9.4,20),18,'#939c9d',1,'#fff2ce')
      bore(c,end,x,56,18,6.3,4.5)
      solid(c,end,panel(x-3,22,6,22,1.5),18,23,metal,side,.83)
    }
    edge(c,end(0,44,18),end(0,64,18),1.3,'#788996')
  }
  solid(c,p,foot,18,22,'#5d6d76','#31424e',1.04)
  solid(c,p,hub,22,34,finish(c,p,-33,-16,65,27,34,...steel),side)
  solid(c,p,race,34,36,finish(c,p,-26,-8,51,21,36,...bronze),'#724221',.99)
  bore(c,p,0,0,36,19.8,12)
  line(c,hub.slice(21,33).map(([x,d])=>p(x,d,34)),1.6,'#fff9d6')
}

// The tread is continuous. The screws travel with the slats, while the
// guides and the service walkway stay bolted to the floor.
function bolt(c:C,p:Project,x:number,d:number,h:number,r:number){
  face(c,p,circle(x,d,r,8),h,'#c7a673',.8)
  edge(c,p(x-r*.61,d-r*.24,h),p(x+r*.61,d+r*.24,h),.98,'#4c3527')
}

export function walkway(c:C,p:Project){
  const left=-2700,span=4800
  const surface=finish(c,p,540,-884,0,1910,-500,'#10202b','#3e505a','#1b2834','#3f4d58','#182637')
  face(c,p,panel(left,-884,span,1910),-500,surface)
  // The service deck continues under the line. A low steel curb at
  // its back edge separates the work bay from the distant car bodies.
  for(const d of [-383,-352,348,379]){
    edgeLine(c,p,d,-500,3.78,'#bd9055')
  }
  for(let i=-10;i<12;i++){
    const x=i*177
    line(c,[p(x,-884,-500),p(x,1026,-500)],2.5,'#151c27')
    line(c,[p(x+2,-884,-500),p(x+2,1026,-500)],1,'#65747a')
    for(const dir of [-1,1]){
      const d=dir*311
      for(const dx of [18,159])bolt(c,p,x+dx,d,-500,3.8)
      face(c,p,panel(x+37,d-12,103,24,3),-500,'#293642',1.24,'#16232d')
      for(let j=0;j<11;j++)edge(c,p(x+46+j*8.4,d-6,-500),p(x+43+j*8.4,d+6,-500),3.26,'#121e29')
    }
  }
  solid(c,p,panel(-2700,-884,4800,24),-500,-469,'#788084','#263744',1.64)
  edgeLine(c,p,-860,-478,2.2,'#bf945a')
  edgeLine(c,p,-851,-500,8,'#10192188')
}
function edgeLine(c:C,p:Project,d:number,h:number,width:number,color:Ink){
  edge(c,p(-2700,d,h),p(2100,d,h),width,color)
}

export function belt(c:C,p:Project,moving:number){
  const tread=local(p,moving,0,-23)
  const left=-1550,width=2950
  face(c,tread,panel(left,-149,width,298),-.4,'#0e1b26')
  for(let i=-33;i<=22;i++){
    const x=i*42
    const slat=finish(c,tread,x,0,40,0,0,'#4f606b','#405361','#2a3948','#33404e')
    face(c,tread,panel(x,-144,40,288,3),0,slat,1.1)
    edge(c,tread(x+2,-142,0),tread(x+2,142,0),1.3,'#95a3a6')
    for(const d of [-122,122])bolt(c,tread,x+20,d,0,3.91)
  }
  // The front fascia is vertical. Its top and the outer lip meet at the
  // very same edge, even when the camera can no longer see the front.
  const front=158
  const wall=tint(c,...p(0,front,-18),...p(0,front,-164),'#182330','#364452','#1b2733','#0d1c2b')
  const skirt=[p(-2100,front,-23),p(2050,front,-23),p(2050,front,-500),p(-2100,front,-500)] as Point[]
  if(facing(skirt[0],skirt[1],skirt[2])){
    poly(c,skirt,wall,1.6)
    for(let i=-9;i<10;i++){
      const x=i*166
      edge(c,p(x,front,-37),p(x,front,-495),2.2,'#121b24')
      edge(c,p(x+2,front,-37),p(x+2,front,-495),1,'#637079')
      edge(c,p(x+22,front,-50),p(x+144,front,-50),2.2,'#cda869')
    }
  }
  for(const d of [-158,139]){
    const [x,y]=p(500,d,-11),[u,v]=p(700,d,-11)
    const thickness=p(500,d+19,-11)[1]-y
    const chrome=tint(c,x,y,x-thickness*(v-y)/(u-x),y+thickness,'#a5b2b7','#e1e3d8','#77858f','#2b3946')
    solid(c,p,panel(-2100,d,4150,19),-35,-11,chrome,'#2f414d',1.54)
    edgeLine(c,p,d+2,-11,1.3,'#fff3cc')
  }
}

const fixture=panel(-182,-108,364,216,11)
const pocket=panel(-52,-86,104,172,9)
export function tray(c:C,p:Project){
  face(c,local(p,6,10,0),fixture,-23,'#0a101aa6')
  solid(c,p,fixture,-23,0,finish(c,p,-164,-94,336,208,0,'#6c7a83','#2c414e','#5a6d76'),
    finish(c,p,-178,0,356,0,-16,'#455767','#1b2b35','#506070','#172735'),1.96)
  edge(c,p(-167,106,0),p(167,106,0),2.37,'#d3a468')
  face(c,p,panel(-174,-101,348,202,8),0,'#1c303c',1.58,'#c5a468')
  for(const x of [-111,0,111]){
    const q=local(p,x,0,0)
    face(c,q,pocket,0,'#0c1923',1.95,'#556876')
    face(c,q,casting,0,'#223741',1.42,'#040d14')
    for(const dir of [-1,1]){
      face(c,q,panel(-24,dir*86-2.9,48,5.8,1.2),0,'#dba95f',1.13)
      for(const dx of [-44,44])bolt(c,q,dx,dir*93,0,2.87)
    }
  }
}
