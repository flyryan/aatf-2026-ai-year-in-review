// The little game on the television is the actual course the camera
// enters. Use one world space for the ball, putter, rails, rim and flag.
import {type C,type Point,type Art,line,tint,oval,pen,brass,spot,dissolve,
  mix,track,TAU,rand,halo,sparkle,foley,ease,pulse,sat,paint} from './stage.ts'

const startX=-.27,bankZ=4.16,cupZ=8.88,r=.112,edge=1.5
const slope=(edge-r-startX)/bankZ
const cupX=edge-r-slope*(cupZ-bankZ),cupR=.186

// Constant rolling resistance on both sides of the collision. The rail
// reverses the normal component of velocity at one ball radius from it.
// Solve the two distance constraints rather than easing into the rail.
export function roll(t:number){
  const a=foley.bank-foley.strike,b=foley.cup-foley.strike
  const drag=2*(bankZ/a-cupZ/b)/(b-a)
  const speed=bankZ/a+.5*drag*a
  const dt=Math.max(0,Math.min(t-foley.strike,b))
  const z=dt*(speed-.5*drag*dt)
  const forward=z<=bankZ
  const x=forward?startX+slope*z:edge-r-slope*(z-bankZ)
  const drop=Math.max(0,t-foley.cup+.099)
  return {x,z,y:r-8.7*drop*drop,r,forward,edge,bankZ,cupX,cupZ,cupR,
    rolling:z*Math.hypot(1,slope)/r,after:Math.max(0,z-bankZ)*Math.hypot(1,slope)/r}
}

export function viewOfCourse(t:number){
  const b=roll(t)
  const x=track(t,[[314,.08],[318.5,.034,-.012],[319.4,.047,.29],
    [320.54,.812,.04],[321.53,.53,-.589],[322.93,cupX+.061,-.32],[323.54,cupX]])
  const height=track(t,[[314,2.895],[318.56,2.77,-.067],[319.62,1.53,-.2],
    [320.74,1.74,.36],[321.75,1.98,-.21],[323.06,1.13,-.52],[323.91,.908]])
  const setback=track(t,[[314,5.12],[318.56,4.823,-.148],[319.49,3.08,-.53],
    [320.72,2.71,-.3],[321.93,2.151,-.54],[323.49,.612,-2.22],[324.04,.004]])
  const z=b.z-setback
  const pitch=track(t,[[314,.208],[318.44,.207],[319.33,.226,.054],[320.6,.306,.113],
    [321.89,.477,.29],[322.91,.727,.37],[323.41,.988,1.07],[324.07,Math.PI/2]])
  const f=track(t,[[314,537],[318.6,548],[319.52,714,15],[321.86,709],[324.02,558]])
  const co=Math.cos(pitch),si=Math.sin(pitch)
  function project(u:number,v:number,d:number){
    const near=height-v,away=d-z
    const s=f/Math.max(.116,away*co+near*si)
    const p:Point=[(u-x)*s,(near*co-away*si)*s]
    return {p,s}
  }
  const pt=(u:number,v:number,d:number)=>project(u,v,d).p
  return {x,height,z,pt,project,b,f,pitch}
}
type View=ReturnType<typeof viewOfCourse>

// World-space circle. Its apparent shape changes with elevation, rather
// than remaining an oval as the camera dives nearly straight down.
function circle(v:View,x:number,h:number,z:number,r:number){
  const points:Point[]=[]
  for(let i=0;i<56;i++){
    const a=TAU*i/56
    points.push(v.pt(x+Math.sin(a)*r,h,z+Math.cos(a)*r))
  }
  return points
}

function flags(c:C,v:View,t:number){
  const foot=v.project(cupX-.267,0,cupZ+.18)
  const tip=v.project(cupX-.267,1.114,cupZ+.18)
  const [x,y]=tip.p,s=tip.s,k=Math.max(.005,1-ease(321.66,322.64,t))
  dissolve(c,k,()=>{
    line(c,foot.p,v.pt(cupX+.487,0,cupZ+.082),foot.s*.027,'#09293047')
    line(c,foot.p,tip.p,.025*s,'#523c29')
    for(let i=0;i<=5;i++){
      const pt=(y:number)=>v.pt(cupX-.267,y,cupZ+.18)
      line(c,pt(i*.199),pt(i*.199+.097),.019*s,'#fff0c4')
    }
    const f=new Path2D()
    f.moveTo(x,y)
    for(let i=0;i<=40;i++){
      const q=i>20?(40-i)/20:i/20
      const b=(i>20?.264*(1-q):0)+.13*q+.036*Math.sin(7*q+t*5.37)*q
      f.lineTo(x+.42*s*q,y+b*s)
    }
    paint(c,f,tint(c,x,y,x+.4*s,y,'#ad2024','#ff6443','#c72e1a','#ff8844'),.012*s,'#4c2219')
    oval(c,x,y-.019*s,.027*s,.027*s,'#ffd778',0,.008*s,'#331f19')
  })
}

function sail(c:C){
  const timber=tint(c,-.042,0,.274,0,'#6d2919','#e08841','#99501b','#71341d')
  pen(c,[[-.021,-.323],[.221,-.38],[.283,-1.09],[.021,-1.063]],'#f2cb83',.024,'#552e22')
  for(let i=0;i<=6;i++){
    const y=.324+.122*i
    line(c,[-.041,-y],[.239+.011*i,-y-.037],.025,timber)
  }
  line(c,[.22,-.35],[.283,-1.106],.033,'#8c3922')
  line(c,[0,0],[0,-1.106],.076,'#622619')
  line(c,[.009,0],[.009,-1.099],.036,'#f28c49')
}
function tower(c:C,v:View,t:number,a:Art){
  const base=v.project(1.54,0,11.114)
  // Broad strokes of grass occlude the sill of the mill.
  const [x,y]=base.p,s=base.s*4.46
  const cw=s*2.59,ch=cw*9/16
  const bx=x-cw*.603,by=y-ch*.437
  // The cliff, hub and base follow a single 3D point on the far bank.
  // This keeps the windmill planted even as the camera overtakes it.
  c.drawImage(a.headland,bx,by,cw,ch)
  for(let i=1;i<116;i++){
    const u=rand(i*8.33),q=rand(i*15.09)
    const x0=bx+cw*(.108+u*.744)
    const y0=by+ch*(.782+.077*Math.sin(u*3.2)+q*.064)
    line(c,[x0,y0],[x0+s*(.006+.091*q)*(.68+.31*Math.sin(i+t*3)),y0],.0035*s,'#ffeacaae')
  }
  spot(c,x,y,s*.427,s*.063,'#0e3019df','#301b1c00')
  c.drawImage(a['mill-house'],x-.5*s,y-.918*s,s,s)
  c.save();c.translate(x,y-(.918-.29)*s)
  c.scale(s*.206,s*.206)
  c.rotate(.954*t)
  for(let i=0;i<4;i++){
    c.rotate(TAU/4)
    sail(c)
  }
  oval(c,0,0,.128,.128,brass(c,-.126,.126),0,.027,'#481a0c')
  oval(c,0,0,.058,.058,'#57231c')
  c.restore()
}

function border(c:C,v:View,side:number,d:number,n:number,color:string){
  const p=(x:number,y:number,z:number)=>v.pt(x*side,y,z)
  const inner=[p(edge,0,d),p(edge,0,n),p(edge,.184,n),p(edge,.184,d)]
  const cap=[inner[3],inner[2],p(1.647,.184,n),p(1.647,.184,d)]
  pen(c,[p(1.647,0,d),p(1.647,0,n),cap[2],cap[3]],'#834c28')
  pen(c,inner,'#7d3921',1.27,'#60381e')
  pen(c,cap,color,1.14,'#643023')
  line(c,inner[2],inner[3],1.78,'#ffe397')
  if(side===-1)pen(c,[inner[0],inner[1],p(1.21,0,n),p(1.21,0,d)],'#082e2d55')
}
function green(c:C,v:View){
  // Once the camera looks down, the bottom of frame is *behind* it.
  const clipped=v.z-(v.height*Math.sin(v.pitch)-.13)/Math.max(.002,Math.cos(v.pitch))
  const far=10.32,near=Math.max(clipped,-1.97)
  const map=(x:number,z:number)=>v.pt(x,0,z)
  const block=(left:number,z:number,right:number,d:number)=>[map(left,z),map(right,z),map(right,d),map(left,d)]
  const ink=tint(c,0,map(0,far)[1],0,map(0,Math.max(v.z+1.4,-1))[1],'#6ca663','#3b935c','#2a794c','#1e6142')
  pen(c,block(-1.65,near,1.65,far),ink)
  for(let i=0;i<9;i++){
    const a=far-i*1.56
    if(a<=near)break
    pen(c,block(-edge,a,edge,Math.max(near,a-.78)),'#b2df7445')
  }
  // Flecks, chalk and boards all use the same perspective, so the grass
  // under the ball supplies a fixed visual reference as we travel.
  for(const s of [-1,1])pen(c,block(s*1.354,near,s*1.367,far),'#ddf2919c')
  for(let i=1;i<3851;i++){
    const z=rand(i*41)*12.22-1.91
    if(z<near)continue
    const x=(rand(i*32)-.5)*2.99
    const {s,p:[a,b]}=v.project(x,0,z)
    const r=Math.max(.42,Math.min(6,s*(.002+.003*rand(i*11))))
    c.fillStyle=i%2?'#00282536':'#fffdb538'
    c.fillRect(a,b,r*1.41,r)
  }
  for(let i=0;i<11;i++){
    const z=far-i*1.19
    if(z<=near)break
    const next=Math.max(near,z-1.19)
    for(const side of [-1,1])border(c,v,side,z,next,i%2?'#da7343':'#f4ce83')
  }
  const p=(x:number,y:number)=>v.pt(x,y,far)
  pen(c,[p(-1.64,0),p(1.64,0),p(1.64,.18),p(-1.64,.18)],'#96482c',1.11,'#582918')
  line(c,p(-1.64,.18),p(1.64,.18),2.95,'#f1c57c')
}

// A seam-free golf ball. A spherical Fibonacci lattice keeps the
// spacing nearly constant at the poles as well as around the equator.
export const dimples=Array.from({length:302},(_,i)=>{
  const h=1-(i+.5)*2/302,r=Math.sqrt(1-h*h),a=2.399963229728653*i
  return [r*Math.cos(a),h,r*Math.sin(a)] as const
})
function ball(c:C,v:View,t:number){
  const b=v.b,p=v.project(b.x,b.y,b.z)
  const [x,y]=p.p,rad=b.r*p.s
  const now=t-foley.cup
  if(now>.286)return
  // The dimples rotate with the ball. The light stays in the world.
  dissolve(c,1-ease(-.296,-.098,now),()=>{
    pen(c,circle(v,b.x+.034,.001,b.z,b.r*.94),'#07312682')
    pen(c,circle(v,b.x,.002,b.z,b.r*.582),'#071e1975')
  })
  c.save()
  if(now>-.12){
    const clip=new Path2D()
    const [cx,cy]=v.pt(cupX,0,cupZ)
    clip.rect(cx-324,cy-455,648,455)
    for(const [i,q] of circle(v,cupX,0,cupZ,cupR).entries()){
      if(!i)clip.moveTo(...q);else clip.lineTo(...q)
    }
    clip.closePath()
    c.clip(clip)
  }
  c.translate(x,y);c.scale(rad,rad)
  const pearl=c.createRadialGradient(-.41,-.6,.07,-.08,-.13,1.08)
  pearl.addColorStop(0,'#ffffff');pearl.addColorStop(.52,'#fffef6')
  pearl.addColorStop(.83,'#dae0e1');pearl.addColorStop(.974,'#91a6b1')
  pearl.addColorStop(1,'#b1ccd0')
  c.clip(oval(c,0,0,1,1,pearl,0,.029,'#374a49'))
  const a=(b.rolling-b.after)%(Math.PI*2)
  // Rotate first around the outgoing rolling axis, then the reflected
  // one. Dot products project both axes onto the camera's view.
  function spin(x:number,y:number,z:number,dist:number,side:number){
    const si=Math.sin(dist),co=Math.cos(dist)
    const u=1/Math.hypot(1,slope),q=side*slope*u
    const forward=x*q+z*u,right=x*u-z*q
    return [right*u+(forward*co+y*si)*q,y*co-forward*si,(forward*co+y*si)*u-right*q] as const
  }
  // Incuse, rather than painted, detail. The wall facing away from
  // the sun is dark. The opposite edge catches a soft crescent of light.
  const cos=Math.cos(v.pitch),sin=Math.sin(v.pitch)
  const dim=1-ease(0,.181,now)
  c.save()
  c.globalAlpha*=dim*.83
  for(const d of dimples){
    const world=spin(...d,a,1)
    const [xx,yy,zz]=spin(...world,b.after,-1)
    const py=-yy*cos-zz*sin,depth=yy*sin-zz*cos
    if(depth<.073)continue
    const rot=Math.atan2(py,xx)
    const shade=.012+.01*depth
    const dx=.62*shade,dy=.93*shade
    oval(c,xx,py,.082*depth,.082,'#6176887d',rot)
    oval(c,xx+dx,py+dy,.077*depth,.077,'#a9baca67',rot)
    oval(c,xx+1.4*dx,py+1.4*dy,.066*depth,.066,'#fffff0a1',rot)
  }
  c.restore()
  spot(c,-.47,-.55,.36,.32,'#fffffbde','#fffde100')
  dissolve(c,ease(0,.189,now),()=>oval(c,0,0,1,1,'#162522ea'))
  c.restore()
}
function club(c:C,v:View,t:number){
  const dt=t-foley.strike
  const dz=track(dt,[[-.76,-.12],[-.226,-.65],[0,-r,4.05],[.238,.278]])
  const height=.084+ease(.019,.24,dt)*.398+Math.max(0,-dz-.206)*.362
  const point=(x:number,y:number,z:number)=>v.pt(startX+x+slope*z,height+y,z-slope*x)
  dissolve(c,ease(318.17,318.74,t)*(1-ease(.116,.32,dt)),()=>{
    line(c,point(-.246,.077,dz),point(-1.58,4.61,dz),6.1,'#243337')
    line(c,point(-.237,.077,dz),point(-1.571,4.61,dz),2.91,'#ffdfae')
    const A=point(-.28,0,dz),B=point(.27,0,dz)
    const U=point(-.28,.116,dz),V=point(.27,.116,dz)
    pen(c,[A,B,V,U],tint(c,...A,...B,'#282734','#d78534','#ffeec5','#935121'),2.2,'#281c26')
    pen(c,[U,V,point(.27,.116,dz-.094),point(-.28,.116,dz-.094)],'#fbdc99',2.6,'#3b2521')
    line(c,point(0,.118,dz),point(0,.118,dz-.095),3.43,'#ca3427')
    const hit=pulse(t,foley.strike,.071),[x,y]=point(0,.155,dz)
    if(hit>.001){halo(c,x,y,67*hit,67*hit);sparkle(c,x,y,41*hit,-.1)}
  })
}

export function controls(t:number){
  const aim=foley.aim
  const choose=foley.select,power=foley.strength
  const scan=aim.reduce((n,a)=>n+ease(a-.024,a+.159,t),0)
  const hits=(events:number[])=>events.reduce((s,at)=>s+pulse(t,at,.097),0)
  return {scan,left:hits(aim),right:hits([choose,power]),locked:ease(choose,choose+.18,t),
    level:ease(choose+.19,power,t)}
}
function preview(c:C,v:View,t:number){
  const {scan,locked,level}=controls(t)
  const dx=slope+(scan-4)*.176
  const power=mix(.08,1,level)
  const color=locked>.65?'#befff1':'#fff19a'
  dissolve(c,1-ease(318.62,319.33,t),()=>{
    for(let j=1;j<=14;j++){
      const z=j*bankZ/14
      const {p:[x,y],s}=v.project(startX+dx*z,.038,z)
      const size=(.055+.016*Math.sin(10*t-j*.44))*s
      if(j===14){
        halo(c,x,y,size*5,size*5,locked>.5?'cyan':'gold')
        sparkle(c,x,y,4.56*size,-.1)
      }else{
        oval(c,x,y,size,size,color,0,1.34,'#514b36')
      }
    }
    const {p:[x,y]}=v.project(startX,.147,0)
    if(locked>.001)dissolve(c,locked,()=>{
      c.lineCap='round'
      line(c,[x-95,y+31],[x+95,y+31],20,'#1b2f38')
      line(c,[x-95,y+31],[x-95+190*power,y+31],11,'#82f8dc')
    })
  })
}
function sink(c:C,v:View,t:number){
  const scale=v.project(cupX,0,cupZ).s
  const [x,y]=v.pt(cupX,0,cupZ)
  const boundary=(r:number)=>circle(v,cupX,0,cupZ,r)
  pen(c,boundary(cupR+.029),'#437641')
  pen(c,boundary(cupR+.019),'#f6f0bf')
  const hole=pen(c,boundary(cupR),'#090f16')
  c.save();c.clip(hole)
  const inner=scale*cupR
  spot(c,x,y+inner*1.18,inner*1.78,inner*.667,'#042f3fbb','#01192700')
  c.restore()
  const dt=t-foley.cup
  if(dt>.004&&dt<.8){
    dissolve(c,1-ease(.29,.69,dt),()=>{
      for(let i=0;i<17;i++){
        const u=i*2.39996
        const r=.234+(.37+rand(i)*.397)*dt
        const [x,y]=v.pt(cupX+Math.cos(u)*r,.52*dt-dt**2,cupZ+Math.sin(u)*r)
        halo(c,x,y,24,24)
        sparkle(c,x,y,(7+rand(i*2.4)*14)*ease(0,.2,dt),i-dt)
      }
    })
  }
}

export function course(c:C,t:number,a:Art,l:number,top:number,width:number,height:number){
  const v=viewOfCourse(t)
  // Shift the background under the camera without moving the hole. Its
  // coastline stays level as the near ground gains speed and perspective.
  const horizon=-v.f*Math.tan(Math.min(1,v.pitch)),dx=-v.x*36-1.66*(t-314)
  const span=Math.max(width+145,2*(dx-l),2*(width+l-dx),Math.abs(horizon-top)*16/4.51+86,
    (top+height-horizon)*16/4.47+56)
  c.drawImage(a.links,dx-span/2,horizon-span*9/32,span,span*9/16)
  if(t<323.74)tower(c,v,t,a)
  green(c,v)
  if(t<322.67)flags(c,v,t)
  sink(c,v,t)
  if(t<319.34)preview(c,v,t)
  ball(c,v,t)
  if(t<319.73)club(c,v,t)
  const impact=pulse(t,foley.bank,.065)
  if(impact>.001){
    const [x,y]=v.pt(edge,.114,bankZ)
    halo(c,x,y,62*impact,62*impact);sparkle(c,x,y,21*impact,.15)
  }
}
