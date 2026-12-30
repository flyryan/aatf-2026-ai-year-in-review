import {type C,type Set,type Point,ease,mix,sat,rand,mod,sheet,spot,oval,rect,line,halo,sparkle,tint,brass,paint,pulse,dissolve,cyan,TAU} from './stage.ts'
import {source} from '../overture/plates.ts'
import {emptied,gone} from '../overture/kept.ts'
import {donut} from './donut.ts'
import {whirl,zeros} from './arches.ts'

// What stands beside and over the night train's track after December 23: the arcade
// of the prize problems, with the glass in its third arch, and a gate that carries
// December 5's lock. Everything is in meters. The track runs along z, x is to the
// right of our own rails, and heights count from the snow.
export const cues:{[k in 'arcade'|'gate'|'tries']:[number,number]}&{strikes:number[],drops:number[],leaves:number,shut:number}={
  // The arcade comes out of the snowfall, its lights go on, and we go through it.
  // Its glass is at its largest on the bar line at 16.
  arcade:[9.9,11.1],strikes:[11.6,12,10.4],
  // The gate comes into sight. The light gets there, tries twice, and is shut out.
  gate:[16.9,18.1],leaves:17.9,tries:[19.2,20],shut:20.8,drops:[20,20.2,20.4,20.6,20.8]
}
export const places={arcade:484,deep:4,glass:486,gate:583}
// When their pictures are needed, from just before they come into sight until we are past.
const by=(z:number)=>9.6+(z-328)/20
export const seen={glass:[cues.arcade[0]-.6,by(places.arcade+places.deep)],gate:[cues.gate[0]-.6,by(places.gate)]} as const
const eye=3.4,near=1.4
export type Look={f:number,x:number,y:number,s:number}
export type Scene={c:C,v:Look,s:number,t:number,a:Set['a']}
// How bright a thing stands in our headlamp.
export const lamp=(z:number)=>Math.min(1,34/Math.max(8,z))**1.6

// ------------------------------------------------------------------- the arcade
const pitch=16.2,half=6.5,spring=7.4,rise=7.6,wall=18.4,ends=[-2.5*pitch-1.6,4.5*pitch+1.6] as const
const dark='#141d36'
// Closed below the snow, for a surface. Open, for its edge.
function opening(p:Path2D,x:number,q:number,closed=true,foot=.4){
  const w=half*q,X=x*q,Y=(eye-spring)*q
  p.moveTo(X-w,(eye+foot)*q);p.lineTo(X-w,Y);p.ellipse(X,Y,w,rise*q,0,Math.PI,TAU);p.lineTo(X+w,(eye+foot)*q);if(closed)p.closePath()
}
let stones:Path2D|undefined
function courses(){
  if(stones)return stones
  const p=new Path2D()
  for(let j=0;j<14;j++){
    const y=-1.3*(j+1);p.moveTo(ends[0],y);p.lineTo(ends[1],y)
    for(let x=ends[0]+(j%2?1.4:2.8)+rand(j)*.4;x<ends[1];x+=2.8){p.moveTo(x,y);p.lineTo(x,y+1.3)}
  }
  return stones=p
}
const lights=['#ffc55f','#ffc55f',cyan]
const on=(i:number,t:number)=>i<3?ease(cues.strikes[i]-.08,cues.strikes[i]+.34,t):0
// The glass lights the cab as well.
export const shine=(t:number)=>on(2,t)
export function arcade({c,v,s,t,a}:Scene){
  const front=places.arcade-s,back=front+places.deep
  if(back<near+.3)return
  const {f}=v,z=Math.max(near,front),q=f/z,r=f/back,mid=places.glass-s
  const lit=lamp(z)
  if(front>near){
    const face=new Path2D()
    face.rect(ends[0]*q,(eye-wall)*q,(ends[1]-ends[0])*q,wall*q)
    for(let i=0;i<7;i++)opening(face,(i-2)*pitch,q,true,0)
    c.fillStyle=tint(c,0,(eye-wall)*q,0,eye*q,'#2a3860','#1d2948','#182240',dark);c.fill(face,'evenodd')
    c.save();c.clip(face,'evenodd')
    // Its joints, once one is close enough to see them.
    const seen=ease(7,15,q*1080/v.f*1.06)
    if(seen>0){c.save();c.globalAlpha*=.55*seen;c.translate(0,eye*q);c.scale(q,q);c.lineWidth=.09;c.strokeStyle='#0b1226';c.stroke(courses());c.restore()}
    // What the lit arches and our headlamp throw on it.
    c.globalCompositeOperation='screen'
    for(let i=0;i<3;i++){const k=on(i,t);if(k>0)dissolve(c,k*(i===2?.85:.6),()=>spot(c,(i-2)*pitch*q,(eye-9)*q,13*q,12*q,i===2?'#3fd0bd':'#c98a3c',i===2?'#1f7f8a55':'#8a562655','#00000000'))}
    dissolve(c,.75*lit,()=>spot(c,0,(eye-1)*q,22*q,10*q,'#c9ad7c','#6d5c4855','#00000000'))
    c.globalCompositeOperation='source-over'
    c.restore()
  }
  // Under the arches. One sees through each of them, and the wall is four meters deep.
  for(let i=6;i>=0;i--){
    const x=(i-2)*pitch,k=on(i,t),inside=new Path2D(),through=new Path2D()
    if((x-half)*q>2*f||(x+half)*q< -2*f)continue
    opening(inside,x,q);opening(through,x,r,true,0)
    c.save();c.clip(inside)
    c.beginPath();c.rect(-4*f,-4*f,8*f,8*f);c.fillStyle=tint(c,0,(eye-spring-rise)*q,0,eye*q,'#0d1428','#111a32','#0b1224')
    const soffit=new Path2D();soffit.rect(-4*f,-4*f,8*f,4*f+eye*r);soffit.addPath(through);c.fill(soffit,'evenodd')
    if(k>0){
      c.save();c.clip(soffit,'evenodd');c.globalCompositeOperation='screen'
      dissolve(c,k,()=>spot(c,x*r,(eye-9.4)*r,13*q,11*q,lights[i]+'e0',lights[i]+'66',lights[i]+'00'));c.restore()
    }
    c.lineWidth=Math.max(.8,.16*r);c.strokeStyle=k>.5?lights[i]+'b0':'#3b4a6c';const rim=new Path2D();opening(rim,x,r,false);c.beginPath();c.rect(-4*f,-4*f,8*f,4*f+eye*r);c.clip();c.stroke(rim)
    c.restore()
  }
  if(front>near){
    const trim=new Path2D()
    for(let i=0;i<7;i++)opening(trim,(i-2)*pitch,q,false)
    c.save();c.beginPath();c.rect(-4*f,-4*f,8*f,4*f+eye*q);c.clip();c.lineJoin='round'
    c.lineWidth=1.05*q;c.strokeStyle='#39251f';c.stroke(trim)
    c.lineWidth=.72*q;c.strokeStyle=tint(c,0,(eye-spring-rise)*q,0,eye*q,'#d79a55','#9a5e33','#5d3626');c.stroke(trim)
    c.lineWidth=.16*q;c.strokeStyle='#ffd99a';c.globalAlpha*=.75;c.stroke(trim);c.restore()
    // Cornice, snow on it, and a lamp over every arch.
    rect(c,(ends[0]-.7)*q,(eye-wall-.5)*q,(ends[1]-ends[0]+1.4)*q,1.1*q,.1*q,'#33416a',.1*q,'#0c1226')
    rect(c,(ends[0]-.8)*q,(eye-wall-.95)*q,(ends[1]-ends[0]+1.6)*q,.55*q,.27*q,'#c4d6ee')
    for(let i=0;i<7;i++){
      const x=(i-2)*pitch*q,y=(eye-spring-rise-1.2)*q,k=on(i,t)
      oval(c,x,y,.62*q,.85*q,k>.5?lights[i]:'#24405a',0,.2*q,'#2a1b1c')
      if(k>0){dissolve(c,k,()=>halo(c,x,y,(2.4+4*pulse(t,cues.strikes[i]+.2,.2))*q,(2.4+4*pulse(t,cues.strikes[i]+.2,.2))*q,i===2?'cyan':'gold'))}
    }
    for(let i=-1;i<7;i++)rect(c,((i-1.5)*pitch-1.75)*q,(eye-.7)*q,3.5*q,.9*q,.1*q,'#2b3557',.08*q,'#0c1226')
  }
  // The two that came before, from September and November.
  if(front>near)for(const i of [0,1]){
    const k=on(i,t),x=(i-2)*pitch*f/mid,y=(eye-8)*f/mid,u=.095*f/mid
    if(k>0)dissolve(c,k,()=>{halo(c,x,y,6.4*f/mid,6.4*f/mid,'gold');c.save();c.translate(x,y);c.scale(u,u);if(i)zeros(c,t);else whirl(c,t);c.restore()})
  }
}
// The curve itself hangs in the third arch, over our own track.
const hung=9.6,ring=3.35
export function glass({c,v,s,t,a}:Scene){
  const mid=places.glass-s
  if(mid<2)return
  const {f}=v,q=f/mid,k=on(2,t),y=(eye-hung)*q,K=f/1000
  if((eye-hung+ring*1.1)*q< -v.y-8)return
  for(const x of [-2.4,2.4])line(c,[x*q,(eye-spring-rise*.93)*q],[x*q,(eye-hung-1.7)*q],.13*q,'#0a1022')
  // Snow drifts through its light.
  const dust=new Path2D(),close=ease(10,26,mid)
  for(let i=0;i<46;i++){
    const X=(rand(i*3+1)-.5)*11.6,Y=mod(rand(i*7)*13-1.1*t,13)+1.4,R=(.045+.05*rand(i))*q
    if(Math.hypot(X/6.2,(Y-7.4)/7.4)>1)continue
    dust.moveTo(X*q+R,(eye-Y)*q);dust.arc(X*q,(eye-Y)*q,R,0,TAU)
  }
  dissolve(c,k,()=>{halo(c,0,y,7*q,6*q,'cyan');c.fillStyle='#d8fff7';c.globalAlpha*=.8*close;c.fill(dust)})
  c.save();c.translate(0,y);c.rotate(.035*Math.sin(t*.9))
  // Dark glass until its light is on.
  dissolve(c,.25+.75*k,()=>{c.save();c.scale(K,K);donut(c,a,t-cues.strikes[2],ring*q/K,0);c.restore()})
  c.restore()
  // Somebody is still looking at it: a lantern goes along the arch, and its beam over the glass.
  const g=-Math.PI/2+.95*Math.sin((t-10)*.95),L:Point=[(half-.7)*Math.cos(g)*q,(eye-spring+(rise-.8)*Math.sin(g))*q]
  dissolve(c,ease(11.4,12,t),()=>{
    const to:Point=[1.5*Math.sin(t*1.7)*q,y+.8*Math.cos(t*1.3)*q],dx=to[0]-L[0],dy=to[1]-L[1],d=Math.hypot(dx,dy),n:Point=[-dy/d*1.35*q,dx/d*1.35*q]
    c.save();c.globalCompositeOperation='lighter'
    const beam=new Path2D();beam.moveTo(...L);beam.lineTo(to[0]+n[0],to[1]+n[1]);beam.lineTo(to[0]-n[0],to[1]-n[1]);beam.closePath()
    c.fillStyle=tint(c,...L,...to,'#fff0c4a0','#ffe9b438','#ffe5a800');c.fill(beam)
    spot(c,...to,1.7*q,1.3*q,'#fff2cc88','#ffe9b400');c.restore()
    halo(c,...L,1.5*q,1.5*q,'gold');rect(c,L[0]-.3*q,L[1]-.42*q,.6*q,.84*q,.12*q,'#fff4cf',.12*q,'#3a2418')
  })
}
// Its light on the snow and along the rails, before anything stands on them.
export function below({c,v,s,t}:Scene){
  const {f}=v,put=(z:number,w:number,deep:number,k:number,colors:string[])=>{
    if(z<4||k<=0)return
    const a=f/(z+deep),b=f/Math.max(3,z-deep)
    dissolve(c,k,()=>spot(c,0,eye*(a+b)/2,w*f/z,eye*(b-a)/2,...colors))
  }
  c.save();c.globalCompositeOperation='screen'
  const mid=places.glass-s,k=shine(t)
  put(mid,11,13,k*.9,['#3fd6c4','#2a8f9566','#00000000'])
  if(k>0&&mid>5)for(const x of [-.75,.75]){
    const a=f/(mid+16),b=f/Math.max(3.2,mid-20)
    c.beginPath();c.moveTo((x-.05)*a,(eye-.18)*a);c.lineTo((x+.05)*a,(eye-.18)*a);c.lineTo((x+.05)*b,(eye-.18)*b);c.lineTo((x-.05)*b,(eye-.18)*b);c.closePath()
    c.globalAlpha=k*.9;c.fillStyle=tint(c,0,eye*a,0,eye*b,'#91f5e200','#c9fff5','#91f5e200');c.fill();c.globalAlpha=1
  }
  const at=light(t),z=at[2]-s
  if(t>cues.leaves&&t<cues.shut+1&&z>4){
    const lift=Math.max(1,at[1]);dissolve(c,Math.min(.85,3/lift)*visible(t),()=>spot(c,at[0]*f/z,eye*f/z,4.5*f/z,1.2*f/z,'#7af0dc','#2a8f9555','#00000000'))
  }
  put(places.gate-s,9,9,.5*ease(...cues.gate,t),['#d9a25a','#7a553066','#00000000'])
  c.restore()
}

// ----------------------------------------------------------------------- the gate
const legs=[-13.4,8] as const,low=10.5,high=12.9,plate=3.75,middle=9.7
// The light flies ahead of us along the track and goes for the keyhole.
const hole=middle+.13*plate
export function light(t:number):readonly [number,number,number]{
  const way=20*(t-9.6)+328,u=ease(cues.leaves,cues.tries[0],t),g=places.gate-.4
  const z=mix(way+3.2,g,u),x=mix(3.4,0,ease(cues.leaves,cues.tries[0]-.1,t))+1.1*Math.sin(Math.PI*u)
  // Twice it goes in. The third time the way is shut, and it is thrown back.
  const [a,b]=cues.tries,off=pulseUp(t,a+.32,b-.06)+pulseUp(t,b+.32,cues.shut)
  // It bounces off to the side, falls, and goes out over the snow.
  const after=Math.max(0,t-cues.shut),back=1-Math.exp(-after*7)
  return [x+1.5*off*(t<b?-1:1)-3.6*back,Math.max(.4,mix(1.9,hole,u*u*(3-2*u))-.5*off-.8*back-7*after*after),z-3.2*off-1.8*back]
}
const pulseUp=(t:number,a:number,b:number)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a))**2
const visible=(t:number)=>ease(cues.leaves,cues.leaves+.2,t)*(1-ease(cues.shut+.45,cues.shut+.95,t))
const inside=(t:number)=>{const [a,b]=cues.tries;return ease(a,a+.1,t)*(1-ease(a+.3,a+.42,t))+ease(b,b+.1,t)*(1-ease(b+.3,b+.42,t))}
const keyhole=(p:Path2D,R:number,wide=1)=>{
  p.arc(0,-.13*R,.15*R*wide,.5*Math.PI+.46,2.5*Math.PI-.46);p.lineTo(.069*R*wide,.03*R);p.lineTo(.1*R*wide,.293*R);p.lineTo(-.1*R*wide,.293*R);p.lineTo(-.069*R*wide,.03*R);p.closePath()
}
const fall=(t:number,at:number)=>{const u=(t-at+.16)/.16;return u<=0?0:u<1?u*u:1-.16*Math.abs(Math.sin((u-1)*2.4))*Math.exp(-(u-1)*.9)}
const pins=[[-12,8.5],[-10.2,7.3],[-8.4,8.9],[-6.6,7.5],[-4.8,8.2],[4.8,7.6],[6.5,8.8]] as const
// A signal bridge of steel lattice, with snow on it, `z` meters ahead.
export function gantry(c:C,f:number,z:number,[a,b]:readonly [number,number],low:number,high:number){
  const legs=[a,b],q=f/z,r=f/(z+1.6),X=(x:number)=>x*q,Y=(y:number)=>(eye-y)*q
  // Legs and beam, first the side that is further away.
  for(const [k,color] of [[r,'#10182d'],[q,'']] as const){
    const lines=new Path2D()
    for(const x of legs){
      for(const d of [-.75,.75]){lines.moveTo((x+d)*k,(eye)*k);lines.lineTo((x+d)*k,(eye-high)*k)}
      for(let y=0;y<high-1;y+=1.9){const d=(y/1.9)%2?-.75:.75;lines.moveTo((x-d)*k,(eye-y)*k);lines.lineTo((x+d)*k,(eye-y-1.9)*k)}
    }
    for(const y of [low,high]){lines.moveTo((legs[0]-.75)*k,(eye-y)*k);lines.lineTo((legs[1]+.75)*k,(eye-y)*k)}
    for(let x=legs[0]-.75,j=0;x<legs[1]+.5;x+=1.9,j++){lines.moveTo(x*k,(eye-(j%2?low:high))*k);lines.lineTo((x+1.9)*k,(eye-(j%2?high:low))*k)}
    c.lineCap='butt';c.lineJoin='round'
    c.lineWidth=.46*k;c.strokeStyle='#0a0f1e';c.stroke(lines)
    c.lineWidth=.3*k;c.strokeStyle=color||tint(c,0,Y(high),0,Y(0),'#7385a8','#51618a','#8a7a63');c.stroke(lines)
  }
  rect(c,X(legs[0]-1),Y(high+.42),X(legs[1]-legs[0]+2),.42*q,.2*q,'#d3e2f5')
  for(const x of legs)rect(c,X(x-1.3),Y(.8),2.6*q,.9*q,.1*q,'#4a5470',.1*q,'#0b1020')
}
export function gate({c,v,s,t,a}:Scene){
  const z=places.gate-s
  if(z<near)return
  const {f}=v,q=f/z,lit=.35+.65*lamp(z),glow=ease(cues.gate[0]+.3,cues.gate[1]+.2,t)
  const X=(x:number)=>x*q,Y=(y:number)=>(eye-y)*q
  gantry(c,f,z,legs,low,high)
  // The pins of the lock, on their springs. One after the other falls into line.
  const art=source(a['lock-pins']),cell=232,size=1.62*q
  pins.forEach(([x,rest],i)=>{
    const at=cues.drops[Math.min(4,i<5?i:i-3)],y=mix(rest,6.15,fall(t,at)),top=y+3.05
    c.drawImage(art,10*cell,8,cell,492,X(x)-size/2,Y(low+.1),size,Math.max(0,(low+.1-top)*q))
    c.drawImage(art,(5+i%5)*cell,70,cell,430,X(x)-size/2,Y(top),size,3.05*q)
  })
  // Night on them, but not on the lamps.
  c.save();c.globalCompositeOperation='source-atop';c.fillStyle=`rgba(9,15,36,${.62-.42*lit})`;c.fillRect(X(legs[0]-3),Y(high+1),X(legs[1]-legs[0]+6),(high+2)*q);c.restore()
  // The lock.
  const R=plate*q,m=Y(middle)
  oval(c,-.02*R,m+.05*R,1.04*R,1.04*R,'#080c1a')
  c.drawImage(source(a['lock-old']),-R,m-R,2*R,2*R)
  c.save();c.beginPath();c.arc(0,m,R,0,TAU);c.clip()
  c.fillStyle=`rgba(8,14,36,${.5-.42*Math.max(lit,glow*.9)})`;c.fillRect(-R,m-R,2*R,2*R);c.restore()
  c.save();c.translate(0,m)
  const got=inside(t),shut=fall(t,cues.shut)
  const door=new Path2D();keyhole(door,R)
  c.fillStyle='#120d12';c.fill(door)
  dissolve(c,glow,()=>{c.fillStyle=tint(c,0,-.3*R,0,.3*R,'#fff0c0','#ffc45e','#d97c34');c.fill(door);if(shut<.6)halo(c,0,.02*R,.62*R,.7*R,'gold')})
  if(got>0)dissolve(c,got,()=>{c.fillStyle='#d9fff8';c.fill(door);halo(c,0,0,1.15*R,1.15*R,'cyan')})
  // Its cover hangs open at the side and swings shut on the bar line.
  const open=2.15*(1-shut)
  c.save();c.translate(0,-.36*R);c.rotate(-open)
  const cover=new Path2D();cover.moveTo(-.11*R,0);cover.arc(0,0,.11*R,Math.PI,TAU);cover.bezierCurveTo(.13*R,.1*R,.3*R,.16*R,.3*R,.4*R);cover.arc(0,.4*R,.3*R,0,Math.PI);cover.bezierCurveTo(-.3*R,.16*R,-.13*R,.1*R,-.11*R,0);cover.closePath()
  c.save();c.translate(.03*R,.045*R);c.fillStyle='#0b0a1488';c.fill(cover);c.restore()
  paint(c,cover,tint(c,-.3*R,0,.3*R,.6*R,'#a9bcd2','#5f7695','#2f4262','#51688a'),.03*R,'#0d1426')
  c.save();c.scale(.86,.9);c.translate(0,.02*R);c.lineWidth=.014*R;c.strokeStyle='#dbe8f690';c.stroke(cover);c.restore()
  oval(c,0,0,.065*R,.065*R,brass(c,-.06*R,.06*R),0,.014*R,'#2a1b1c')
  oval(c,0,.4*R,.11*R,.11*R,brass(c,.29*R,.51*R),0,.018*R,'#2a1b1c')
  c.restore()
  // Where the light struck the cover.
  const hit=pulse(t,cues.shut+.03,.09)
  if(hit>.02)dissolve(c,hit,()=>{halo(c,0,.04*R,.7*R,.7*R,'cyan')})
  c.restore()
}
export function flier({c,v,s,t}:Scene){
  if(t<cues.leaves||t>cues.shut+1)return
  const {f}=v,tail=new Path2D(),one=(n:number):Point|undefined=>{const [x,y,z]=light(n),d=z-(20*(n-9.6)+328)-(s-(20*(t-9.6)+328));return d<2?undefined:[x*f/d,(eye-y)*f/d]}
  const here=one(t);if(!here)return
  const z=light(t)[2]-s,q=f/z,hidden=inside(t),k=visible(t)*(1-.8*hidden)
  // The trail stays in the air where the light has been.
  const past:Point[]=[]
  for(let i=0;i<=14;i++){const n=t-i*.02;if(n<cues.leaves)break;const [x,y,w]=light(n),d=w-s;if(d<2)break;past.push([x*f/d,(eye-y)*f/d])}
  past.forEach((p,i)=>i?tail.lineTo(...p):tail.moveTo(...p))
  dissolve(c,k,()=>{
    c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round'
    c.strokeStyle='#5fe8d455';c.lineWidth=.42*q;c.stroke(tail);c.strokeStyle='#d9fff8';c.lineWidth=.13*q;c.stroke(tail);c.restore()
    const R=Math.min(1.5*q,.2*f)
    halo(c,...here,R*1.5,R*1.5,'cyan');sparkle(c,...here,R*.85,.3*Math.sin(t*3));oval(c,...here,.17*R,.17*R,'#f4fffc')
  })
}

// Each of them is put together on a sheet of its own. So it comes out of the snowfall as
// one thing, and the houses that stand before it can be cut out of it.
let bench:C|undefined
// The whole ending counts as one scene and keeps December. So this goes as soon as we are past.
export const past=()=>{gone(bench);bench=undefined}
emptied(past,'december')
export function apart(c:C,box:readonly [number,number,number,number],level:number,draw:(g:C)=>void,before?:Path2D){
  if(level<=0)return
  // The box is in whole pixels of the picture, wherever the camera stands.
  const m=c.getTransform(),[l,o,r,b]=box,x=Math.floor(l+m.e),y=Math.floor(o+m.f),W=Math.ceil(r+m.e)-x,H=Math.ceil(b+m.f)-y
  if(W<2||H<2)return
  const g=bench??=sheet(2,2)
  // Its size follows from the box alone, whatever was drawn before. The box trembles with the train, so in large steps.
  const wide=Math.ceil((W+24)/128)*128,high=Math.ceil((H+24)/128)*128
  if(g.canvas.width!==wide||g.canvas.height!==high){g.canvas.width=wide;g.canvas.height=high}
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,g.canvas.width,g.canvas.height)
  g.save();g.setTransform(1,0,0,1,m.e-x,m.f-y);draw(g)
  if(before){g.globalCompositeOperation='destination-out';g.globalAlpha=1;g.fillStyle='#000';g.fill(before)}
  g.restore()
  dissolve(c,level,()=>c.drawImage(g.canvas,0,0,W,H,x-m.e,y-m.f,W,H))
}
