import {type C,TAU,ease,oval,paint,pulse,spot,tint} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'

const metal='#3a2115'
export const processors=['x86','ARM','RISC-V'] as const
export const heads=16
export const keyTime=(i:number)=>.45+i*.4
export const printTime=(i:number)=>7.65+i*.8

// Tapes are captive on a common supply shaft. Project the curved arc of
// each roll and its tangent together so there is no exit at the side.
function supply(c:C,t:number,travel:number){
  c.save()
  c.transform(1,-.174,0,1,303,232)
  const profile=(s:number)=>{
    const a=-.63+Math.min(1,s)*2.19,v=Math.max(0,s-1)
    return [69*Math.sin(a)+v*29,-84*Math.cos(a)+.28*69*Math.sin(a)+v*90]
  }
  const path=(x:number,k:number)=>{
    const paper=new Path2D()
    for(let i=0;i<=28;i++){
      const [a,b]=profile(i*.05)
      paper.lineTo(a+x,b)
    }
    for(let i=28;i>=0;i--){
      const [a,b]=profile(i*.05)
      paper.lineTo(a+x+k,b)
    }
    paper.closePath()
    return paper
  }
  paint(c,path(0,229),tint(c,38,-84,38,60,'#75543d','#241812','#110f0e'),3,metal)
  const spacing=225/heads
  const surface=tint(c,42,-91,42,52,'#bb8f58','#fff7ce','#ffefc4','#eac58a','#9a6e43')
  const dark=tint(c,42,-91,42,52,'#8c704d','#d5b889','#c3a576','#996c41')
  for(let i=heads-1;i>=0;i--){
    const x=2+i*spacing
    const active=t>=keyTime(i)
    const ribbon=path(x,spacing-1)
    paint(c,ribbon,active?surface:dark,.62,'#603f27')
    if(!active)continue
    c.save();c.clip(ribbon)
    // Irregular type blocks move with the paper and disappear behind the
    // top guide. Draw the advance in angular distance around the cylinder.
    const dist=travel-advance(keyTime(i))
    const s=dist*.012
    const first=Math.floor(s/.099)
    const marks=new Path2D()
    for(let j=0;j<17;j++){
      const row=first-j
      const pos=s-row*.099
      if(pos>1.4||pos<0)continue
      const [a,b]=profile(pos)
      const [u,v]=profile(pos+.032)
      const l=x+1.31+1.4*rand(row*17+i+1)
      const len=3.5+5*rand(row*13+i)
      marks.moveTo(a+l,b);marks.lineTo(a+l+len,b)
      marks.lineTo(u+l+len,v);marks.lineTo(u+l,v);marks.closePath()
    }
    c.fillStyle='#4e321fd7';c.fill(marks)
    c.restore()
  }
  // End grain and hub face the camera. The edge of every ribbon stays
  // on the far side of the flange in this projection.
  c.save();c.transform(.84,.239,0,1,0,0)
  oval(c,0,0,83,83,tint(c,-53,-58,54,69,'#fff2c6','#d6ac69','#865634','#c59b5b'),0,3,metal)
  for(let j=68;j<=80;j+=3)oval(c,0,0,j,j,'#0000',0,1.3,'#62432a7d')
  oval(c,-2,0,53,53,tint(c,-40,-40,42,53,'#593b24','#d1ad66','#5b3920'),0,3,metal)
  c.rotate(travel/80)
  for(let i=0;i<5;i++){
    c.rotate(TAU/5)
    oval(c,0,35,9,6,'#3e2a20',0,1.6,'#f6d693')
  }
  c.restore()
  c.restore()
}

// Machined brass wheels turn on the oblique face of the press. Every tooth
// travels the same distance at each mesh, even on the two small pinions.
function wheel(c:C,x:number,y:number,r:number,n:number,angle:number){
  c.save()
  c.transform(.69,.126,-.008,.991,x,y)
  const toothed=new Path2D()
  for(let i=0;i<n;i++){
    for(const [da,d] of [[-.5,-4],[-.31,-4],[-.17,4],[.17,4],[.31,-4]]){
      const a=angle+TAU*(i+da)/n
      toothed.lineTo(Math.cos(a)*(r+d),Math.sin(a)*(r+d))
    }
  }
  toothed.closePath()
  c.save();c.translate(8.6,-2.6)
  paint(c,toothed,'#5d361f',3,metal)
  c.restore()
  const brass=tint(c,-r*.52,-r,r*.25,r,'#fff1ae','#e8ac53','#89512b','#e1ac56','#5e341b')
  const dim=tint(c,-r*.5,-r*.86,r*.51,r,'#946032','#ffd780','#a46d38','#60391f')
  paint(c,toothed,brass,2.5,metal)
  oval(c,0,0,r-10,r-10,dim,0,1.85,metal)
  c.save();c.rotate(angle)
  if(n>14){
    for(let i=0;i<5;i++){
      c.rotate(TAU/5)
      paint(c,'M-11 -28 Q-5 -22 11 -28 L19 -45 Q4 -57 -18 -46 Z','#1c251d',2,'#683816')
      paint(c,'M-13 -31L-18 -46Q0 -54 17 -45',null,1.25,'#ffe59a')
    }
  }
  c.restore()
  oval(c,0,0,r*.316,r*.316,brass,0,2,metal)
  oval(c,-7,1,r*.21,r*.21,dim,0,1.9,metal)
  c.rotate(-angle*.1)
  c.fillStyle='#5c351c';c.fillRect(-7-r*.135,0,r*.27,2)
  c.restore()
}
function gearTrain(c:C,d:number){
  // Housings are stationary. The bevels, holes and teeth turn in front.
  for(const [x,y,r] of [[217,317,76],[282,432,77],[341,513,36],[296,324,34]]){
    oval(c,x,y,r*.745,r,'#17271c',-.05)
  }
  const a=d/69
  wheel(c,217,317,70,24,a)
  wheel(c,282,432,70,24,-a+.04)
  wheel(c,296,324,35,12,-a*2+.17)
  wheel(c,341,513,35,12,a*2+.11)
}
export function advance(t:number){
  // Integrate the motor speed to preserve phase during acceleration.
  const u=Math.min(6.6,Math.max(0,t))
  const extra=Math.max(0,Math.min(3.33,t-6.6))
  const settle=Math.min(1.06,Math.max(0,t-9.93))
  return (40*u+15*u*u)+238*(extra+settle-.5*settle**2/1.06)
}
function guide(c:C,x:number,y:number,w:number,h:number,slope:number,brass:boolean){
  c.save();c.transform(1,slope,0,1,x,y)
  const col=brass?['#59321b','#edc783','#fff4bd','#a87739','#55301c']:['#271c1a','#aca08b','#ffeece','#7e7369','#454044','#72675e','#271b1b']
  const fill=tint(c,0,0,0,h,...col)
  c.fillStyle=fill;c.fillRect(0,0,w,h)
  c.strokeStyle=metal;c.lineWidth=2.8;c.strokeRect(0,0,w,h)
  c.restore()
}
function keys(c:C,t:number,travel:number){
  c.save();c.transform(1,-.166,0,1,380,289)
  c.fillStyle='#23190f';c.fillRect(12,-9,214,53)
  for(let j=0;j<heads;j++){
    const t0=keyTime(j),go=t>=t0
    const k=go?Math.min(1,ease(t0-.045,t0,t))*.95:0
    const hit=pulse(t,t0,.077)
    const x=17+j*13.1
    c.save()
    c.translate(x,1+hit*10+(go?Math.sin(travel*.066+j*.63)*1.5:0))
    const a=tint(c,-6,0,6,0,'#3b2517','#daa552','#fff1ba','#986231','#58391d')
    const p=paint(c,'M-6 -7Q-7 -17 3 -15Q12 -3 8 27L4 38L-6 39Z',a,1.5,metal)
    c.save();c.clip(p)
    c.fillStyle='#19110d'
    c.fillRect(-6,-1,17,23)
    if(k>0){
      c.fillStyle=hit>.7?'#fef7c3':'#f2ae43'
      c.fillRect(-4,1,11,19)
      c.fillStyle='#fff1ab';c.fillRect(-4,4,7,11)
    }
    c.restore()
    c.restore()
  }
  for(let i=0;i<heads;i++){
    const v=pulse(t,keyTime(i),.145)
    if(v>.02){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=v*.9
      spot(c,17+i*13.1,14,37,54,'#ffeec5','#ffa7304f','#ff8d2100')
      c.restore()
    }
  }
  c.restore()
}
function rollers(c:C,d:number){
  for(let i=0;i<2;i++){
    const x=i===0?445:499,y=i===0?378:453
    c.save()
    c.transform(1,-.222,0,1,x,y)
    const p=new Path2D('M-4 -32L230 -32Q249 -4 230 36H0Q16 4 -4 -32Z')
    c.clip(p)
    const intensity=.34+.24*Math.cos(d/38+i)
    const sheen=tint(c,0,-34,0,35,'#47362e00','#fbcf8b80','#fff6c755','#0d142000','#8580885a','#3a2a2350')
    c.fillStyle=sheen;c.fillRect(-10,-35,266,76)
    c.fillStyle='rgba(255,248,211,'+intensity+')'
    const a=(d/42+i)%TAU
    if(Math.cos(a)>0)c.fillRect(-10,Math.sin(a)*35,262,2.5)
    c.restore()
  }
}

export function drive(c:C,machine:HTMLImageElement,t:number){
  const d=advance(t)
  c.drawImage(machine,0,0,1000,750)
  supply(c,t,d)
  // The casting occludes the spool and the strip ends.
  c.save()
  c.clip(new Path2D('M105 293L194 229L242 211 L254 224 L261 213L297 222L298 249L323 242L330 246L335 247L545 213L610 204L647 104L912 208L912 725L100 725Z'))
  c.drawImage(machine,0,0,1000,750)
  c.restore()
  guide(c,343,253,300,18,-.152,true)
  keys(c,t,d)
  gearTrain(c,d)
  rollers(c,d)
}
