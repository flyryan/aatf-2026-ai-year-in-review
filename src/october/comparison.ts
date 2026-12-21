import {type C,TAU,spot,paint,oval,ease,pulse,mix,type as label} from '../overture/paint.ts'
import {alpha,edge,star,at,rand,flecks} from '../september/stage.ts'
import {mint,cream,amber,box} from '../august/stage.ts'
import {travel} from '../september/camera.ts'
import {glass} from './cupola.ts'
import {orbit,axis,top} from './bindings.ts'
import {enter,room,bezier} from './studio.ts'
import type {Shot} from './art.ts'

export function doorway(w:number,h:number,t:number){
  const zoom=t<180?travel(t,[[152.9,1.56],[155.74,1.16],[158.2,1.017],[161.58,1],[163.38,1.035],[165,1.32]]):
    travel(t,[[187,1.277],[189.67,1.049],[192.8,1],[194.31,1.05],[196,1.53]])
  const frame=room(w,h,500,t<180?361-75*(1-ease(154.8,157.94,t)):374,680,579,zoom,.703,.514,.625)
  // Move through the actual glass. The rim and the view through it have
  // different depths. Their projections must stay concentric even on a phone.
  const [x,y]=at(frame,glass.x,glass.y)
  const z=w/frame.width
  const full=1.04*Math.hypot(Math.max(x,w-x)/(z*glass.rx),Math.max(y,h-y)/(z*glass.ry))
  const delta=t-(t<180?164:195)
  const advance=ease(-.51,.588,delta)
  const scale=1/(1-advance*(1-1/full))
  frame.left=glass.x+(frame.left-glass.x)/scale
  frame.top=glass.y+(frame.top-glass.y)/scale
  frame.width/=scale
  const show=ease(-.329,.084,delta)
  return {frame,x,y,rx:glass.rx*z*scale,ry:glass.ry*z*scale,advance,show,delta}
}
const dome=(w:number,h:number,t:number)=>doorway(w,h,t).frame
export function throughGlass(c:C,layer:C,w:number,h:number,t:number){
  const {frame,x,y,rx,ry,advance,show,delta}=doorway(w,h,t)
  if(show<=0)return
  if(advance===1){c.drawImage(layer.canvas,0,0);return}
  c.save()
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.clip()
  alpha(c,show,()=>c.drawImage(layer.canvas,0,0))
  // A narrow strip of shade hugs the inside of the brass lip. It leaves
  // the picture with the glass rather than dissolving over the shelves.
  c.save();c.translate(x,y);c.scale(rx,ry)
  const shadow=c.createRadialGradient(0,0,.861,0,0,1)
  shadow.addColorStop(0,'#00081300');shadow.addColorStop(.84,'#00081390')
  shadow.addColorStop(1,'#130c12d6')
  c.globalAlpha=show*(1-ease(.514,1,advance))
  c.fillStyle=shadow;c.fillRect(-1,-1,2,2)
  c.restore()
  if(t>=180){c.restore();return}
  // The leading point of light lands on a physical volume behind the lens.
  const p=ease(-.31,.045,delta),a=at(frame,500,235)
  const b=orbit(w,h,t).arc(axis,top+24,0)
  const X=mix(a[0],b.x,p),Y=mix(a[1],b.y,p),r=Math.min(w,h)
  alpha(c,ease(-.325,-.121,delta)*(1-ease(-.004,.251,delta)),()=>{
    c.globalCompositeOperation='screen'
    spot(c,X,Y,.141*r,.141*r,'#ffcf63c6','#ff940000')
    star(c,X,Y,r*(.017+.034*pulse(delta,-.07,.123)))
  })
  c.restore()
}
export const astrolabe=(w:number,h:number,t:number)=>at(dome(w,h,t),500,282)

export const runs=[
  {agent:'GPT‑5.6 Sol',count:1024,team:'1,024 agents',score:55.1,tone:cream},
  {agent:'GPT‑6.1 Sol',count:1,team:'1 agent',score:56.2,tone:amber},
  {agent:'GPT‑6.1 Sol',count:32,team:'32 agents',score:79.6,tone:mint},
]
// The first run fills by 157.47. At the chime the gold point crosses
// the 55.1% reference. Subsequent chord tones introduce the 32-agent run.
export function result(i:number,t:number){
  return [ease(154.54,157.47,t),ease(157.61,158.255,t),ease(160,161.8,t)][i]*runs[i].score
}
const seeds=Array.from({length:1024},(_,i)=>{
  const gx=i%32-15.5,gy=Math.floor(i/32)-15.5
  return {gx,gy,release:154+2.08*(Math.hypot(gx,gy)/22)+.24*rand(i*9),a:rand(i*14)*TAU,j:rand(i*21),side:gx<0?-1:1}
})
function cluster(c:C,t:number){
  const fold=ease(156.28,157.91,t),shift=ease(159.62,160.45,t)
  const gather=ease(163.27,163.847,t)
  if(gather===1)return
  const center=500-91*fold-68*shift
  const gap=mix(6.22,4.1,fold)
  c.save()
  c.translate(mix(center,500,gather),mix(230+9*fold,235,gather)-28*Math.sin(Math.PI*gather))
  c.scale(1-gather,1-gather)
  c.rotate(.74*gather)
  const ink=[new Path2D(),new Path2D(),new Path2D()]
  for(const {gx,gy,release,a,j,side} of seeds){
    const p=ease(release,release+1.126,t)
    if(p<=.005)continue
    const q=1-p
    const θ=q*(1.61+.23*j),cs=Math.cos(θ),sn=Math.sin(θ)
    const x=gap*(gx*cs-gy*sn)+side*560*q**1.87
    const y=gap*(gx*sn+gy*cs)+191*q*Math.sin(2.1*q+a)
    const d=p*gap*(.33+.79*q)
    const wide=d*(.2+.73*Math.abs(Math.cos(q*5.21+a*.065)))
    ink[j<.18?0:j<.5?1:2].rect(x-wide,y-d,2*wide,2*d)
    if(j>.978)star(c,x,y,1.2+5.7*pulse(q,.36,.223))
  }
  c.globalCompositeOperation='lighter'
  spot(c,0,0,141,141,'#ffd69340','#f1bc4400')
  for(let i=0;i<ink.length;i++)paint(c,ink[i],['#67d2d5','#e7ba6f','#f3ebc8'][i])
  c.restore()
}

function challenger(c:C,t:number){
  const p=ease(157.52,158.21,t),shift=ease(159.62,160.45,t)
  const path=(u:number)=>bezier([243,305],[410,487],[496,141],[602,235],u)
  const [x,y]=path(p)
  const X=x-102*shift
  alpha(c,p*(1-ease(163.683,163.858,t)),()=>{
    for(let j=21;j>0;j--){
      const u=p-j*.01
      if(u<=0||p>=1)continue
      const pt=path(u)
      oval(c,...pt,5*(1-j/22),3*(1-j/22),'#ffce6564')
    }
    spot(c,X,y,85,85,'#fca722a2','#fb8a0300')
    star(c,X,y,14+29*pulse(t,158.2,.23)+3*Math.cos(t*3))
  })
  c.save();c.globalCompositeOperation='lighter'
  for(let j=0;j<32;j++){
    const angle=j*TAU*7/32+t*.41
    const p=ease(159.99+.041*j,160.524+.041*j,t)
    if(!p)continue
    const radius=(44+19*(j%2))*(.2+.8*p)
    const come=ease(163.28+.0027*j,163.788+.0027*j,t)
    if(come===1)continue
    const [a,b]=bezier([X,235], [X+108,244+120*Math.sin(angle)], [708,148+(10*j)%208],
      [664+radius*Math.cos(angle),234+radius*Math.sin(angle)],p)
    const x=mix(a,X,come),y=mix(b,235,come)+36*Math.sin(Math.PI*come),r=p*(1-come)
    spot(c,x,y,18*r,18*r,'#92fffaae','#36cdd400')
    oval(c,x,y,4*r,4*r,'#95fff7')
  }
  c.restore()
}

export const pandoc:Shot=(c,w,h,t,a)=>{
  enter(c,dome(w,h,t),a.vault)
  cluster(c,t)
  challenger(c,t)
  const visible=ease(154.29,155.04,t)*(1-ease(163.26,163.77,t))
  const X=238,L=524
  const reference=X+L*runs[0].score/100
  alpha(c,visible,()=>{
    spot(c,500,495,460,268,'#061928e6','#081c2ddb','#07152a00')
    alpha(c,ease(157.44,157.72,t),()=>{
      c.save();c.setLineDash([3.1,4.7])
      for(const y of [394.5,477.5])edge(c,[reference,y],[reference,y+34],1.6,'#fcf2d17a')
      c.restore()
    })
    for(let i=0;i<runs.length;i++){
      const {agent,team,score,tone}=runs[i]
      const value=result(i,t),q=value/score,Y=379+83*i
      alpha(c,ease(0,.14,q),()=>{
        label(c,agent+'  ·  '+team,X,Y,26.4,cream,'700 Gotham','left',386)
        alpha(c,ease(.59,.97,q),()=>label(c,score.toFixed(1)+'%',X+L,Y,35,tone,'900 Gotham','right'))
        box(c,X,Y+12,L,7,3.5,'#badddb36')
        box(c,X,Y+12,L*value/100,7,3.5,tone)
        star(c,X+L*value/100,Y+15.5,3+8*Math.sin(Math.PI*q)+13*pulse(t,158.2,.13)*Number(i===1))
      })
    }
  })
  flecks(c,t,500,251,710,402,41)
  c.restore()
}

export const instruments=[
  {name:'Argon',day:'Sep 30',score:52.9,n:24,tone:'#ffcc75',start:188.7,stop:190.4},
  {name:'Carbon',day:'Oct 28',score:64.8,n:35,tone:'#8ff7f3',start:190.9,stop:192.8}
]
function instrument(c:C,t:number,i:number){
  const {name,score,n,start,stop,tone,day}=instruments[i]
  const u=ease(start,stop,t),advance=ease(start-.71,start+.18,t)
  const a=-Math.PI/2
  const end=a+TAU*score*u/100
  const r=119,x=i?655:345
  c.save()
  c.translate(x,357)
  c.globalAlpha*=.51+.49*advance
  oval(c,0,0,128,128,'#0a202fbf',0,2,'#bdac7e8e')
  oval(c,0,0,139,139,'#0e213000',0,1.1,'#efe4b353')
  for(let i=0;i<100;i++){
    const th=a+i*TAU/100
    const R=i%10?131:137
    edge(c,[R*Math.cos(th),R*Math.sin(th)],[125*Math.cos(th),125*Math.sin(th)],i%10?.97:2.76,th<end?tone:'#e4dcc98f')
  }
  label(c,name,0,-26,34,cream,'700 Gotham','center')
  label(c,day,0,67,22,cream,'600 Jet','center')
  alpha(c,u,()=>{
    const path=new Path2D()
    path.arc(0,0,r,a,end)
    paint(c,path,null,7,tone)
    const spin=t*.77+1.5*i
    const X=Math.cos(end)*r,Y=Math.sin(end)*r
    spot(c,X,Y,88,88,tone+'65',tone+'00')
    star(c,X,Y,10+18*pulse(t,stop,.26),spin)
  })
  for(let j=0;j<n;j++){
    const progress=ease(start+(stop-start-.48)*j/n,start+.48+(stop-start-.48)*j/n,t)
    if(!progress||progress>=1)continue
    const back=1-progress
    const R=r+back*369
    const th=end+back*2.33+rand(j)*1.49*back
    star(c,R*Math.cos(th),R*Math.sin(th),5.3*Math.sin(progress*Math.PI),th)
  }
  alpha(c,ease(.74,1,u),()=>label(c,score.toFixed(1)+'%',0,26,42,tone,'900 Gotham','center'))
  c.restore()
}
export const carbon:Shot=(c,w,h,t,a)=>{
  enter(c,dome(w,h,t),a.vault)
  flecks(c,t,500,340,742,614,75)
  alpha(c,1-ease(194.41,194.83,t),()=>{
    for(let i=0;i<2;i++)instrument(c,t,i)
    label(c,'Terminal-Bench Science 0.1',500,565,26,cream,'600 Jet','center')
    const rise=ease(190.49,190.98,t)
    alpha(c,rise,()=>{
      edge(c,[484,357],[484+32*rise,357],3,amber)
      paint(c,'M502 346L516 357L502 368',null,3,amber)
    })
  })
  c.restore()
}
