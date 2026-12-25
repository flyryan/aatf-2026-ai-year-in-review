import {type C,windowed,pulse,ease,mix,spot,tint,paint,type as text,TAU} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'
import {chamber} from './chamber.ts'
import {verification} from './verification.ts'
import {star} from './entrance.ts'

const pages=166
const half=221,top=-348,bottom=222
const face='M-221-348H221V222H-221Z'

function cover(c:C){
  const vellum=tint(c,-225,-328,209,242,'#ffe1a0','#ffefcb','#fff8e6','#f9e7bf','#e6c691')
  paint(c,face,vellum,1.58,'#533b2c')
  c.save()
  c.clip(new Path2D(face))
  c.fillStyle=tint(c,-221,0,-201,0,'#723f1f21','#fff3bf85','#fff0c500')
  c.fillRect(-221,-350,21,580)
  for(let j=0;j<1200;j++){
    c.fillStyle=j%2?'#8d572a12':'#fff9e546'
    c.fillRect(-half+2*half*rand(650+j),top+570*rand(j+3),rand(j*97)*2.87,.94)
  }
  c.strokeStyle='#9f713c';c.lineWidth=1.16
  c.strokeRect(-202,top+19,404,bottom-top-38)
  c.strokeStyle='#af884b9a';c.lineWidth=.66
  c.strokeRect(-198,top+23,396,bottom-top-46)
  c.fillStyle='#162735';c.textAlign='center';c.textBaseline='alphabetic'
  c.font='bold 36px Georgia,serif'
  c.fillText('Finite Time Blowup',0,-276,373)
  c.fillText('for Navier–Stokes',0,-235,373)
  text(c,'OpenAI',0,-189,20,'#444032','700 Gotham','center')
  paint(c,'M-95 -196H-55M55 -196H95M-70 172H-8M8 172H70',null,1.2,'#a28248')
  paint(c,'M0 166L5 172L0 178L-5 172Z','#866028')
  c.restore()
}

// Independent pages settle beneath the frontispiece. Each edge keeps its
// own offset at rest so the stack does not expand and contract as a slab.
function ream(c:C,t:number){
  const fly=ease(52.44,55.38,t)
  if(fly<=0)return
  const n=Math.min(pages,1+Math.floor((t-52.44)/2.154*pages))
  c.save()
  c.globalAlpha*=ease(52.44,52.95,t)
  const ink=tint(c,-230,182,234,198,'#98683d','#d7ad75','#a48058','#916442')
  const depth=ease(52.78,55.13,t)
  if(depth){
    c.save();c.translate(24*(1-depth),29*(1-depth))
    c.beginPath();c.moveTo(-221,221);c.lineTo(-221+24*depth,222+29*depth)
    c.lineTo(221+24*depth,222+29*depth);c.lineTo(221+24*depth,-348+29*depth)
    c.lineTo(221,-348);c.closePath()
    c.globalAlpha*=ease(52.91,53.07,t)
    c.fillStyle=ink;c.fill();c.restore()
  }
  for(let i=0;i<n;i++){
    const a=52.44+2.154*i/pages
    const u=ease(a,a+.633,t)
    if(!u)continue
    const j=1-(i+1)/pages
    const dx=24*j+(rand(i*2)-.5)*1.71,dy=29*j+(rand(i*9)-.5)*1.43
    const angle=.0034*(rand(i*31)-.5)
    c.save()
    c.translate(dx+(376+155*rand(i))*(1-u),dy-(664+410*rand(i*3))*(1-u))
    c.rotate(angle+(1-u)*(.223+rand(i*11)*.461))
    if(u===1&&i+1<n&&i!==pages-1){
      c.strokeStyle=i%4?'#f0cd8c':'#7c4f2b'
      c.lineWidth=.65
      c.beginPath();c.moveTo(-half,bottom);c.lineTo(half,bottom);c.lineTo(half,top);c.stroke()
      c.restore()
      continue
    }
    c.globalAlpha*=ease(.04,.45,u)
    if(i===pages-1){
      cover(c)
      verification(c,t,0,0,149,1,0)
    }
    else{
      const curl=53*Math.sin(Math.PI*u)
      c.beginPath();c.moveTo(-half,top)
      c.lineTo(half,top);c.lineTo(half,bottom-1.2*curl)
      c.bezierCurveTo(84,bottom+curl*.62,-117,bottom-.19*curl,-half,bottom)
      c.closePath()
      // 77 pages land in a second. Two tones further apart would flicker.
      c.fillStyle=i%2?'#f8e4b8':'#ffeac0';c.fill()
      c.strokeStyle='#7b552f';c.lineWidth=.81;c.stroke()
      if(u<.989){
        c.beginPath()
        for(let l=0;l<28;l++){
          const y=-290+l*16.8
          c.moveTo(-175,y);c.lineTo(140+35*rand(l*3+i),y)
        }
        c.strokeStyle='#75634c78';c.lineWidth=1.3;c.stroke()
      }
    }
    c.restore()
  }
  c.restore()
}

export function lastLight(c:C,w:number,h:number,t:number){
  const phone=1-ease(.94,1.33,w/h)
  const k=Math.min(w*(.631+.169*phone),h*(.647-.222*phone))/440
  const q=chamber(w,h,46.37)
  const into=ease(46.28,48.36,t),arrival=ease(52.45,55.64,t)
  const x1=mix(q.X,w*(.68-.18*phone),into)
  const y1=mix(q.flowY,h*(.52+.103*phone),into)
  const x=mix(x1,w*(.676-.18*phone),arrival)
  const y=mix(y1,h*(.56+.106*phone),arrival)
  const a=mix(-.132,-.077,ease(52.4,60,t))
  const backdrop=ease(46.27,47.57,t)
  c.save()
  c.globalAlpha*=backdrop
  c.fillStyle=tint(c,0,0,w,h,'#051521','#0c2433','#071620')
  c.fillRect(0,0,w,h)
  c.globalCompositeOperation='screen'
  spot(c,x,y,h*.79,h*.76,'#1164739d','#2559964e','#18374500')
  for(let j=0;j<239;j++){
    const age=(rand(71+j)+t*(.06+.088*rand(181+j)))%1
    const angle=rand(j*4+77)*TAU+.085*t
    const r=h*(.11+.551*rand(371+j))/(1.09-age)
    const u=x+r*Math.cos(angle),v=y+r*Math.sin(angle)
    const size=(.72+.82*rand(j*53))*h/1030/(1.13-age)
    c.globalAlpha=windowed(age,0,.17,.81,1)*backdrop*(.28+.58*rand(j))
    c.fillStyle=j%6===0?'#a6eed8':'#ffce75';c.fillRect(u,v,size,size)
  }
  c.restore()
  const burst=pulse(t,46.589,.369)
  if(burst>.001){
    c.save()
    c.globalAlpha*=burst
    c.globalCompositeOperation='lighter'
    const flash=ease(46.304,46.98,t)
    const glow=h*(.16+flash*.61)
    spot(c,q.X,q.flowY,glow,glow*.73,'#fffbdb','#eda04765','#f6903000')
    spot(c,q.X,q.flowY,glow*1.57,glow*.102,'#fff7dd','#ffa53556','#ffbb4e00')
    star(c,q.X,q.flowY,h*(.024+.171*flash),t*.34);c.restore()
  }
  if(t<54){
    const R=mix(Math.min(h*.438,w*(.247+.17*phone)),k*148,arrival)
    verification(c,t,x,y,R,0,a*arrival)
  }
  if(t>52.44){
    c.save()
    c.translate(x,y)
    c.rotate(a);c.scale(k,k)
    c.save();c.globalAlpha*=ease(52.96,53.38,t)
    spot(c,54,151,414,322,'#020c13eb','#01070f91','#00020b00');c.restore()
    ream(c,t)
    c.restore()
  }
}
