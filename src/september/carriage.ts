import {type C, paint,oval,tint,spot,ease,mix,TAU} from '../overture/paint.ts'
import {wing} from './emissary.ts'
import {box} from '../august/stage.ts'
import {type Shot} from './art.ts'
import {alpha,arc,at,edge,flecks,ink,rem,scope,set,star,zoom} from './stage.ts'
import {travel} from './camera.ts'

const u=5/3
function carriage(w:number,h:number,t:number){
  const f=scope(w,h,606,332,931,513,.646,.535,.597)
  const k=travel(t,[[102.44,1.49],[103.83,1.18],[105.1,1.136],[108.4,1.03],[109.13,1.06],[110.81,2.07]])
  return zoom(f,407*u,254*u,k)
}
export const needle=(w:number,h:number,t:number)=>at(carriage(w,h,t),407*u,254*u)

function gauge(c:C,t:number,position:number){
  c.save();c.translate(407,254)
  spot(c,-7,12,78,52,'#0a080fee','#040712cb','#09071000')
  c.transform(.95,.19,-.27,.83,0,0)
  const brass=tint(c,-61,-25,55,12,'#6b3a22','#ffd07c','#fff0b5','#985324','#512d20','#d49b55')
  const black=tint(c,-49,0,47,0,'#070e15','#385056','#101923','#48474a','#161320')
  for(const y of [7,3,0])oval(c,0,y,62,62,y===3?black:brass,0,1.76,ink)
  oval(c,0,-.2,58.25,58.25,black,0,1.1,'#f6ce8c')
  oval(c,0,0,55,55,tint(c,-51,-5,56,0,'#e19e54','#825126','#e7bf77','#f4bd60'),0,1,ink)
  oval(c,0,0,50.73,50.73,tint(c,0,-50,0,55,'#967251','#ede2bc','#fff1c8','#dcbe84'),0,1.92,ink)
  for(let j=0;j<=40;j++){
    c.save();c.rotate(-2.25+j*.1125)
    edge(c,[0,-46],[0,j%5?-42:-36],j%5?.87:1.95,j>31?'#a23623':'#342726')
    c.restore()
  }
  paint(c,arc(0,0,47,47,-.29,.714),null,2.31,'#a33521')
  for(let i=0;i<4;i++){
    const a=i*TAU/4+.81
    const x=56.38*Math.cos(a),y=56.38*Math.sin(a)
    oval(c,x,y,2.11,2.11,brass,0,.58,'#311e1a')
    edge(c,[x-1,y+1],[x+1,y-1],.73,ink)
  }
  paint(c,'M-13 30L0 25L13 30M-9 32L0 29L9 32',null,.8,'#755340')
  c.save()
  c.rotate(1.575-position*2.516+.028*Math.sin(t*17)+.011*Math.sin(t*39))
  const pin='M-1.9 15L-2.1 -6L0 -42L2.1 -6L1.9 15Z'
  c.save();c.translate(1.28,1.74);paint(c,pin,'#54352281');c.restore()
  paint(c,pin,'#a63120',.82,'#4b2014')
  edge(c,[0,-37],[0,-7],.78,'#ffb55e')
  c.restore()
  oval(c,0,0,6,6,brass,0,1.62,'#372117')
  oval(c,0,0,2.3,2.3,'#593922')
  paint(c,'M-42-24Q-13-68 37-31Q18-23-42-24','#fffdef37')
  paint(c,arc(0,0,49,49,-2.99,-1.79),null,1.29,'#fff4cb9a')
  star(c,21,-54,1.5+3.6*ease(108,110,t))
  c.restore()
}

function lever(c:C,a:number){
  // The pin runs in a slot on the console. Its foreshortened shadow
  // follows the grip as it pivots towards the driver.
  c.save();c.translate(302,243)
  c.save()
  c.transform(.88,.268,-.56,.713,0,0)
  box(c,-19,-56,38,112,17,tint(c,-17,0,17,-6,'#985c31','#f4d993','#53311d','#ab7738'),1.72,ink)
  box(c,-13,-50,26,100,12,'#443527',1,'#ffe29d')
  box(c,-10,-46,20,92,10,'#0c1017',1,'#241510')
  for(let i=-4;i<=4;i++)edge(c,[24,i*10],[i%2?28:33,i*10],1.95,'#edae58')
  c.restore()
  const offset=mix(-29,31,a)
  c.translate(-.56*offset,.713*offset)
  const s=mix(.41,-.22,a),x=Math.sin(s)*49,y=-Math.cos(s)*72-15*(1-a)
  edge(c,[1,2],[x-49,y*.31],12,'#140c14a1')
  spot(c,x-56,y*.33,44,14,'#180f16ae','#10081600')
  c.save()
  c.rotate(Math.atan2(y,x))
  const r=Math.hypot(x,y)
  for(const [q,width,col] of [[0,13.3,ink],[0,10.3,'#885127'],[-1,6.5,'#e8a750'],[-2,2,'#ffe5a3']] as const)
    edge(c,[-1,q],[r,q],width,col)
  box(c,r-20,-8,19,16,3,tint(c,0,-8,0,8,'#77411f','#ffefa2','#cf823c','#301818'),1.42,ink)
  c.restore()
  oval(c,0,0,11,8,tint(c,0,-9,0,7,'#ffe2a2','#b17a37','#4f281d'),.26,1.5,ink)
  c.translate(x,y);c.rotate(.183+.06*a)
  const red=tint(c,0,-13,0,13,'#732519','#ed8751','#ae311b','#481721','#36121b')
  box(c,-39,-12,78,25,9.7,red,1.8,ink)
  for(const i of [-1,1]){
    const gold=tint(c,0,-14,1,13,'#78401f','#f6da8a','#a56637','#3c2019')
    box(c,31*i-3,-13.7,6.8,27.4,2.05,gold,1.19,ink)
  }
  paint(c,'M-25-7 Q-15-10 19-7 L-6-5 Q-19-5-25-7','#ffd18d9b')
  c.restore()
}
export const slow:Shot=(c,w,h,t,a)=>{
  const f=carriage(w,h,t)
  const p=travel(t,[[105.16,0],[105.48,.09],[106.41,1],[106.5,.975],[106.64,1]])
  set(c,f,a.cab);c.scale(u,u)
  c.save()
  c.clip(new Path2D('M195 55Q261 62 289 165L273 171L267 177H195Z M266 71L353 37Q391 50 402 168L308 161Z M383 28L464 0H531Q560 55 564 174L560 183L429 170Z'))
  const pull=Math.max(0,t-105.17)
  const shift=(t-103)*70-39*(pull<1.3?pull*pull/2.6:pull-.65)
  for(let i=0;i<16;i++){
    const x=160+457*rem(i*.271-shift/457),y=134+16*Math.sin(i)
    spot(c,x,y,80,17,'#ffe1a84a','#ffedbe00')
  }
  spot(c,463,120,126,120,'#fff6bd73','#f9b74000')
  c.restore()
  gauge(c,t,travel(t,[[105.27,0],[105.68,.054],[106.61,.67],[107.92,1.016],[108.36,.998],[109.14,1]]))
  lever(c,p)
  flecks(c,t,401,124,486,362)
  c.restore()
}

// These are the reveals inside the actual architraves, in the column
// detail at 440 px. Keep the leading edges behind the stone mullions.
const rows=[
  [545,630, [128,164,200,238,276,313], [21,27,32,32,29,23]],
  [432,499, [293,264,230,196,164,130], [22,25,29,29,24,20]],
  [336,390, [161,192,224,255,284], [22,26,27,25,20]],
  [255,300, [278,247,219,189], [18,22,24,22]],
  [185,221, [159,185,214], [17,21,21]],
  [130,157, [219,185], [13,13]]
] as const
function gallery(w:number,h:number,t:number){
  const f=scope(w,h,697,299,902,442,.686,.527,.61)
  const y=travel(t,[[109.17,289],[110.63,268],[111.76,251],[114.91,160],[117.48,117]])
  const k=travel(t,[[109.12,2.52],[110.76,1.85],[112.18,1.49],[114.49,1.025],[115.67,1.137],[117.46,2.79]])
  return zoom(f,417*u,294,k,0,(179-y)*u*w/f.width*k)
}
export const dome=(w:number,h:number,t:number)=>at(gallery(w,h,t),417*u,52*u)
const stride=180/440
const centerOf=(x:number,y:number)=>[335+x*stride,29+y*stride] as const
export const firstPane=(w:number,h:number,t:number)=>{
  const [x,y]=centerOf(128,591)
  return at(gallery(w,h,t),x*u,y*u)
}
export const rising:Shot=(c,w,h,t,a)=>{
  const f=gallery(w,h,t)
  set(c,f,a.tower);c.scale(u,u)
  c.save();c.translate(335,29);c.scale(stride,stride)
  let j=0
  for(const [top,bottom,X,W] of rows){
    for(let k=0;k<X.length;k++,j++){
      const on=j===0?110.53:111.78+.104*j
      if(t<on-.04)continue
      const x=X[k],y=top+.00099*(x-220)**2
      const hh=bottom-y+.00057*(x-230)**2,r=W[k]/2
      const strength=ease(on-.04,on+.193,t)
      c.save();c.translate(x,y)
      const path=new Path2D()
      path.moveTo(-r,hh);path.lineTo(-r,r+.45)
      path.bezierCurveTo(-r,-2.8,r,-3.8,r,r+.39)
      path.lineTo(r,hh);path.closePath()
      const level=strength*(.955+.037*Math.sin(t*4+j))
      c.globalAlpha*=level
      paint(c,path,tint(c,0,0,0,hh,'#e68938','#ffeab2','#ffc364','#e47d35'),.4,'#ffe2a3')
      edge(c,[0,1],[0,hh],1.45,'#855432aa')
      edge(c,[-r,.43*hh],[r,.43*hh],1.4,'#b57336a3')
      c.globalCompositeOperation='lighter'
      spot(c,0,hh*.51,r*3.75,hh,'#f5a33452','#f2902422','#fd780000')
      const flare=Math.exp(-6*(t-on))
      if(flare>.016)star(c,0,hh*.43,flare*26,.14)
      c.restore()
    }
  }
  c.restore()
  alpha(c,ease(114.34,115.24,t),()=>{
    c.globalCompositeOperation='lighter'
    spot(c,412,46,77,93,'#fbc666a1','#ee903328','#f5841400')
    star(c,411,40,5+1.56*Math.sin(t*3))
  })
  flecks(c,t,425,147,281,298,98)
  c.restore()
}

function compartment(w:number,h:number,t:number){
  const pan=ease(120.41,122.59,t)
  const f=scope(w,h,600+116*pan,277,867,456,.68,.5,.608)
  const k=travel(t,[[115.81,1.72],[117.43,1.06],[119.63,1.19],[120.65,1.255],[121.78,1.03],[124.47,1.76]])
  return zoom(f,627+173*pan,275,k)
}
function flight(t:number){
  const x=travel(t,[[115.84,334],[117.87,337],[118.67,315],[119.63,362],[120.06,379],[120.54,402],[121.12,457],[121.66,486],[122.59,467],[124.36,505]])
  const y=travel(t,[[115.85,225],[117.94,168],[118.72,210],[119.6,186],[120.11,191],[120.61,194],[121.27,137],[122.22,126],[124.36,77]])
  const size=travel(t,[[115.8,46],[117.53,62],[119.42,56],[120.43,39],[121.12,104],[121.85,54],[122.62,12],[123.43,2],[124.3,1]])
  const bob=1-ease(120.5,121.58,t)
  const turn=travel(t,[[117.54,0],[118.13,-2.23],[118.6,-3.33],[119.1,-5.97],[119.79,-6.27],[120.49,-6.33],[121.34,-7.13],[122.24,-8.35],[123.97,-6.99]])
  return {x:x+bob*1.68*Math.cos(t*4.3),y:y+bob*3.94*Math.sin(t*7.5),size,turn}
}
export function firefly(w:number,h:number,t:number){
  const {x,y}=flight(t)
  return at(compartment(w,h,t),x*u,y*u)
}
export const loop=(w:number,h:number,t:number)=>at(compartment(w,h,t),358*u,42*u)
export const escape:Shot=(c,w,h,t,a)=>{
  const f=compartment(w,h,t)
  const {x,y,turn,size}=flight(t)
  set(c,f,a.cage);c.scale(u,u)
  c.save()
  const exit=ease(119.78,120.21,t)
  // Close the broken bars first. The ends curl back towards the stubs
  // painted on the cage, leaving a single opening level with the body.
  if(exit<1){
    for(const [x1,y1,x2,y2] of [[384,176,388,206],[408,170,410,207],[429,183,429,204]]){
      if(x1>420)continue
      const middle=.5*(y2+y1)
      for(const [sx,sy,dx] of [[x1,y1,x2],[x2,y2,x1]]){
        const tx=mix(sx+.5*(dx-sx),sx+(sx<400?-15:14),exit)
        const ty=mix(middle,sy,exit)
        edge(c,[sx,sy],[tx,ty],3.4,'#110e17')
        edge(c,[sx-.38,sy],[tx-.38,ty],1.8,'#82664a')
        edge(c,[sx-.93,sy],[tx-.93,ty],.5,'#e5ba79')
      }
    }
  }
  const left=ease(120.32,120.66,t)
  alpha(c,.44*(1-left),()=>spot(c,353,232,132,95,'#eca64888','#ef982e00'))
  c.save()
  c.translate(x,y);c.rotate(turn)
  c.scale(-size/540,size/540);c.translate(-270,-150)
  wing(c,true,t,.17,.24)
  c.drawImage(a.emissary,0,0,540,304)
  wing(c,false,t,.17,.24)
  c.globalCompositeOperation='screen'
  spot(c,393,150,170,120,'#fffcd6','#edb52666','#df952000')
  c.restore()
  if(left<1){
    c.save()
    // Preserve the foreground iron on top of the courier until it
    // emerges. Draw only the uninterrupted spans, never a second cage.
    const bars=new Path2D()
    for(const col of [277,284,296,310,327,347,368,423,432,439]){
      const z=col<300||col>422?.89:1.04
      bars.rect(col-1.93*z,127,3.93*z,122)
    }
    bars.rect(273,244,171,15)
    c.clip(bars);c.drawImage(a.cage,0,0,600,600*a.cage.naturalHeight/a.cage.naturalWidth)
    c.restore()
  }
  c.restore()
  const p=ease(121.96,122.72,t)
  if(p>0){
    c.save();c.globalCompositeOperation='lighter'
    spot(c,x,y,52*p,52*p,'#ffe89892','#feb91300')
    star(c,x,y,(4+2*Math.sin(t*2))*p)
    c.restore()
  }
  flecks(c,t,379,179,392,342,36)
  c.restore()
}
