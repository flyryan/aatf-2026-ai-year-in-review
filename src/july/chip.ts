
import {type C,type Point,paint,ease,oval,mix,spot,tint,windowed} from '../overture/paint.ts'
import {mod,rand,sat} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {at,amber,filament,flare,lens,mint,panorama,shot,stage,xy} from './frame.ts'
import {beat} from './timing.ts'
import type {JulyArt} from './art.ts'

// Four corners on the copper lip. All the cells, pins and traces share
// the same surface. Light always travels along an actual connection.
const pad:Point[]=[[560,178],[687,204],[601,272],[468,233]]
const die=(u:number,v:number)=>xy(xy(pad[0],pad[1],u),xy(pad[3],pad[2],u),v)
const centre=die(.5,.5)
const entry=die(.08,.67)
export function factoryView(w:number,h:number,t:number){
  const small=w/h<1.12
  const from=shot(w,h,...entry,small?34:44,small?.5:.661,small?.594:.508)
  const board=stage(w,h,...centre,442,291,.669,.528,.597)
  const city=stage(w,h,561,212,783,433,.622,.496,.599)
  const through=shot(w,h,...centre,small?33:51,small?.5:.665,small?.617:.524)
  const start=dolly(from,board,...entry,ease(62.62,65.24,t))
  const open=dolly(start,city,...centre,ease(64.67,68.38,t))
  return dolly(open,through,...centre,ease(69.06,71.96,t))
}
export const waferAt=(w:number,h:number,t:number)=>at(factoryView(w,h,t),...centre)
export const contactAt=(w:number,h:number,t:number)=>at(factoryView(w,h,t),...entry)

function path(points:Point[],closed=false){
  const p=new Path2D()
  for(const v of points)p.lineTo(...v)
  if(closed)p.closePath()
  return p
}
function tile(points:Point[],outline=.24){return path(points,true)}
function rectangle(u:number,v:number,w:number,h:number){
  return tile([die(u,v),die(u+w,v),die(u+w,v+h),die(u,v+h)])
}
const rows=[.027,.182,.323,.48,.636,.784,.94]
const cols=[.019,.168,.311,.479,.654,.82,.979]
const cells=rows.slice(0,-1).flatMap((v,i)=>cols.slice(0,-1).map((u,j)=>{
  const r=rand(5.27*i+7*j)
  const w=cols[j+1]-u-.012,h=rows[i+1]-v-.016
  const chips=new Path2D()
  for(let k=1;k<=7;k++){
    const across=(i+j)%3===1
    const a=across?u+k*w/8:u+.011
    const b=across?v+.016:v+k*h/8
    chips.moveTo(...die(a,b))
    chips.lineTo(...die(across?a:a+w-.024,across?b+h-.03:b))
  }
  return {shape:rectangle(u,v,w,h),chips,u,v,r,index:i+j,colour:['#974d2b','#4f3b34','#7c4b33','#4d4642','#9a643b'][(i+j*3)%5]}
}))
// The redrawn kernel takes the shorter diagonal through the same die.
// A signal leaves it only after the replacement path reaches its endpoint.
const oldWay:Point[]=[[.08,.67],[.161,.67],[.161,.164],[.303,.164],[.303,.62],[.648,.62],[.648,.312],[.813,.312],[.813,.485],[.97,.485]]
const newWay:Point[]=[[.08,.67],[.161,.67],[.161,.623],[.45,.623],[.575,.486],[.97,.485]]
function wire(points:Point[]){
  const lengths=[0]
  for(let j=1;j<points.length;j++)lengths.push(lengths[j-1]+Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1]))
  return (u:number)=>{
    const d=sat(u)*lengths.at(-1)!
    const i=Math.max(0,lengths.findIndex(v=>v>=d)-1)
    return xy(points[i],points[i+1],(d-lengths[i])/(lengths[i+1]-lengths[i]))
  }
}
const circuit=(nodes:Point[])=>wire(nodes.map(p=>die(...p)))
const slow=circuit(oldWay),fast=circuit(newWay)
function wafer(c:C,t:number){
  c.save();c.translate(0,3.55)
  paint(c,tile(pad),'#321d18',2.96,'#110f12')
  c.restore()
  paint(c,tile(pad),tint(c,560,179,595,273,'#a36c3b','#4d3324','#674532','#251f1f'),1.34,'#1e1516')
  paint(c,rectangle(.011,.01,.979,.976),'#221b1c',.56,'#ffc778')
  for(const {shape,chips,r,index,colour} of cells){
    paint(c,shape,colour,.393,'#dc9553')
    paint(c,chips,null,.611,r>.65?'#e3b86c':'#c28b4e')
    const on=ease(65.96+.097*index,66.37+.097*index,t)
    if(on>0){
      c.save();c.globalAlpha*=on*(.21+.19*Math.sin(4*t+index)+.39*r)
      c.globalCompositeOperation='screen'
      paint(c,shape,'#ffc45d');c.restore()
    }
  }
  for(let j=0;j<38;j++){
    const u=.027+j*.0252
    for(const p of [die(u,.967),die(.008,u),die(u,.012),die(.989,u)])oval(c,...p,.74,.48,'#f2bd70',.16)
  }
  c.save();c.clip(tile(pad))
  const shine=mod(131*t,412)+348
  c.globalCompositeOperation='screen'
  c.fillStyle=tint(c,shine-33,205,shine+49,245,'#ffa85600','#ffe59663','#ffdd7200')
  c.fillRect(460,169,237,106);c.restore()
  const original=ease(63.04,65.81,t)
  const replacement=ease(65.42,66.72,t)
  c.save();c.globalAlpha*=1-ease(65.73,66.86,t)
  filament(c,slow,0,original,amber,1.58,128)
  flare(c,...slow(original),8.1,amber)
  c.restore()
  if(replacement){
    filament(c,fast,0,replacement,mint,1.91,92)
    flare(c,...fast(replacement),11,mint)
    for(let k=0;k<3;k++){
      const u=mod((t-65.7)*1.13+k/3,1)
      if(u<replacement)flare(c,...fast(u),6,'#faffca',.65)
    }
  }
}

// Routes traced on the painting, from the plated contacts to the city.
const lanes:Point[][]=[
  [[409,275],[394,299],[381,306],[362,302],[325,286],[325,267],[374,244]],
  [[440,287],[421,311],[373,314],[331,329],[282,358]],
  [[456,291],[425,318],[381,321],[345,337],[311,362]],
  [[493,303],[455,342],[429,366],[422,398],[370,441]],
  [[537,320],[520,345],[489,372],[486,402],[443,444]],
  [[574,335],[554,364],[551,377],[518,409],[511,441]],
  [[669,315],[717,329],[736,347],[748,374],[778,393],[805,442]],
  [[690,294],[751,309],[768,321],[801,374],[829,398]],
  [[707,278],[746,282],[773,295],[788,295],[830,283]],
  [[726,254],[775,262],[799,250],[860,247],[880,237]],
  [[748,217],[779,215],[780,204],[764,197],[762,177]],
  [[513,162],[486,167],[469,151],[448,148],[425,146]],
  [[584,152],[609,146],[591,130],[600,117]],
  [[629,157],[643,153],[620,126],[606,115]],
  [[670,171],[689,149],[705,149],[729,136]],
  [[459,195],[430,189],[405,190],[368,172],[321,168],[217,122]]
]
const feeds=lanes.map((nodes,k)=>{
  const [x,y]=nodes[0]
  const p=die(...([k<=5?[.071+k*.169,.996]:k<=10?[1,.93-.184*(k-6)]:k===15?[0,.8]:[.22*(k-11)+.081,.01]][0] as Point))
  const elbow:Point=[x+((k<6||k===15)?7:-11),y-6]
  return wire([p,xy(p,elbow,.73),elbow,nodes[0],...nodes.slice(1)])
})
function power(c:C,t:number){
  if(t<66.64)return
  for(let i=0;i<feeds.length;i++){
    const waypoint=feeds[i],n=(17+8-i)%feeds.length
    const elapsed=t-66.64-n*beat*.263
    const u=ease(0,.714,elapsed)
    if(!u)continue
    c.save();c.globalAlpha*=.84
    filament(c,waypoint,0,u,amber,1.28,58)
    flare(c,...waypoint(u),16,amber,1-ease(.68,1.4,elapsed))
    for(let j=0;j<2;j++){
      const progress=mod(.686*elapsed+j*.5,1)
      if(progress<u)flare(c,...waypoint(progress),7.15,'#fff2b0',.83)
    }
    c.restore()
  }
  for(const [i,[x,y]] of [[204,258],[272,359],[302,71],[581,104],[633,96],[670,60],[737,87],[785,119],[869,191],[878,303]].entries()){
    const u=ease(67.41+i*.156,68+i*.156,t)
    if(!u)continue
    c.save();c.globalAlpha*=u;c.globalCompositeOperation='screen'
    spot(c,x,y,36,43,'#ffd67993','#ffca6d47','#f6ac4700');c.restore()
    flare(c,x,y,9+3*Math.sin(t*3+i),amber,.76*u)
  }
}
export function silicon(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?69.04:t,f=factoryView(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.foundry,f,'#0b1a30','#171725')
  wafer(c,q)
  power(c,q)
  c.save()
  c.transform(.957,.26,-.61,.68,511.4,270.7)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#512915';c.font='bold 17px Georgia, serif'
  c.fillText('Sol',0,0)
  c.restore()
  flare(c,...centre,16,amber,windowed(q,69.91,71.04,71.41,71.97))
  c.restore()
}
