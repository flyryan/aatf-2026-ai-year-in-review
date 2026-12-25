import {type C,type Point,ease,mix,TAU,tint,spot,sheet,paint,oval,type as text,pulse} from '../overture/paint.ts'
import {lights,glass} from '../october/shutters.ts'
import {rand} from '../stage/math.ts'
import {type View,dissolve,halo,line,pen,sparkle,track} from './light.ts'
import {metal,ring,armillary} from './brass.ts'
import {filmTime,stageTime} from './interview.ts'
import {ports,release,filled,weave,burst,glare,strike} from './partners.ts'
import type {Art} from './art.ts'
import {emptied} from '../overture/kept.ts'

// The front counts the years. On the back the clasp sparks travel in
// opposite directions, meeting at the point of flight.
export const years=2026-1859
const sweep=(t:number,n:number)=>n===years?ease(35.97,40.04,t):ease(stageTime(release),stageTime(filled),t)
export const illuminated=(t:number,n:number)=>Math.floor(n*sweep(t,n)+1e-9)
const faceRadius=271
// Inside the smallest rim the dial is open. The one sky behind it shows
// through and holds still while the ring, its ticks and its type turn.
export const opening=207
const point=(a:number,r:number):Point=>[Math.sin(a)*r,-Math.cos(a)*r]
function rim(c:C,r:number,depth:number,color:string[]){
  const ring=tint(c,-.6*r,-r,.6*r,r,...color)
  oval(c,0,0,r,r,'#0000',0,depth,ring)
  oval(c,0,0,r-depth/2,r-depth/2,'#0000',0,1.95,'#381c1c')
}
const dials=new Map<number,HTMLCanvasElement>()
export function clearDials(){
  for(const d of dials.values())d.width=d.height=1
  dials.clear()
}
emptied(clearDials)
function aperture(c:C,n:number,on:boolean){
  const w=TAU*faceRadius/n
  const a=w*(n===years?.361:.305),k=n===years?31:35
  const lineColor=on?'#ffd567':'#180f17'
  const g=on?tint(c,0,-k,0,k,'#ba4e20','#f4872e','#ffed74','#ffffec','#ffdf78','#ffd976','#b3451e'):
    tint(c,0,-k,0,k,'#0a1527','#163853','#55969a','#194557','#0a1f31')
  if(n===years){
    pen(c,[[0,-k],[a,-k+7],[a*.83,k-6],[0,k],[-a*.83,k-6],[-a,-k+7]],g,1.31,lineColor)
    if(on)line(c,[0,-k+9],[0,k-10],1.45,'#fffde9')
  }else{
    paint(c,'M0 -35L14 -19L10 18L0 35L-10 18L-14 -19Z',g,2.2,lineColor)
    paint(c,'M0 -30L2 0L10 -17Z',on?'#ffffdc':'#acf3ef5c')
    paint(c,'M-12 -16L-2 0L0 30L-9 17Z',on?'#ffe993':'#092f45ad')
    paint(c,'M0 30L11 -16L10 18Z',on?'#ffbc78':'#94ece84c')
  }
}
function dial(art:Art,n:number){
  const prev=dials.get(n)
  if(prev)return prev
  const size=1728,c=sheet(size,size)
  c.translate(size/2,size/2)
  c.scale(size/744,size/744)
  const g=c.createRadialGradient(-26,-83,0,0,0,342)
  for(const [i,col] of ['#265269','#1c3754','#0b1e39','#061a30','#2c4055','#050d19'].entries())g.addColorStop(i/5,col)
  oval(c,0,0,343,343,g,0,8,'#1e0f13')
  c.save()
  c.globalCompositeOperation='destination-out'
  oval(c,0,0,opening,opening,'#000')
  c.restore()
  for(let j=0;j<n;j++){
    c.save()
    c.rotate(TAU*j/n)
    c.translate(0,-faceRadius)
    aperture(c,n,false)
    c.restore()
  }
  // Engrave the chapter ring only once, not once per frame.
  ring(c,art,0,368,-.012)
  for(const [r,w] of [[307,6],[233,9],[221,4],[208,2]])rim(c,r,w,metal)
  for(let i=0;i<60;i++){
    const a=i*TAU/60
    const major=i%5===0
    line(c,point(a,218),point(a,major?201:213),major?3.18:1.56,'#ffe8a9')
    if(major){
      const [x,y]=point(a,192)
      oval(c,x,y,4.1,4.1,'#d28b3b')
      sparkle(c,x,y,11.7,a)
      if(n===ports){
        for(let j=-1;j<=1;j+=2){
          const [ux,uy]=point(a+j*.063,195)
          oval(c,ux,uy,1.8,1.8,'#dfab53')
        }
      }
    }
  }
  for(const i of [-1,1]){
    const path=new Path2D()
    path.arc(0,0,180,i*Math.PI/2-.46,i*Math.PI/2+.46)
    paint(c,path,null,1.53,'#e3b362b0')
  }
  dials.set(n,c.canvas)
  return c.canvas
}

function hand(c:C,t:number,n:number){
  const u=sweep(t,n),angle=TAU*u
  const light=pulse(t,n===years?40.04:stageTime(filled),.47)
  const steps=illuminated(t,n)
  const sector=(i:number)=>n===years?i:(i%2===1?1:-1)*Math.ceil(i/2)
  for(let i=0;i<steps;i++){
    c.save();c.rotate(sector(i)*TAU/n);c.translate(0,-faceRadius)
    aperture(c,n,true)
    c.restore()
  }
  c.save();c.globalCompositeOperation='screen'
  const path=new Path2D()
  const start=-Math.PI/2-(n===ports?angle*.5:TAU/n/2)
  path.arc(0,0,faceRadius,start,start+angle)
  if(u>0){
    for(const [w,a] of [[131,.121],[82,.24],[19,.52]])dissolve(c,a+light*.19,()=>{
      paint(c,path,null,w,'#ff9039')
    })
  }
  for(let i=0;i<steps;i++){
    const [x,y]=point(sector(i)*TAU/n,faceRadius)
    const m=Math.pow(.5+.5*Math.sin(t*5+i*2.4),10)
    const s=(n===years?13:26)*(m+.324*light)
    if(s<1)continue
    halo(c,x,y,s*2,s*2)
    sparkle(c,x,y,s,.2)
  }
  c.restore()
  if(n===ports)return
  c.save();c.rotate(angle)
  paint(c,'M-23 -237L0 -315L23 -237L14 -224L-14 -224Z',tint(c,-22,0,22,0,...metal),2,'#251216')
  paint(c,'M-12 -246L0 -291L12 -246L0 -235Z','#8a2812',2,'#efbd62')
  oval(c,0,-247,7,7,'#fff6bc')
  c.globalCompositeOperation='screen'
  const heat=.24+.76*ease(.002,.078,u)
  dissolve(c,heat,()=>{
    halo(c,0,-faceRadius,62+light*99,88+light*81)
    halo(c,0,-faceRadius,126,8,'white')
    sparkle(c,0,-faceRadius,28+light*94)
    for(let i=0;i<32;i++){
      const x=-rand(i*27)*82,y=-faceRadius+94*(rand(i*31)-.5)
      const width=6+11*rand(i*18)
      halo(c,x,y,width,width)
      if(i%5===0)sparkle(c,x,y,width)
    }
  })
  c.restore()
}

// Recall the observatory inside the timepiece. The gold meridian
// stays fixed while the map turns. Its original 31 lights never have
// to jump sideways to make the line true.
export const readStart=36.24,readEnd=38.627
export const revealYear=(t:number)=>ease(readEnd,readEnd+.688,t)
export const lineY=lights.map(l=>(l.y-glass.y)*174/glass.ry)
const underline=lineY[lineY.length-1]
export const beacons=lineY.filter((_,i)=>i%5===0)
export const needleY=(t:number)=>mix(-164,underline,ease(readStart,readEnd,t))
function meridian(c:C,t:number){
  if(t<=35.48||revealYear(t)===1)return
  const on=ease(35.48,36.35,t)
  const off=ease(readEnd-.42,readEnd+.017,t)
  const R=172
  const centre=TAU*(t-35.74)/23
  c.save()
  dissolve(c,on*(1-off),()=>{
    oval(c,0,0,R,R,tint(c,0,-R,0,R,'#0916287c','#051730ed','#091a3985'))
  })
  c.globalCompositeOperation='screen'
  dissolve(c,on*(1-off),()=>{
    // Keep the glass blue enough to read each gold point on the line.
    dissolve(c,.181,()=>halo(c,0,0,195,191,'cyan'))
    // Brass rim and latitude rings in the glass.
    c.save()
    c.beginPath();c.arc(0,0,R,0,TAU);c.clip()
    for(let i=-5;i<=5;i++){
      const a=i*Math.PI/11
      const r=R*Math.sin(centre+a)
      if(Math.abs(r)>2.2)oval(c,0,0,Math.abs(r),R,'transparent',0,1.14,'#7cb3cc6a')
      const y=R*Math.sin(a)
      line(c,[-R,y],[R,y],i===0?2:1.31,i===0?'#fac13e85':'#7ce0ff57')
    }
    c.restore()
    oval(c,0,0,R,R,'transparent',0,2,'#eec270cb')
    oval(c,0,0,R-5,R-5,'transparent',0,1,'#64d0eaaf')
  })
  const lead=needleY(t)
  dissolve(c,on*(1-off),()=>{
    const low=mix(-177,underline,off),high=mix(177,underline,off)
    line(c,[0,low],[0,high],1.56,'#fff0a9a0')
    dissolve(c,.14,()=>halo(c,0,(low+high)/2,12,(high-low)*.68))
    for(const [j,y] of lineY.entries()){
      const l=lights[j].size
      const flicker=.5+.5*Math.sin(5.73*t+j*3.56)
      const bright=beacons.includes(y),passing=pulse(lead,y,11)
      const r=(bright?9.93:1.87+.302*l)*(.82+.33*flicker+.5*passing)
      oval(c,0,y,r*.51,r*.51,'#ffe086')
      if(bright||passing>.12)sparkle(c,0,y,r*(bright?1.806:1.31))
      dissolve(c,bright?.841:.41,()=>halo(c,0,y,r*4,r*2.21))
    }
    for(const sign of [-1,1])sparkle(c,0,sign*R,19.4)
  })
  const onLine=ease(readStart-.18,readStart+.138,t)*(1-revealYear(t))
  dissolve(c,onLine,()=>{
    const land=pulse(t,readEnd,.26)
    halo(c,0,lead,76+78*land,7+10*land)
    halo(c,0,lead,26,27)
    sparkle(c,0,lead,15+12*land)
    const r=100*ease(readEnd-.126,readEnd+.37,t)
    line(c,[-r,underline],[r,underline],1.46,'#eac56d')
  })
  c.restore()
}

function register(c:C){
  const score=String(years)
  spot(c,0,0,179,181,'#0e203306','#0d1929b1','#10203300')
  text(c,'1859  –  2026',0,-109,28,'#ffdc8f','600 Jet','center',236)
  for(const [dy,col] of [[6,'#1b1020'],[2,'#804627'],[0,'#fff7d3']] as const){
    text(c,score,0,44+dy,156,col,'900 Gotham','center',298)
  }
  text(c,'years',0,113,56,'#fee099','700 Gotham','center')
  line(c,[-100,underline],[100,underline],1.4,'#eabb65')
  sparkle(c,0,underline,16,0,'#fff7c9')
}

function face(c:C,art:Art,t:number,n:number,s:number){
  c.drawImage(dial(art,n),-372,-372,744,744)
  hand(c,t,n)
  if(n===years){
    meridian(c,t)
    dissolve(c,revealYear(t),()=>register(c))
  }else{
    weave(c,s)
    strike(c,s)
  }
  // The turned metal catches a single moving reflection.
  const pos=260*Math.sin(t*1.456)
  const light=tint(c,pos-85,-355,pos+318,355,'#e0faff00','#fcf4dd00','#ffdf9919','#fff1d604','#fff6bf00')
  const band=new Path2D()
  band.ellipse(0,0,319,319,0,0,TAU);band.ellipse(0,0,opening,opening,0,0,TAU)
  c.fillStyle=light;c.fill(band,'evenodd')
}

export function dialCamera(v:View,t:number){
  const {w,h,portrait:p}=v
  // Keep the outer brass orbit clear of the last line of type. Pull back
  // before the two birds leave the glass, then follow their ascent.
  const q=track(t,[[34.07,0],[35.28,.47,.61],[36.91,.966,.074],[38.1,1],[42.15,.96],[45,1.045,.025],[48,1.063],[50.58,1.05,-.014],[52.32,0]])
  const sweepOut=ease(50.68,52.74,t)
  const x=w*mix(.5,p?.5:.708,q)-sweepOut*w*.41,y=h*(mix(.502,p?.684:.519,q)+sweepOut*1.163)
  const scale=Math.min(p?w*.878:w*.495,p?h*.452:h*.873)/822
  const zoom=track(t,[[34.2,.093],[35.21,.47,.687],[36.21,.985,.092],[38.81,1.032],[41.53,1.087],[43.41,.936],[45.74,1],[48.23,1.038],[50.68,.943,-.091],[52.8,.571]])
  const roll=track(t,[[34.43,-.68],[36.9,-.018,.02],[39,.01],[41.6,-.02],[43.48,.22],[44.97,.006,-.009],[47,-.008],[50,.011],[52.96,-.37]])
  const twist=track(t,[[34.18,-1.08],[36.95,-.12,.061],[39.12,.044],[41.83,.005],[43.377,1.57,2.63],[44.98,Math.PI+.02],[47.42,Math.PI-.108],[50.5,Math.PI+.02],[52.86,Math.PI-.788]])
  const closer=ease(43.38,47.9,t)*(1-ease(48.45,50.53,t))
  return {x,y,k:scale*zoom*(1+(p?.008:.044)*closer),roll,twist}
}

export function clock(c:C,v:View,t:number,art:Art){
  const {x,y,k,roll,twist}=dialCamera(v,t),s=filmTime(t)
  c.save()
  c.translate(x,y);c.scale(k,k);c.rotate(roll)
  const faceOn=Math.abs(Math.cos(twist)),side=Math.sin(twist)
  const cross=ease(35.26,37.83,t)
  const phase=t
  const facing=Math.cos(twist)<0?-1:1,front=side*21*facing
  const hole=(x:number,path=new Path2D())=>{
    path.ellipse(x,0,Math.max(.01,opening*faceOn),opening,0,0,TAU)
    return path
  }
  // The case is solid around the opening, so nothing in it covers the sky.
  const solid=(draw:()=>void)=>{
    const around=new Path2D()
    around.rect(-4000,-4000,8000,8000)
    c.save();c.clip(hole(front,around),'evenodd');draw();c.restore()
  }
  solid(()=>glare(c,s))
  burst(c,s)
  const spin=ease(43.6,49.3,t)*Math.PI
  const rings=(front:boolean)=>{
    armillary(c,435,(.355+Math.sin(phase)*.169),.55+.169*phase+spin,front,6.2,-.137*phase,cross)
    armillary(c,512,(.704+.247*Math.cos(phase*1.31)),-1.08-.144*phase-spin,front,6.86,-.16*phase,cross)
  }
  rings(false)
  const dark=tint(c,0,-386,0,386,'#412a22','#b37839','#563118','#ffe98d','#41251d','#945f2e','#191722')
  if(k<3||faceOn<.93){
    solid(()=>{
      for(let i=0;i<7;i++){
        const left=(i*7-21)*side
        oval(c,left,0,Math.max(.9,373*faceOn),373,i===0?'#150f19':dark,0,1.21,'#351d16')
      }
    })
    // Look through at an angle and the far inside wall of the case shows.
    c.save();c.clip(hole(front))
    // A little shade, the same at every angle, lifts the type off the sky.
    c.fillStyle='#06142a24';c.fillRect(-400,-400,800,800)
    for(let i=0;i<7;i++){
      const wall=new Path2D()
      wall.rect(-400,-400,800,800)
      hole((i*7-21)*side*facing,wall)
      c.fillStyle=i===0?'#150f19':dark;c.fill(wall,'evenodd')
      paint(c,hole((i*7-21)*side*facing),null,1.21,'#351d16')
    }
    c.restore()
  }
  if(faceOn>.008){
    c.save()
    c.translate(front,0)
    c.scale(faceOn,1)
    if(k<4)ring(c,art,1,410,.104*phase+spin)
    face(c,art,t,Math.cos(twist)>0?years:ports,s)
    c.restore()
  }
  if(k<3.4)rings(true)
  c.restore()
}
