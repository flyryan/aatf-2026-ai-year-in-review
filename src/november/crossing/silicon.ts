import {type C,type Point,type as text,TAU,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {pins} from '../../june/package.ts'
import {filament} from '../../july/frame.ts'
import {rackView} from './elements.ts'
import {focus,track,dissolve,line,halo,shine,rule,screw,chip} from './stage.ts'
import type {Shot} from '../art.ts'
import {hit} from './timing.ts'

const amber='#ffd179',aqua='#83fff3'
const terminal:Point=[188,118]
export function packageView(w:number,h:number,t:number){
  // Match the package in the socket down to its angle, pitch and apparent
  // width. From there push forward to the copper inside the central die.
  const f=focus(w,h),s=rackView(w,h,Math.min(t,95.28))
  if(t<=95.28){
    const d=112*(1-s.push)*s.k
    return {x:s.x+d*(Math.cos(s.angle)-Math.sin(s.angle)),
      y:s.y+d*s.tilt*(Math.sin(s.angle)+Math.cos(s.angle)),
      k:s.k*.202,tilt:s.tilt,angle:s.angle}
  }
  const q=track(t,[[95.28,2.46,.62],[95.89,5.32,4.17],[96.77,6.39,.36],[98.78,6.92,.238],[100.55,8.36]])
  const tilt=track(t,[[95.28,s.tilt],[96.73,.931],[98.69,.966],[100.48,.83]])
  const angle=track(t,[[95.28,s.angle],[96.71,-.025,.027],[98.79,.027,.017],[100.59,-.089]])
  const x=f.x-f.span*.38*ease(99.11,100.47,t)
  return {x,y:f.y,k:f.span*q/500*.202,tilt,angle}
}

// The output pad at the lower right of the die becomes the feed roller
// on the register. Both cameras hold this contact through the change.
export function outputPad(w:number,h:number,t:number):Point{
  const v=packageView(w,h,t)
  const [x,y]=terminal
  return [v.x+v.k*(x*Math.cos(v.angle)-y*Math.sin(v.angle)),
    v.y+v.k*v.tilt*(x*Math.sin(v.angle)+y*Math.cos(v.angle))]
}

// Trace the actual gold leads, through the elbows, into five contacts
// on each edge of June's die. The four banks have different spacing.
const copper:Point[][]=[
  [[410,142],[410,183],[462,235],[462,318]],
  [[434,142],[434,185],[481,232],[481,318]],
  [[501,201],[501,318]],
  [[563,142],[563,192],[520,232],[520,318]],
  [[639,142],[639,173],[559,246],[559,318]],
  [[859,361],[821,361],[762,422],[684,422]],
  [[859,410],[814,410],[762,461],[684,461]],
  [[805,497],[802,501],[684,501]],
  [[859,575],[820,575],[781,540],[684,540]],
  [[859,622],[820,622],[755,560],[684,560]],
  [[416,858],[416,818],[465,766],[465,685]],
  [[440,858],[440,809],[484,763],[484,685]],
  [[504,802],[504,685]],
  [[580,858],[580,817],[523,763],[523,685]],
  [[604,858],[604,819],[542,763],[542,685]],
  [[140,337],[180,337],[259,422],[315,422]],
  [[140,389],[176,389],[247,461],[315,461]],
  [[199,503],[315,501]],
  [[140,625],[171,625],[240,540],[315,540]],
  [[140,648],[174,648],[251,561],[315,561]]
]
export const conductors=copper.map(route=>{
  const distances=[0]
  for(let i=1;i<route.length;i++){
    const [x,y]=route[i], [a,b]=route[i-1]
    distances.push(distances[i-1]+Math.hypot(x-a,y-b))
  }
  return (u:number):Point=>{
    const d=distances.at(-1)!*u
    const i=Math.max(1,distances.findIndex(distance=>distance>=d))
    const k=(d-distances[i-1])/(distances[i]-distances[i-1])
    const [x,y]=route[i-1],[a,b]=route[i]
    return [mix(x,a,k)-500,mix(y,b,k)-500]
  }
})

function traces(c:C,t:number){
  const power=windowed(t,95.13,95.54,95.65,96.39)
  if(power<=0)return
  dissolve(c,power,()=>{
    c.globalCompositeOperation='screen'
    spot(c,0,0,337,337,'#b3e7f97a','#5ce6da11','#0d4fff00')
    for(const [n,point] of conductors.entries()){
      const i=Math.floor(n/5),j=n%5-2
      const u=ease(95.12+.033*i,95.68+.051*i+.046*Math.abs(j),t)
      if(u>0&&u<1){
        filament(c,point,Math.max(0,u-.39),u,j?'#ffdc87':'#a0fff2',2.41,17)
        halo(c,...point(u),17,17,j?'gold':'cyan')
      }
      dissolve(c,ease(.87,1,u),()=>halo(c,...point(1),22,22))
    }
  })
}

function fan(c:C,t:number){
  c.save()
  const on=ease(95.09,95.66,t)
  for(const side of pins){
    for(const [j,p] of side.entries()){
      const bend=(j-(side.length-1)/2)*28
      const far=-499-Math.abs(bend)
      const path=new Path2D()
      path.moveTo(p,-435);path.lineTo(p,-499)
      path.lineTo(p+bend,far);path.lineTo(p+bend,-2100)
      paint(c,path,null,6.2,'#060e1a')
      paint(c,path,null,2.8,j%3?'#ce8f49':'#447d8d')
      const u=(t-95.26-j*.009)*1.52
      if(u>0&&u<1){
        const y=mix(far-700,far,u)
        halo(c,p+bend,y,16,45,j%3?'gold':'cyan')
      }
      if(on>0&&j%3===0)dissolve(c,on,()=>halo(c,p,-433,20,29))
    }
    c.rotate(TAU/4)
  }
  c.restore()
}

// Printed paths are piecewise linear. Distance along the copper controls
// the travelling spark, so even the shortest vertical edges get a frame.
export function wave(row:number):Point[]{
  const y=row?115:-22
  const points:Point[]=[[-108,y]]
  for(let j=0;j<(row?1:2);j++){
    const x=j*95-84
    points.push([x,y],[x,y-43],[x+47,y-43],[x+47,y])
  }
  points.push([row?-13:82,y])
  return points
}
export function clockTime(row:number,t:number){
  const last=row?hit.multiplier[2]:hit.multiplier[1]
  const start=row?last-.5:last-1
  return Math.min(1,Math.max(0,(t-start)/(last-start)))
}

function signal(c:C,row:number,t:number){
  const points=wave(row)
  const color=row?aqua:amber
  const seconds=row?hit.multiplier[2]:hit.multiplier[1]
  const u=clockTime(row,t)
  const pass=(duration:number)=>{
    const line=new Path2D()
    let [x,y]=points[0]
    let remaining=duration*(row?1:2)*(95+2*43)
    line.moveTo(x,y)
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i],len=Math.hypot(a-x,b-y)
      const travel=Math.min(1,remaining/len)
      x=mix(x,a,travel);y=mix(y,b,travel)
      line.lineTo(x,y)
      remaining-=len
      if(remaining<=0)break
    }
    return {line,x,y}
  }
  const off=pass(1)
  paint(c,off.line,null,10.2,'#070b12')
  paint(c,off.line,null,5.9,'#456371')
  const lit=pass(u)
  if(u>0){
    paint(c,lit.line,null,10.1,color+'34')
    paint(c,lit.line,null,5.42,color)
    paint(c,lit.line,null,1.34,'#feffec')
  }
  const p=points.at(-1)!
  // Route both leads under the contact. Drawing the outgoing lead
  // last would mask the right half of the disc with its dark outline.
  if(row&&t>98.91){
    const progress=ease(98.91,99.691,t)
    const x=mix(p[0],terminal[0],progress)
    const y=mix(p[1],terminal[1],ease(151,177,x))
    line(c,p,[x,y],12,'#0d1e27')
    line(c,p,[x,y],5.6,aqua)
    line(c,p,[x,y],1.8,'#fffde8')
    shine(c,x,y,57+48*pulse(t,99.691,.154),ease(0,.14,progress))
  }
  oval(c,p[0],p[1],7,7,u===1?color:'#1d3440',0,1.87,'#0f1321')
  const heat=pulse(t,seconds,.153)
  // The light on the tip comes with the pulse and goes out with its last flash.
  const light=u<1?Math.min(1,u*12):ease(0,.4,heat)
  if(light>.002){
    c.save()
    c.globalAlpha*=light
    c.globalCompositeOperation='screen'
    halo(c,lit.x,lit.y,27+heat*31,27+heat*31,row?'cyan':'gold')
    c.restore()
  }
  if(!row)shine(c,-13,-22,34,pulse(t,hit.multiplier[0],.094))
  shine(c,...p,42,heat)
  const title=row?'1 cycle':'2 cycles'
  const x=-87,y=row?47:-91
  text(c,title,x,y+2,29,'#060915','700 Gotham')
  text(c,title,x,y,29,u===1?color:'#f4ecd5','700 Gotham')
}

function field(c:C,t:number){
  const lift=ease(95.33,96,t)
  if(lift<=0)return
  c.save()
  c.globalAlpha*=lift
  const h=13*lift
  const edge=tint(c,-135,-90,160,117,'#c5843c','#ffc869','#b97132','#794221','#e7b457')
  for(let i=2;i>=0;i--){
    const y=-152+i*h/2
    rule(c,-154,y,308,304,6,i===0?'#0f2636e8':i===1?edge:'#050e16',2.6,'#15212a')
  }
  rule(c,-154,-152,308,304,6,null,3.7,edge)
  rule(c,-145,-143,290,286,1,null,.92,'#f0c377')
  for(const x of [-134,134])for(const y of [-132,131])screw(c,x,y,4.42)
  for(const [x,y] of [[-117,-102],[-117,36]]){
    oval(c,x,y,12.94,12.94,'#10212e',0,1.29,'#b1cbcd')
    for(const d of [-1,1])line(c,[x-5,y+5*d],[x+5,y-5*d],2.88,'#f8dda5')
  }
  line(c,[-131,4],[133,4],1.43,'#708c9e')
  signal(c,0,t)
  dissolve(c,.29+.71*ease(97.07,97.76,t),()=>signal(c,1,t))
  c.restore()
}

export const silicon:Shot=(c,w,h,t,a)=>{
  const v=packageView(w,h,t)
  c.fillStyle=tint(c,0,0,w,h,'#0c182d','#192331','#153f4d','#0a1b2a')
  c.fillRect(0,0,w,h)
  c.save()
  c.translate(v.x,v.y)
  c.scale(v.k,v.k*v.tilt)
  c.rotate(v.angle)
  fan(c,t)
  chip(c,a.chip,1000,v.angle)
  traces(c,t)
  field(c,t)
  c.restore()
}
