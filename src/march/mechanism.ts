import {type C,type Point,type Ink,TAU,oval,spot,tint,paint,ease} from '../overture/paint.ts'
import {ground,approach,legs,foreshorten,cx,cy,span,bearing,pointAt,type Performance} from './route.ts'
import {glass} from './marble.ts'

const edge='#3e2418'
const brass=(c:C,r=75)=>tint(c,-r*.68,-r,r*.44,r,'#7d4723','#edba63','#ffec94','#d48e35','#8c4d26','#f7bc54')
const track=(sections:Point[][])=>{
  const p=new Path2D()
  p.moveTo(...ground(sections[0][0]))
  for(const seg of sections){
    const q=seg.map(ground)
    p.bezierCurveTo(...q[1],...q[2],...q[3])
  }
  return p
}
let left:Path2D,right:Path2D,shaft:Path2D
function stroke(c:C,p:Path2D,ink:Ink,n:number,dx=0,dy=0){
  c.save();c.translate(dx,dy);c.strokeStyle=ink;c.lineWidth=n
  c.lineCap='butt';c.lineJoin='round';c.stroke(p);c.restore()
}
function rails(c:C,path:Path2D){
  stroke(c,path,'#371b1266',34,3.8,9)
  stroke(c,path,edge,31.2,0,4.8)
  stroke(c,path,'#845029',28.7,0,3.8)
  stroke(c,path,edge,31.2)
  stroke(c,path,tint(c,45,-135,0,85,'#a25b27','#fff2a7','#ffd989','#a06123','#faf0a9'),28.1)
  stroke(c,path,'#fff9c6',23.9,0,.8)
  stroke(c,path,'#6a391a',21)
  stroke(c,path,tint(c,-17,-136,33,76,'#663117','#c78335','#9c5426','#8e5127','#bc813f'),18)
  stroke(c,path,'#f2b356',12,.3,2)
  stroke(c,path,'#ffcf70',7.5,.5,2.4)
  stroke(c,path,'#ffe89c',4,.72,3.26)
}
function wheel(c:C,r:number,n:number){
  const ring=new Path2D()
  for(let j=0;j<n;j++){
    for(const [offset,depth] of [[0,0],[.18,0],[.25,1],[.61,1],[.68,0]]){
      const u=(j+offset)*TAU/n,k=r+depth*4.9
      ring.lineTo(k*Math.cos(u),k*Math.sin(u))
    }
  }
  ring.closePath()
  c.save();c.translate(0,4)
  paint(c,ring,'#8d5027',1.55,edge);c.restore()
  paint(c,ring,brass(c,r),1.65,edge)
  oval(c,0,0,r-3,r-3,'#b57330',0,1.34,'#ffe597')
  oval(c,0,0,r-5,r-5,'#71421f',0,1.8,'#52311f')
}
function bolt(c:C,x:number,y:number,r:number){
  c.save()
  c.translate(x,y)
  oval(c,.6,2,r,r,'#67391d')
  oval(c,0,0,r,r,brass(c,r),0,1.19,edge)
  paint(c,'M'+(-r*.62)+' '+r*.36+'l'+r*1.24+' '+(-r*.72),null,r*.32,edge)
  c.restore()
}
function turntable(c:C,u:number){
  const a=(u-1)*Math.PI/2
  c.save()
  spot(c,0,26,114,105,'#200e13e3','#22121688','#130c0a00')
  for(const i of [-1,1]){
    const x=i*69,y=i*76
    spot(c,x+3,y+10,38,38,'#210e15e0','#120c1200')
    c.save();c.translate(x,y+10);c.rotate(.33-i*.09-a*44/12)
    wheel(c,20,12)
    for(let j=0;j<4;j++){
      c.rotate(.5*Math.PI);paint(c,'M-2 0V14H2V0Z','#d99443',1,edge)
    }
    c.restore()
  }
  c.save();c.translate(0,12);c.rotate(a+.12)
  wheel(c,77,44);c.restore()
  oval(c,0,6,77,77,'#915023',0,2,edge)
  oval(c,0,0,77,77,brass(c),0,1.8,edge)
  oval(c,0,0,73,73,'#fcdd8a',0,1.1,'#69451b')
  oval(c,0,0,69,69,tint(c,35,-72,16,66,'#72351e','#c98647','#ab6238','#6a321f'),0,1.7,edge)
  c.save();c.rotate(a)
  for(let i=0;i<14;i++){
    const x=i*10-65
    const m=Math.sqrt(68*68-x*x)
    paint(c,'M'+x+' '+(-m)+'v'+m*2,null,1.3,'#65302295')
    paint(c,'M'+(x+1)+' '+(-m)+'v'+m*2,null,.85,'#ffe7aa82')
  }
  for(let i=0;i<16;i++){
    c.rotate(TAU/16)
    bolt(c,72,0,1.55)
  }
  c.restore()
  for(const i of [-1,1]){
    const x=i*69,y=i*76
    c.save()
    c.translate(x,y)
    c.rotate(Math.atan2(y,x))
    paint(c,'M2 -9Q12 0 2 9H-37L-36 -9Z',brass(c,12),1.7,edge)
    c.restore()
    bolt(c,x,y,6.5)
  }
  c.save()
  c.rotate(bearing+a)
  rails(c,shaft)
  for(const side of [-1,1])for(const s of [-1,1])bolt(c,side*74.1,12*s,1.36)
  c.restore()
  c.restore()
}
export function train(c:C,state:Performance){
  if(!shaft){
    left=track([legs[0]]);right=track(legs.slice(2))
    shaft=new Path2D();shaft.moveTo(-span,0);shaft.lineTo(span,0)
  }
  c.save()
  c.translate(cx,cy);c.scale(1,foreshorten)
  rails(c,left);rails(c,right)
  for(const [x,y] of [ground(legs[0][0]),ground(legs[3][3])]){
    oval(c,x,y,19.8,19.8,brass(c,90),0,2,edge)
    oval(c,x,y,16,16,'#8b4b24',0,1.3,edge)
    oval(c,x,y,13,13,'#492c1c',0,1,'#ffca62')
  }
  turntable(c,state.turn)
  c.restore()
  // A brass stop sinks flush before the marble can cross the seam.
  const latch=1-ease(.88,1,state.turn)
  if(latch>0){
    const [x,y]=pointAt(approach-4)
    c.save();c.translate(x,y)
    c.transform(.753,-.43,.66,.49,0,0)
    for(let i=0;i<3;i++){
      c.save();c.translate(i*latch*3.6,-i*latch*4)
      paint(c,'M-3 -14H3V14H-3Z',i===2?brass(c,17):'#925527',1.4,edge)
      c.restore()
    }
    c.restore()
  }
  const [x,y]=pointAt(state.travel)
  glass(c,x,y,state.travel)
}
