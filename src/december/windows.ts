import {type C,type Set,type Point,cover,rect,line,oval,spot,sheet,pen,rand,dissolve,mix,tint,ease,
  sat,pulse,halo,track,sparkle,windowed,brass,focus,edge} from './stage.ts'
import {emptied} from '../overture/kept.ts'
import {whole} from '../stage/whole.ts'

// Forty-three towers, twenty windows across and fifty floors. In the
// close shot a room is individually furnished. Farther back we print
// a whole building at a time and reveal the light ten agents at a time.
export const offices=20,storeys=50
const tiers=[13,12,10,8]
export const towers=tiers.flatMap((count,row)=>Array.from({length:count},(_,i)=>{
  const centre=i-Math.floor(count/2)
  const seed=171*(row+1)+i
  const main=row===3&&centre===0
  const d=main?1:[.49,.62,.83,1.05][row]*(.88+.2*rand(seed))
  const x=centre*[103,139,176,226][row]-[74,65,-69,0][row]
  const y=main?-231:[-321,-206,-75,101][row]+(rand(seed+32)-.5)*213
  const start=main?.31:.89+Math.min(2.4,Math.hypot(x,y+195)/376)+rand(seed+22)*.44
  return {x,y,d,start,main,row,seed}
}))
export type Tower=typeof towers[number]
const F=10
const R=10
const sideOf=(r:Tower)=>r.x<0?-1:1
// The lantern room above the cornice, and the lamp on top of it. A mast
// carries the lamp where there is one. Otherwise it stands on the crown.
const crown=(r:Tower)=>r.main?58:23+32*rand(r.seed+1)
// Three setbacks top some of the crowns, and a mast stands on the last of them.
const stepped=(r:Tower)=>r.seed%3===1,masted=(r:Tower)=>!!(r.seed%2)||r.main
export const foot=(r:Tower)=>crown(r)+(stepped(r)?34:-6)
export const lamp=(r:Tower)=>-crown(r)-(masted(r)?stepped(r)?56:28:stepped(r)?38:5)
export function groups(t:number,r:Tower){
  if(t<r.start)return 0
  return Math.min(100,1+Math.floor(100*ease(r.start,r.start+(r.main?2.47:1.56),t)))
}
function* facade(on:boolean,cool:boolean):Generator<void,HTMLCanvasElement>{
  const c=sheet(800,2000)
  c.scale(4,4)
  const bright=cool?['#cdf7ef','#66d6e3','#77aeb8']:['#fffcde','#ffd38b','#c38839']
  const dark=['#294054','#172439','#0e1c2a']
  const panes=[0,1,2].map(i=>tint(c,0,0,200,0,...(on?bright:dark).slice(i).concat((on?bright:dark).slice(0,i))))
  c.fillStyle=tint(c,0,0,200,0,'#181a29','#375365','#183043','#14222b')
  c.fillRect(0,0,200,500)
  for(let i=0;i<20;i++){
    const x=i*F
    rect(c,x,0,1.1,500,0,i%5?'#b48352':'#e1bd73')
    rect(c,x+1.1,0,.7,500,0,'#11192c')
    for(let j=0;j<50;j++){
      const y=j*R,s=i*113+j*367+19
      rect(c,x+2,y+.75,7.7,8.7,.3,'#090e1e')
      rect(c,x+2.5,y+1.3,6.6,7.3,.13,panes[Math.floor(rand(s)*3)])
      if(on){
        if(rand(s*13)>.67)rect(c,x+2.5,y+1.3,6.6,7.3,0,'#25183174')
        rect(c,x+2.5,y+1.3,6.6,rand(s*7)*2,0,'#512f2177')
        if(rand(s*5)>.45)rect(c,x+2.5,y+6.9,6.6,1.77,0,'#1d194198')
      }else{
        rect(c,x+2.5,y+1.3,6.6,rand(s*7)*5,0,'#7c99ab1f')
      }
      rect(c,x+2,y+9.3,7.3,.36,0,'#cb9c5f')
      if(j%5===0)rect(c,x,y,10,.72,0,'#bc996a')
    }
    if(i%2)yield
  }
  return c.canvas
}
let glass:HTMLCanvasElement[]=[],glazing:Generator<void,void>|undefined
function* fronts(){
  const done:HTMLCanvasElement[]=[]
  for(const [on,cool] of [[false,false],[true,false],[true,true]] as const)done.push(yield* facade(on,cool))
  glass=done
}
// Two columns of windows at a time while there is time, or all that is missing.
export function glaze(steps=Infinity){
  if(glass.length)return
  glazing??=fronts()
  while(steps-->0&&!glazing.next().done);
}
export function forget(){glass=[];glazing=undefined}
emptied(forget)

function signs(c:C,t:number){
  // A team assembles at a row of lit terminals before the pull-back.
  const x=5.8,y=36
  c.save();c.translate(x,y)
  const path=rect(c,-3.32,-4.66,6.6,7.3,.2,'#201e2c')
  c.clip(path)
  const light=ease(.05,.29,t)
  dissolve(c,light,()=>{
    rect(c,-4,-5,8,9,0,tint(c,0,-5,0,3,'#a36334','#ffc673','#ffe9b4','#51414d'))
    line(c,[0,-5],[0,-3.4],.11,'#5c362f')
    pen(c,[[-.29,-3.51],[.29,-3.51],[.65,-2.89],[-.65,-2.89]],'#624132')
    oval(c,0,-2.85,.4,.15,'#ffffeb')
    spot(c,0,-2.78,3.2,3.4,'#fffbd8eb','#ffed9300')
    rect(c,-3.35,.38,6.7,2.25,.02,'#55312d')
    for(let i=0;i<2;i++){
      const u=-2.5+i*2.86
      rect(c,u+.95,-.2,.3,.82,.04,edge)
      rect(c,u,-1.5,2.25,1.6,.15,'#11364a',.135,'#362427')
      for(let j=0;j<4;j++){
        const len=(t*5+i+j*2.27)%4
        rect(c,u+.17,-1.26+j*.3,.42+.32*len,.088,.01,j%2?'#85efe6':'#ffda9d')
      }
    }
  })
  line(c,[-3.38,-1.92],[3.41,-1.92],.22,'#724527')
  line(c,[0,-5],[0,3],.21,'#4a3840')
  c.restore()
  halo(c,x,y-1,11*light,13*light)
}
// The camera, the roofs and everything in the air share one projection.
export function cityView(w:number,h:number,t:number){
  const {x,y,k,tall}=focus(w,h)
  const log=track(t,[[-.42,4.96],[.1,4.22,-1.92],[.93,2.36,-1.75],[1.85,.93,-1.17],
    [3.49,-.1,-.38],[5.23,-.291,-.048],[6.95,-.351,-.02]])
  const pan=ease(1.58,6.8,t),factor=k*Math.exp(log)
  const u=mix(5.81,-104,pan),v=mix(-196,-103,pan)
  const origin=(r:Tower):Point=>{
    const near=1-(3-r.row)*pan*.17
    return [x-u*factor*near,y-v*factor*near]
  }
  // Any point on a facade, in the same units as its windows.
  const place=(r:Tower,a:number,b:number):Point=>{
    const [dx,dy]=origin(r)
    return [dx+(r.x+a*r.d)*factor,dy+(r.y+(b-.035*sideOf(r)*a)*r.d)*factor]
  }
  return {k,tall,factor,origin,place,roof:(r:Tower)=>place(r,0,lamp(r))}
}
type City=ReturnType<typeof cityView>
// A nearer building hides a roof once its walls or crown cross the lamp.
function hidden(v:City,r:Tower,[x,y]:Point){
  return towers.slice(towers.indexOf(r)+1).some(q=>{
    const [ox,oy]=v.place(q,0,0),s=q.d*v.factor
    const a=(x-ox)/s,b=(y-oy)/s+.035*sideOf(q)*a
    return b>-16&&a>(sideOf(q)<0?-136:-112)&&a<(sideOf(q)<0?112:136)||b>lamp(q)-6&&Math.abs(a)<74
  })
}
// Roofs clear of the headline, the edges of the frame and each other.
export function clear(w:number,h:number,r:Tower,t:number){
  const v=cityView(w,h,t),p=v.roof(r),low=v.place(r,0,-10)
  const [left,top]=v.tall?[.045,.33]:[.53,.12]
  return p[0]>w*left&&p[0]<w*.963&&p[1]>h*top&&p[1]<h*.82&&!hidden(v,r,p)&&!hidden(v,r,low)
}

// Every light has an address at both ends before it takes off. Both roofs
// stay in view for the whole trip. The last few are on their way when the
// next story arrives.
export type Flight={from:Tower,to:Tower,start:number,end:number,cool:boolean}
let route:{key:string,list:Flight[]}|undefined
export function flights(w:number,h:number):Flight[]{
  const key=w+'x'+h
  if(route?.key===key)return route.list
  const list:Flight[]=[],busy=new Map<Tower,number>()
  for(let i=0;i<23;i++){
    const start=2.42+i*.187+.06*rand(i*7+3),end=start+1.43+.36*rand(i*5+1)
    const free=towers.filter(r=>(busy.get(r)??0)<start&&
      [start-.1,(start+end)/2,end,end+.4].every(t=>clear(w,h,r,t)))
    const v=cityView(w,h,(start+end)/2)
    let best:Flight|undefined,most=-1
    for(const from of free)for(const to of free){
      const a=v.roof(from),b=v.roof(to),d=Math.hypot(b[0]-a[0],b[1]-a[1])/v.k
      if(from===to||d<190||d>640||groups(start-.1,from)<40||groups(end,to)<90)continue
      // Alternate directions. Mix long crossings with shorter hops.
      const score=rand(from.seed*3+to.seed*17+i*29)+(b[0]>a[0]===(i%2>0)?.55:0)+.45*sat(d/480)
      if(score>most){most=score;best={from,to,start,end,cool:i%2>0}}
    }
    if(!best)continue
    busy.set(best.from,start+.55);busy.set(best.to,end+.42)
    list.push(best)
  }
  route={key,list}
  return list
}
// A light leaves its lamp slowly, crosses, and brakes on to the next one.
// Progress stops at the roof, so a trail can only run out where it lands.
export function flightAt(v:City,f:Flight,t:number):Point{
  const p=sat((t-f.start)/(f.end-f.start)),u=mix(p,p*p*(3-2*p),.55)
  const a=v.roof(f.from),b=v.roof(f.to)
  const lift=v.k*(38+.31*Math.hypot(b[0]-a[0],b[1]-a[1])/v.k)
  return [mix(a[0],b[0],u),mix(a[1],b[1],u)-4*lift*u*(1-u)]
}
function carry(c:C,v:City,f:Flight,t:number){
  // It swells in the lantern room before it goes, and is taken in after.
  const live=ease(f.start-.26,f.start-.03,t)*(1-ease(f.end+.05,f.end+.42,t))
  const n=20,step=.024
  if(live<=0&&t>f.end+n*step)return
  const p=sat((t-f.start)/(f.end-f.start))
  const size=v.k*mix(.62+.42*f.from.d,.62+.42*f.to.d,p)
  if(t>f.start)for(let i=n;i>0;i--){
    const a=flightAt(v,f,t-i*step),b=flightAt(v,f,t-(i-1)*step)
    if(Math.hypot(b[0]-a[0],b[1]-a[1])<.01)continue
    dissolve(c,.94*(1-i/(n+1))**1.25,()=>line(c,a,b,size*(1.1+1.8*(1-i/n)),f.cool?'#88faef':'#ffcf73'))
  }
  if(live<=0)return
  const [x,y]=flightAt(v,f,t)
  dissolve(c,live,()=>{
    halo(c,x,y,32*size,27*size,f.cool?'cyan':'gold')
    oval(c,x,y,2.6*size,2.6*size,'#fffdf0')
    sparkle(c,x,y,8.4*size,.3*Math.sin(t*2+f.start))
  })
}
// What the building shows for it: the lantern room warms before a launch,
// flares as a light touches down, then stays on.
function lantern(r:Tower,t:number,list:Flight[]){
  // Gold and cyan are kept apart, so a second visitor blends with the first.
  const warm=[0,0],flare=[0,0]
  for(const f of list){
    const i=+f.cool
    if(f.from===r)warm[i]=Math.max(warm[i],.75*windowed(t,f.start-.34,f.start-.04,f.start+.05,f.start+.62))
    if(f.to===r){
      flare[i]=Math.max(flare[i],windowed(t,f.end-.05,f.end+.06,f.end+.14,f.end+.95))
      warm[i]=Math.max(warm[i],.52*ease(f.end-.05,f.end+.2,t))
    }
  }
  return {warm,flare}
}
// Where walls hide the arcade, `street` leaves it out.
export function skyline(c:C,r:Tower,t:number,k:number,list:Flight[],street=true){
  const {d,y,x,row,main,seed}=r
  const cool=rand(seed*7)>.58&&!main
  const lit=groups(t,r),u=lit/100
  c.save()
  c.translate(x,y);c.scale(d,d)
  const side=sideOf(r)
  c.transform(1,-.035*side,0,1,0,0)
  const dx=side*100
  pen(c,[[dx,0],[dx+29*side,13],[dx+29*side,944],[dx,946]],
    tint(c,dx,0,dx+29*side,0,'#203449','#090e1a','#201e2e'))
  for(let i=0;i<5;i++){
    const a=dx+(3+5*i)*side
    line(c,[a,3+i*2],[a,735],.97,i%2?'#333542':'#766044')
  }
  rect(c,-100,0,201,965,1,'#0f1928')
  rect(c,-89,-22,178,30,1,'#213040',2.1,edge)
  const high=crown(r),call=lantern(r,t,list)
  const cap=tint(c,-60,-high,0,0,'#223843','#324a59','#111f35')
  rect(c,-64,-high,131,high,1,cap,2,edge)
  for(const i of [0,1])dissolve(c,call.warm[i]+call.flare[i]*.6,()=>
    rect(c,-61,-high+3,125,high-4,1,tint(c,0,-high,0,0,...i?['#2f8f9d','#a9f8ee']:['#c06f2a','#ffdf97'])))
  for(let i=0;i<4;i++){
    const q=85-i*17
    line(c,[-q,-i*4.9-8],[q,-i*4.9-8],1.29,'#dbb77b')
  }
  if(stepped(r))for(let step=0;step<3;step++){
    rect(c,-43+step*11,-high-10-step*12,86-step*22,13,0,cap,1,'#f3bb76')
  }
  if(seed%5<2)for(const i of [-1,1]){
    pen(c,[[i*61,-high],[i*72,0],[i*48,0]],'#b99468',1,edge)
  }
  for(let i=-4;i<=4;i++){
    const a=i*10
    line(c,[a,-high+6],[a,0],3,i%2?'#cb945f':'#6d5e56')
  }
  if(masted(r)){
    line(c,[0,lamp(r)],[0,-foot(r)],2.2,'#a99577')
    oval(c,0,lamp(r),2.41,2.41,'#ffa474')
    halo(c,0,lamp(r),15,15,'rose')
  }
  for(const i of [0,1]){
    const flare=call.flare[i],glow=i?'cyan':'gold',at=lamp(r)
    dissolve(c,flare,()=>{
      halo(c,0,-high*.5,150,92,glow)
      halo(c,0,at,54+34*flare,54+34*flare,glow)
      sparkle(c,0,at,25*flare)
    })
  }
  if(lit>0){
    const haze=windowed(t,r.start-.12,r.start+.43,r.start+1.2,r.start+2.52)
    dissolve(c,haze*.63,()=>halo(c,0,-4,168,145,cool?'cyan':'gold'))
  }
  // The lit offices sit above a plinth and covered arcade. Carry the
  // structure to street level, even at the far end of the pull-back.
  rect(c,-102,485,204,420,0,tint(c,-100,480,100,500,'#0e1b2b','#24374e','#132239'))
  if(street)for(let i=0;i<6;i++){
    const x=-93+32*i
    rect(c,x,505,21,226,10,tint(c,x,510,x,777,'#cea468','#437679','#101a28'),3,'#1d2532')
    line(c,[x+10,505],[x+10,875],3,'#1d2030')
    line(c,[x+29,500],[x+29,812],3,'#937454')
    for(let y=540;y<800;y+=31)line(c,[x,y],[x+23,y],3,'#1b2134')
  }
  if(street)for(let b=0;b<4;b++){
    rect(c,-117-b*7,618+b*18,234+b*14,20,2,cap,2,'#775844')
  }
  c.imageSmoothingQuality=k<1.2?'high':'low'
  c.drawImage(glass[0],-100,0,200,500)
  if(lit){
    const p=Math.floor(lit/2)*10
    const img=glass[cool?2:1]
    if(p>0)c.drawImage(img,0,0,800,4*p,-100,0,200,p)
    if(lit%2)c.drawImage(img,0,4*p,400,40,-100,p,100,10)
    const heat=pulse(t,r.start+.84,.43)
    dissolve(c,heat,()=>halo(c,0,p,171,113,cool?'cyan':'gold'))
    if(u<1&&k>.17){
      const sx=lit%2?48:-54
      sparkle(c,sx,p+5,9,.11)
    }
  }
  rect(c,-105,-9,211,9,1,brass(c,-10,2),1.1,'#242026')
  if(main&&t<2.04)dissolve(c,1-ease(1.16,2.01,t),()=>signs(c,t))
  if(row<3)rect(c,-105,-10,210,940,0,'rgba(28,49,82,'+((3-row)*.175)+')')
  rect(c,-101,110,202,655,0,tint(c,0,120,0,740,'#0d253600','#0422383b','#0e1c31cc'))
  c.restore()
}
export function agents(s:Set){
  const {c,w,h,k,x,y,t,a}=s
  glaze()
  cover(c,a.sidereal,w,h,.5,.32)
  rect(c,0,0,w,h,0,tint(c,0,0,0,h,'#05122982','#b474586e','#051627'))
  const v=cityView(w,h,t),{factor}=v,list=flights(w,h)
  for(const r of towers){
    const [dx,dy]=v.origin(r)
    const xMid=dx+r.x*factor,radius=232*r.d*factor
    if(xMid+radius<0||xMid-radius>w)continue
    c.save();c.translate(dx,dy);c.scale(factor,factor)
    skyline(c,r,t,factor,list)
    c.restore()
    whole(c)
  }
  dissolve(c,ease(3.1,6.62,t),()=>{
    rect(c,0,0,w,h,0,tint(c,0,h*.5,0,h,'#05183000','#06172aa5'))
    spot(c,x,y+164*k,w*.58,h*.5,'#ffb95451','#ffb95400')
  })
  // The lights are in front of the whole city, so nothing can cut a path
  // short between the two roofs.
  for(const f of list)if(t>f.start-.3&&t<f.end+.6)carry(c,v,f,t)
}
