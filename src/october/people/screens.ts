import type {Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,type as label} from '../../overture/paint.ts'
import {alpha,box,edge} from '../../august/stage.ts'
import {rand,fract,sat} from '../../stage/math.ts'
import {room,rectClip,milk,blue,gilt,ebony,tau} from './stage.ts'

const phosphor='#bdffde'

function rain(c:C,t:number){
  c.save()
  c.clip(new Path2D('M922 0H1000V149L922 159ZM922 187L1000 172V386L922 376ZM695 95L736 78V181H695Z'))
  for(let i=0;i<40;i++){
    const x=(i<10?692:920)+rand(i*7)*(i<10?49:82)
    const y=fract(t*(.12+.74*rand(i+9))+rand(i))*401
    edge(c,[x,y],[x+.7,y-6-rand(i+51)*18],.5+rand(i),'#c7e5ff80')
    oval(c,x,y,.8,1.2,'#edf8ff9d')
  }
  c.restore()
}

// An abstract tip with no names or allegation on the form.
function form(c:C,t:number){
  label(c,'Police tip',-85,-46,23,phosphor)
  const lines=[160,125,144]
  lines.forEach((width,i)=>{
    const p=sat((t-63.03-.35*i)/.35),y=-24+i*19
    for(let j=0;j<width*p;j+=21){
      edge(c,[-84+j,y],[-84+Math.min(j+13,width*p),y],5,'#a9dfc7')
    }
    if(p>0&&p<1)edge(c,[-81+width*p,y-6],[-81+width*p,y+6],2,milk)
  })
  const press=pulse(t,64.9,.082)
  box(c,-30,34+3*press,115,34,4,press>.45?gilt:phosphor)
  label(c,'Submit',27,57+3*press,18,blue,'900 Gotham','center')
  alpha(c,ease(63.9,64.14,t),()=>{
    const s=1-.21*press
    c.translate(mix(88,69,ease(64,64.76,t)),mix(84,60,ease(64,64.76,t)))
    c.scale(s,s)
    paint(c,'M0 0L2 20L7 16L12 25L17 22L12 14L19 13Z',milk,1.6,ebony)
  })
}

function filter(c:C,t:number){
  const y=72*(1-ease(65.45,66.28,t))+3.6*pulse(t,66.87,.1)
  const fall=sat((t-65.68)/1.12)
  c.save()
  c.translate(0,y)
  paint(c,'M-77 42V8Q-77 3 -71 3H-29L-18 14H73Q78 14 78 20V63H-77Z','#d68a46',1.8,'#ffdfa1')
  c.restore()
  alpha(c,1-ease(66.7,66.84,t),()=>{
    c.translate(-8*Math.sin(fall*Math.PI),mix(-61,56,fall*fall))
    c.rotate(-.25*Math.sin(fall*Math.PI))
    const k=1-.28*fall
    c.scale(k,k)
    box(c,-46,-25,92,54,4,phosphor,2,blue)
    paint(c,'M-45 27L-6 -7H5L45 27',null,2,blue)
    paint(c,'M-45 -23L-6 5Q0 10 6 5L45 -23',phosphor,2,blue)
  })
  c.translate(0,y)
  paint(c,'M-74 25H74Q84 25 83 32L79 69Q78 75 73 75H-73Q-79 75 -80 69L-84 32Q-84 25 -74 25Z',
    tint(c,0,25,0,75,'#ffebad','#ffbb6a'),1.6,'#724022')
  label(c,'Spam',0,58,27,'#452b22','900 Gotham','center')
  alpha(c,ease(66.78,67.27,t),()=>{
    const ring=new Path2D()
    ring.arc(0,-41,26,0,tau)
    paint(c,ring,null,4,gilt)
    edge(c,[0,-53],[0,-41],5,gilt)
    oval(c,0,-30,2.8,2.8,gilt)
  })
}

export const tip:Shot=(c,w,h,t,a,low)=>{
  if(low)t=68.45
  const near=ease(62.2,64.65,t)*.7+.3*ease(65.4,68,t),pull=ease(68.15,71,t)
  room(c,w,h,a['people-station'],mix(621,658,near),332,mix(430,242,near)+46*pull,328-92*near+41*pull)
  rain(c,t)
  spot(c,433,328,113,104,'#ffce7635','#ffa25000')
  c.save()
  c.clip(new Path2D('M552 233Q610 217 771 227Q781 228 778 257L772 428Q771 442 762 441Q658 444 548 421Q540 420 539 401Q534 295 545 242Z'))
  spot(c,660,330,143,139,'#6fe99235','#78eebb00')
  c.translate(658,331)
  c.transform(1,.045,-.032,1,0,0)
  const submit=ease(64.94,65.48,t)
  alpha(c,1-submit,()=>{
    c.translate(0,-45*submit)
    c.scale(1-.56*submit,1-.69*submit)
    form(c,t)
  })
  alpha(c,ease(65.12,65.48,t),()=>filter(c,t))
  c.fillStyle='#04271f1c'
  for(let y=-116;y<121;y+=2.7)c.fillRect(-130,y,260,.8)
  c.fillStyle='#dfffd418'
  c.fillRect(-130,242*fract(.32*t)-121,260,3)
  c.restore()
  c.restore()
}

function message(c:C,y:number,time:number,line1:string,line2:string){
  const f=ease(-.15,.19,time)
  alpha(c,f,()=>{
    c.translate(15,y+(1-f)*28)
    box(c,0,0,197,62,14,'#d8efef')
    paint(c,'M0 42L-5 62L16 59Z','#d8efef')
    label(c,line1,13,26,18,blue,'700 Gotham','left',174)
    label(c,line2,13,47,18,blue,'700 Gotham','left',174)
  })
}

function phone(c:C,t:number){
  // Keep the screen registered to the long and short edges of the handset.
  c.transform(1,.219,-.34,1,514,74)
  rectClip(c,0,0,236,447,25)
  const warning=ease(100.23,100.66,t)
  const glow=pulse(t,97.85,.15)+pulse(t,99.1,.15)
  spot(c,86,170,215,276,'#74ccff36','#9ae5fc00')
  alpha(c,glow,()=>spot(c,12,138,145,265,'#9fdbff58','#9ae5fc00'))
  label(c,'Unknown sender',117,58,18,milk,'700 Gotham','center')
  edge(c,[13,73],[217,73],1,'#aacad26d')
  c.translate(0,-14*warning)
  message(c,107,t-97.85,'We have a job','for you.')
  message(c,182,t-99.10,'Just pay a fee','to get started.')
  alpha(c,warning,()=>{
    c.translate(11,271+(1-warning)*90-4*pulse(t,100.53,.12))
    box(c,0,5,215,133,16,'#0e1820')
    box(c,0,0,215,133,16,tint(c,0,8,0,124,'#ffe9b1','#ffbd72'))
    paint(c,'M107 12L128 49H86Z',null,3,'#582820')
    edge(c,[107,25],[107,34],3.6,'#582820')
    oval(c,107,41,2,2,'#582820')
    label(c,'Possible scam',107,80,23,'#402424','900 Gotham','center',189)
    label(c,'Pause before paying.',107,109,17,'#402424','700 Gotham','center',190)
  })
  const sheen=mix(-300,490,ease(96.4,103.5,t))
  c.fillStyle=tint(c,sheen,0,sheen+130,0,'#ffffff00','#ffffff0c','#ffffff00')
  c.fillRect(-10,0,260,470)
}

export const scam:Shot=(c,w,h,t,a,low)=>{
  if(low)t=102.3
  const near=ease(96.4,99.4,t),down=ease(99.85,101.86,t)
  room(c,w,h,a['people-coast'],mix(485,575,near)-56*down,mix(312,249,near)+84*down,
    530-185*near-12*down,478-136*near+44*down,'#201b1c')
  for(let i=0;i<3;i++){
    const y=178-182*fract(t*.39+i/3),x=189+i*26+6*Math.sin(t*1.9+i*5)
    alpha(c,.26*Math.sin(Math.PI*fract(t*.39+i/3)),()=>{
      const p=new Path2D()
      p.moveTo(x,y)
      p.bezierCurveTo(x-10,y-33,x+26,y-44,x+11,y-88)
      paint(c,p,null,3.7,tint(c,0,y,0,y-76,'#fff5d900','#fff4d5','#fff5d900'))
    })
  }
  phone(c,t)
  c.restore()
}
