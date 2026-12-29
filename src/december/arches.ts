import {donut} from './donut.ts'
import {type C,type Set,TAU,edge,brass,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,
  halo,sparkle,specks,steel,enamel,spot,bench,camera,locate,bolt,pulse,windowed,ease,mix,track,rand,mod,paper,cover,sat} from './stage.ts'

// The symbols come from earlier in the film. September's whirl of light
// stands for Navier–Stokes. November's dial put Riemann's points on one line.
export function whirl(c:C,t:number){
  halo(c,0,4,50,44,'gold')
  c.lineCap='round'
  for(let i=0;i<34;i++){
    const h=rand(i*7)*2-1,r=(7+25*(1-h*h)**1.5)*(.66+.42*rand(i*3)),y=h*46
    const a=TAU*rand(i*11)+t*(5.4-.085*r),span=1.5+1.3*rand(i*5)
    const path=new Path2D()
    for(let j=0;j<=14;j++){
      const q=a-span*j/14
      path.lineTo(r*Math.cos(q),y+r*.3*Math.sin(q)+3*Math.sin(q+i))
    }
    dissolve(c,.6+.4*rand(i*13),()=>paint(c,path,null,1.2+1.3*rand(i*17),i%3?'#ffc55f':'#fff0c0'))
    oval(c,r*Math.cos(a),y+r*.3*Math.sin(a)+3*Math.sin(a+i),1.5,1.5,'#fffdf0')
  }
}
export function zeros(c:C,t:number){
  const R=33
  oval(c,0,4,R,R,'#0b2740b8',0,1.5,'#9fd8ec')
  for(const u of [.32,.62,.86]){
    {const p=new Path2D();p.ellipse(0,4,R*u,R,0,0,TAU);paint(c,p,null,.8,'#9fd8ec88')}
    const y=R*u*.92,x=Math.sqrt(R*R-y*y)
    for(const side of [-1,1])line(c,[-x,4+side*y],[x,4+side*y],.8,'#9fd8ec88')
  }
  line(c,[-R,4],[R,4],.8,'#9fd8ec88')
  line(c,[0,-50],[0,58],5,'#ffb84440');line(c,[0,-50],[0,58],1.7,'#ffe9ae')
  for(let i=0;i<9;i++){
    const y=-40+i*11,v=.72+.28*Math.sin(t*3.1-i*.9)
    halo(c,0,y,10*v,10*v,'gold');sparkle(c,0,y,7.4*v,0)
  }
}
export const underReview=(t:number)=>Math.round(896*ease(.5,5.1,t))
// The glass leaves the desk as the caption turns to the prize problems.
// Navier–Stokes and Riemann light first, then it drops into the third arch.
export const rise=[6.05,7.05],strikes=[7.02,7.54,8.42]
export const settle=(t:number)=>ease(6.5,8.3,t)
function arch(c:C,i:number,t:number,a:Set['a']){
  const lamp=i<3?ease(strikes[i],strikes[i]+.39,t):0
  const lit=i===2?cyan:gold
  const depth=Math.abs(i-3)
  const x=(i-3)*114
  c.save()
  c.translate(x,0)
  const rise=depth*13
  const outer=-201+rise
  const inner=outer+32
  const k=1-ease(9.3,10.3,t)*.25
  const arc=(r:number,y:number)=>'M-'+r+' 72V'+y+'Q-'+r+' '+(y-36)+' 0 '+(y-56)+'Q'+r+' '+(y-36)+' '+r+' '+y+'V72Z'
  paint(c,arc(64,outer),tint(c,-56,outer,57,-56,'#26181c','#9e5c2d','#e6a95b','#6c381d','#411f15'),3,edge)
  paint(c,arc(53,outer+10),brass(c,outer-77,83),2.17,edge)
  paint(c,arc(47,outer+13),enamel(c,inner,103),2.7,edge)
  const opening=paint(c,arc(41,inner),tint(c,-43,inner,47,11,'#070f1d','#102639','#10111d'),2.5,edge)
  c.save();c.clip(opening)
  dissolve(c,lamp,()=>{
    rect(c,-65,-300,150,400,0,tint(c,0,inner-55,0,78,lit+'b0','#123250','#0a1d36','#0c2744',lit))
    for(let j=0;j<50;j++){
      const xx=81*rand(31*i+j)-41,yy=mod(256*rand(j+44)-6*t*(1+rand(j*12)),290)-222
      oval(c,xx,yy,.48+rand(j),.69+rand(j),pearl)
    }
    c.save();c.translate(0,inner+58)
    if(i===0)whirl(c,t)
    else if(i===1)zeros(c,t)
    else if(i===2){c.translate(0,4);donut(c,a,t,25,0)}
    c.restore()
    for(let j=-1;j<=1;j++){
      line(c,[j*28,inner+117],[j*28,76],1.3,lit)
    }
  })
  c.restore()
  if(lamp){
    dissolve(c,lamp,()=>paint(c,arc(41,inner),null,1.6,lit))
    const glow=41+73*pulse(t,strikes[i]+.19,.19)
    dissolve(c,lamp*k,()=>{
      halo(c,0,inner+58,glow,glow*1.16,i===2?'cyan':'gold')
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
const top=(t:number)=>224-104*underReview(t)/896
function sheaf(c:C,t:number){
  const n=underReview(t)
  if(n===0)return
  const H=224-top(t)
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
  const sealed=ease(5.12,5.4,t)
  dissolve(c,sealed,()=>{
    pen(c,[[-199,y-2],[196,y-2],[167,y-69],[-173,y-69]],'#834029',4,edge)
    line(c,[-194,y+1],[193,y+1],6,'#c67846')
  })
  dissolve(c,ease(.75,1.2,t),()=>{
    const f=Math.min(161,y-44)
    c.save();c.translate(0,f)
    rect(c,-240,-47,480,86,8,brass(c,-47,39),3,edge)
    rect(c,-233,-40,466,71,5,'#102c3c',2,edge)
    text(c,n+' pages',0,12,43,pearl,'700 Jet','center')
    for(const x of [-206,206])bolt(c,x,-4,7,.4*x)
    c.restore()
  })
  dissolve(c,ease(5.2,5.6,t),()=>{
    text(c,'2.1 million lines',0,154,31,'#4b271b','900 Gotham','center',352)
    text(c,'of Lean',0,190,31,'#4b271b','900 Gotham','center')
  })
  dissolve(c,ease(8.75,9.1,t),()=>{
    rect(c,-185,199,370,55,4,'#67251c',2,edge)
    text(c,'Under review',0,237,30,pearl,'600 Jet','center',344)
  })
}
// Pages come in from both sides and pass behind the glass.
function leaves(c:C,t:number){
  const y=top(t)
  // Give each leaf a curl, a slight turn about its spine, and an
  // explicit landing height on top of the growing stack.
  for(let j=0;j<27;j++){
    const v=(t-.12-j*.168)/.62
    if(v<0||v>1)continue
    const x=(v-1)*(j%2?520:-520),h=(1-v)**1.7*430
    c.save();c.translate(x,y-h)
    c.rotate((1-v)*(rand(j)*.78-.44))
    c.scale(1-.22*(1-v),.32+.34*(1-v))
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
}
// The arcade is this wide on either side of its middle, with its brass sill.
export const half=421
// The camera comes closer only as far as all seven arches stay in the picture.
// The sentence about three of seven is over when it goes on into the next scene.
export function closing({w,x,k,tall}:Pick<Set,'w'|'x'|'k'|'tall'>,t:number){
  const room=(tall?Math.min(x,w-x):w-x)/k-14,close=Math.min(1.09,room/half/1.015)
  const near=ease(8.9,10.6,t)
  return {near,push:close/.95-1,dx:mix(4,12,settle(t))*(1-near),
    z:track(t,[[-.35,1.3,-.5],[.7,1.02,-.05],[5.6,Math.min(1.07,room/half),.02],[7.6,.94,-.02],[8.8,.95,.02],[10.6,close,.01],[12.71,close*1.014,.01],[13.02,close*1.1,.6]])}
}
type Frame=Pick<Set,'w'|'x'|'k'|'tall'>
export function height(s:Frame,t:number){
  const {near,push}=closing(s,t)
  return mix(14,-14,settle(t))+(12-138*push)*near
}
// The sill of the arcade reaches down to here, and the desk's far edge lies this high.
export const sill=109,ledge=104
// Once the arcade is up, the desk moves with it, so it never leaves the wood.
export function desk(s:Frame,t:number){
  const {near,push,z}=closing(s,t),zoom=1.13+.13*ease(0,6,t)-.1*settle(t)+.53*push*near
  return {zoom,dy:mix(5+12*near,height(s,t)+z*ledge-zoom*96,ease(5.6,rise[0]+.2,t))}
}
export function bsd(s:Set){
  const {t,c,a}=s
  const move=settle(t),up=ease(rise[0],rise[1],t)
  // Take in all seven arches, then move up to them.
  const {near,push,z,dx}=closing(s,t)
  c.save()
  // The desk comes closer with the stack of pages that stands on it.
  const {zoom,dy}=desk(s,t)
  camera(s,zoom,22-11*near,dy)
  bench(s,'archive',.753,96,.52,1.17)
  c.restore();c.save()
  // Dim the reading room while the glass is the brightest thing in it.
  const night=ease(-.1,1,t)*(1-ease(6.3,7.6,t))
  if(night>0)dissolve(c,night,()=>{
    c.fillStyle='#04122080';c.fillRect(0,0,s.w,s.h)
    spot(c,s.x,s.y-150*s.k,760*s.k,520*s.k,'#2b8d9438','#0d3a4a00')
  })
  locate(s,z,dx,height(s,t))
  spot(c,4,89,601,81*up,'#1b1114cc','#22101700')
  if(up>0){
    // The arcade climbs through a slot at the back of the desk.
    c.save();c.beginPath();c.rect(-520,-620,1040,711);c.clip()
    c.translate(0,372*(1-up)-5*pulse(t,rise[1]+.04,.07))
    for(const i of [0,6,1,5,2,4,3])arch(c,i,t,a)
    c.restore()
  }
  dissolve(c,ease(rise[0]-.3,rise[0]+.1,t),()=>{
    rect(c,-408,67,816,43,8,tint(c,0,65,0,111,'#e0aa59','#57311b','#a76836','#542819'),3,edge)
    rect(c,-421,90,842,18,3,brass(c,90,109),2,edge)
  })
  leaves(c,t)
  if(t<strikes[2]+.2){
    const u=move,r=mix(220+4*Math.sin(t*1.1),24,u**.8)
    const x=mix(0,-114,ease(.15,1,u)),y=mix(-176-40*underReview(t)/896+6*Math.sin(t*1.5),-89,u)-96*Math.sin(Math.PI*u)
    // Light through the glass pools on the pages below it.
    dissolve(c,(1-u)*ease(-.2,.5,t),()=>{
      c.save();c.globalCompositeOperation='screen'
      spot(c,6,96,330,64,'#3bd8c266','#1c6f7000')
      spot(c,-30,92,150,28,'#ffd98a5c','#a8692200');c.restore()
    })
    dissolve(c,.55*(1-u),()=>halo(c,x,y,r*1.9,r*1.4,'cyan'))
    c.save();c.translate(x,y);c.rotate(-.1+.05*Math.sin(t*.8)+u*.1)
    dissolve(c,1-ease(strikes[2]-.05,strikes[2]+.2,t),()=>donut(c,a,t,r,1-ease(.02,.2,u)))
    c.restore()
  }
  sheaf(c,t)
  specks(c,t)
  c.restore()
}
