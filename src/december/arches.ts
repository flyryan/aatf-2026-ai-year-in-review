import {type C,type Set,TAU,edge,brass,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,
  halo,sparkle,specks,steel,enamel,spot,bench,camera,locate,bolt,pulse,windowed,ease,mix,track,rand,mod,paper,cover,sat} from './stage.ts'

function badge(c:C,i:number,t:number){
  if(i===0){
    for(let b=0;b<6;b++){
      const p=new Path2D()
      for(let j=0;j<=38;j++){
        const u=j/38,a=TAU*b/6+u*5-t*.55
        p.lineTo((2+28*u)*Math.cos(a),(2+28*u)*Math.sin(a))
      }
      paint(c,p,null,1.69,b%2?cyan:pearl)
    }
  }else if(i===1){
    for(let k=0;k<3;k++){
      c.save();c.rotate(t*.059+k*1.047)
      oval(c,0,0,32,12,'#f9db920f',0,1.23,pearl)
      c.restore()
    }
    halo(c,0,0,49,51);sparkle(c,0,0,26+5*Math.sin(t*5),.17)
  }else if(i===2){
    // Two components of the real locus y² = x³ − x.
    for(let k of [-1,1])for(const side of [-1,1]){
      const p=new Path2D()
      for(let j=0;j<=60;j++){
        const q=j/60,x=side===-1?Math.sin(q*1.571)**2-1:1+q*q*.53
        const y=k*Math.sqrt(Math.max(0,x*x*x-x))
        p.lineTo((x-.16)*22.6,-y*21)
      }
      paint(c,p,null,2,pearl)
    }
  }
}
export const underReview=(t:number)=>Math.round(896*ease(1.48,4.43,t))
export const strikes=[.27,.82,1.46]
function arch(c:C,i:number,t:number){
  const lamp=i<3?ease(strikes[i],strikes[i]+.39,t):0
  const lit=i===0?cyan:gold
  const depth=Math.abs(i-3)
  const x=(i-3)*114
  c.save()
  c.translate(x,0)
  const rise=depth*13
  const outer=-201+rise
  const inner=outer+32
  const k=1-ease(1.83,2.8,t)*.35
  const arc=(r:number,y:number)=>'M-'+r+' 72V'+y+'Q-'+r+' '+(y-36)+' 0 '+(y-56)+'Q'+r+' '+(y-36)+' '+r+' '+y+'V72Z'
  paint(c,arc(64,outer),tint(c,-56,outer,57,-56,'#26181c','#9e5c2d','#e6a95b','#6c381d','#411f15'),3,edge)
  paint(c,arc(53,outer+10),brass(c,outer-77,83),2.17,edge)
  paint(c,arc(47,outer+13),enamel(c,inner,103),2.7,edge)
  const opening=paint(c,arc(41,inner),tint(c,-43,inner,47,11,'#070f1d','#102639','#10111d'),2.5,edge)
  c.save();c.clip(opening)
  dissolve(c,lamp,()=>{
    rect(c,-65,-300,150,400,0,tint(c,0,inner-55,0,78,lit,'#152948','#0b213c',lit))
    for(let j=0;j<50;j++){
      const xx=81*rand(31*i+j)-41,yy=mod(256*rand(j+44)-6*t*(1+rand(j*12)),290)-222
      oval(c,xx,yy,.48+rand(j),.69+rand(j),pearl)
    }
    c.save();c.translate(0,inner+58)
    badge(c,i,t);c.restore()
    for(let j=-1;j<=1;j++){
      line(c,[j*28,inner+117],[j*28,76],1.3,lit)
    }
  })
  c.restore()
  if(lamp){
    dissolve(c,lamp,()=>paint(c,arc(41,inner),null,1.6,lit))
    const glow=41+73*pulse(t,strikes[i]+.19,.19)
    dissolve(c,lamp*k,()=>{
      halo(c,0,inner+58,glow,glow*1.16,i?'gold':'cyan')
      sparkle(c,0,inner-47,glow*.36,t*.22)
    })
  }
  for(let side of [-1,1]){
    const x=side*55
    rect(c,x-8,outer-6,16,77-outer,3,tint(c,x-8,0,x+8,0,'#341b18','#cf8b47','#ffdfa2','#945629','#45211c'),1.8,edge)
    for(const y of [outer-6,outer+5,39,62])rect(c,x-12,y,24,10,3,brass(c,y,y+10),1.6,edge)
  }
  oval(c,0,outer-38,5.63,7.8,lamp?lit:'#1d3f4b',0,1.6,edge)
  c.restore()
}
function sheaf(c:C,t:number){
  const n=underReview(t)
  if(n===0)return
  const p=n/896
  const H=146*p
  spot(c,1,239,316,51,'#180e11ec','#12132300')
  const y=224-H
  rect(c,-196,218,400,32,7,'#783323',3,edge)
  rect(c,-190,y,380,H+8,1,tint(c,-192,y,183,225,'#9c5e37','#fff4c6','#edc088','#f7cb83','#a86132'),2.5,edge)
  for(let i=0;i<Math.floor(H/4);i++){
    const yy=225-i*4
    line(c,[-188,yy],[188-rand(i)*49,yy],.93,'#67482b8e')
    line(c,[-186+148*rand(i),yy-2],[184,yy-1],.75,'#ffefcb')
  }
  pen(c,[[-190,y],[190,y],[157,y-59],[-166,y-59]],pearl,1.5,'#97714c')
  // Give each leaf a curl, a slight turn about its spine, and an
  // explicit landing height on top of the growing stack.
  for(let j=0;j<30;j++){
    const v=(t-1.14-j*.095)/.56
    if(v<0||v>1)continue
    const x=(v-1)*(j%2?457:-462),h=(1-v)**2*521
    c.save();c.translate(x,y-h)
    c.rotate((1-v)*(rand(j)*.78-.44))
    c.scale(1,.32+.59*(1-v))
    const curl=48*Math.sin(v*Math.PI)
    const leaf='M-185 0Q-81 '+(-curl)+' 16 0Q130 '+curl+' 191 0L172 -190Q109 '+(curl-190)+' 17 -190Q-68 '+(-190-curl)+' -172 -190Z'
    paint(c,leaf,tint(c,-172,0,190,0,'#f4c781','#ffedba','#b98555','#fff3c8'),2,'#693d23')
    for(let k=0;k<7;k++){
      c.save();c.translate(-6,-34-19*k)
      paint(c,'M-140 0Q-65 '+(-curl*.71)+' 13 0Q95 '+(curl*.65)+' 147 0',null,4,'#775938bb')
      c.restore()
    }
    c.restore()
  }
  const sealed=ease(4.43,4.71,t)
  dissolve(c,sealed,()=>{
    pen(c,[[-199,y-2],[196,y-2],[167,y-69],[-173,y-69]],'#834029',4,edge)
    line(c,[-194,y+1],[193,y+1],6,'#c67846')
  })
  dissolve(c,ease(1.68,2.15,t),()=>{
    const f=Math.min(161,y-48)
    c.save();c.translate(0,f)
    rect(c,-240,-47,480,86,8,brass(c,-47,39),3,edge)
    rect(c,-233,-40,466,71,5,'#102c3c',2,edge)
    text(c,n+' pages',0,12,43,pearl,'700 Jet','center')
    for(const x of [-206,206])bolt(c,x,-4,7,.4*x)
    c.restore()
  })
  dissolve(c,ease(3.62,4.04,t),()=>{
    text(c,'Birch and',0,128,38,'#4b271b','900 Gotham','center')
    text(c,'Swinnerton-Dyer',0,174,39,'#4b271b','900 Gotham','center',349)
  })
  dissolve(c,ease(4.35,4.69,t),()=>{
    rect(c,-185,199,370,55,4,'#67251c',2,edge)
    text(c,'Rank  ·  Under review',0,237,28,pearl,'600 Jet','center',344)
  })
}
export function bsd(s:Set){
  const {t,c}=s
  const u=ease(1.1,3.71,t)
  const z=track(t,[[-.35,1.44,-.58],[.58,.962,-.065],[1.73,.92,.002],[3.85,1.105,.05],[5.55,1.16,.03],[6.76,1.66,.83]])
  c.save()
  camera(s,1.17+.14*u,22,5)
  bench(s,'archive',.753,96,.52,1.17)
  c.restore();c.save()
  locate(s,z,15*u,19-38*u)
  spot(c,4,89,601,81,'#1b1114cc','#22101700')
  for(const i of [0,6,1,5,2,4,3])arch(c,i,t)
  rect(c,-408,67,816,43,8,tint(c,0,65,0,111,'#e0aa59','#57311b','#a76836','#542819'),3,edge)
  rect(c,-421,90,842,18,3,brass(c,90,109),2,edge)
  sheaf(c,t)
  specks(c,t)
  c.restore()
}
