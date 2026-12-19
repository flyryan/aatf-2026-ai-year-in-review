import {type C,type Point,TAU,paint,tint,spot,oval,ease,mix,pulse,windowed,type as label,sheet} from '../overture/paint.ts'
import {Glider,drawGlider,origin} from '../january/glider.ts'
import {dolly,shot} from '../march/camera.ts'
import {london,vista} from '../august/vision.ts'
import {cubic,filament} from '../july/frame.ts'
import {type Art,type Shot} from './art.ts'
import {travel} from './camera.ts'
import {amber,rand,star,scope,at,alpha,layer,portrait,plate,lens,edge,source,rem,type Frame} from './stage.ts'

const route=(p:number):Point=>p<.56?
  cubic([824,441],[782,322],[491,387],[561,334],p/.56):
  cubic([561,334],[591,314],[644,318],[643,297],(p-.56)/.44)
function survey(c:C,w:number,h:number,t:number,a:Art,low:boolean){
  const destination=shot(w,h,643,297,portrait(w,h)?97:181,portrait(w,h)?.5:.683,portrait(w,h)?.6:.56)
  const first=london(w,h,93+t)
  const dive=travel(t,[[0,0],[1,.037],[2.3,.235],[3.08,.616],[3.9,1]])
  const f=dolly(first,destination,643,297,dive)
  vista(c,w,h,93+t,a.thames,a.lookout,low,f,(portrait(w,h)?.805:.38)*ease(.03,1.63,t))
  c.save();lens(c,f)
  // Draw the route in the photo's coordinates, then push in along its
  // last tangent. The rings get smaller as they approach the bascule.
  const end=ease(.22,2.44,t)
  const from=.99*ease(2.87,3.86,t)
  alpha(c,1-ease(3.2,3.69,t),()=>{
    filament(c,route,from,end,'#ffbe53',1.71)
    filament(c,route,from,end,'#fff7c9',.56)
    for(const p of [.23,.44,.61,.77,.89,.984]){
      const [x,y]=route(p)
      alpha(c,ease(p-.052,p+.007,end)*(1-ease(p-.11,p,from)),()=>{
        const r=mix(10.6,2.43,p)
        oval(c,x,y,r*1.65,r,'#ffb34210',Math.sin(p*10)*.18,.85,'#ffedac')
        oval(c,x,y,r*.25,r*.25,'#fff9de')
      })
    }
    star(c,...route(end),mix(4.15,2.41,end),t)
  })
  c.restore()
  return at(f,643,297)
}

// The old photograph gives way to a view from water level. The city,
// stone span and the ironwork underneath it pass at different depths.
const sun='#ffe6a1'
function reflected(c:C,t:number){
  c.save();c.globalCompositeOperation='screen'
  for(let i=1;i<162;i++){
    const d=rand(i*9),k=rem(rand(i*14)+t*.053),b=.53+.43*Math.sin(t*5+57*i)
    const x=619+(d-.5)*(37+315*k)+13*Math.sin(i*61+t),y=362+170*k
    c.globalAlpha=b*(1-ease(439,534,y))
    edge(c,[x,y],[x+.61+28*k*rand(i*15),y],.48+1.9*k,'#ffe596d6')
    if(i%6===0&&b>.73)star(c,x,y,k*b*5.14)
  }
  c.restore()
}
function span(c:C,t:number,im:HTMLImageElement){
  const pass=travel(t,[[3,0],[3.9,.159],[4.83,.49],[5.5,.917],[5.85,1]])
  const k=.845/(1-.92*pass)
  if(k>5.4)return
  c.save();c.translate(709-20*pass,304);c.scale(k,k);c.translate(-718,-303)
  c.save();c.translate(0,692);c.scale(1,-.593)
  c.globalAlpha=.094;layer(c,im,0,0,1000,0,0)
  c.restore()
  layer(c,im,0,0,1000,0,0)
  c.restore()
}

let dart:Glider|undefined
function pilot(c:C,t:number){
  dart??=new Glider(0,[[3.27,343,441,555],[3.94,606,355,614],[4.46,708,287,676],
    [5.18,797,262,869],[5.99,658,304,1283],[6.77,506,241,1681],[7.57,445,91,2108],[8.36,503,-55,2610]],88)
  const p=dart.pose(t)
  if(!p)return
  const track=(u:number):Point=>{const {x,y}=origin(dart!.pose(u)??p);return [x,y]}
  alpha(c,p.alpha*.75,()=>filament(c,track,Math.max(3.27,t-.36),t,'#fff2bb',1.33,21))
  drawGlider(c,p)
}

const rearFluke=new Path2D('M0 178L104 224L124 236L143 320L0 320Z')
const frontFin=new Path2D('M305 168Q308 148 335 148Q356 151 343 173Q326 195 325 204Q323 212 313 217L304 227Q298 234 282 244L272 254L220 288L208 275L247 235L260 221Q273 199 277 195Z')
const finBay=new Path2D('M251 224L332 223L277 286L194 293Z')
const tailBay=new Path2D('M0 221L98 233L124 243L155 317H0Z')
const body=new Path2D('M0 0H580V326H0Z')
body.addPath(finBay);body.addPath(tailBay)
function whale(c:C,t:number,im:HTMLImageElement,water:number){
  const y=travel(t,[[6,616],[6.97,501],[7.83,370],[9.6,262],[11,220],[12.36,204],[13.75,408]])
  const x=travel(t,[[6,521],[7.86,603],[10.22,671],[12.35,706],[13.8,878]])
  const size=travel(t,[[6,.58],[7.61,.735],[10.83,.986],[12.27,1],[13.8,1.3]])
  c.save()
  if(water<1){
    c.clip(new Path2D('M-1100 -900H1810V'+(411+850*water)+'H-1100Z'))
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

const boats:Glider[]=[]
function exchange(c:C,t:number,im:HTMLImageElement){
  const rise=travel(t,[[11.74,-393],[12.74,-201],[13.72,127],[14.92,241],[17.02,250],[18.64,254],[20.4,263]])
  const grow=travel(t,[[11.83,.77],[13.09,.922],[15,1.06],[17.4,1.13],[18.93,1.287],[20.46,2.34]])
  c.save();c.translate(671,rise);c.scale(grow,grow)
  layer(c,im,0,0,773,.515,.455)
  c.save();c.globalCompositeOperation='screen'
  const intensity=.577+.103*Math.sin(3.77*t)
  c.globalAlpha=intensity
  spot(c,0,0,186,92,'#fff4c7da','#fed06079','#fa9a3900')
  spot(c,0,0,326,4,'#fff4b5bd','#ffc34500')
  c.restore()
  for(let i=0;i<13;i++){
    const forward=i%3!==1,dt=rem((t-12.13)/3.89+rand(i+483)),s=forward?1:-1
    const x=s*685
    boats[i]??=new Glider(i%4===0?0:i,[[0,504-x,553,414],[.26,490-x*.45,426+rand(i+43)*98,522],[.57,500+x*.19,360,829],[.79,500+x*.29,307,1006],[1,500,245,1131]],44+rand(i*6)*38)
    const p=boats[i].pose(dt)
    if(!p)continue
    c.save();c.translate(-500,-245)
    const coord=(u:number):Point=>{const {x,y}=origin(boats[i].pose(u)??p);return [x,y]}
    alpha(c,.67*p.alpha,()=>filament(c,coord,Math.max(0,dt-.14),dt,i%2?'#e8ffc4':'#ffc754',1.02,18))
    drawGlider(c,p)
    c.restore()
    star(c,0,0,pulse(dt,.966,.034)*6.5)
  }
  c.restore()
}
function air(w:number,h:number,t:number){
  const small=portrait(w,h)
  const f=scope(w,h,666,282,962,small?613:603,.685,.519,.616)
  const target=scope(w,h,670,279,950,563,.695,.51,.627)
  return dolly(f,target,671,229,ease(12,14.6,t))
}
export const station=(w:number,h:number,t:number)=>at(air(w,h,t),671,256)
function flight(c:C,w:number,h:number,t:number,a:Art){
  const f=air(w,h,t),climb=ease(7.76,10.95,t)
  c.save();lens(c,f)
  if(climb<1){
    const tall=portrait(w,h)
    const scale=tall?Math.max(1.18,f.width*h/w/638):1.078
    c.save();c.translate(644,265);c.scale(scale,scale);c.translate(-644,-265)
    plate(c,{...f,left:-600,top:-730,width:2300},a.river,'#172438')
    reflected(c,t)
    c.restore()
    if(t<5.57)span(c,t,a.vires)
  }
  if(climb>0){
    c.save()
    c.globalAlpha*=climb
    const dx=-20*Math.sin(t*.361),dy=travel(t,[[7.76,-110],[10.7,-48],[13.83,0],[20.89,56]])
    const k=(portrait(w,h)?Math.max(1.23,f.width*h/w/618):1.12)+.033*Math.sin(t*.653)
    c.translate(500+dx,269+dy);c.scale(k,k);c.translate(-500,-310)
    plate(c,{...f,left:-500,top:-900,width:2550},a.updraft,'#11263d')
    c.restore()
  }
  if(t>=6&&t<13.97){
    whale(c,t,a.whale,ease(7.52,8.5,t))
    spray(c,t)
  }
  if(t<8.35)pilot(c,t)
  if(t>11.8)exchange(c,t,a.sorting)
  // The overhead deck and the bridge continue above the phone's view.
  // Blend the upper ends into the same shade as the date field.
  const roof=62-164*ease(3.23,4.48,t)+114*ease(11.48,14.75,t)
  if(portrait(w,h)){
    c.save()
    c.globalAlpha*=1-windowed(t,4.78,5.82,11.9,13.39)
    c.fillStyle=tint(c,0,roof,0,roof+123,'#081929','#0819299b','#08192921','#08192900')
    c.fillRect(f.left-1,f.top-1,f.width+2,Math.max(0,roof+124-f.top))
    c.restore()
  }
  c.restore()
  alpha(c,windowed(t,6.64,7.17,12.13,12.77),()=>timer(c,w,h,t))
}

let second:C|undefined
export const fly:Shot=(c,w,h,t,a,low)=>{
  if(t>=3.69){flight(c,w,h,t,a);return}
  const [x,y]=survey(c,w,h,t,a,low)
  if(t<2.76)return
  if(second?.canvas.width!==w||second.canvas.height!==h)second=sheet(w,h)
  flight(second,w,h,t,a)
  // A new surface develops outwards from the far end of the plotted route.
  const u=ease(2.76,3.69,t),r=u*u*Math.max(w,h)*1.36,edge=Math.min(r*.73,h*.17)
  second.save()
  second.globalCompositeOperation='destination-in'
  const g=second.createRadialGradient(x,y,r-edge,x,y,r+edge)
  g.addColorStop(0,'#000');g.addColorStop(1,'#0000')
  second.fillStyle=g;second.fillRect(0,0,w,h);second.restore()
  c.drawImage(second.canvas,0,0)
  alpha(c,.73*Math.sin(u*Math.PI)**2,()=>{
    c.globalCompositeOperation='screen'
    const rim=new Path2D();rim.arc(x,y,r,0,TAU)
    paint(c,rim,null,1.08,sun)
    star(c,x+r*.707,y-r*.707,.022*h)
  })
}
