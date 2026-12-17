import {C,Point,ease,mix,paint,spot,oval,tint,type,pulse} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'

// Each sheet has five connected facets. Its spine follows the tangent to
// the flight path, and the outer wings roll around that spine in the turn.
export function plane(c:C,x:number,y:number,len:number,angle:number,roll:number,red=false){
  const h=Math.cos(roll)*.32, z=Math.sin(roll)*.21,crease=.16*Math.cos(roll)
  c.save();c.translate(x,y);c.rotate(angle);c.scale(len,len)
  const nose:Point=[.63,0],spine:Point=[-.35,crease],left:Point=[-.47,-h+z],right:Point=[-.47,h+z]
  const l:Point=[-.32,-.048+z],r:Point=[-.32,.026+z]
  const edge=red?'#5a1e1a':'#594536'
  const face=(a:Point,b:Point,color:string)=>{
    const p=new Path2D();p.moveTo(...nose);p.lineTo(...a);p.lineTo(...b);p.closePath()
    paint(c,p,color,.009,edge)
  }
  if(red)spot(c,0,0,1,.66,'#f44919a1','#d41f1700')
  face(spine,r,red?'#8b2322':'#7b624e')
  face(left,l,red?'#ff795a':'#fff6d5')
  face(l,spine,red?'#ab2920':'#a18a6a')
  face(r,right,red?'#fe442e':'#ffe8b6')
  const rim=new Path2D();rim.moveTo(...left);rim.lineTo(...nose);rim.lineTo(...right)
  paint(c,rim,null,.01,red?'#ffac73':'#fffdea')
  paint(c,'M-.41 -.035 L.44 0 L-.3 -.008Z',red?'#99332f':'#8158325b')
  c.restore()
}
function spline(points:Point[],t:number){
  const u=sat(t)*(points.length-1),i=Math.min(points.length-2,Math.floor(u)),s=u-i
  const at=(di:number)=>points[Math.max(0,Math.min(i+di,points.length-1))]
  const value=(j:number)=>{
    const a=at(-1)[j],b=at(0)[j],d=at(1)[j],e=at(2)[j]
    return b+s*.5*(d-a+s*(2*a-5*b+4*d-e+s*(3*(b-d)+e-a)))
  }
  return {x:value(0),y:value(1)}
}
export function flock(c:C,t:number,top:number,small:boolean){
  const sky=top+(small?Math.max(236,(561-top)*.308):74)
  const points:Point[]=[[532,485],[552,397],[460,336],[414,240],[476,sky+66],[631,sky+18],[744,sky],[928,sky-39],[1250,sky-175]]
  if(small){
    points.splice(2,3,[436,352],[396,(356+sky)*.5],[436,sky+53])
  }
  const start=1-ease(.2,1.9,t)
  const beam=ease(.22,.78,t)*(1-ease(4.51,5.52,t))
  if(beam>0){
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=beam
    spot(c,531,478,116,49,'#fff2ac','#ffbb3821','#ffed9d00')
    for(let i=0;i<47;i++){
      const v=(t*.73+rand(i))%1
      oval(c,531+v*(rand(i+1.24)-.5)*112+13*Math.sin(v*5),473-v*144,1.5*(1-v),2*(1-v),'#ffe88e')
    }
    c.restore()
  }
  for(let i=99;i>=0;i--){
    const lead=i===0,fraction=i/100
    const delay=lead?0:.23+fraction*3.1+rand(i*.773)*.17
    const dt=t-.3-delay
    if(dt<0)continue
    const v=dt*.17+ease(3.87,6.28,t)*(.61*fraction+.05)
    if(v>1)continue
    const at=spline(points,v),before=spline(points,v-.004),after=spline(points,v+.004)
    const dir=Math.atan2(after.y-before.y,after.x-before.x)
    const spread=lead?0:ease(.03,.25,v)*(small?68:86)*(.7+.3*Math.sin(5*v))*(1-ease(.81,1,v)*.5)
    const side=(rand(i*1.8)-.5)*spread*1.83+spread*.18*Math.sin(2.6*t+i*17)
    const bank=.23+.62*Math.sin(v*18+rand(i+3)*2)
    const z=lead?1.32:.44+rand(54+i)*.54
    const len=(lead?58:31)*z*(.42+.58*ease(.014,.136,v))*(1+.41*start)
    const x=at.x-side*Math.sin(dir),y=at.y+side*Math.cos(dir)
    c.save()
    c.globalAlpha=ease(0,.18,dt)*(.72+.28*ease(.42,1,z))
    if(lead||z>.77){
      const path=new Path2D();path.moveTo(x,y);path.lineTo(x-len*1.51*Math.cos(dir),y-len*1.51*Math.sin(dir))
      paint(c,path,null,lead?2.3:1.2,lead?'#ff9a7640':'#ffeac126')
    }
    plane(c,x,y,len,dir+.17*Math.sin(v*15+i),bank,lead)
    c.restore()
  }
  // A few close flybys give the camera depth without blanketing the type.
  for(let j=0;j<3;j++){
    const phase=(t-2.21-j*.59)/1.3
    if(phase<=0||phase>=1)continue
    const x=mix(small?279:-153,538,phase),y=563+94*j-193*phase+49*Math.sin(3*phase)
    c.save();c.globalAlpha=1-ease(.79,1,phase)
    plane(c,x,y,mix(232,35,phase),-.24-.63*phase,.8-.77*phase)
    c.restore()
  }
}

// The plane lands point first. Two wings hinge outward as a single folded
// map. The upper map is the actual first view of the steerable scene.
export function delivery(c:C,t:number,art:HTMLCanvasElement,main:boolean,cx:number,cy:number,vw:number,vh:number,reduced:boolean){
  const now=t-(main?6.5:6.1)
  if(now<-.94)return
  const settle=reduced?1:ease(-.9,0,now)
  const fold=reduced?+(now>0):ease(-.08,.53,now)
  const push=reduced?+(t>=9):ease(7.61,9.24,t)
  const px=main?579:461,py=main?424:449
  const k=mix(.1,.97,settle)
  const x=mix(px+(main?491:-610)*(1-settle),cx,main?push:0)
  const y=mix(py-(1-settle)*485-78*Math.sin(settle*Math.PI),cy,main?push:0)
  const tilt=(1-push)*(main?-.133:.173)
  const depth=main?mix(Math.min(157/vw,119/vh)*k,1,push):.139*k
  const W=vw*depth,H=main?vh*depth:87
  c.save();c.translate(x,y)
  if(fold<.6)plane(c,0,0,112*k,(main?2.1:.6)-.59*fold,.64*(1-settle),main)
  if(fold>0){
    c.rotate(tilt)
    const f=Math.cos((1-fold)*1.42),pad=6*(1-push)
    c.save();c.scale(f,.48+.52*fold)
    c.globalAlpha*=ease(0,.29,fold)
    const k=Math.hypot(c.getTransform().a,c.getTransform().b)
    c.shadowColor='rgba(26,16,12,'+.51*(1-push)+')';c.shadowOffsetY=11*k;c.shadowBlur=9*k
    c.fillStyle='#fff5dc';c.fillRect(-W/2-pad,-H/2-pad,W+2*pad,H+2*pad)
    c.shadowColor='transparent'
    if(main)c.drawImage(art,-W/2,-H/2,W,H)
    else{
      c.save();c.scale(W/128,H/87)
      paint(c,'M-64 -43H12Q-13 -22 -5 -9T-40 21L-42 43H-64Z','#508a96')
      paint(c,'M-26 33Q-11 -1 5 3Q29 12 34 -28',null,1.8,'#926b40')
      oval(c,34,-28,4.7,4.7,'#ca3621')
      c.restore()
    }
    c.globalAlpha*=(1-push)*(1-.78*fold)
    c.fillStyle=tint(c,-W/2,0,W/2,0,'#120f1c52','#ffefbf96','#170c0ec7','#ffe990bb','#35201b4d')
    c.fillRect(-W/2,-H/2,W,H)
    c.restore()
  }
  c.restore()
}