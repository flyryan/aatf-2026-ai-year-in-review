// A bright reflection on the brass nameplate becomes a faraway star.
// The two traces illustrate the period, with no invented photometric
// axis. Nobody has confirmed a planet, so it stays a dashed outline. Its
// size beside the star is not to scale.
import {type C,type Art,spot,sheet,rand,TAU,ease,pulse,mix,track,halo,sparkle,
  oval,line,text,focus,dissolve,foley,windowed,tint} from './stage.ts'
import {glintPoint} from '../crossing/office.ts'
import {night} from './whirl.ts'
import {emptied} from '../../overture/kept.ts'

let plasma:HTMLCanvasElement|undefined
function photosphere(){
  const s=sheet(710,710),r=348
  s.translate(355,355)
  const disk=s.createRadialGradient(-46,-39,0,0,0,r)
  for(const [p,color] of [[0,'#fffbdf'],[.49,'#ffe9a1'],[.8,'#ffbe63'],[.946,'#ff8240'],[1,'#ffc274']] as const)
    disk.addColorStop(p,color)
  s.clip(oval(s,0,0,r,r,disk))
  // Chromospheric granules in families along convection lanes.
  for(let i=0;i<440;i++){
    const angle=i*2.39996323,rad=Math.sqrt(rand(i*11+2))*r
    const x=Math.cos(angle)*rad,y=Math.sin(angle)*rad
    s.save();s.translate(x,y);s.rotate(angle+Math.PI/2)
    s.scale(1,1-.68*(rad/r)**2)
    const light=rand(827*i+12)>.52
    s.fillStyle=light?'#fff7c849':'#e9621a36'
    s.beginPath()
    for(let n=1;n<=70;n++){
      const p=i*997+n*9.813
      const u=(rand(p)-.5)*104,v=(rand(p+47)-.5)*27+18*Math.sin(u*.026+i)
      const size=1.41+4.31*rand(p+13)**2
      s.moveTo(u+size,v);s.arc(u,v,size,0,TAU)
    }
    s.fill();s.restore()
  }
  return s.canvas
}
export function warmStar(){plasma??=photosphere()}
export function clearStar(){plasma=undefined}
emptied(clearStar)
function sun(c:C,t:number,dim:number){
  const age=t-288
  c.save()
  c.globalCompositeOperation='screen'
  dissolve(c,1-.66*dim,()=>{
    spot(c,0,0,338,332,'#ffae54','#e6502888','#bd371839','#a931130b','#e5651500')
    halo(c,0,0,536,34)
    for(let i=1;i<=68;i++){
      c.save();c.rotate(TAU*rand(7*i)+.113*age)
      const q=(age*(.52+.51*rand(i*6))+rand(i*11)*23)%1
      const length=32+56*rand(13*i+2),size=2+19*rand(21*i)
      const x=114+length*q,y=10*Math.sin(q*5+i)
      const p=new Path2D()
      p.moveTo(106,-size)
      p.bezierCurveTo(x+size*.93,-size,x,y+size*.4,108,size)
      c.globalAlpha*=Math.sin(Math.PI*q)*.76
      c.strokeStyle=i%2?'#ffb34d':'#fa6e2d';c.lineWidth=1+1.94*rand(i)
      c.stroke(p);halo(c,x,y,6+10*q,3.5)
      c.restore()
    }
  })
  c.restore()
  warmStar()
  c.save()
  c.rotate(.093*age-.4)
  c.drawImage(plasma!,-122.42,-122.42,244.84,244.84)
  c.globalCompositeOperation='screen'
  c.clip(oval(c,0,0,120,120,'#ffaf4908'))
  // Surface flares move around the sphere. Near-side visibility and
  // foreshortening depend on longitude, including at the limb.
  for(let i=1;i<=69;i++){
    const u=.335*age+TAU*rand(3*i)
    if(Math.cos(u)<=0)continue
    const y=212*rand(i*7.718)-106
    const x=Math.sqrt(14400-y*y)*Math.sin(u)
    const r=(6.5+13.02*rand(i*9.628))*(1+.34*Math.cos(age*3.5+i))
    halo(c,x,y,r*Math.cos(u),r*.54)
  }
  c.restore()
  dissolve(c,dim,()=>oval(c,0,0,120.9,120.9,'#621a0b94'))
  c.save();c.globalCompositeOperation='screen'
  dissolve(c,.33*(1-dim),()=>halo(c,0,0,281,251))
  c.restore()
}

export function flux(t:number){
  const [a,b]=foley.dips
  return pulse(t,a,.134)+pulse(t,b,.134)
}
// One lap takes the time between the dips. The outline crosses the disk
// at each minimum, passes behind it in between, then rests to the right.
export const body=29,reach=262
export function planet(t:number){
  const [a,b]=foley.dips,rate=1/(b-a)
  const lap=t<b+.15?(t-a)*rate:
    track(t,[[b+.15,1+.15*rate,rate],[b+.81,1.235,.013],[295.1,1.271,.013]])
  const angle=TAU*lap
  return {x:reach*Math.sin(angle),y:19*Math.cos(angle),depth:Math.cos(angle)}
}
function orbitLine(c:C,t:number,front:boolean){
  dissolve(c,windowed(t,288.72,289.3,293.72,294.2),()=>{
    c.beginPath()
    c.ellipse(0,0,reach,19,0,front?0:Math.PI,front?Math.PI:TAU)
    c.setLineDash([3,13]);c.lineCap='round'
    c.strokeStyle=front?'#ffe9b9b5':'#ffe9b963';c.lineWidth=2.6
    c.stroke()
  })
}
function outline(c:C,t:number){
  const {x,y,depth}=planet(t),side=x/reach
  // It first comes into view from behind the star.
  dissolve(c,windowed(t,288.98,289.04,293.72,294.2),()=>{
    c.save()
    c.translate(x,y)
    oval(c,0,0,body,body,depth>0?'#1d1838d9':'#1d2146b8')
    dissolve(c,Math.abs(side)*.8,()=>oval(c,0,0,body,body,
      tint(c,-body*Math.sign(side||1),0,body*Math.sign(side||1),0,'#ffbd72c9','#c4694a5c','#28284b00')))
    c.rotate(.22*(t-288))
    c.beginPath();c.arc(0,0,body,0,TAU)
    c.setLineDash([TAU*body/18,TAU*body/18])
    c.strokeStyle='#fff3d2';c.lineWidth=3.4
    c.stroke()
    c.restore()
  })
}
function size(c:C,t:number){
  dissolve(c,windowed(t,292.02,292.5,293.72,294.1),()=>{
    const {x,y}=planet(t)
    text(c,'2.4×',x,y+87,56,'#fff5d8','700 Gotham','center')
    text(c,'Earth’s width',x,y+122,29,'#fff5d8','700 Gotham','center')
    text(c,'if confirmed',x,y+154,25,'#ffd993','600 Jet','center')
  })
}
function traces(c:C,t:number){
  // Two readings made in parallel. Merge them only after both dips.
  const [start,finish]=foley.dips,overlap=ease(finish+.32,foley.together,t)
  const x0=-311,end=317
  const xAt=(time:number)=>-123+246*((time-start)/(finish-start))
  const at=Math.min(end,Math.max(x0,xAt(t)))
  const base=146
  const amp=52
  const distance=60*(1-overlap)
  for(const j of [-1,1]){
    const y=base+j*distance,col=j<0?'#ffd993':'#84ebe8'
    dissolve(c,1-overlap,()=>{
      line(c,[x0,y],[end,y],2,'#bcd9e93b')
      text(c,j<0?'Bond':'Mehta',x0,y-13,29,col,'600 Jet')
    })
    function height(x:number){
      const time=start+(x+123)*(finish-start)/246
      return y+amp*flux(time)+(1-overlap)*(1.86*Math.cos(x*.142+j)+1.03*Math.cos(x*.7-j*3))
    }
    const trace=new Path2D()
    trace.moveTo(x0,height(x0))
    for(let x=x0+2;x<at;x+=2)trace.lineTo(x,height(x))
    trace.lineTo(at,height(at))
    const ink=tint(c,x0,0,end,0,col+'84',col,col,col+'99')
    c.save()
    c.globalCompositeOperation='lighter'
    c.strokeStyle=ink;c.lineWidth=4.05;c.stroke(trace)
    c.globalAlpha*=.116;c.lineWidth=12;c.stroke(trace)
    c.restore()
    const lit=flux(t)
    halo(c,at,height(at),29+19*lit,29+19*lit,j<0?'gold':'cyan')
    oval(c,at,height(at),5+2*lit,5+2*lit,'#fffde9')
    for(const x of [-123,123]){
      if(x>at)continue
      halo(c,x,height(x),24+53*lit,24+53*lit,j<0?'gold':'cyan')
      oval(c,x,height(x),6,6,col)
    }
  }
  dissolve(c,ease(292.32,292.78,t),()=>{
    c.lineCap='round'
    for(const x of [-123,123]){
      const v=pulse(t,foley.together,.128)
      line(c,[x,base+amp+12],[x,base+amp+68],2.5,'#ffe6ab')
      sparkle(c,x,base+amp,11+32*v,.073)
    }
    line(c,[-123,254],[123,254],2.25,'#ffe6ab')
    text(c,'13.8 days',0,320,56,'#fff5d8','700 Gotham','center')
  })
}

export function kepler(c:C,w:number,h:number,t:number,a:Art){
  const {x,y,k}=focus(w,h),[gx,gy]=glintPoint(w,h,t)
  const take=ease(287.61,288.43,t)
  dissolve(c,take,()=>night(c,w,h,t,a))
  const arc=ease(287.64,289.02,t),dawn=ease(293.83,295.04,t)
  const rx=mix(gx,x,arc),ry=mix(gy,y-127*k,arc)
  c.save()
  c.translate(rx,ry)
  c.scale(k,k)
  const beam=.14*pulse(t,287.721,.11)+.94*pulse(t,foley.star,.217)
  dissolve(c,beam,()=>{
    c.globalCompositeOperation='lighter'
    halo(c,0,0,820,19);halo(c,0,0,262,237)
    sparkle(c,0,0,121,-.13)
  })
  const z=track(t,[[287.61,.002],[288.03,.09,.67],[288.81,.981,.154],[290.4,1.044,.018],[293.74,1.101,.027],[294.995,.193]])
  c.scale(z,z)
  const ahead=planet(t).depth>0
  orbitLine(c,t,false)
  if(!ahead)outline(c,t)
  sun(c,t,flux(t))
  orbitLine(c,t,true)
  if(ahead)outline(c,t)
  size(c,t)
  c.restore()
  c.save();c.translate(x,y);c.scale(k,k)
  dissolve(c,windowed(t,288.46,288.93,293.96,294.66),()=>traces(c,t))
  c.restore()
  dissolve(c,dawn,()=>{
    c.globalCompositeOperation='screen'
    halo(c,rx,ry,1184*k,662*k)
  })
}
