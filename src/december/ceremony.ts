import {type C,type Art,type Point,TAU,edge,pearl,cyan,gold,brass,enamel,pen,paint,line,text,tint,oval,rect,dissolve,
  rand,halo,sparkle,spot,sheet,bolt,indicator,pulse,windowed,ease,mix,track,sat} from './stage.ts'
import {source} from '../overture/plates.ts'
import {type Project,lens,transform,plane,box,seamless} from './space.ts'
import {emptied} from '../overture/kept.ts'

// The agents built a virtual world for their group wedding. Its floor, the
// chip they were hired to finish and the arch share one projected space, so
// the failed test stays in view behind the ceremony.
export const flash=3.72
type Wear='veil'|'hat'|'crown'|'bow'
type Guest={from:Point,to:Point,coat:string,dark:string,trim:string,wear:Wear,go:number,run:number,back?:boolean,lead?:boolean}
const g=(from:Point,to:Point,colors:[string,string,string],wear:Wear,go:number,run:number,more={}):Guest=>
  ({from,to,coat:colors[0],dark:colors[1],trim:colors[2],wear,go,run,...more})
const plum:[string,string,string]=['#c65f8d','#6b2b56','#ffd6c4'],sea:[string,string,string]=['#4fb3b4','#1d5566','#e4fff0']
const ivory:[string,string,string]=['#fff1d3','#c4926b','#ffd083'],navy:[string,string,string]=['#3d5e97','#1c2c57','#ffe0a0']
const coral:[string,string,string]=['#ef7a55','#8f3230','#ffe7b9'],sage:[string,string,string]=['#86b67d','#3b6650','#fff3c4']
const iris:[string,string,string]=['#8d7ccb','#403872','#ffe2f1'],sun:[string,string,string]=['#f3b94c','#9b5a26','#fff6d3']
// Even entries stand on the left of a couple. The next one is the partner.
export const guests:Guest[]=[
  g([-343,-34],[124,-92],ivory,'veil',1.27,1.33),
  g([-158,-34],[212,-92],navy,'hat',1.49,1.36,{lead:true}),
  g([-430,58],[-52,-6],sea,'crown',1.33,1.19),
  g([-250,-46],[36,-6],plum,'crown',1.22,1.16),
  g([-90,74],[300,-6],coral,'veil',1.13,1.22),
  g([-196,156],[388,-6],sage,'bow',1.18,1.41,{back:true}),
  g([-347,150],[124,176],iris,'bow',1.3,1.4,{back:true}),
  g([-272,166],[212,176],sun,'hat',1.24,1.38,{back:true})
]
export const dais=38
export function hops(i:number){
  const {from,to}=guests[i]
  return Math.max(3,Math.round(Math.hypot(to[0]-from[0],to[1]-from[1])/82))
}
export function placed(i:number,t:number){
  const {from,to,go,run}=guests[i]
  const u=ease(go,go+run,t),v=sat((u-.16)/.84)
  const x=mix(from[0],to[0],u),z=mix(from[1],to[1],v*v*(3-2*v))+72*Math.sin(Math.PI*u)*(to[1]<100?1:.3)
  // The couple under the arch takes the step up on its last hop.
  const step=i<2?dais*ease(.8,.93,u):0
  const stride=u>0&&u<1?Math.abs(Math.sin(Math.PI*hops(i)*u)):0
  // Everybody jumps as the rings meet. The camera catches them on the way up.
  const cheer=t>3.24+.017*i?Math.max(0,Math.sin(Math.PI*sat((t-3.24-.017*i)/.63))):0
  return {x,z,u,step,lift:23*stride*windowed(u,0,.08,.9,1)+34*cheer,cheer,
    dressed:ease(go+.34*run,go+.34*run+.13,t),change:go+.34*run+.06}
}

function flower(c:C,x:number,y:number,r:number,color:string,a:number){
  c.save();c.translate(x,y);c.rotate(a)
  for(let i=0;i<5;i++){c.rotate(TAU/5);oval(c,r*.6,0,r*.56,r*.45,color,0,.9,'#8a4a3f85')}
  oval(c,0,0,r*.34,r*.34,'#ffcf67',0,.8,'#9b5930')
  c.restore()
}
const blooms=['#fff3df','#ffd2bd','#f58d78','#ffdf94','#fff8ea','#e96a6c']
function person(c:C,i:number,t:number){
  const q=guests[i],{u,dressed:d,cheer,change}=placed(i,t),side=i%2?-1:1
  const moving=windowed(u,0,.06,.92,1),wed=ease(.9,1,u),working=1-ease(q.go-.2,q.go+.06,t)
  const turned=q.back&&u<.06
  const look=working?0:mix(1,side,wed)
  const dress=q.wear==='veil'||q.wear==='crown'
  const coat=d>.5?q.coat:'#9a7d52',dark=d>.5?q.dark:'#4d3a2b',trim=d>.5?q.trim:'#d9b67a'
  c.save()
  c.rotate(.075*moving*Math.sin(t*15+i)+.03*wed*Math.sin(t*2.6+i))
  if(d>.5&&q.wear==='veil'){
    const sway=9*Math.sin(t*3+i)-16*moving
    paint(c,`M-27 -128 C-61 -104 -55 -47 ${-69+sway} -5 Q0 9 ${69+sway} -5 C55 -47 61 -104 27 -128Z`,'#fff8ec9e',1.6,'#fffdf5c9')
  }
  for(const f of [-1,1])oval(c,f*14,-4-6*Math.max(0,f*Math.sin(t*15+i))*moving,12,7,'#3b2b2d',0,2,edge)
  const wide=d>.5&&dress?1.24:1
  const gown=`M${-19} -72 C${-26} -54 ${-34*wide} -30 ${-37*wide} -9 Q0 6 ${37*wide} -9 C${34*wide} -30 26 -54 19 -72Z`
  paint(c,gown,tint(c,-38,-60,38,-10,coat,coat,dark),3,edge)
  paint(c,`M${-35*wide} -17 Q0 -3 ${35*wide} -17`,null,4,trim)
  if(!turned){
    if(d>.5&&!dress){
      paint(c,'M-10 -71L0 -42L10 -71Z','#fff6e0',1.4,edge)
      paint(c,'M0 -62L-11 -68V-55ZM0 -62L11 -68V-55Z',q.wear==='bow'?'#e6503f':'#23263d',1.3,edge)
    }else if(d<=.5)rect(c,-15,-42,30,19,3,'#7b603f',1.6,edge)
    if(q.lead)sparkle(c,20,-52,10,.1,'#ffe08a')
  }
  // Inner hands meet on the line between partners. Outer hands go up.
  for(const f of [-1,1]){
    const inner=f===side,reach=inner?wed:0
    const swing=Math.sin(t*15+i+f*1.4)*moving
    const work=[f*20+9*Math.sin(t*9+i*2+f),-49-7*Math.sin(t*11+i+f)]
    const walk=[f*35+8*swing,-38-9*Math.abs(swing)]
    const vow=[f*44,-46-7*cheer],wave=[f*39,-52-62*cheer]
    const goal=inner?vow:wave
    const hx=mix(mix(walk[0],work[0],working),goal[0],inner?reach:wed),hy=mix(mix(walk[1],work[1],working),goal[1],inner?reach:wed)
    paint(c,`M${f*19} -63 Q${f*38} ${mix(-52,hy,.35)} ${hx} ${hy}`,null,12,edge)
    paint(c,`M${f*19} -63 Q${f*38} ${mix(-52,hy,.35)} ${hx} ${hy}`,null,8,coat)
    oval(c,hx,hy,7.4,7.4,brass(c,hy-7,hy+7),0,2,edge)
    if(!inner&&wed>.3&&dress)for(let j=0;j<4;j++)flower(c,hx+7*Math.cos(j*1.9),hy-7+6*Math.sin(j*1.9),8,blooms[(i+j)%6],j)
    if(working>.4&&f>0&&!turned){
      c.save();c.translate(hx,hy);c.rotate(-.9+.3*Math.sin(t*11+i))
      rect(c,-2.5,-3,5,31,2,'#d6e0d8',1.6,edge);rect(c,-4.5,-13,9,14,3,'#c74b32',1.6,edge);c.restore()
    }
  }
  rect(c,-13,-78,26,9,4,brass(c,-78,-69),2,edge)
  c.translate(0,-72);c.rotate(.09*Math.sin(t*2.3+i*1.7)-.1*look*moving);c.translate(0,72)
  rect(c,-33,-126,66,54,17,enamel(c,-126,-70),3.4,edge)
  if(turned){
    for(let j=0;j<4;j++)line(c,[-15,-109+j*8],[15,-109+j*8],3,'#0b1b28')
  }else{
    rect(c,-26.5,-119,53,40,12,tint(c,-20,-119,24,-80,'#0b2338','#123f56','#0a1d2f'),2.2,'#e1ac5f')
    const blink=1-.88*pulse((t+i*.61)%2.3,1.2,.09)
    const glow=d>.5?'#ffe3a0':'#9ff6ea'
    for(const f of [-1,1]){
      if(cheer>.2)paint(c,`M${f*10+look*4-6} -97 Q${f*10+look*4} -107 ${f*10+look*4+6} -97`,null,3.8,glow)
      else oval(c,f*10+look*4.5,-101+3*working,4.6,6.7*blink,glow)
    }
    if(wed>.4)paint(c,`M${look*4-7} -90 Q${look*4} ${-84+2*cheer} ${look*4+7} -90`,null,2.8,glow)
    dissolve(c,.5,()=>halo(c,look*4,-99,34,24,d>.5?'gold':'cyan'))
    paint(c,'M-21 -113L-4 -113L-17 -86H-23Z','#ffffff17')
  }
  if(d>.5&&q.wear==='hat'){
    rect(c,-32,-133,64,9,4,'#222640',2.6,edge);rect(c,-21,-170,42,40,4,tint(c,-21,0,21,0,'#2c3157','#4c578c','#20243f'),2.6,edge)
    rect(c,-21,-141,42,9,0,q.trim==='#fff6d3'?'#e6503f':'#e9b65c',1.6,edge)
  }else if(d>.5&&dress)for(let j=0;j<7;j++)flower(c,-27+j*9,-126-7*Math.sin(Math.PI*j/6),8.6,blooms[(i*2+j)%6],j)
  else{
    line(c,[0,-126],[0,-141],3,edge);oval(c,0,-143,5.4,5.4,cyan,0,1.8,edge);halo(c,0,-143,15,15,'cyan')
  }
  c.restore()
  const pop=pulse(t,change,.17)
  if(pop>.01){
    halo(c,0,-70,96*pop,110*pop)
    for(let j=0;j<6;j++)sparkle(c,62*Math.cos(j*1.05+i),-72+64*Math.sin(j*1.05+i),15*pop,j)
  }
}

let garland:HTMLCanvasElement|undefined
emptied(()=>{garland=undefined})
const AW=360,AH=430
function arch(){
  if(garland)return garland
  const c=sheet(AW*2,AH*2);c.scale(2,2)
  const path='M44 430V174A136 136 0 0 1 316 174V430'
  paint(c,path,null,27,edge);paint(c,path,null,20,tint(c,30,0,330,0,'#a96a35','#ffe2a0','#d39247','#fff0bd','#8e542c'))
  const at=(u:number):Point=>{
    const l=256,a=Math.PI*136,n=u*(2*l+a)
    if(n<l)return [44,430-n]
    if(n<l+a){const q=(n-l)/136;return [180-136*Math.cos(q),174-136*Math.sin(q)]}
    return [316,174+n-l-a]
  }
  for(let i=0;i<190;i++){
    const [x,y]=at((i+.5)/190),r=7+6*rand(i+3),a=rand(i*7)*TAU,d=25*rand(i*11)
    if(i%3===0){
      c.save();c.translate(x+d*Math.cos(a),y+d*Math.sin(a));c.rotate(a)
      paint(c,'M-13 0Q0 -10 14 0Q0 10 -13 0Z',i%2?'#5e9a78':'#3c7565',1,'#24473f');c.restore()
    }else flower(c,x+d*Math.cos(a),y+d*Math.sin(a),r,blooms[i%6],a)
  }
  garland=c.canvas
  return garland
}
export function forgetArch(){garland=undefined}

function ring(c:C,x:number,y:number,angle:number,half=false){
  c.save();c.translate(x,y);c.rotate(angle)
  const curve=new Path2D()
  curve.ellipse(0,0,64,50,0,half?4.21:0,half?6.23:TAU)
  paint(c,curve,null,19,'#643318')
  paint(c,curve,null,15,tint(c,-68,0,67,0,'#823e15','#ffcf58','#fded9a','#b76c26','#ffe785','#f4b93e','#9b4f1c'))
  paint(c,curve,null,3.4,'#fff0a4cd')
  c.restore()
}
function billboard(c:C,p:Project,x:number,y:number,z:number,draw:()=>void){
  const [u,v]=p(x,y,z),k=(p(x+50,y,z)[0]-p(x-50,y,z)[0])/100
  c.save();c.translate(u,v);c.scale(k,k);draw();c.restore()
}
function tester(c:C,p:Project,a:Art,t:number){
  for(const x of [-386,-114])box(c,p,x-7,-92,-142,14,92,16,['#5c412f','#b98247','#46301f'])
  box(c,p,-420,-318,-140,340,236,26,['#c08948','#ffd894','#8b542e'],'#ffe3a5','#5d3823',4)
  const [l,r,,b]=plane(p,-410,-308,-139,320,216)
  c.save();seamless(c,l,r,b,320,216)
  rect(c,0,0,320,216,9,'#0a2636',2.5,edge)
  text(c,'Chip test',160,47,40,pearl,'700 Gotham','center')
  for(let i=0;i<3;i++)indicator(c,100+i*60,81,14,ease(.12*i,.22+.12*i,t),i===2?'#ff7853':cyan)
  const on=ease(.5,.7,t),beat=.5+.5*Math.sin(t*5.2)
  dissolve(c,on,()=>{
    spot(c,160,155,190,86,`rgba(255,82,48,${.3+.17*beat})`,'rgba(190,40,30,0)')
    rect(c,40,118,240,74,10,tint(c,0,118,0,192,'#b93f2c','#8d2a24'),3,'#ffa27c')
    text(c,'Failed',160,173,54,'#fff6e2','900 Gotham','center')
  })
  c.restore()
}
function table(c:C,p:Project,a:Art,t:number){
  shadow(c,p,-250,42,176,74,.62)
  for(const x of [-366,-148])for(const z of [2,84])box(c,p,x,-64,z,14,64,14,['#6b4630','#a87243','#4d3122'])
  box(c,p,-374,-78,92,248,17,102,['#d39a56','#a86a37'],'#7f553c','#5d3823',3)
  const [l,r,,b]=[p(-296,-79,-2),p(-204,-79,-2),p(-204,-79,86),p(-296,-79,86)]
  c.save();seamless(c,l,r,b,92,92);c.drawImage(source(a.chip),0,0,92,92);c.restore()
  const idle=1-ease(1.2,1.5,t),[x,y]=p(-250,-84,42)
  halo(c,x,y,70*(.35+.65*idle),42*(.35+.65*idle),'cyan')
  for(let i=0;i<4;i++){
    const f=(t*3.1+i*.37)%1
    sparkle(c,x+(i-1.5)*21,y-6-19*f,13*(1-f)*idle,i,'#fff3c4')
  }
  // The tools stay where they were dropped.
  const left=ease(1.3,1.42,t)
  if(left)for(const [i,q] of [-345,-172,-322].entries()){
    const settle=.34*Math.exp(-5*Math.max(0,t-1.4))*Math.sin(27*t+i)
    billboard(c,p,q,-80,i===2?70:26,()=>{
      c.rotate(1.35+i*.6+settle);c.scale(1,.8);rect(c,-2.5,-4,5,31,2,'#d6e0d8',1.6,edge);rect(c,-4.5,-15,9,14,3,'#c74b32',1.6,edge)
    })
  }
}
function shadow(c:C,p:Project,x:number,z:number,rx:number,rz:number,ink:number,y=0){
  const [u,v]=p(x,y,z),k=p(x+rx,y,z)[0]-u
  spot(c,u,v,k,k*rz/rx*.52,`rgba(6,10,24,${ink})`,`rgba(6,10,24,${ink*.65})`,'rgba(6,10,24,0)')
}
const R=520
// Close up, a rim of 60 pieces shows its corners.
const rim=240
const disc=(p:Project,r:number,y:number)=>Array.from({length:rim},(_,i)=>p(r*Math.cos(i*TAU/rim),y,r*Math.sin(i*TAU/rim)))
function island(c:C,p:Project,t:number){
  for(const [r,y,ink] of [[150,262,'#0a1526'],[300,196,'#0f2135'],[430,118,'#15304a'],[508,58,'#1d4058']] as const)
    pen(c,disc(p,r,y),ink,2,'#0a1222')
  pen(c,disc(p,R+8,26),tint(c,-R,0,R,0,'#5f3a26','#e6ae62','#fff0bb','#c98645','#583622'),3,edge)
  const floor=disc(p,R,0)
  pen(c,floor,tint(c,-R,40,R,300,'#17384c','#2b6673','#c98a5a','#4c3b52'),3,'#ffdf9d')
  const clip=new Path2D();floor.forEach(q=>clip.lineTo(...q));clip.closePath()
  c.save();c.clip(clip)
  for(let i=-8;i<8;i++)for(let j=-8;j<8;j++)if((i+j)%2){
    pen(c,[p(i*66,0,j*66),p(i*66+66,0,j*66),p(i*66+66,0,j*66+66),p(i*66,0,j*66+66)],'#0b213338')
  }
  for(let i=-8;i<=8;i++){
    line(c,p(i*66,0,-R),p(i*66,0,R),1.5,'#9ce9df42');line(c,p(-R,0,i*66),p(R,0,i*66),1.5,'#9ce9df42')
  }
  // Warm light falls from the arch. The failed panel stains its own side.
  const [u,v]=p(168,0,-20);spot(c,u,v,390,176,'#ffd48a8f','#ffb95e33','#ffb95e00')
  const [m,n]=p(-250,0,-70);const red=ease(.5,.8,t)
  spot(c,m,n,210,72,`rgba(255,84,48,${.36*red})`,'rgba(255,84,48,0)')
  const rug=[p(98,0,-150),p(238,0,-150),p(238,0,R),p(98,0,R)]
  pen(c,rug,tint(c,...rug[0],...rug[3],'#a93a34','#d0573f','#8d2c30'),0)
  for(const x of [106,230])line(c,p(x,0,-150),p(x,0,R),3.5,'#ffd58a')
  c.restore()
}
function bulbs(c:C,from:Point,to:Point,sag:number,t:number,on:number){
  const at=(u:number):Point=>[mix(from[0],to[0],u),mix(from[1],to[1],u)+4*sag*u*(1-u)]
  for(let i=0;i<20;i++)line(c,at(i/20),at((i+1)/20),2.6,'#1a1722')
  for(let i=1;i<11;i++){
    const [x,y]=at(i/11),v=on*(.78+.22*Math.sin(t*4+i*2.1))
    oval(c,x,y+7,5,7,'#ffe9b3',0,1.6,edge);dissolve(c,v,()=>halo(c,x,y+7,31,31))
  }
}
export function ceremony(c:C,a:Art,time:number){
  const t=Math.max(0,time)
  const p=lens(transform(track(t,[[0,.3],[1.05,.24,-.1],[2.85,-.09,-.03],[flash,-.115]]),-.37,0,0,150,0))
  const z=Math.exp(track(t,[[0,.49],[1.02,.44,-.1],[2.74,.15,-.04],[flash,.155]]))
  const [fx,fy]=[track(t,[[0,-236],[1.02,-222,36],[2.7,2,6],[flash,8]]),track(t,[[0,8],[1.02,8],[2.7,-14],[flash,-20]])]
  c.save();c.scale(z,z)
  c.save();const far=z**-.72;c.scale(far,far)
  c.drawImage(source(a.sidereal),-1760-fx*.32,-1010-fy*.3,3400,1912);c.restore()
  c.translate(-fx,-fy)
  island(c,p,t)
  const show=ease(1.25,2.2,t)
  const tops:Point[]=[p(-92,-316,-150),p(168,-418,-172),p(478,-352,-60)]
  box(c,p,472,-352,-60,12,352,12,['#6f4a30','#d49a55','#55361f'],'#ffe0a0','#4a2d1c',2.4)
  bulbs(c,tops[0],tops[1],20,t,.3+.7*show);bulbs(c,tops[1],tops[2],44,t+3,.3+.7*show)
  // Depth order is recomputed as the party runs around the bench.
  const cast:{z:number,draw:()=>void}[]=[
    {z:-172,draw:()=>{
      shadow(c,p,168,-172,190,46,.42)
      const [l,r,,b]=plane(p,168-AW/2,-AH,-172,AW,AH)
      c.save();seamless(c,l,r,b,AW,AH);c.drawImage(arch(),0,0,AW,AH);c.restore()
      const [x,y]=p(168,-262,-172);dissolve(c,show,()=>halo(c,x,y,232,215))
    }},
    {z:-150,draw:()=>{
      shadow(c,p,168,-90,150,86,.5)
      box(c,p,58,-19,-28,220,19,132,['#b9643f','#8a3f30'],'#d9825a','#5b2b28',3)
      box(c,p,74,-dais,-46,188,19,112,['#d98c56','#a95a3a'],'#e8a878','#6b3630',3)
      const [x,y]=p(168,-dais,-96);spot(c,x,y,104,30,'#ffe7ae8c','#ffcf7a00')
    }},
    {z:-140,draw:()=>tester(c,p,a,t)},
    {z:42,draw:()=>table(c,p,a,t)}
  ]
  guests.forEach((_,i)=>{
    const q=placed(i,t)
    cast.push({z:q.z,draw:()=>{
      const k=1-q.lift/110
      shadow(c,p,q.x,q.z,56*k,44*k,.66*k,-q.step)
      billboard(c,p,q.x,-q.lift-q.step,q.z,()=>person(c,i,t))
    }})
  })
  cast.sort((m,n)=>m.z-n.z).forEach(s=>s.draw())
  const link=ease(2.62,3.23,t),near=ease(2.5,2.8,t)
  dissolve(c,near,()=>billboard(c,p,168,-290,-150,()=>{
    c.scale(.62,.62);const x=118-76*link
    ring(c,-x,0,.55-.24*link);ring(c,x,0,-.55+.24*link)
    if(link>.74)ring(c,-x,0,.55-.24*link,true)
    const hit=pulse(t,3.25,.2);halo(c,0,-26,210*hit,190*hit);sparkle(c,0,-34,98*hit,.3)
  }))
  for(let i=0;i<96;i++){
    const age=t-3.02-rand(i)*.5
    if(age<0)continue
    const x=-90+520*rand(i*3+1)+26*Math.sin(age*3+i),y=-430+250*rand(i*5)+(150+80*rand(i*2))*age,zz=-120+330*rand(i*9)
    if(y>-4)continue
    const [u,v]=p(x,y,zz)
    dissolve(c,ease(0,.12,age),()=>oval(c,u,v,6.4,6.4*Math.abs(Math.cos(age*5+i))+1,blooms[i%6],i+age*3,.8,'#8a4a3f70'))
  }
  c.restore()
}
