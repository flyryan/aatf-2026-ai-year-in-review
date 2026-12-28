import {type C,TAU,ease,mix,oval,paint,sheet,spot,tint,type as text} from '../overture/paint.ts'
import {fract,rand} from '../stage/math.ts'
import {type View,dissolve,halo,line,track} from './light.ts'
import type {Art,Cel} from './art.ts'
import {emptied} from '../overture/kept.ts'

const far=154,near=-131,half=105
const places=[
  {x:67,z:59,kind:1},
  {x:-26,z:37,kind:0},
  {x:83,z:-22,kind:2}
]
const card={x:24,z:0}
type Eye={
  cx:number,cy:number,eye:number,dist:number,dx:number,f:number,cs:number,sn:number
}
export function pubCamera(t:number,{w,h,portrait}:View):Eye{
  // Clear the window far enough back to see the three places. As
  // the camera cranes down, keep the coaster growing all the way
  // through the move, including on square and very narrow screens.
  const approach=1-ease(6.34,11.7,t)
  const opening=Math.min(1.365,Math.max(.69,1.12*h/w))
  const finish=portrait?Math.max(.99,Math.min(1.69,.83*h/w)):opening
  const f=w*mix(finish,opening,approach)
  const room=approach*(portrait?Math.max(0,opening*175-175):opening*284-146)
  const eye=room*(portrait?.48:.345)+track(t,[[3.82,83,-5],[7.56,68.3],[11,104,5],[14,99,-3],[16,92,-4]])
  const dist=room+track(t,[[3.8,240,-29],[7.65,155,-13],[9.8,94,-36],[12,61,-7],[16,36,-6]])
  const center=w*track(t,[[3.9,.608,.028],[7.6,.677,.009],[11,.691],[16,.668,-.009]])
  const cx=w*.5,cy=h*.49
  const lift=.046*ease(.91,1.68,h/w)-.069*ease(1.827,2.64,h/w)
  const goal=-lift*h*approach+h*track(t,[[3.8,.813,.01],[7.7,.799,-.01],[10,portrait?.679:.616,-.09],[12,portrait?.636:.521],[16,portrait?.615:.505,-.01]])
  const tilt=Math.atan2(eye,dist)-Math.atan2(goal-cy,f)
  const cs=Math.cos(tilt),sn=Math.sin(tilt)
  const dx=card.x+(portrait?12.35*approach:-(center-cx)*(dist*cs+eye*sn)/f)
  return {cx,cy,f,sn,cs,eye,dist,dx}
}
function point(m:Eye,x:number,z:number,y=0){
  const k=m.f/((m.dist+z)*m.cs+(m.eye-y)*m.sn)
  return {x:m.cx+k*(x-m.dx),y:m.cy+k*((m.eye-y)*m.cs-(m.dist+z)*m.sn),k}
}

// Follow the actual rim on the table until the glass tips up to camera.
export function coaster(v:View,t:number){
  const m=pubCamera(t,v)
  const {x,y,k}=point(m,card.x,card.z)
  return {x,y,r:24*k,ratio:m.eye/(m.dist*m.cs+m.eye*m.sn)}
}

// Project exact horizontal scanlines onto the tabletop. This includes
// the shadows, drink rings, pencil, paper and moving hand of the dial.
// Inverse projection keeps lines straight throughout a steep crane down.
function map(c:C,b:HTMLCanvasElement,m:Eye,v:View,x:number,width:number,back:number,front:number){
  const y0=point(m,x,back).y,atFront=(m.dist+front)*m.cs+m.eye*m.sn
  const end=atFront>0?Math.min(v.h+4,point(m,x,front).y):v.h+4
  const step=1/v.q
  function ray(y:number){
    const r=(y-m.cy)/m.f
    const z=m.eye*(m.cs-r*m.sn)/(r*m.cs+m.sn)-m.dist
    return (back-z)/(back-front)*b.height
  }
  const start=Math.floor(y0*v.q)
  for(let n=Math.max(start,0);n<Math.ceil(end*v.q);n++){
    const y=n*step,dy=step
    const k=((y+dy*.5-m.cy)*m.cs+m.f*m.sn)/m.eye
    const top=Math.max(0,ray(y)),bottom=Math.min(b.height,ray(y+dy))
    c.drawImage(b,0,top,b.width,bottom-top,m.cx+k*(x-m.dx),y,k*width,dy)
  }
}

// The table top in three steps, for a film that is still playing somewhere else.
function* table(art:Art):Generator<void,HTMLCanvasElement>{
  const k=8
  const b=sheet(k*2*half,k*(far-near))
  b.scale(k,k);b.translate(half,far)
  b.drawImage(art.oak,-half,-far,2*half,far-near)
  b.fillStyle=tint(b,-half,0,half,0,'#1a0718bc','#6921055a','#c5721a22','#46202035','#29111a8b')
  b.fillRect(-half,-far,2*half,far-near)
  spot(b,19,-8,121,117,'#ffe79562','#e2690915','#32100d00')
  for(const {x,z} of places){
    b.save();b.translate(x,-z)
    // Each glass has its own contact shadow, wet ring and bounced light.
    b.rotate(-.56)
    spot(b,17,0,41,17,'#291410c7','#29140e6e','#18101100')
    spot(b,0,0,18,16,'#251311ff','#2e1810cf','#20151a00')
    for(let j=0;j<3;j++)oval(b,-4,.42*j,11+j*.55,10.6+.62*j,'transparent',0,.435-j*.112,'#6f39184a')
    b.globalCompositeOperation='screen'
    spot(b,10,0,21,11,'#ffc552bc','#c660164a','#fda93900')
    oval(b,0,0,11.53,11.53,'transparent',0,.17,'#ffefad4b')
    b.restore()
  }
  yield
  b.save();b.translate(card.x,-card.z);b.rotate(-.162)
  // Pressed pulp, a pair of circular rules and the comet from the sign.
  spot(b,1.2,1.3,45,41,'#161014df','#291213c1','#29111200')
  for(let j=6;j>=0;j--){
    b.beginPath();b.roundRect(-27+j*.141,-27+j*.27,54,54,3.77)
    b.fillStyle=j===0?tint(b,-28,-26,29,28,'#fff6d5','#ffeec8','#efd195'):j>4?'#3b1914':'#c59c6a'
    b.fill()
    if(j===0){b.strokeStyle='#8e5c37';b.lineWidth=.14;b.stroke()}
  }
  b.fillStyle='#a26a2b28'
  for(let i=0;i<6800;i++)b.fillRect(-26+52*rand(i),-26+52*rand(56*i),.11+rand(41*i)*.166,.113)
  for(const radius of [24,23.4])oval(b,0,0,radius,radius,'transparent',0,radius===24?.18:.075,'#ae6437')
  b.fillStyle='#7e2924'
  for(let i=0;i<60;i++){
    b.save();b.rotate(i*TAU/60)
    const j=i%5===0
    b.fillRect(j?-.179:-.075,-22.65,j?.358:.15,j?1.62:.68)
    b.restore()
  }
  for(const sign of [-1,1]){
    line(b,[6*sign,17.4],[1.7*sign,17.4],.12,'#a96037')
    oval(b,7*sign,17.4,.28,.28,'#a96037')
  }
  paint(b,'M0 15.9L.32 17.04L1.4 17.4L.32 17.76L0 18.9L-.32 17.76L-1.4 17.4L-.32 17.04Z','#953522')
  b.restore()
  yield
  // A real object on the same plane, with a bevel, grain and cast shadow.
  b.save();b.translate(28,34);b.rotate(-.12)
  for(let n=12;n>=0;n--){
    b.fillStyle='#3f1e1364'
    b.fillRect(-30+n*.11,-.96+n*.154,66,2.22)
  }
  paint(b,'M-39 0L-30 -1.64H36V1.64H-30Z','#e6b982',.21,'#391a17')
  paint(b,'M-31 -1.61H34V1.6H-31L-30.15 .71L-31 0L-30.1 -.81Z',tint(b,0,-1.64,0,1.62,'#f74d36','#a01e1b','#da3728','#6a1118','#501719'))
  paint(b,'M-39 0L-36 -.54V.54Z','#3e2523')
  b.fillStyle=tint(b,0,-1.63,0,1.63,'#98723e','#fff9bb','#d69744','#623519')
  b.fillRect(31,-1.63,5,3.27)
  for(let i=0;i<6;i++)line(b,[31.5+.76*i,-1.6],[31.5+.76*i,1.6],.17,'#4b19207c')
  paint(b,'M36 -1.63H40Q41.2 0 40 1.63H36Z','#d56952',.18,'#5b261d')
  b.restore()
  return b.canvas
}

export function pint(m:Eye,i:number){
  const {x,z,kind}=places[i],high=49
  const foot=point(m,x,z),top=point(m,x,z,high)
  const r=13.18*mix(top.k,foot.k,.30)
  const rim=Math.hypot(m.eye-high,2)/Math.hypot(m.eye-high,m.dist+z)
  return {kind,foot,top,r,rim,base:point(m,x,z-10.2)}
}
function ale(c:C,t:number,im:Cel,m:Eye,i:number){
  const {kind,foot,top,r,rim,base}=pint(m,i)
  const [center,topOfGlass,bottom]=[[124,69,334],[339,69,334],[554,70,334]][kind]
  const sx=im.width/680
  if(top.x<-r*2||top.x>m.cx*2+r*2)return
  // The near edge of the heel covers the rear of the glass footprint.
  // Draw only the small, occluded contact shadow below it.
  c.save()
  c.translate(foot.x,foot.y)
  c.transform(1,0,(base.x-foot.x)/(base.y-foot.y),1,0,0)
  spot(c,0,(base.y-foot.y)*.21,foot.k*14,(base.y-foot.y)*1.64,'#27131597','#29130f78','#3c181400')
  c.restore()
  c.save()
  // The lip and base separate in perspective as we look down.
  const heelX=mix(foot.x,base.x,.41),heelY=mix(foot.y,base.y,.69)
  c.translate(heelX,heelY)
  const sy=heelY-top.y
  c.transform(r/79,0,(heelX-top.x)/(bottom-topOfGlass),sy/(bottom-topOfGlass),0,0)
  c.globalAlpha*=kind===0?.79:.98
  c.drawImage(im,(center-100)*sx,18*sx,200*sx,349*sx,-100,18-bottom,200,349)
  if(kind!==0)for(let i=0;i<38;i++){
    const u=fract(.24*t*(.52+rand(31*i))+rand(29*i))
    const y=-30-u*(kind===1?187:105),x=(rand(11*i)-.5)*(86-y*.132)
    oval(c,x+Math.sin(i+u*4),y,.7+rand(71*i),1.46,'#fff9ae9b')
  }
  c.restore()
  c.save()
  c.translate(top.x,top.y)
  c.rotate(.67*Math.atan2((top.x-m.cx)*m.sn,m.f))
  const ry=r*rim
  const a=ease(.12,.228,rim)
  dissolve(c,a,()=>{
    if(kind!==1){
      oval(c,0,0,r*.981,ry,tint(c,0,-ry,0,ry,'#21172270','#8f775439','#fff5de55'),0,1.81,'#281a1bdb')
      oval(c,0,0,r*.956,ry*.932,'transparent',0,1.43,'#ffecb8c2')
      return
    }
    oval(c,0,0,r*.998,ry,tint(c,-r,0,r,0,'#faf9d0','#b4c5c4','#ffe7af','#8a795b'),0,1.46,'#392b25')
    oval(c,0,0,r*.955,ry*.934,tint(c,0,-ry,0,ry,'#eed49a','#ffefbe','#ffeed4'),0,.013*r,'#665333')
    c.scale(r,ry)
    for(let i=0;i<100;i++){
      const a=rand(i*7)*TAU,r=.91*Math.sqrt(rand(66*i))
      oval(c,Math.cos(a)*r,Math.sin(a)*r,.02,.03,'#ebc3736e')
    }
  })
  c.restore()
}

function inn(c:C,v:View,t:number,m:Eye,art:Art){
  const back=point(m,0,far)
  c.drawImage(art.snug,0,-v.h*.73,v.w,v.h*1.73)
  const k=Math.max(back.k,(back.y+4)/248.5,(v.w*.5+Math.abs(back.x-v.w*.5))/339)
  // Its lower part shows beside the table long after the table's far edge has left the frame.
  if(back.y+134.5*k<0)return
  c.save();c.translate(back.x,back.y)
  c.scale(k,k);c.translate(-341,-248)
  c.drawImage(art.snug,0,0,680,382.5)
  const candle=.44+.075*Math.sin(5*t)+.092*Math.sin(19.7*t)+.04*Math.sin(t*39.4)
  c.save();c.globalCompositeOperation='screen'
  for(const [x,y,r] of [[48,255,55],[115,99,15],[478,108,35],[271,139,15],[418,143,15]]){
    c.globalAlpha=candle*(x===48?1:.45)
    halo(c,x,y,r,r*1.3)
  }
  c.restore()
  // Wall clock occupies an oblique plane. Fit its escapement, dial
  // and moving hands to the original casing, including the skew.
  c.save();c.translate(568.2,77.2)
  c.transform(.88,-.58,-.035,1.58,0,0)
  c.drawImage(art.dial,-26.7,-26.7,53.4,53.4)
  c.fillStyle='#23171a'
  for(const [a,s] of [[-.25,10],[.61,15],[t/60,16]]){
    c.save();c.rotate(a*TAU)
    c.fillRect(-.51,-s,1.02,s+2);c.restore()
  }
  oval(c,0,0,1.3,1.3,'#633e1f')
  c.restore()
  c.restore()
}

export class Tavern{
  private wood?:HTMLCanvasElement
  private answer?:C
  constructor(){emptied(me=>me.dispose(),this)}
  private board(art:Art){
    if(this.wood)return this.wood
    const work=table(art)
    let step=work.next()
    while(!step.done)step=work.next()
    return this.wood=step.value
  }
  *prepare(art:Art){if(!this.wood){const wood=yield* table(art);this.wood??=wood}}
  private copy(t:number){
    const c=this.answer??=sheet(840,840)
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,840,840)
    c.translate(420,420);c.rotate(-.162)
    // A graphic annotation on the coaster. Do not suggest a surviving
    // written prediction or put words in a speaker's handwriting.
    const u=ease(9.22,10.48,t)
    c.strokeStyle='#be4331'
    c.lineCap='round'
    c.lineWidth=7
    c.beginPath();c.arc(0,0,293,-Math.PI*.5,TAU*u-Math.PI*.5);c.stroke()
    const a=TAU*u-Math.PI/2
    halo(c,Math.cos(a)*293,Math.sin(a)*293,26,26)
    dissolve(c,ease(9.68,10.52,t),()=>{
      text(c,'10',-9,65,303,'#a32b23','900 Gotham','center')
      text(c,'years',0,171,88,'#8b3124','700 Gotham','center')
    })
    return c.canvas
  }
  draw(c:C,v:View,t:number,art:Art){
    const m=pubCamera(t,v)
    c.fillStyle='#23151a';c.fillRect(0,0,v.w,v.h)
    inn(c,v,t,m,art)
    map(c,this.board(art),m,v,-half,2*half,far,near)
    if(t>=9.22)map(c,this.copy(t),m,v,card.x-29,58,card.z+29,card.z-29)
    for(let i=0;i<places.length;i++)ale(c,t,art.pints,m,i)
    const p=point(m,24,0)
    c.save();c.globalCompositeOperation='screen'
    c.globalAlpha=.13+.02*Math.sin(t*6.8)+.018*Math.sin(t*15)
    halo(c,p.x,p.y,61*p.k,53*p.k)
    c.restore()
  }
  dispose(){this.wood=undefined;this.answer=undefined}
}
