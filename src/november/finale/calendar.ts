import {type C,type Art,ease,mix,focus,foley,paint,tint,brass,text,sheet,
  spot,rect,oval,line,dissolve,TAU,track,rand,pen} from './stage.ts'
import {drawStop} from '../workshop/stop.ts'
import {board} from './delivery.ts'
import {early} from '../../overture/early.ts'

const months=['November','December','January']
export function monthGrid(i:number){
  const first=new Date(Date.UTC(2026,10+i,1))
  const days=new Date(Date.UTC(2026,11+i,0)).getUTCDate()
  return {year:first.getUTCFullYear(),month:months[i],weekday:first.getUTCDay(),days}
}
const paperW=686,paperH=556,headH=144
const heads=['#812825','#335063','#16635a']
function* calendar(i:number){
  const {year,month,weekday,days}=monthGrid(i)
  const c=sheet(paperW*2,paperH*2)
  c.scale(2,2)
  const tone=heads[i]
  const cream=tint(c,41,110,558,515,'#e9c182','#fff0c6','#ffedc1','#f8dbab','#fff3c9')
  rect(c,0,0,paperW,paperH,4,cream,6,'#422722')
  rect(c,2,3,paperW-4,headH-3,3,tint(c,0,0,0,123,'#4a2021',tone,tone,tone))
  for(let j=1;j<3636;j++){
    if(j%1200===0)yield
    const x=rand(j*26.62)*paperW,y=rand(j*53)*paperH
    c.fillStyle=j%2?'#7e533d14':'#fffcce1c'
    c.fillRect(x,y,3.07,1.16)
  }
  text(c,month,38,109,78,'#fff1d0','900 Gotham')
  text(c,String(year),paperW-39,108,46,'#ffdf93','600 Jet','right')
  const ink='#452b29'
  for(let i=0;i<7;i++){
    const x=37+i*87.5
    const color=i===0?'#97302a':ink
    text(c,'SMTWTFS'[i],x+43.75,191,31,color,'700 Gotham','center')
    line(c,[x,205],[x,520],1.47,'#905839c6')
    for(let j=0;j<6;j++){
      const day=7*j+i+1-weekday
      if(day>0&&day<=days)text(c,String(day),x+43.75,245+j*52.5,34,color,'700 Gotham','center')
    }
  }
  line(c,[649.5,205],[649.5,520],1.47,'#905839c6')
  for(let j=0;j<7;j++)line(c,[37,205+52.5*j],[649.5,205+52.5*j],1.47,'#905839c6')
  for(let j=0;j<10;j++){
    const x=66+61.5*j
    oval(c,x,18,8.7,8.1,'#281e22',0,1.66,'#ffdfa6')
  }
  return c.canvas
}
// The three leaves, printed while the parcel is still on the table.
export const dated={from:327.81,to:334.64}
export const papers=early(function*(){
  const all:HTMLCanvasElement[]=[]
  for(let i=0;i<months.length;i++){all.push(yield* calendar(i));yield}
  return all
},undefined,'november')

export function turnAt(t:number){
  const selected=foley.months.filter(time=>t>=time).length
  const u=selected===2?0:ease(foley.months[selected]-.584,foley.months[selected],t)
  return {selected,u}
}
// The angle of the leaf at `f` of its height: 0 hangs down, half a turn stands
// straight up, and past that it falls away behind the board.
const tilt=(u:number,f:number)=>1.5*Math.PI*u+1.12*Math.sin(Math.PI*u)*(f-.42)
// Integrate the changing tilt of a strip of paper. Its top stays in the
// ten brass loops while the free bottom edge curls over the binding.
export function turnRows(u:number,count=144){
  const step=paperH/count
  let y=0,z=0
  const result=[{y,z,scale:1}]
  for(let i=1;i<=count;i++){
    const a=tilt(u,i/count)
    y+=step*Math.cos(a)
    z+=step*Math.sin(a)
    const scale=1740/(1740-z)
    result.push({y:y*scale,z,scale})
  }
  return result
}
// The back of a leaf, `f` of its height down. The month's head shows through the
// paper over the whole width, like the rules below it, and ends softly.
const back=['#b28555','#ffe1a1','#f3ce97','#ffeabc']
export function backAt(month:number,f:number){
  const a=.24*(1-ease(-.03,.03,f-headH/paperH))
  if(!a)return back
  return back.map(paper=>'rgb('+[1,3,5].map(i=>{
    const [from,to]=[paper,heads[month]].map(s=>parseInt(s.slice(i,i+2),16))
    return Math.round(mix(from,to,a))
  })+')')
}
function days(c:C,t:number){
  const {selected,u}=turnAt(t)
  const pages=papers.get('')
  c.drawImage(pages[Math.min(2,selected+(u>0?1:0))],-paperW/2,0,paperW,paperH)
  if(!u)return
  const rows=turnRows(u)
  const image=pages[selected],height=image.height/(rows.length-1)
  const f=Math.sin(Math.PI*u)
  dissolve(c,f*.36,()=>spot(c,12,11+rows.at(-1)!.y*.68,628,451,'#120813f7','#44202100'))
  for(let i=0;i<rows.length-1;i++){
    const a=rows[i],b=rows[i+1],w=paperW*a.scale
    const h=b.y-a.y
    if(h>.001){
      c.drawImage(image,0,i*height,image.width,height,-w/2,a.y,w,h+.86)
    }else{
      const u=i/(rows.length-1)
      c.fillStyle=tint(c,-w/2,b.y,w/2,b.y,...backAt(selected,u))
      c.fillRect(-w/2,b.y,w,.61-h)
      if(u>.22&&i%13===0)line(c,[-.452*w,b.y],[.452*w,b.y],1,'#a3795366')
    }
  }
}
// The loops start in the holes of the leaf that hangs in front, 18 down.
function loops(c:C,foot=18){
  for(let i=0;i<10;i++){
    const x=66+61.5*i-paperW/2
    const loop=new Path2D()
    loop.moveTo(x,foot);loop.bezierCurveTo(x-10,-7,x-3,-37,x+6,-17)
    paint(c,loop,null,13,'#22131a')
    paint(c,loop,null,9,brass(c,-24,21))
    paint(c,loop,null,1.6,'#fff6bd')
  }
}
// A leaf on its way up lies over the loops, save what comes through its holes.
// Once it leans back it is behind them.
function binding(c:C,t:number){
  const {u}=turnAt(t),angle=tilt(u,9/paperH),lean=Math.cos(angle)
  if(lean<0)for(let i=0;i<10;i++)oval(c,66+61.5*i-paperW/2,18*lean,8.7,-8.1*lean,'#281e22')
  if(!u||angle>Math.PI){loops(c);return}
  const beyond=turnRows(u).slice(7).map(row=>row.y)
  const within=(top:number,end:number,foot?:number)=>{
    if(end<=top)return
    c.save();c.beginPath();c.rect(-paperW/2,top,paperW,end-top);c.clip();loops(c,foot);c.restore()
  }
  within(-50,Math.min(...beyond),18*Math.max(0,lean))
  within(Math.max(...beyond),30)
}

function diary(c:C,t:number){
  const frame='#512b26'
  spot(c,29,522,484,141,'#1f0d16cd','#15091000')
  rect(c,-351,-19,702,596,17,'#602a23',6,'#28171f')
  for(let i=7;i>=1;i--)rect(c,-343+1.3*i,5*i,686,540,5,'#ddaf71',1.86,frame)
  days(c,t)
  binding(c,t)
}
export function dates(c:C,w:number,h:number,t:number,a:Art){
  const {x,y,k}=focus(w,h)
  board(c,w,h,t,a)
  const reveal=ease(327.81,328.68,t)
  const drift=track(t,[[327.81,1.076],[328.64,.944,-.046],[331.2,.906,-.003],[334.6,1.045]])
  c.save();c.translate(x,y)
  c.scale(k*drift,k*drift)
  c.save()
  c.translate(-46*reveal,-307-12*reveal)
  c.transform(1-.083*reveal,-.064*reveal,-.037*reveal,1-.057*reveal,0,0)
  diary(c,t)
  c.restore()
  // The hand never touches the stop switch. The actual decision was
  // to postpone a planned start. Do not invent a day within January.
  const arm=ease(328.42,330.12,t)*(1-ease(332.44,333.8,t))
  dissolve(c,ease(328.11,328.64,t),()=>drawStop(c,219,221,1.155,arm,t))
  c.restore()
}
