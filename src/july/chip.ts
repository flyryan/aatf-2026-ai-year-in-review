
import {type C,type Point,paint,ease,oval,mix,spot,tint,windowed} from '../overture/paint.ts'
import {mod,rand,sat} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {at,amber,filament,flare,lens,lowerEdge,mint,panorama,shot,stage,xy} from './frame.ts'
import {beat} from './timing.ts'
import {inkAt} from './letter.ts'
import type {JulyArt} from './art.ts'

// Four corners on the copper lip. All the cells, pins and traces share
// the same surface. Light always travels along an actual connection.
const pad:Point[]=[[560,178],[687,204],[601,272],[468,233]]
const die=(u:number,v:number)=>xy(xy(pad[0],pad[1],u),xy(pad[3],pad[2],u),v)
const centre=die(.5,.5)
const entry=die(.08,.67)
export function factoryView(w:number,h:number,t:number){
  const small=w/h<1.12
  // Keep the first contact under the pen tip until the paper has gone.
  const [x,y]=inkAt(w,h,t)
  const from=shot(w,h,...entry,small?41:55,x/w,y/h)
  const board=stage(w,h,...centre,442,291,.669,.528,.597)
  const city=stage(w,h,561,212,783,433,.622,.496,.599)
  const through=shot(w,h,...centre,small?33:51,small?.5:.665,small?.617:.524)
  const start=dolly(from,board,...entry,ease(63.51,65.68,t))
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
  const original=ease(63.61,65.81,t)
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

// Surveyed along each folded copper leg and the board beyond it. The
// signal travels under the package between the die and the first pin.
const lanes:Point[][]=[
  [[428.8,269],[424.8,272.6],[424.8,289.4],[414,301],[397.2,313.4],[349.6,318.6],[305.2,341.8]],
  [[443.2,273],[438,277],[438,296.2],[429.6,304.6],[406,318.6],[350.8,323.8],[314,345.4]],
  [[456,277.8],[450.4,282.6],[450.4,301.4],[442.8,309],[417.6,327.4],[356.8,334.2],[328.4,351.4]],
  [[469.2,281.8],[464,286.6],[464,304.6],[455.6,313.8],[422.8,335.4],[374,339.8],[344.4,359.8]],
  [[482.4,286.6],[477.6,291],[477.6,309],[468,320.2],[429.2,341],[390.4,345.4],[357.2,369.8]],
  [[512,296.6],[506.8,301],[506.8,322.6],[498,330.2],[463.6,359.8],[466.8,392.6],[435.6,423.8]],
  [[526.4,301.8],[521.2,305.8],[521.2,329],[513.2,337],[487.6,361],[493.6,395.4],[465.2,424.6]],
  [[541.2,307.4],[536,312.6],[536,333.8],[527.6,343],[504.8,366.2],[511.6,397.4],[484.4,425]],
  [[557.2,312.2],[551.6,318.2],[551.6,339],[542,348.6],[526,365.4],[533.6,391.4]],
  [[667.6,301.8],[674.4,304.6],[678,323.8],[691.2,329],[716.4,333.8],[728.8,353],[720.4,365.8]],
  [[682,287],[689.2,290.2],[692.4,309.4],[702.8,312.2],[735.6,322.6],[751.6,351],[867.2,385.8],[889.6,378.6]],
  [[696,271.4],[703.6,274.6],[706.4,289],[715.6,292.2],[756,306.2],[765.6,321],[777.6,324.2]],
  [[710.8,256.2],[716.4,258.6],[720,274.6],[730.8,277.8],[768,286.6],[784.4,282.6],[804.4,287.4]],
  [[722,241.4],[730.4,245],[732,259.4],[740.4,262.2],[772.8,271.4],[820.4,259.4],[866.8,273],[889.2,267.4]],
  [[736,228.6],[742,232.2],[742.8,248.2],[750,250.6],[775.6,259.4],[819.2,248.6],[870.4,259],[889.6,253.8]],
  [[718.4,179.4],[728,167.4],[769.6,160.6],[788.8,129.4]],
  [[696,174.6],[706,158.2],[750,151.8],[754.4,146.6]],
  [[652,166.2],[690.4,133],[701.6,123.4]],
  [[621.2,158.6],[633.6,143.8],[620,129],[627.2,124.6]],
  [[600,153.4],[616.8,142.2],[603.6,125.8],[615.2,119]],
  [[495.2,171.8],[476,167],[471.2,151.8],[403.6,139.8],[378.4,141.4]],
  [[474,185.4],[450.8,177.8],[448,161],[400.4,147.8]],
  [[445.2,205],[406.8,199.8],[380,203],[299.2,171.8]],
  [[411.6,227.8],[385.2,220.2],[341.6,223.8],[290,205.4]]
]
const feeds=lanes.map(wire)
function power(c:C,t:number){
  if(t<66.64)return
  for(let i=0;i<feeds.length;i++){
    const waypoint=feeds[i],n=(14+feeds.length-i)%feeds.length
    const elapsed=t-66.64-n*beat*.169
    const u=ease(0,.714,elapsed)
    if(!u)continue
    c.save();c.globalAlpha*=.84
    filament(c,waypoint,0,u,amber,1.07,78)
    flare(c,...waypoint(u),10.2,amber,1-ease(.68,1.4,elapsed))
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
  c.imageSmoothingQuality='medium'
  panorama(c,a.foundry,f,'#0b1a30',null)
  wafer(c,q)
  power(c,q)
  // The last three pins run all the way to the edge of the painted
  // board. They and their reflections disappear together on tall screens.
  lowerEdge(c,f,'#171725')
  c.save()
  c.transform(.957,.26,-.61,.68,511.4,270.7)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#512915';c.font='bold 17px Georgia, serif'
  c.fillText('Sol',0,0)
  c.restore()
  flare(c,...centre,16,amber,windowed(q,69.91,71.04,71.41,71.97))
  c.restore()
}
