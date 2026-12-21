import {type C, type Point, type Art,focus,ease,mix,tint,line,pen,oval,rect,brass,bolt,foley,track,text,halo,sparkle,dissolve,pulse,TAU} from './stage.ts'
import {receiverEdge,office} from '../crossing/office.ts'
import {night} from './whirl.ts'

// Show a ratio, not a fictional measurement of the test's absolute length.
// Every stop on the scale is twice as far from the left-hand zero.
export function span(t:number){
  const phase=foley.doubles.map(hit=>ease(hit-.8,hit,t))
  return 1+phase[0]+2*phase[1]+4*phase[2]
}

function guide(c:C,t:number,from:number,to:number,y:number){
  const pos=mix(from,to,ease(277.81,278.59,t))
  c.lineCap='round'
  const glow=.3+.18*Math.cos(t*5.71)
  line(c,[from,y],[pos,y],7,'#b8792077')
  line(c,[from,y],[pos,y],2.7,'#fed987')
  dissolve(c,glow,()=>halo(c,pos,y,83,14))
  for(const x of [from,pos]){
    oval(c,x,y,9,9,'#2c2533',0,3,'#ffd391')
    oval(c,x,y,4,4,'#fff4c8')
  }
}
function wheel(c:C,x:number,y:number,r:number,a:number){
  c.save();c.translate(x,y);c.rotate(a)
  const p=new Path2D()
  for(let i=0;i<18;i++)for(const [offset,k] of [[-.46,.86],[-.32,1],[.28,1],[.44,.86]]){
    const theta=TAU*(i+offset)/18,xx=r*k*Math.cos(theta),yy=r*k*Math.sin(theta)
    if(!i&&offset<-.4)p.moveTo(xx,yy);else p.lineTo(xx,yy)
  }
  p.closePath()
  c.fillStyle=brass(c,-r,r);c.fill(p)
  c.strokeStyle='#361e1b';c.lineWidth=2.1;c.stroke(p)
  oval(c,0,0,r*.69,r*.69,'#281b16',0,1.9,'#ffde93')
  for(let i=0;i<3;i++){c.rotate(TAU/6);line(c,[-r*.743,0],[r*.743,0],r*.138,'#cb8f4c')}
  bolt(c,0,0,r*.246,.7)
  c.restore()
}
function caliper(c:C,u:number,t:number){
  const x0=-314,step=78.5,x=x0+u*step
  const punch=foley.doubles.reduce((s,h)=>s+pulse(t,h,.116),0)
  const mark=ease(278.32,278.86,t)*(1-ease(284.05,284.75,t))
  dissolve(c,mark,()=>{
    const side=tint(c,-2,-97,0,120,'#fee1a3','#ba7a39','#fff4bc','#b77938','#492b19')
    const plate=tint(c,0,-84,0,90,'#4a3a33','#231d22','#090f20','#302432')
    // Inset gears turn in proportion to the carriage's travel.
    for(let i=0;i<6;i++)wheel(c,-269+108*i,47,59,(i%2?1:-1)*(x/55-.032*t)+(i%2?.17:0))
    rect(c,-370,-68,740,157,17,plate,6,'#1a1521')
    rect(c,-365,-63,730,147,13,null,6,side)
    rect(c,-357,-54,714,129,10,tint(c,0,-54,0,70,'#1f3540','#102736','#132735','#32505d'),3,'#51362d')
    rect(c,x0,-11,x-x0,25,4,tint(c,0,-15,0,15,'#ac6127','#fff3ba','#e5984c'))
    rect(c,x0,15,x-x0,4,1,'#4c2f22')
    for(let i=0;i<=64;i++){
      const dx=x0+i*step/8,a=i%8?i%4?9:14:24
      line(c,[dx,-50],[dx,-50+a],i%8?2.15:3.9,i<=8*u?'#fff2bf':'#97a8a3')
    }
    for(const j of [0,1,2,4,8]){
      const dx=x0+j*step
      text(c,j?j+'×':'0',dx,55,31,j<=u+.1?'#ffebbe':'#9caeb1','600 Jet','center')
    }
    for(const dx of [-341,341])for(const dy of [-34,56])bolt(c,dx,dy,6.5,dx+dy)
    const pointer:Point[]=[[x-20,-76],[x+20,-76],[x+17,-48],[x,-18],[x-17,-48]]
    pen(c,pointer,tint(c,x-20,0,x+20,0,'#823123','#f18044','#e45439','#9f3029'),3,'#351c20')
    bolt(c,x,-60,7,x*.0082)
    line(c,[x,-17],[x,18],3,'#fff5bc')
    halo(c,x,2,42+63*punch,41+23*punch)
    sparkle(c,x,2,10+23*punch,.2*t)
    guide(c,t,x0,314,-121)
    text(c,'50% success',0,-161,41,'#fae1af','700 Gotham','center')
    text(c,'Hours of human work',0,199,49,'#fffaec','700 Gotham','center')
    const light=ease(278.84,279.09,t)
    dissolve(c,light,()=>{
      const ix=foley.doubles.findLastIndex(h=>t>=h-.16)+1
      const copy=['Starting length','3.6 months later','7.2 months later','10.8 months later'][ix]
      const fade=foley.doubles.reduce((v,h)=>v*(1-pulse(t,h-.16,.142)),1)
      dissolve(c,fade,()=>text(c,copy,0,259,36,'#9ee1dd','600 Jet','center'))
    })
  })
}

export function horizon(c:C,w:number,h:number,t:number,a:Art,low:boolean,deskTime:number){
  const {x,y,k}=focus(w,h),ret=ease(284.18,285.15,t)
  if(t>284.18){
    c.save()
    office(c,w,h,deskTime,a,low)
    c.restore()
    dissolve(c,1-ret,()=>night(c,w,h,t,a))
  }
  if(ret>=1)return
  const [dx,dy]=receiverEdge(w,h,deskTime)
  c.save()
  c.translate(mix(x,dx,ret),mix(y,dy,ret))
  c.rotate(.04*ret)
  const scale=track(t,[[277.44,1],[278.91,.96,.008],[283.48,1.036,.022],[285.2,.81]])
  c.scale(k*scale,k*scale)
  const u=ease(277.54,278.5,t)
  const brightness=ease(277.44,277.94,t)*(1-ease(284.34,285.157,t))
  dissolve(c,brightness,()=>{
    const half=4+34*Math.sin(Math.PI*u)
    const h=half*(1-ret*.926)
    const glow=brass(c,-h,h)
    rect(c,-373,-h,746,h*2,Math.min(9,h),glow)
    for(let j=-32;j<=32;j++){
      const x=j*11.45
      const d=j%4?j%2?.38:.48:.8
      line(c,[x,-h],[x,h*(2*d-1)],2.25,'#54342d')
    }
    halo(c,Math.sin((t-277.8)*2)*348,0,119,12)
  })
  caliper(c,span(t),t)
  c.restore()
}
