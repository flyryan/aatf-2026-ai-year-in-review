import {type C,type Point,ease,oval,paint,spot,tint,pulse,windowed,TAU} from '../overture/paint.ts'
import {alpha,at,edge,flecks,rand,rem,star,tone} from '../september/stage.ts'
import {travel} from '../september/camera.ts'
import {leaf} from './folders.ts'
import {room,enter} from './studio.ts'
import {Footage} from '../overture/footage.ts'
import take from '../../art/october/numberphile.json' with {type:'json'}
import {at as begins,start} from './timing.ts'
import type {Shot} from './art.ts'

// In August the dial measured the share of points known to be on the
// center line. Here the shutters show an exclusion region. Only the two
// OUTER eighths close. All the plotted lights stay on the line.
export const span=428
export function bound(t:number){
  return span*(.5-.125*ease(22.99,26.49,t))
}
const point=(side:number,u:number,b:number):Point=>[500+side*b,107+u*483]
export function aperture(w:number,h:number,t:number){
  const k=travel(t,[[20,1.74],[21.76,1.281],[23.5,1.069],[26.45,1],[30.5,.91],[38.9,.926],[41,1.22]])
  return room(w,h,499,369,676,635,k,.702,.502,.635)
}
export const axis=(w:number,h:number,t:number)=>at(aperture(w,h,t),500,340)

function curtain(c:C,side:number,t:number,b:number){
  const move=ease(22.99,26.49,t)
  c.save();c.translate(500,0);c.scale(side,1)
  c.globalCompositeOperation='screen'
  const glow=.5+.36*pulse(t,26.51,.49)+.145*Math.cos(t*2)
  spot(c,b,355,92,322,'#36f9de8a','#209ad345','#098ac500')
  c.fillStyle=tint(c,b-92,0,b+2,0,'#1f95f100','#4ccde923','#a9fff084')
  c.fillRect(b-92,17,93,707)
  for(let i=0;i<60;i++){
    const p=i/60,s=rand(i*91)
    const x=b-64*p*p
    const y=45+90*rand(i*39)
    const end=655-88*s
    const bend=p*(8+20*Math.sin(s*7+t*.97))
    const ribbon=new Path2D()
    ribbon.moveTo(x,y)
    ribbon.bezierCurveTo(x-bend,183,x+bend,431,x+3*s,end)
    const g=tint(c,0,y,0,end,'#74ffee00','#3be0fb','#b4fff8','#2beeb7','#a3fbff00')
    c.globalAlpha=(1-.93*p)*(.049+.137*glow)*(.7+.3*Math.sin(t*2+32*p))
    paint(c,ribbon,null,.97+3.2*s,g)
  }
  c.globalAlpha=1
  edge(c,[b,54],[b,672],1.52,'#98ffefa9')
  for(let j=0;j<53;j++){
    const p=rem(rand(j*41)+t*(.027+.16*rand(j*7)))
    const x=b-47*rand(j*1.87)**2
    const y=80+p*537
    c.globalAlpha=Math.sin(p*Math.PI)*(.21+.67*pulse(move,.84,.274))
    oval(c,x,y,.5+rand(j),1.62,'#adfff4')
  }
  c.restore()
}

function sky(c:C,t:number){
  const b=bound(t)
  const show=windowed(t,21.37,22.99,begins.tao-.72,begins.tao)
  const glow=1+.5*pulse(t,26.51,.73)
  c.save()
  c.beginPath();c.ellipse(500,367,342,329,0,0,TAU);c.clip()
  // An extremely faint curtain whose two edges mark the admissible band.
  alpha(c,show,()=>{
    c.fillStyle=tint(c,500-b,0,500+b,0,'#21988839','#0079b22b','#0a8e903b')
    c.fillRect(500-b,10,2*b,720)
    for(const sign of [-1,1])curtain(c,sign,t,b)
    c.save()
    c.globalCompositeOperation='screen'
    spot(c,500,350,121,470,'#ffd16d53','#ffd16d00')
    spot(c,500,350,43*glow,401,'#ffd394ae','#a4602100')
    c.restore()
    edge(c,[500,25],[500,728],1.6*glow,'#fff9bd')
    for(let i=1;i<27;i++){
      const u=(i+.03+.47*Math.cos(i*19))/28
      const p=point(0,u,b)
      const a=.36+.64*pulse(t,22.43+u*1.44,.39)
      const y=p[1]+9*Math.sin(.7*t+u)
      const size=3.1+8.36*rand(i)**3+.9*Math.cos(t*3+i)
      oval(c,500,y,.43*size,.43*size,tone)
      star(c,500,y,size*glow*a,.187*Math.sin(i))
    }
    for(const s of [-1,1]){
      const finish=ease(23.1,26.48,t)
      const [x,y]=point(s,.5,b)
      spot(c,x,y,6,94+76*pulse(t,26.48,.24),'#b3fff8da','#8cfff400')
      for(let i=0;i<8;i++){
        const v=i/7
        edge(c,[500+s*span*.5,209+v*280],[500+s*b,209+v*280],.84,'#97faf443')
        alpha(c,finish,()=>oval(c,500+s*span*.5,209+v*280,1.5,1.5,'#98fbed7e'))
      }
    }
  })
  c.restore()
}

function remnants(c:C,t:number){
  const p=ease(20.34,23.72,t)
  const fade=windowed(t,20.04,21,22.42,23.95)
  for(let i=0;i<256;i++){
    const u=rem(rand(i*17)+.43*t),a=TAU*(u*1.26-.41*t)
    const reach=(1-p)*(91+80*rand(i*7))
    const x=500+reach*Math.sin(a)
    const y=648-614*u+reach*Math.cos(a)*.36
    alpha(c,fade*Math.sin(u*Math.PI),()=>{
      if(i%9===0&&p<.86){
        const w=39*(1-p)*Math.cos(7*u+i)
        leaf(c,x,y,w,45*(1-p),1.04*Math.sin(a),w*.27,.5)
      }else{
        const r=.6+1.37*rand(i)
        oval(c,x,y,r,r,'#fff4ab')
        if(i%13===4)star(c,x,y,5.72*rand(i))
      }
    })
  }
}

export const strip:Shot=(c,w,h,t,a)=>{
  const f=aperture(w,h,t)
  enter(c,f,a.vault)
  sky(c,t)
  if(t<24)remnants(c,t)
  const shine=pulse(t,26.53,.54)
  const k=ease(25.23,28.32,t)
  alpha(c,1-ease(begins.tao-.72,begins.tao,t),()=>{
    star(c,500,430-215*k,9+21*shine)
    flecks(c,t,480,302,617,599,69)
  })
  c.restore()
}

// Hold on the observatory. The same brass rim frames the interview and
// the entire documentary shot runs at its original cadence and aspect.
export const excerpt={
  clip:new Footage(take.movie,take.fps,take.frames),
  at:start+begins.tao+take.lead
}
export const tao:Shot=(c,w,h,t,a,low)=>{
  const f=aperture(w,h,t)
  enter(c,f,a.vault)
  const show=low?1:windowed(t,begins.tao,begins.tao+take.lead,begins.withdrawal-.8,begins.withdrawal-.27)
  if(t<begins.tao)sky(c,t)
  alpha(c,show,()=>{
    c.save()
    c.beginPath();c.ellipse(500,371,345.7,335.2,0,0,TAU);c.clip()
    c.drawImage(excerpt.clip.frame(a.numberphile,low),154,25,692,692)
    const edge=c.createRadialGradient(500,371,295,500,371,346)
    edge.addColorStop(0,'#0c0a1600')
    edge.addColorStop(.76,'#130c2020')
    edge.addColorStop(1,'#100b1880')
    c.fillStyle=edge;c.fillRect(154,25,692,692)
    c.restore()
  })
  c.restore()
}
