import {type C,type Point,type Ink,TAU,ease,glow,mix,oval,paint,pulse,scaled,sheet,spot,tint,type,windowed} from '../overture/paint.ts'
import {bus,clock,columns,face,handle,hours,lever,linear,onPanel,search,settings,sizeAt} from './relay.ts'
import {dolly,lens,shot} from '../march/camera.ts'
import {studyRoom} from '../may/study.ts'
import {workflows} from '../may/workflows.ts'
import type {Vec} from '../may/folding.ts'
import {dust,passingPier} from './camera.ts'
import {bevel} from './train.ts'
import {events} from './timing.ts'
import type {JuneArt} from './art.ts'
import {emptied} from '../overture/kept.ts'

const ink='#1b1517'
// Letter in the panel's own plane, at the height z above it.
function tangent(c:C,x:number,y:number,z=0){
  const [u,v]=onPanel(x,y,z),a=onPanel(x+1,y,z),b=onPanel(x,y+1,z)
  c.transform(a[0]-u,a[1]-v,b[0]-u,b[1]-v,u,v)
}
function shape(points:readonly Point[],z=0,closed=false){
  const p=new Path2D()
  for(const [x,y] of points)p.lineTo(...onPanel(x,y,z))
  if(closed)p.closePath()
  return p
}
function round(x:number,y:number,r:number,z=0,n=30){
  return shape(Array.from({length:n},(_,i)=>[x+r*Math.cos(i*TAU/n),y+r*Math.sin(i*TAU/n)]),z,true)
}
function slab(x:number,y:number,w:number,h:number,r:number,z=0){
  const points:Point[]=[]
  for(const [a,b,q] of [[x+w-r,y+r,3],[x+w-r,y+h-r,0],[x+r,y+h-r,1],[x+r,y+r,2]] as const)
    for(let i=0;i<=5;i++)points.push([a+r*Math.cos((q+i/5)*TAU/4),b+r*Math.sin((q+i/5)*TAU/4)])
  return shape(points,z,true)
}
// The desk lamp stands behind the left end. Its light falls down the slope
// to the right, and a thing z above the panel throws its shadow that far.
const shade=(x:number,y:number,z:number):Point=>[x+.52*z,y+.60*z]
function rod(a:Point,r:number,b:Point,s:number){
  // The outline of a tapered bar with round ends.
  const d=Math.hypot(b[0]-a[0],b[1]-a[1]),p=new Path2D()
  if(d<=Math.abs(s-r)+.01){p.arc(...(s>r?b:a),Math.max(r,s),0,TAU);return p}
  const n=Math.atan2(b[1]-a[1],b[0]-a[0]),k=Math.acos((r-s)/d)
  p.arc(a[0],a[1],r,n+k,n-k+TAU);p.arc(b[0],b[1],s,n-k,n+k);p.closePath()
  return p
}

function housing(image:HTMLImageElement){
  const c=sheet(image.width,image.height)
  c.drawImage(image,0,0);c.scale(image.width/1000,image.width/1000)
  const w=face.width/2,h=face.height/2
  paint(c,slab(-w+3,-h+3,2*w-6,2*h-6,8),tint(c,359,180,747,510,'#103038a1','#0c233880','#0b2533ae'))
  // One rail feeds every column of jobs.
  const wire=new Path2D()
  wire.addPath(shape([[-234,bus],[234,bus]]))
  for(const {x,lamps} of columns)wire.addPath(shape([[x,bus],[x,lamps.at(-1)!.y]]))
  for(const {x} of settings)wire.addPath(shape([[x,bus],[x,72]]))
  paint(c,wire,null,4.6,ink);paint(c,wire,null,2.3,tint(c,369,112,473,497,'#c9a566','#8d5f34','#b8925a','#80462a'))
  for(const {lamps} of columns)for(const {x,y} of lamps){
    paint(c,round(x,y,8.1),tint(c,...onPanel(x-7,y-7),...onPanel(x+7,y+7),'#f2d187','#a26a3a','#5e4334','#be9360'),1.3,ink)
    paint(c,round(x,y,5.9),'#121d26',1.1,ink)
  }
  // A brass strip carries the settings. It stands four units off the enamel.
  paint(c,slab(-243+4,68+5,486,86,9),'#07101a8c')
  paint(c,slab(-243,68,486,86,9),'#4a3122',2.2,ink)
  paint(c,slab(-243,68,486,86,9,4),tint(c,...onPanel(-240,70),...onPanel(240,150),'#8a6539','#c69a5c','#7c5532','#a5794a','#5d4030'),1.7,ink)
  paint(c,slab(-238,72.5,476,77,6,4),null,.9,'#ffe2a270')
  for(const x of [-236,236])for(const y of [75,147]){
    paint(c,round(x,y,3.4,4),'#d5b071',.9,ink);paint(c,shape([[x-2,y+1.6],[x+2,y-1.6]],4),null,.9,ink)
  }
  for(const {x} of settings){
    paint(c,slab(x-24,133,48,14,2.5,5),'#2a2023',1.1,'#e0b872')
    c.save();c.globalAlpha=.42
    for(const v of [137.6,142.4])paint(c,shape([[x-16,v],[x+(v<140?14:7),v]],5),null,1,'#e6c48c')
    c.restore()
  }
  const letter=(text:string,x:number,y:number,size:number,color:string,align:CanvasTextAlign='left')=>{
    c.save();tangent(c,x,y);type(c,text,0,0,size,color,'600 Jet',align);c.restore()
  }
  letter('TRAINING JOBS',-239,-156,14.5,'#f3dcae')
  letter('SETTINGS',-239,174,14.5,'#f3dcae')
  // The clock's case is a short brass cylinder.
  const {x,y,r}=clock
  paint(c,round(...shade(x,y,10),r+3),'#040b13a0')
  paint(c,round(x,y,r),'#5b3a22',2,ink)
  const [a,b]=[onPanel(x-r,y-r,10),onPanel(x+r,y+r,10)]
  paint(c,round(x,y,r,10,48),tint(c,...a,...b,...bevel),1.9,ink)
  paint(c,round(x,y,r-6,10,48),tint(c,...a,...b,'#fff6dc','#f4e3bd','#dcc08e'),1.5,ink)
  for(let i=0;i<12;i++){
    const q=i*TAU/12,s=Math.sin(q),k=-Math.cos(q),l=i%3?4:7
    paint(c,shape([[x+(r-9)*s,y+(r-9)*k],[x+(r-9-l)*s,y+(r-9-l)*k]],10),null,i%3?1.2:2,'#3a2b26')
  }
  return c.canvas
}
function bulb(halo:string,lit:string){
  const c=sheet(96,96)
  c.translate(48,48);c.scale(2,2)
  spot(c,0,0,23,22,halo+'d8',halo+'50',halo+'14',halo+'00')
  oval(c,0,0,5.4,5,tint(c,0,-5,0,5,halo,lit,halo),-.16,.7,'#fbe7a8')
  oval(c,-1.5,-2,2.2,1.2,'#ffffffd8',-.47)
  return c.canvas
}
let panel:ReturnType<typeof housing>|undefined
let red:HTMLCanvasElement,green:HTMLCanvasElement
const resting:HTMLCanvasElement[]=[]
emptied(()=>{panel=undefined;resting.length=0},'june')
export function prepareSwitch(image:HTMLImageElement){
  if(panel)return
  // Every toggle spends most of its time at rest. Paint that once.
  const k=image.width/1000
  settings.forEach((s,i)=>{
    const c=sheet(130*k,160*k),[x,y]=onPanel(s.x,s.y)
    c.scale(k,k);c.translate(50-x,80-y);toggle(c,i,0,0)
    resting.push(c.canvas)
  })
  panel=housing(image);red=bulb('#ff4316','#ffd98a');green=bulb('#3fe9b0','#eeffc4')
}

// A bat-handle toggle in the space of the panel: a hexagonal nut, a collar
// and a tapered lever that swings about its pivot, up for on, down for off.
function toggle(c:C,i:number,t:number,lit:number){
  const {x,y}=settings[i],{base,tip}=handle(i,t)
  const at=(v:Vec)=>onPanel(...v),k=sizeAt(...base)
  const low=at([...shade(x,y,4),4]),far=at([...shade(tip[0],tip[1],tip[2]-4),4])
  c.save();c.globalAlpha=.55
  paint(c,rod(low,8*k,far,7.4*k),'#160d10');c.restore()
  const hex=(z:number,r:number)=>shape(Array.from({length:6},(_,j)=>[x+r*Math.cos(j*TAU/6),y+r*Math.sin(j*TAU/6)]),z,true)
  paint(c,hex(4,14.5),'#3a2822',1.6,ink)
  const [u,v]=[onPanel(x-13,y-12,8),onPanel(x+13,y+12,8)]
  paint(c,hex(8,14.5),tint(c,...u,...v,'#f7dc9b','#c08a4a','#6c4529','#b07d45'),1.5,ink)
  paint(c,round(x,y,9,8),'#50341f',1.2,ink)
  paint(c,round(x,y,9,11),tint(c,...u,...v,'#e9c483','#8b5d33','#4b2f20'),1.2,ink)
  paint(c,round(x,y,6.2,11),'#140d10')
  const p=at(base),q=at(tip),big=sizeAt(...tip)*8.2
  const body=rod(p,4.4*k,q,big)
  const n=Math.atan2(q[1]-p[1],q[0]-p[0])+TAU/4,s=Math.cos(n)<0?1:-1
  const dx=s*Math.cos(n)*8.2*k,dy=s*Math.sin(n)*8.2*k
  paint(c,body,tint(c,p[0]+dx,p[1]+dy,p[0]-dx,p[1]-dy,'#fff1c4','#f1cd84','#b27a3e','#6d4327'),1.7,ink)
  // The end of the bat faces the lamp and catches a round light.
  oval(c,q[0]-big*.22,q[1]-big*.3,big*.42,big*.3,'#fffbe4c8',-.5)
  if(lit>0){
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=lit
    paint(c,body,'#ffb85a55')
    c.restore()
  }
}

function hands(c:C,t:number){
  const {x,y,r}=clock,h=hours(t),z=11
  const at=(turn:number,l:number):Point=>[x+l*Math.sin(turn*TAU),y-l*Math.cos(turn*TAU)]
  // The two hours Claude needed stay marked on the dial.
  if(h>10){
    const sector:Point[]=[[x,y]]
    for(let i=0;i<=16;i++)sector.push(at(mix(10,h,i/16)/12,r-9))
    paint(c,shape(sector,10,true),'#f0a93ac4')
  }
  for(const [turn,l,n] of [[h/12,r-20,3.6],[h%1,r-11,2.3]] as const)
    paint(c,shape([at(turn+.5,5),at(turn,l)],z),null,n,'#2a1f22')
  paint(c,round(x,y,3,z,14),'#b9823f',1,ink)
}

function contacts(c:C,t:number){
  const found=ease(events.toggle-.02,events.toggle+.05,t)
  c.save();c.globalCompositeOperation='screen'
  // The fault runs from the one setting along the rail into every column.
  const flag=settings.find(s=>s.debug)!,heat=found*(1-ease(events.flow-.02,events.flow+.16,t))
  if(found>0){
    const head=mix(-234,234,linear(events.flow,events.ready-.02,t))
    c.globalAlpha=.9*found
    paint(c,shape([[flag.x,72],[flag.x,bus]]),null,3,t>events.flow?'#8dffc4':'#ffb14e')
    if(t>events.flow)paint(c,shape([[-234,bus],[head,bus]]),null,3,'#8dffc4')
    if(heat>0){c.globalAlpha=heat;paint(c,shape([[-234,bus],[234,bus]]),null,3,'#ff7a2e')}
  }
  c.restore()
  c.save();c.globalCompositeOperation='screen'
  const steady=new Path2D()
  for(const {x,restore,lamps} of columns){
    const lit=ease(restore-.03,restore+.09,t),wire:Point[]=[[x,bus],[x,lamps.at(-1)!.y]]
    if(lit===1)steady.addPath(shape(wire))
    else if(lit>0){c.globalAlpha=.75*lit;paint(c,shape(wire),null,2.1,'#79eab0')}
  }
  c.globalAlpha=.75;paint(c,steady,null,2.1,'#79eab0');c.restore()
  for(const {lamps} of columns){
    for(const {x:u,y:v,fail,restore:at,j} of lamps){
      const down=ease(fail-.05,fail+.06,t)*(1-ease(at-.03,at+.05,t))
      const [a,b]=onPanel(u,v,1),wake=pulse(t,at+.05,.07)
      c.globalAlpha=down>.5?.8+.2*Math.sin(t*5+j+u):.88
      const s=down>.5?23:21+7*wake
      scaled(c,down>.5?red:green,0,0,96,96,a-s,b-s,2*s,2*s)
    }
  }
  c.globalAlpha=1
  hands(c,t)
  const {x,on}=search(t)
  const seen=on*(1-ease(5.9,6.7,t))
  if(seen>0){
    // Claude's light moves with the search, along the strip it lies on.
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=seen*.85
    tangent(c,x,108,5);glow(c,0,0,41,47,'#ffd98a','#ff9d3c70','#ff8a2000');c.restore()
  }
  // The far end of the row is drawn first.
  for(let i=settings.length-1;i>=0;i--){
    if(lever(t,i)<1){toggle(c,i,t,i===5?found*.8:0);continue}
    const [a,b]=onPanel(settings[i].x,settings[i].y)
    c.drawImage(resting[i],a-50,b-80,130,160)
  }
  if(found>0){
    c.save();c.globalAlpha=found
    paint(c,slab(flag.x-26,132,52,16,2.5,5),tint(c,...onPanel(flag.x,132,5),...onPanel(flag.x,148,5),'#ffe6a8','#ffc35c'),1.4,ink)
    tangent(c,flag.x,144.6,5);type(c,'DEBUG',0,0,13.6,'#2a1512','700 Jet','center');c.restore()
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=.55*pulse(t,events.toggle+.05,.2)+.25*found
    const [a,b]=onPanel(flag.x,140,5);glow(c,a,b,62,34,'#ffc866','#ff9a2c00');c.restore()
  }
}

function consoleRoom(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  const small=w/h<1.12,z=small?.5:.685,cy=small?.63:.53
  const pull=windowed(t,.9,2.5,5.75,8.38)
  const full=shot(w,h,668,361,small?Math.max(663,w/h*837):Math.max(994,w/h*611),z,cy)
  const macro=shot(w,h,683,small?357:349,small?Math.max(449,w/h*557):Math.max(648,w/h*346),z,cy)
  const f=dolly(full,macro,682,344,pull)
  if(!low)f.left+=ease(7.86,9.62,t)*.37*f.width
  c.save();lens(c,f)
  studyRoom(c,a.study,f)
  spot(c,722,537,348,106,'#151015de','#2b11079e','#180a0b00')
  paint(c,'M402 480L545 581L935 477L748 418Z','#120b1368')
  const cable='M819 447C931 473 963 532 1022 532Q1140 537 1380 683'
  paint(c,cable,null,14,'#14111a')
  paint(c,cable,null,9,'#3e4041')
  c.save();c.translate(-.3,-2.9);paint(c,cable,null,2.3,'#c3996476');c.restore()
  c.save();c.translate(365,176);c.scale(.557,.557)
  prepareSwitch(a.panel)
  c.drawImage(panel!,0,0,1000,750)
  contacts(c,t)
  c.restore()
  const down=windowed(t,1.7,2.3,5.05,7.4)
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.6
  glow(c,657,539,188,69,down>.5?'#ff771837':'#68f1bc3c','#e4843800')
  glow(c,474,138,151,126,'#ffe69360','#fcde7800')
  c.restore()
  dust(c,f,t,31);c.restore()
}

export function switchboard(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low){consoleRoom(c,w,h,t<events.toggle?3.45:7.91,true,a);return}
  const k=ease(.02,1.56,t)
  passingPier(c,w,h,(t-.085)/1.38,()=>{
    c.save();c.translate(w*.122*k,0);workflows(c,w,h,13+t,false,a);c.restore()
  },()=>{
    c.save();c.translate(-w*.136*(1-k),0);consoleRoom(c,w,h,t,false,a);c.restore()
  },1)
}
