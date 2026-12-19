import {type C,type Point,paint,tint,spot,oval,ease,pulse,windowed,type as label} from '../overture/paint.ts'
import {drawGlider,origin} from '../january/glider.ts'
import {londonView} from './flyover.ts'
import {filament} from '../july/frame.ts'
import {type Art,type Shot} from './art.ts'
import {travel} from './camera.ts'
import {air,approach,skyPlate,type Approach} from './interchange.ts'
import {viaduct} from './viaduct.ts'
import {mail} from './airmail.ts'

import {amber,rand,star,at,alpha,portrait,plate,lens,edge,source,rem,type Frame} from './stage.ts'

const wake=(t:number)=>178*ease(7.51,8.98,t)
const rearFluke=new Path2D('M0 178L104 224L124 236L143 320L0 320Z')
const frontFin=new Path2D('M305 168Q308 148 335 148Q356 151 343 173Q326 195 325 204Q323 212 313 217L304 227Q298 234 282 244L272 254L220 288L208 275L247 235L260 221Q273 199 277 195Z')
const finBay=new Path2D('M251 224L332 223L277 286L194 293Z')
const tailBay=new Path2D('M0 221L98 233L124 243L155 317H0Z')
const body=new Path2D('M0 0H580V326H0Z')
body.addPath(finBay);body.addPath(tailBay)
function whale(c:C,t:number,im:HTMLImageElement,water:number,view:Approach){
  // The whale is nearer to us than the terminal, so it passes below
  // us faster as the lens tracks up and under the viaduct.
  const rise=view.pitch+620*view.rise*view.scale(-250)
  const y=rise+travel(t,[[6,616],[6.97,501],[7.83,370],[9.6,262],[11,220],[12.36,145],[13.98,93],[15.56,294]])
  const x=travel(t,[[6,521],[7.86,603],[10.22,671],[12.35,738],[13.8,911],[15.54,1160]])
  const size=travel(t,[[6,.58],[7.61,.735],[10.83,.986],[12.27,1],[13.8,1.3],[15.54,1.4]])
  c.save()
  if(water<1){
    // Let the water lap against the whale until the flukes clear it.
    const surface=new Path2D('M-1100 -900H1810')
    for(let u=1010;u>185;u-=3){
      surface.lineTo(u,411+wake(t)+2.8*Math.sin(u*.116+t*10)+1.7*Math.cos(u*.254-t*8))
    }
    surface.closePath()
    c.clip(surface)
  }
  c.translate(x,y);c.rotate(-.23+.317*ease(7.28,10.94,t)+.143*ease(11.41,13.45,t))
  c.scale(size,size);c.translate(-297,-164)
  const art=source(im)
  function pivot(mask:Path2D,u:number,v:number,bend:number){
    c.save();c.translate(u,v);c.rotate(bend);c.translate(-u,-v)
    c.clip(mask);c.drawImage(art,0,0,580,326.4);c.restore()
  }
  const sweep=t*2.26-1.06
  // The fluke hinges behind the peduncle. The pectoral fin is in front
  // of the cheek and passes over a little of the belly on its upstroke.
  pivot(rearFluke,111,237,.146*Math.sin(sweep))
  c.save();c.clip(body,'evenodd');c.drawImage(art,0,0,580,326.4);c.restore()
  paint(c,'M251 219L278 198Q304 174 325 162L339 178L320 221Q288 229 251 226Z',tint(c,300,175,305,225,'#293742','#75777c','#939096'))
  paint(c,'M250 226Q281 230 320 221M269 217Q300 218 326 210M282 206Q307 207 327 198',null,.84,'#323844')
  pivot(frontFin,329,164,.139*Math.sin(sweep-.8))
  c.save();c.globalCompositeOperation='screen'
  for(const [u,v] of [[204,142],[236,159],[427,192]]){
    for(let i=0;i<47;i++){
      const k=rem(t*(.57+rand(i*11)*.21)+rand(i*4))
      const r=u-54*k*k+(rand(i+v)-.5)*(10+24*k)
      c.globalAlpha=.68*(1-k)
      const z=v+k*153
      edge(c,[r,z],[r-k*2,z+2+k*6],.42+rand(i)*1.49,'#fff6e2')
    }
  }
  c.restore()
  for(const [a,b] of [[292,66],[319,72],[255,65],[277,81]])star(c,a,b,1.82+1.31*Math.sin(t*3+a))
  c.restore()
}
function spray(c:C,t:number){
  const level=ease(6.146,7.7,t)
  c.save();c.translate(0,wake(t))
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<=166;i++){
    const v=rand(i)*.69,u=(t-6.49-v)/1.42
    if(u<0||u>=1)continue
    const x=633+(rand(i+34)-.5)*(105+610*u)
    const y=408-(103+rand(i+21)*129)*4*u*(1-u)+u*104
    c.globalAlpha=.72*Math.sin(u*Math.PI)
    oval(c,x,y,(1.07+rand(i+66)*2.02)*(1-u*.6),(2.5+rand(6*i)*5.82)*(1-u*.5),'#fffbe8',Math.sign(x-633)*u*.57)
  }
  c.globalAlpha=level*(1-ease(7.195,8.81,t))
  spot(c,625,411,340,52,'#fff8d2','#f4cba860','#ffe4aa00')
  const foam=windowed(t,6.69,7.25,7.69,8.4)
  for(let j=0;j<119;j++){
    const r=rem(rand(j*79)+t*.84),x=664+(rand(37*j)-.5)*411
    const y=413+17*(rand(j+54)-.5)+2.8*Math.sin(x*.116+t*10)
    c.globalAlpha=.88*foam*Math.sin(r*Math.PI)
    oval(c,x,y,5+r*19,1+2*r,'#fffae1')
  }
  c.restore()
  c.restore()
}
const stopTime=8.75
function timer(c:C,w:number,h:number,t:number){
  const x=w*(portrait(w,h)?.5:.707),y=h*(portrait(w,h)?.855:.822),s=Math.min(w/984,h/559)*(portrait(w,h)?1.694:1)
  c.save();c.translate(x,y);c.scale(s,s)
  const moment=60+t-stopTime
  const mins=Math.floor(moment/60),sec=Math.floor(moment)%60
  const flash=pulse(t,stopTime,.23)
  spot(c,0,2,105,39,'#0a1c2be4','#091a28af','#0c1c2a00')
  alpha(c,flash,()=>spot(c,0,0,63,24,'#ffbd498a','#efab3a00'))
  c.font='600 25px Jet';c.strokeStyle='#09182582';c.lineWidth=3;c.textAlign='center'
  const text=mins+':'+String(sec).padStart(2,'0')
  c.strokeText(text,0,7);label(c,text,0,7,25,moment>=60?amber:'#fff5de','600 Jet','center')
  const base=new Path2D();base.moveTo(-46,14);base.lineTo(46,14)
  paint(c,base,null,1.05,'#ffffff5f')
  const dx=46*(moment-60)/2
  const mark=Math.min(51,Math.max(-52,dx))
  edge(c,[-46,14],[mark,14],1.63,amber)
  edge(c,[0,11],[0,17],1.65,'#fef1ce')
  star(c,mark,14,2.2+flash*4)
  c.restore()
}

function exchange(c:C,t:number,im:HTMLImageElement,view:Approach,frame:Frame){
  viaduct(c,view,t,im,frame)
  for(const {i,dt,pose,route,lead} of mail(t)){
    c.save()
    if(!lead){
      c.translate(...view.origin)
      c.scale(view.scale(0),view.scale(0));c.translate(-500,-245)
    }
    const coord=(u:number):Point=>{const {x,y}=origin(route.pose(u)??pose);return [x,y]}
    alpha(c,.69*pose.alpha,()=>filament(c,coord,Math.max(0,dt-.12),dt,i%2?'#e8ffc4':'#ffc754',lead?1.31:1.02,18))
    drawGlider(c,pose)
    c.restore()
    star(c,...view.origin,pulse(dt,.966,.034)*6.5*view.scale(0))
  }
}
export const station=(w:number,h:number,t:number)=>at(air(w,h,t),...approach(t).origin)
function flight(c:C,w:number,h:number,t:number,a:Art){
  const f=air(w,h,t),climb=ease(7.76,10.95,t),view=approach(t)
  c.save();lens(c,f)
  if(climb>0){
    c.save()
    c.globalAlpha*=climb
    const sky=skyPlate(f,t,view)
    c.translate(sky.x,sky.y);c.scale(sky.scale,sky.scale);c.translate(-500,-310)
    plate(c,sky.plate,a.updraft,'#11263d')
    c.restore()
  }
  if(t>=6&&t<15.6){
    whale(c,t,a.whale,ease(7.52,8.5,t),view)
    spray(c,t)
  }
  if(t>11.8)alpha(c,ease(11.8,12.1,t),()=>exchange(c,t,a.sorting,view,f))
  c.restore()
  alpha(c,windowed(t,6.64,7.17,12.13,12.77),()=>timer(c,w,h,t))
}

export const fly:Shot=(c,w,h,t,a,low)=>{
  if(t<10.95)londonView(c,w,h,t,a,low)
  if(t>=6)flight(c,w,h,t,a)
}
