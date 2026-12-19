import {type C,type Point,type Ink,TAU,paint,tint,spot,oval,ease} from '../overture/paint.ts'
import {centre,rail,spans,type Approach,type Span} from './interchange.ts'
import {edge,alpha,rem,star,source,type Frame} from './stage.ts'

const joint='#211922'
function polygon(c:C,points:Point[],color:Ink,w=.86){
  const p=new Path2D()
  p.moveTo(...points[0])
  for(const q of points.slice(1))p.lineTo(...q)
  p.closePath()
  paint(c,p,color,w,joint)
}
function truss(c:C,view:Approach,t:number,span:Span,i:number,frame:Frame){
  const to=rail(span),n=span.bays
  const k=view.scale(0)
  const far=i>=4,broad=i<2
  // Cut the transverse joint square to the axis of the front beams.
  // All parts of the same span share this section, right down to the braces.
  const p=(u:number,v=.5,h=0)=>view.project(to(u+(broad?(v-.5)*.027:0),v,h))
  const beam=far?'#554849':broad?'#503634':'#52403c'
  const lamp=far?'#ffd188':'#ffe6ac'
  // Stop at the first bay heading off screen on this aspect ratio.
  let end=1
  if(!span.stop){
    const [sx,sy]=p(0)
    const {left,top,width,w,h}=frame
    for(let m=1;m<n;m++){
      const [x,y]=p(m/n)
      const pastX=x<Math.min(sx,left-69)||x>Math.max(sx,left+width+69)
      const pastY=y<Math.min(sy,top-80)||y>Math.max(sy,top+width*h/w+80)
      if(pastX||pastY){end=m/n;break}
    }
  }
  function strip(a:number,b:number,fill:Ink,width=.91){
    polygon(c,[p(0,a),p(end,a),p(end,b),p(0,b)],fill,k*width)
  }
  const shade=tint(c,...p(0),...p(end),'#805139',far?'#49393a':'#32232c','#1e1b24')
  strip(0,.219,beam)
  strip(.151,.195,'#ad744a',.39)
  strip(.713,1,shade,1.3)
  strip(.88,.946,'#bd895b',.63)
  const height=broad?15:far?7:10
  edge(c,p(0,.924,height),p(end,.924,height),1.18*k,'#403032')
  for(let j=0;j<end*n-.01;j++){
    const a=j/n,b=(j+1)/n
    const r=view.scale(to(a)[2])
    const brace=(from:Point,to:Point)=>{
      edge(c,from,to,3.07*r,'#271d26')
      edge(c,from,to,1.13*r,far?'#a47f5e':'#765043')
    }
    brace(p(a,.23),p(b,.701))
    brace(p(a,.701),p(b,.23))
    if(!far&&!broad)edge(c,p(a,.1),p(a,.84),1.8*r,joint)
    if(j%2===0)edge(c,p(a,.924),p(a,.924,height),1.51*r,'#362733')
    if(j%4===0){
      const [x,y]=p(a,.924,height)
      oval(c,x,y,1.67*r,1.64*r,lamp,0,.73*r,joint)
      spot(c,x,y,6*r,6*r,'#ffba61a4','#ffb35f00')
    }
  }
  // Solid collars bridge the splice at each bearing.
  const length=(broad?.285:.38)/n
  const splice=(u:number,v:number)=>p(u+(v-.5)*(span.stop?-.09:0),v)
  polygon(c,[splice(-length,-.021),splice(length,-.021),splice(length,1.025),splice(-length,1.025)],beam,1.57*k)
  edge(c,splice(length*.49,.05),splice(length*.49,.93),1.3*k,'#ab8353')
  if(broad){
    // Taper the handrails back onto the painted posts past the joint.
    const [x,y]=i? [549,72]:[245,72]
    edge(c,p(0,.924,height),view.project([x-centre[0],y-centre[1],0]),1.21*k,'#382630')
  }
  for(const v of [.08,.89]){
    const [x,y]=splice(0,v)
    oval(c,x,y,1.74*k,1.74*k,'#b58b58',0,.73*k,joint)
  }
  if(far&&span.stop)return
  // Moving signal lamps give the rails a direction of travel.
  const u=rem(.19*i-t*.26)*.265
  if(u>end)return
  const [x,y]=p(u,.844)
  const strength=ease(0,.019,u)*(1-ease(.23,.265,u))
  alpha(c,strength,()=>{
    edge(c,p(u,.844),p(u+.017,.844),1.62*k,'#ffd495')
    spot(c,x,y,9*k,9*k,'#ffeca5','#ffc05800')
    star(c,x,y,2.8*k)
  })
}

// Suspended terminals for the two short lines behind the hub. Their
// canopies stand in front of the rails, with a bridge socket facing in.
function platform(c:C,view:Approach,t:number,span:Span){
  const end=rail(span)(1)
  const [x,y]=view.project(end),k=view.scale(end[2])
  const side=span.stop!
  c.save();c.translate(x,y);c.scale(k,k)
  const copper=tint(c,-37,3,37,3,'#513a3b','#b47b4f','#f1c077','#8e633b','#483840')
  const iron=tint(c,-25,0,32,0,'#554049','#866048','#986445','#45323a')
  const roof=tint(c,-23,0,31,0,'#493741','#986548','#eeb46a','#583b3b')
  const stone=tint(c,-25,0,21,0,'#57414a','#816652','#c59963','#624540')
  paint(c,'M-29 2L-15 29L-5 39L0 62L5 39L15 29L29 2Z',iron,1.43,joint)
  paint(c,'M-29 7L-19 27L-4 37L0 50L4 37L19 27L29 7',null,1.47,'#e6bd7a')
  for(const y of [25,30,36,48]){
    const radius=y<32?20:y<41?11:5
    oval(c,0,y,radius,radius*.23,roof,0,1.18,joint)
  }
  oval(c,0,58,2,4.2,copper,0,.98,joint)
  for(const dir of [-1,1]){
    paint(c,`M${dir*8} 31Q${dir*27} 51 ${dir*23} 12`,null,1.57,joint)
    edge(c,[dir*20,16],[dir*12,31],2.16,'#362632')
  }
  paint(c,'M-44 -2Q-43 18 -21 21Q0 26 21 21Q43 18 44-2Z',iron,1.47,joint)
  oval(c,0,4,43,9,stone,0,1.23,joint)
  oval(c,0,0,46,9.21,copper,0,1.71,joint)
  const socket=-42*side
  polygon(c,[[socket,-10],[socket,-1],[socket+8*side,6],[socket+17*side,3],[socket+8*side,-11]],iron)
  edge(c,[socket+1,-6],[socket+12*side,3],1.36,'#ffcb72')
  paint(c,'M-30-31H30V-2Q-2 7 -30 -2Z',stone,1.52,joint)
  for(let j=-2;j<=2;j++){
    c.save()
    c.translate(11.3*j,-4-j*j*.61);c.scale(1-j*j*.071,1)
    paint(c,'M-4 0V-14Q-4-25 0-25Q4-25 4-14V0Z',tint(c,0,-25,0,0,'#ad6d38','#f4b657','#ffecad'),1.61,joint)
    edge(c,[-4,-13],[4,-13],.86,joint)
    edge(c,[0,-25],[0,0],.64,joint)
    c.restore()
  }
  for(const y of [-5,-29])oval(c,0,y,31.5,3.13,copper,0,1.02,joint)
  oval(c,0,-33,35,4.83,iron,0,1.28,joint)
  paint(c,'M-32-34Q-29-56-9-60L0-69L9-60Q29-56 32-34Q4-29 -32-34',roof,1.58,joint)
  for(const s of [-1,1])paint(c,`M${s*16}-32Q${s*15}-51 ${s*4}-62`,null,1.28,joint)
  oval(c,0,-58,12,2.2,copper,0,1.05,joint)
  edge(c,[0,-59],[0,-79],2.2,joint)
  const pulse=6+2.5*Math.sin(5.27*t+side)
  spot(c,0,-77,pulse*2,pulse*2,'#fff2ad','#ffbd3c00')
  star(c,0,-77,pulse*.58)
  spot(c,1,-18,50,35,'#ffbf4e69','#ffcd6a00')
  // Railing and balcony around the terminus.
  for(let j=-4;j<=4;j++){
    const x=10*j,v=8.25-.0027*x*x
    edge(c,[x,v],[x,v-10],1.37,joint)
    oval(c,x,v-10,1.02,1.17,'#fdd18e',0,.45,joint)
  }
  paint(c,'M-43 -6Q0 2.5 43 -6',null,1.4,joint)
  paint(c,'M-43 -7Q0 1.5 43 -7',null,.66,'#ffca85')
  spot(c,3,14,56,29,'#fcba5733','#ffb43500')
  c.restore()
}

const crop=new Path2D('M96 136L254 12H541L692 136H709V338H531L532 545H341V372H365V338H96Z')
function flywheel(c:C,t:number){
  c.save()
  // The wheel turns behind the handrail and the fixed bearing.
  c.clip(new Path2D('M459 80H535V103L509 119H484L481 122H458Z'))
  c.translate(501.14,115.4)
  oval(c,0,0,31.26,30.38,tint(c,-17,-32,7,3,'#402329','#72402c','#472324'),0,1.12,'#2f1a1c')
  const brass=tint(c,-12,-35,12,20,'#e5ae6d','#b67a47','#633623')
  oval(c,0,0,30.47,29.7,brass,0,1.2,joint)
  oval(c,0,0,27.56,26.83,'#583629',0,1.12,'#311e1a')
  for(let i=0;i<8;i++){
    const a=i*TAU/8+t*.94
    const x=Math.cos(a),y=Math.sin(a)
    edge(c,[x*9,y*9],[x*27,y*26],5.95,joint)
    edge(c,[x*9,y*9],[x*27,y*26],4.2,brass)
    edge(c,[x*11+y,y*11-x],[x*27+y,y*26-x],.88,'#ddb273')
  }
  oval(c,0,0,12.4,12.1,brass,0,1.71,joint)
  oval(c,4,0,9.33,9.16,'#7d482b',0,1.16,joint)
  oval(c,7,0,6.12,6.31,brass,0,1.3,joint)
  edge(c,[8,3],[6,-3],.92,joint)
  c.restore()
}
function machinery(c:C,t:number){
  const fire=.59+.083*Math.sin(3.77*t)
  c.save()
  c.globalCompositeOperation='screen'
  c.globalAlpha*=fire
  spot(c,0,0,191,104,'#fff4c7e1','#fed06079','#fa9a3900')
  spot(c,0,0,326,4,'#fff4b5bd','#ffc34500')
  // Light chases around the underside rather than sitting on the lens.
  for(let i=0;i<20;i++){
    const a=TAU*i/20
    const power=Math.max(0,Math.cos(a*2-t*4.12))**5
    const x=Math.cos(a)*114,y=Math.sin(a)*39
    oval(c,x,y,2.12,1.82,'#ffba64')
    alpha(c,power,()=>spot(c,x,y,17,12,'#fff4bb','#ffca5b00'))
  }
  c.restore()
}
export function viaduct(c:C,view:Approach,t:number,im:HTMLImageElement,frame:Frame){
  const [x,y]=view.origin,k=view.scale(0)
  for(let i=4;i<spans.length;i++)alpha(c,i<6?.86:.8,()=>truss(c,view,t,spans[i],i,frame))
  for(const s of spans)if(s.stop)platform(c,view,t,s)
  c.save();c.translate(x,y);c.scale(k,k)
  c.save()
  c.translate(-centre[0],-centre[1]);c.clip(crop)
  c.drawImage(source(im),0,0,840,560)
  flywheel(c,t)
  c.restore()
  machinery(c,t)
  c.restore()
  for(let i=0;i<4;i++)truss(c,view,t,spans[i],i,frame)
}
