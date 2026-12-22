import {type C,type Set,TAU,cover,rect,line,oval,spot,sheet,pen,rand,locate,dissolve,mix,tint,ease,
  sat,pulse,halo,track,sparkle,windowed,brass,edge} from './stage.ts'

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
type Tower=typeof towers[number]
const F=10
const R=10
export function groups(t:number,r:Tower){
  if(t<r.start)return 0
  return Math.min(100,1+Math.floor(100*ease(r.start,r.start+(r.main?2.47:1.56),t)))
}
function facade(on:boolean,cool:boolean){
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
  }
  return c.canvas
}
let glass:HTMLCanvasElement[]=[]
export function glaze(){
  if(!glass.length)glass=[facade(false,false),facade(true,false),facade(true,true)]
}
export function forget(){glass=[]}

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
function skyline(c:C,r:Tower,t:number,k:number){
  const {d,y,x,row,main,seed}=r
  const cool=rand(seed*7)>.58&&!main
  const lit=groups(t,r),u=lit/100
  c.save()
  c.translate(x,y);c.scale(d,d)
  const side=x<0?-1:1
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
  const high=main?58:23+32*rand(seed+1)
  const cap=tint(c,-60,-high,0,0,'#223843','#324a59','#111f35')
  rect(c,-64,-high,131,high,1,cap,2,edge)
  for(let i=0;i<4;i++){
    const q=85-i*17
    line(c,[-q,-i*4.9-8],[q,-i*4.9-8],1.29,'#dbb77b')
  }
  if(seed%3===1)for(let step=0;step<3;step++){
    rect(c,-43+step*11,-high-10-step*12,86-step*22,13,0,cap,1,'#f3bb76')
  }
  if(seed%5<2)for(const i of [-1,1]){
    pen(c,[[i*61,-high],[i*72,0],[i*48,0]],'#b99468',1,edge)
  }
  for(let i=-4;i<=4;i++){
    const a=i*10
    line(c,[a,-high+6],[a,0],3,i%2?'#cb945f':'#6d5e56')
  }
  if(seed%2||main){
    line(c,[0,-high-28],[0,-high+6],2.2,'#a99577')
    oval(c,0,-high-28,2.41,2.41,'#ffa474')
    halo(c,0,-high-28,15,15,'rose')
  }
  if(lit>0){
    const haze=windowed(t,r.start-.12,r.start+.43,r.start+1.2,r.start+2.52)
    dissolve(c,haze*.63,()=>halo(c,0,-4,168,145,cool?'cyan':'gold'))
  }
  // The lit offices sit above a plinth and covered arcade. Carry the
  // structure to street level, even at the far end of the pull-back.
  rect(c,-102,485,204,420,0,tint(c,-100,480,100,500,'#0e1b2b','#24374e','#132239'))
  for(let i=0;i<6;i++){
    const x=-93+32*i
    rect(c,x,505,21,226,10,tint(c,x,510,x,777,'#cea468','#437679','#101a28'),3,'#1d2532')
    line(c,[x+10,505],[x+10,875],3,'#1d2030')
    line(c,[x+29,500],[x+29,812],3,'#937454')
    for(let y=540;y<800;y+=31)line(c,[x,y],[x+23,y],3,'#1b2134')
  }
  for(let b=0;b<4;b++){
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
  const log=track(t,[[-.42,4.96],[.1,4.22,-1.92],[.93,2.36,-1.75],[1.85,.93,-1.17],
    [3.49,-.1,-.38],[5.23,-.291,-.048],[6.95,-.351,-.02]])
  const z=Math.exp(log)
  const pan=ease(1.58,6.8,t)
  const u=mix(5.81,-104,pan),v=mix(-196,-103,pan)
  const factor=k*z
  const lights:number[][]=[]
  for(const r of towers){
    const shift=(3-r.row)*pan*.17
    const dx=x-u*factor*(1-shift)
    const dy=y-v*factor*(1-shift)
    const xMid=dx+r.x*factor,radius=232*r.d*factor
    if(xMid+radius<0||xMid-radius>w)continue
    c.save();c.translate(dx,dy);c.scale(factor,factor)
    skyline(c,r,t,factor)
    if(r.row>=1)lights.push([xMid,dy+(r.y-18*r.d)*factor])
    c.restore()
  }
  // Light carries between occupied towers. Use the same perspective
  // anchors as the penthouses throughout the last camera movement.
  for(let i=0;i<lights.length;i++){
    const f=(t-2.4-i*.082)/1.42
    if(f<0||f>=1)continue
    const a=lights[i],b=lights[(i*13+6)%lights.length]
    const arc=Math.min(354*k,Math.abs(b[0]-a[0])*.493)
    const pos=(u:number):[number,number]=>[mix(a[0],b[0],u),mix(a[1],b[1],u)-4*arc*u*(1-u)]
    c.save();c.lineCap='round'
    for(let n=0;n<18;n++){
      const u=f-n/34
      if(u<0)break
      c.globalAlpha=(1-n/18)*Math.min(1,(1-f)*5)*.95
      line(c,pos(u),pos(Math.max(0,u-1/34)),k*2.1,i%2?'#88faef':'#ffcf73')
    }
    c.restore()
    const [xx,yy]=pos(f)
    halo(c,xx,yy,31*k,23*k,i%2?'cyan':'gold')
    sparkle(c,xx,yy,k*(6+5*pulse(f,.91,.09)),t)
  }
  dissolve(c,ease(3.1,6.62,t),()=>{
    rect(c,0,0,w,h,0,tint(c,0,h*.5,0,h,'#05183000','#06172aa5'))
    spot(c,x,y+164*k,w*.58,h*.5,'#ffb95451','#ffb95400')
  })
}
