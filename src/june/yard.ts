// One day in a railway yard. The train runs through it while the gauge
// changes from iron to brass, and every signal lamp follows from red to
// green. Everything stands on one ground plane, in metres: x across the
// tracks, y up, z along them, away from the footbridge.
import {source} from '../overture/plates.ts'
import {type C,type Point,TAU,ease,mix,oval,paint,pulse,sheet,spot,tint} from '../overture/paint.ts'
import {type Frame,lens} from '../march/camera.ts'
import {rand,mod} from '../stage/math.ts'
import {bottom} from './camera.ts'
import {yardCues as cues,driver as radius} from './timing.ts'
import type {JuneArt} from './art.ts'
import {emptied} from '../overture/kept.ts'

// The lens that painted both plates.
const cx=1280,horizon=232,focal=2000,eye=9
const yaw=Math.atan(560/focal),S=Math.sin(yaw),K=Math.cos(yaw)
export const depth=(x:number,z:number)=>x*S+z*K
export function project(x:number,y:number,z:number):Point{
  const d=depth(x,z)
  return [cx+focal*(x*K-z*S)/d,horizon+focal*(eye-y)/d]
}
export const pitch=4.6,own=10.2,gauge=1.62,narrow=1.22
export const trackAt=(i:number)=>own+i*pitch

// The locomotive keeps one steady speed. The new gauge runs seven metres
// ahead of it and falls back on the tracks to either side.
export const noseAt=(t:number)=>11+cues.speed*(cues.last-t)
const lead=7,lag=.55
export const frontAt=(x:number,t:number)=>noseAt(t)-lead+lag*Math.abs(x-own)
// The moment the new gauge passes a lamp.
export const turnAt=(x:number,z:number)=>cues.last-(z+lead-11-lag*Math.abs(x-own))/cues.speed

// Where the brass rails lie in the painting. Each strays a few centimetres
// from the plan: left and right rail of tracks -5 to 8, at these distances.
const marks=[14,18,23,29,37,48,62,78]
const strays=[
  [0,0,0,0,0,0,0,0],[26,26,26,26,26,26,23,13],[-21,-21,-21,-21,-21,-19,-18,-18],[0,0,0,0,0,0,0,0],
  [-21,-21,-25,-26,-26,-25,-24,-23],[2,2,-1,-3,-4,-4,-5,-5],[6,6,9,8,6,3,1,-1],[-2,-2,1,1,-1,-3,-5,-7],
  [-1,-1,0,0,0,0,0,0],[2,1,0,-1,-2,-2,-3,-3],[0,-3,-3,-2,0,2,4,5],[3,0,-1,-2,-2,-2,-2,-2],
  [6,2,-3,-3,-1,2,5,8],[0,-4,-5,-5,-4,-3,-2,-1],[-2,-2,-3,-1,2,5,8,10],[-9,-9,-6,-4,-2,0,2,3],
  [-3,-3,-3,-2,0,4,7,10],[3,3,3,3,2,2,2,1],[27,27,27,27,15,8,3,0],[36,36,36,36,15,4,2,4],
  [16,16,16,16,16,4,0,1],[14,14,14,14,14,2,1,3],[11,11,11,11,11,6,1,-4],[6,6,6,6,6,1,1,4],
  [6,6,6,6,6,6,0,-6],[2,2,2,2,2,2,2,1],[5,5,5,5,5,5,-1,-4],[1,1,1,1,1,1,8,12]]
export function brassAt(i:number,side:number,z:number){
  const row=strays[(i+5)*2+Number(side>0)],k=marks.findIndex(m=>z<m)
  const off=!row?0:k===0?row[0]:k<0?row[7]:mix(row[k-1],row[k],(z-marks[k-1])/(marks[k]-marks[k-1]))
  return trackAt(i)+side*gauge/2+off/100
}

const near=12.6
type Car={art:'yard-engine'|'yard-coach',left:number,top:number,side:number,length:number}
const engine:Car={art:'yard-engine',left:1277,top:505,side:8.75,length:18}
const coach:Car={art:'yard-coach',left:1247,top:508,side:8.75,length:20}
export const coaches=[18.7,39.4,60.1,80.8]

export function yardCamera(w:number,h:number,t:number):Frame{
  const a=w/h,small=a<1.12
  const u=ease(cues.from,cues.last,t)
  if(small){
    // Follow the train from the horizon to the front of the picture.
    const width=Math.min(1240,a*1845),top=horizon-.352*width/a
    return {w,h,width,left:mix(660,1105,ease(cues.from+1.2,cues.last+.4,t))-(width-1057)*.5,top:top+8*(1-u)}
  }
  const width=Math.min(2500,1390*a)*(1-.045*u)
  const left=mix(-215,-20,u)+(2500-width)*.34
  return {w,h,width,left,top:mix(26,20,u)+(1440-26-width/a)*.3*Number(width/a<1400)}
}

// Sunrise on the left, sunset on the right. The same sun draws every shadow.
export function sunAt(t:number){
  const u=(t-cues.from-.35)/(cues.last+.35-cues.from-.35)
  // It lingers at both horizons and hurries over the middle of the day.
  const height=(u<0||u>1?-.06*Math.min(1,Math.abs(u-.5)*8-4):Math.sin(Math.PI*u)**2.5*54*Math.PI/180)
  const [from,to]=[1190,1905],across=Math.atan((mix(from,to,u)-cx)/focal)
  const high=Math.max(height,.0001)
  return {u,height,x:mix(from,to,u),y:horizon-focal*Math.tan(height)/Math.cos(across),
    // Shadow of a one-metre post, along the ground, towards the lens.
    shadow:[-(S*Math.cos(across)+K*Math.sin(across))/Math.tan(high),-(K*Math.cos(across)-S*Math.sin(across))/Math.tan(high)] as Point}
}
export const daylight=(t:number)=>({
  dawn:1-ease(cues.from+1.6,cues.from+4.5,t),
  dusk:ease(cues.last-3.1,cues.last-.2,t)
})

// The hours run into each other: a colour that changed at one moment would be seen to jump.
export const hour=(a:string,b:string,k:number)=>k<=0?a:k>=1?b:'#'+a.slice(1).match(/../g)!.map((v,i)=>
  Math.round(mix(parseInt(v,16),parseInt(b.slice(1+2*i,3+2*i),16),k)).toString(16).padStart(2,'0')).join('')
function sky(c:C,a:JuneArt,f:Frame,t:number){
  const {dawn,dusk}=daylight(t),l=f.left-2,w=f.width+4
  const low=horizon+34,wide=Math.max(2820,f.width*1.16),tall=wide/3
  const place=(name:'yard-dawn'|'yard-noon'|'yard-dusk',alpha:number,shift:number)=>{
    if(alpha<=0)return
    c.save();c.globalAlpha*=alpha
    const x=mix(-260,-430,shift)
    c.drawImage(source(a[name]),x,low-tall,wide,tall)
    if(f.top<low-tall+2)c.drawImage(source(a[name]),0,0,a[name].width,6,x,f.top-2,wide,low-tall-f.top+4)
    c.restore()
  }
  const u=ease(cues.from-1,cues.last+2,t)
  c.save();c.beginPath();c.rect(l,f.top-2,w,low-f.top+8);c.clip()
  place('yard-noon',1,u)
  place('yard-dawn',dawn,u*1.1);place('yard-dusk',dusk,u*.9)
  const sun=sunAt(t)
  if(sun.y>f.top-420){
    const warm=Math.max(dawn,dusk)
    c.save();c.globalCompositeOperation='screen'
    spot(c,sun.x,sun.y,mix(620,820,warm),mix(330,250,warm),hour('#ffe8a6c4','#ffb566d9',warm),hour('#ffd16a4a','#ff7a3a55',warm),'#ff6a2a00')
    spot(c,sun.x,sun.y,64,64,'#fffbe0','#ffe6a0d0','#ffcf6a00')
    c.restore()
    oval(c,sun.x,sun.y,23,23,hour('#fffdf0','#fff0c0',warm))
  }
  c.restore()
}

// The part of the ground that already has brass rails.
function changed(c:C,f:Frame,t:number,shift=0){
  const xs=[-60,-34,-18,-8,0,own,20,32,48,70,100,150]
  c.moveTo(...project(xs[0],0,Math.max(12-xs[0]*.3,frontAt(xs[0],t)+shift)))
  for(const x of xs.slice(1))c.lineTo(...project(x,0,Math.max(2-x*.27,frontAt(x,t)+shift)))
  c.lineTo(f.left+f.width+4000,horizon-5);c.lineTo(f.left-4000,horizon-5);c.closePath()
}
function ground(c:C,a:JuneArt,f:Frame,t:number){
  const l=f.left-3,top=f.top-3,w=f.width+6,h=bottom(f)-top+3
  // Ink beyond the plate's left edge, beneath the headline.
  c.fillStyle='#14161d';c.fillRect(l,horizon+22,w,Math.max(0,h))
  c.drawImage(source(a.yard),0,150,2560,1290)
  for(const [shift,alpha] of [[0,1],[1.9,.5]]){
    c.save();c.globalAlpha*=alpha
    c.beginPath();c.rect(l,top,w,h);changed(c,f,t,shift);c.clip('evenodd')
    if(shift){c.beginPath();changed(c,f,t,0);c.clip()}
    c.drawImage(source(a['yard-iron']),0,250,2560,1190)
    c.restore()
  }
  // New rails run ahead along the bolt holes. They are the painted ones,
  // uncovered early, so they run into the finished track without a joint.
  c.save();c.beginPath()
  // The further to the right, the more of its side a rail shows the lens.
  for(const r of ahead(f,t))along(c,r,-.16-.008*Math.max(0,trackAt(r.i)),.12)
  c.clip();c.drawImage(source(a.yard),0,150,2560,1290);c.restore()
}
const reach=9.5
type Rail={i:number,side:number,from:number,tip:number}
function ahead(f:Frame,t:number){
  const list:Rail[]=[]
  for(let i=-6;i<=13;i++){
    // Nearer than nine metres is below the picture. A rail ends there until
    // the finished track has come all the way.
    const x=trackAt(i),z=frontAt(x,t),tip=Math.max(tipAt(i,t),(9-x*S)/K)
    if(z+2.6<=tip||depth(x,z)>120)continue
    for(const side of [-1,1]){
      const from=z+2.6,ends=[tip,from].map(z=>project(brassAt(i,side,z),0,z)[0])
      if(Math.max(...ends)>f.left-60&&Math.min(...ends)<f.left+f.width+60)list.push({i,side,from,tip})
    }
  }
  return list
}
export const tipAt=(i:number,t:number)=>frontAt(trackAt(i),t)-reach*(.82+.18*Math.sin(t*3.1+i*2.4))
// The outline of a rail on the ground, between two edges beside its middle.
function along(c:C,{i,side,from,tip}:Rail,left:number,right:number){
  const n=6,at=(k:number,off:number)=>{const z=mix(from,tip,k/n);return project(brassAt(i,side,z)+off,0,z)}
  c.moveTo(...at(0,left))
  for(let k=1;k<=n;k++)c.lineTo(...at(k,left))
  for(let k=n;k>=0;k--)c.lineTo(...at(k,right))
  c.closePath()
}

// At dusk the brass still holds the last light from the horizon.
function gleam(c:C,f:Frame,t:number,dusk:number){
  if(dusk<=0)return
  c.save();c.globalCompositeOperation='screen'
  for(let i=-8;i<=22;i++)for(const side of [-1,1]){
    const x=trackAt(i)+side*gauge/2,z=Math.max(tipAt(i,t),12.4-x*.28)
    const at=(z:number)=>project(brassAt(i,side,z),0,z),[u,v]=at(z),[p,q]=at(230)
    if(u<f.left-30&&p<f.left-30)continue
    c.strokeStyle=tint(c,p,q,u,v,'#ffb26a00','#ffa95ce6','#ffb871b0','#ffc98666')
    c.globalAlpha=dusk*.85;c.lineWidth=Math.min(4.2,1.1+38/depth(x,z))
    c.beginPath();c.moveTo(p,q)
    for(const m of [...marks].reverse())if(m>z)c.lineTo(...at(m))
    c.lineTo(u,v);c.stroke()
  }
  c.restore()
}

// The new rails glow towards their tips, which throw sparks.
function heat(c:C,f:Frame,t:number){
  c.save()
  for(const r of ahead(f,t)){
    const [a,b]=[r.from,r.tip].map(z=>project(brassAt(r.i,r.side,z),0,z))
    c.fillStyle=tint(c,a[0],a[1],b[0],b[1],'#f2b65500','#f2b65500','#f6c06866','#ffdf9bd0','#fffbe6')
    c.beginPath();along(c,r,-.105,.08);c.fill()
  }
  c.restore()
}
function sparks(c:C,f:Frame,t:number){
  c.save();c.lineCap='round'
  for(let i=-6;i<=13;i++){
    const tip=tipAt(i,t),d=depth(trackAt(i),tip)
    if(d<9||d>95)continue
    c.globalAlpha=1
    for(const side of [-1,1]){
      const [u,v]=project(brassAt(i,side,tip),0,tip)
      if(u<f.left-80||u>f.left+f.width+80)continue
      const flick=.72+.28*Math.sin(t*41+i*7+side)
      spot(c,u,v,2300/d*flick,1500/d*flick,'#ffe0a0e8','#ff9a2c8a','#ff6a1000')
      spot(c,u,v,620/d*flick,520/d*flick,'#ffffff','#fff0c0d8','#ffc04a00')
    }
    if(d>62)continue
    for(let n=0;n<26;n++){
      const life=.36+.34*rand(n*17+i*5),q=t*1.0/life+rand(n+i*31),u=q-Math.floor(q),k=Math.floor(q)*13+n*7+i
      const side=rand(k)<.5?-1:1,vx=(rand(k+1)-.5)*5.4,vy=1.9+4.2*rand(k+2),vz=-1.2-4.2*rand(k+3),s=u*life
      const p=(q:number)=>project(brassAt(i,side,tip)+vx*q,Math.max(0,.02+vy*q-4.9*q*q),tip+vz*q)
      const [x0,y0]=p(s),[x1,y1]=p(Math.max(0,s-.06))
      c.globalAlpha=(1-u)**1.2
      for(const [w,ink] of [[118,'#ff8a1f66'],[56,u<.4?'#fff3c0':'#ffb648']] as const){
        c.strokeStyle=ink;c.lineWidth=Math.max(1.3,w/d);c.beginPath();c.moveTo(x1,y1);c.lineTo(x0,y0);c.stroke()
      }
    }
  }
  c.restore()
}

// Signal lamps stand between the tracks in long staggered rows.
const lampHeight=1.95
type Lamp={x:number,z:number,d:number,turn:number}
export const lamps:Lamp[]=[]
for(let i=-14;i<=46;i++)for(let j=0;j<27;j++){
  // Uneven spacing, so the rows never line up into arrows.
  const n=i*61+j*17,x=trackAt(i)+pitch*(i<0?.53:.5),z=7+j*13.6+mod(i*8.7+4*rand(i),13.6)+(j?5*rand(n):0),d=depth(x,z)
  if(z>9&&d>9.4&&d<330&&(d<120||rand(n+5)<.62))lamps.push({x,z,d,turn:turnAt(x,z)})
}
lamps.sort((a,b)=>b.d-a.d)
const masts=[{x:27.2,z:47},{x:38.7,z:88},{x:63.5,z:70},{x:24.5,z:128},{x:96,z:118}].map(m=>({...m,d:depth(m.x,m.z)}))
const glass=['#ff3b24','#45ffd3'] as const

function shade(c:C,x:number,z:number,h:number,r:number,sun:ReturnType<typeof sunAt>){
  if(sun.height<.03)return
  const reach=Math.min(h,15/Math.hypot(...sun.shadow))
  const [a,b]=[project(x-r,0,z),project(x+r,0,z)]
  const [p,q]=[project(x+r+sun.shadow[0]*reach,0,z+sun.shadow[1]*reach),project(x-r+sun.shadow[0]*reach,0,z+sun.shadow[1]*reach)]
  if(depth(x+sun.shadow[0]*reach,z+sun.shadow[1]*reach)<6)return
  c.fillStyle=tint(c,a[0],a[1],p[0],p[1],'#120f1c9c','#120f1c10')
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...p);c.lineTo(...q);c.fill()
}
function lamp(c:C,a:JuneArt,f:Frame,l:Lamp,t:number,dim:number){
  const [u,v]=project(l.x,0,l.z),m=focal/l.d,h=lampHeight*m,w=h*148/420
  if(u<f.left-h||u>f.left+f.width+h||v-h>bottom(f))return
  const since=t-l.turn,go=since>0?1:0
  if(l.d>105){
    // Too far to make out the lamp itself.
    const r=Math.max(1.35,175/l.d)
    c.save();c.globalAlpha=(.62+.3*dim)*ease(345,170,l.d);c.fillStyle=go?'#27d9ac':'#f0402c'
    c.fillRect(u-r*.5,v-h*.75,r,r*1.5)
    c.globalAlpha*=.34;c.fillRect(u-r*.4,v,r*.8,r*2.4)
    c.restore();return
  }
  // The pane goes dark for a moment as the relay drops, then lights green.
  const live=since<-.02?1:since<.07?.12:1
  const flash=pulse(t,l.turn+.17,.12)
  const im=source(a['yard-lamps']),cw=a['yard-lamps'].width/2,ch=a['yard-lamps'].height
  oval(c,u,v-.01*h,.23*h,.05*h,'#0d0b1299')
  c.drawImage(im,go*cw,0,cw,ch,u-w/2,v-h,w,h)
  if(live<1){c.save();c.globalAlpha*=.8;c.fillStyle='#10151d';c.fillRect(u-w*.36,v-h*.71,w*.72,h*.28);c.restore()}
  const tone=glass[go],y=v-.565*h,power=live*(.62+.38*dim+.9*flash)
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha=Math.min(1,power)
  spot(c,u,y,h*(.72+.5*flash),h*(.72+.5*flash),tone+'c0',tone+'3a',tone+'00')
  // Its reflection breaks up over the wet ballast.
  c.globalAlpha=Math.min(1,power*(.5+.35*dim))
  spot(c,u,v+.52*h,h*.15,h*.62,tone+'c8',tone+'48',tone+'00')
  for(let i=0;i<5;i++)spot(c,u+h*.05*Math.sin(t*2.3+i*2+l.x),v+h*(.14+.19*i),h*(.17-.018*i),h*.022,tone+'e0',tone+'00')
  c.restore()
}
function mast(c:C,a:JuneArt,m:{x:number,z:number,d:number},t:number,dim:number,sun:ReturnType<typeof sunAt>){
  const [u,v]=project(m.x,0,m.z),h=14*focal/m.d,im=a['yard-mast'],w=h*im.width/im.height
  shade(c,m.x,m.z,9,.22,sun)
  c.drawImage(source(im),u-w/2,v-h,w,h)
  if(!dim)return
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=dim*(.94+.06*Math.sin(t*3+m.x))
  for(const [dx,dy] of [[0,.055],[-.36,.075],[.36,.075]])spot(c,u+dx*w,v-h*(1-dy),h*.075,h*.075,'#ffe9b4e6','#ffb0424d','#ff8a1d00')
  spot(c,u,v,h*.42,h*.075,'#ffc4675c','#ff9a2f00')
  c.restore()
}

// Every column of the painting lies on a known plane of the train. Move
// the plane along the track and each column lands at its true perspective.
function column(car:Car,u:number){
  const q=(u-cx)/focal,corner=project(car.side,0,near)[0]
  const x=u<=corner?car.side:near*(S+q*K)/(K-q*S)
  return [x,u<=corner?x*(K-q*S)/(S+q*K):near] as const
}
export function carry(car:Car,u:number,v:number,shift:number):Point{
  const [x,z]=column(car,u),k=depth(x,z)/depth(x,z+shift)
  return [project(x,0,z+shift)[0],horizon+(v-horizon)*k]
}
function vehicle(c:C,a:JuneArt,f:Frame,car:Car,nose:number){
  const im=a[car.art],shift=nose-near
  // Leave out the part of a car that has passed under the bridge.
  const right=car.left+im.width,corner=project(car.side,0,near)[0]
  const span=project(car.side,0,nose+car.length)
  if(span[0]>f.left+f.width+40||depth(car.side,nose+car.length)<5)return
  const size=Math.abs(project(car.side,0,Math.max(nose,2))[0]-span[0])
  const n=Math.max(10,Math.min(150,Math.round(size/6)))
  const cuts=Array.from({length:n+1},(_,i)=>mix(car.left,corner,i/n))
  const face=Math.max(3,Math.round(n/6));for(let i=1;i<=face;i++)cuts.push(mix(corner,right,i/face))
  for(let i=0;i<cuts.length-1;i++){
    const u0=cuts[i],u1=cuts[i+1],[x0,z0]=column(car,u0),[x1,z1]=column(car,u1)
    const d0=depth(x0,z0+shift),d1=depth(x1,z1+shift)
    if(d0<4||d1<4)continue
    const k0=depth(x0,z0)/d0,k1=depth(x1,z1)/d1
    const p0=project(x0,0,z0+shift)[0],p1=project(x1,0,z1+shift)[0]
    if(p1<f.left-20||p0>f.left+f.width+20)continue
    // Shear each strip along the middle of the bodywork.
    const m0=horizon+focal*6.9/depth(x0,z0),m1=horizon+focal*6.9/depth(x1,z1)
    const w=u1-u0,ky=(k0+k1)/2,kx=(p1-p0)/w
    const y0=horizon+(m0-horizon)*k0,y1=horizon+(m1-horizon)*k1
    const skew=(y1-y0-ky*(m1-m0))/w
    c.save();c.transform(kx,skew,0,ky,p0-kx*u0,y0-ky*m0-skew*u0)
    // Cut on whole pixels: a sheared strip that starts or ends inside one
    // costs Safari twenty times as much. Its neighbours hide the overlap.
    const from=Math.floor(u0-car.left),to=Math.min(im.width,Math.ceil(u1-car.left+1.6/Math.max(.2,kx)))
    c.drawImage(source(im),from,0,to-from,im.height,car.left+from,car.top,to-from,im.height)
    c.restore()
  }
}
const wheelX=8.86
export const hubs=[6.3,8.62,10.94]
function drivers(c:C,nose:number,t:number){
  const at=(fwd:number,y:number)=>project(wheelX,y,nose+fwd)
  if(depth(wheelX,nose+hubs[0])<6)return
  const angle=mod((t-cues.bar)*cues.speed/radius,TAU),crank=.5
  for(const hub of [...hubs].reverse()){
    const [u,v]=at(hub,radius),[a,b]=at(hub-.1,radius),[p,q]=at(hub,radius-.1)
    c.save();c.transform((a-u)*10,(b-v)*10,(p-u)*10,(q-v)*10,u,v)
    oval(c,0,0,.965,.965,'#17130f');oval(c,0,0,.9,.9,'#0000',0,.12,'#b87f45')
    oval(c,0,0,.955,.955,'#0000',0,.035,'#f0c88a')
    c.save();c.rotate(angle)
    for(let i=0;i<12;i++){c.rotate(TAU/12);c.fillStyle='#8f5e33';c.fillRect(-.036,-.86,.072,.72);c.fillStyle='#dba968';c.fillRect(-.036,-.86,.022,.72)}
    paint(c,'M-.62 .55A.83 .83 0 0 0 .62 .55L.3 .3H-.3Z','#7a4e2c')
    c.restore()
    oval(c,0,0,.25,.25,'#c48a4c',0,.05,'#3a2416');oval(c,0,0,.1,.1,'#3a2416')
    c.restore()
  }
  const pin=(hub:number):Point=>at(hub-crank*Math.cos(angle+TAU/4),radius-crank*Math.sin(angle+TAU/4))
  const m=focal/depth(wheelX,nose+hubs[1])
  const link=1.12,slide=hubs[0]-crank*Math.cos(angle+TAU/4)-Math.sqrt(link**2-(crank*Math.sin(angle+TAU/4))**2)
  for(const [a,b] of [[at(slide,radius),at(hubs[0]-1.82,radius)],[pin(hubs[2]),pin(hubs[0])],[pin(hubs[0]),at(slide,radius)]]){
    for(const [w,ink,dy] of [[.2,'#15110f',0],[.135,'#a9a196',0],[.04,'#f2ead9',-.035]] as const){
      c.strokeStyle=ink;c.lineWidth=w*m;c.lineCap='round'
      c.beginPath();c.moveTo(a[0],a[1]+dy*m);c.lineTo(b[0],b[1]+dy*m);c.stroke()
    }
  }
  for(const hub of hubs){const [u,v]=pin(hub);oval(c,u,v,.1*m,.12*m,'#d7a362',0,.03*m,'#241812')}
}
function smoke(c:C,a:JuneArt,t:number){
  const im=a['yard-steam'],flue=[own,5.05,1.3] as const
  const now=noseAt(t),top=carry(engine,2030,716,now-near),plan=project(flue[0],flue[1],now+flue[2])
  // One puff for every stroke of the pistons.
  for(let i=Math.ceil((t-3.1-cues.bar)/cues.stroke);;i++){
    const born=cues.bar+i*cues.stroke,u=(t-born)/3.1;if(u<0)break
    const s=u*3.1,z=noseAt(born)+flue[2]+.6*s,x=own+(rand(i)-.35)*1.5*u,y=flue[1]+2.1*s-.28*s*s
    const d=depth(x,z);if(d<7)continue
    const hold=(1-u)**5,[gx,gy]=project(x,y,z),px=gx+(top[0]-plan[0])*hold,py=gy+(top[1]-plan[1])*hold,r=(.55+2.7*u**.8+rand(i+9)*.5)*focal/d
    c.save();c.translate(px,py);c.rotate((rand(i+3)-.5)*2.4+u*(rand(i+5)-.5)*1.4)
    c.globalAlpha=.82*ease(0,.07,u)*(1-ease(.32,1,u))
    c.drawImage(source(im),-r*.75,-r*.5,r*1.5,r)
    c.restore()
  }
}
function shadowOfTrain(c:C,nose:number,sun:ReturnType<typeof sunAt>){
  const a=8.75,b=11.65,end=nose+100
  const quad=(p:Point[],fill:C['fillStyle'])=>{c.fillStyle=fill;c.beginPath();p.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));c.fill()}
  const front=Math.max(nose,1)
  quad([project(a-.35,0,front+.2),project(b+.2,0,front),project(b+.2,0,end),project(a-.35,0,end)],'#0b0910c4')
  if(sun.height<.03)return
  const h=Math.min(3.7,9/Math.hypot(...sun.shadow)),[dx,dz]=[sun.shadow[0]*h,sun.shadow[1]*h]
  c.save();c.globalAlpha*=.46*ease(.03,.2,sun.height)
  c.fillStyle='#100d1a';c.beginPath()
  const near=Math.max(front+dz,2)
  for(const [i,p] of [[a,front],[a+dx,near],[b+dx,near],[b,front],[b,end],[a,end],[a+dx,end+dz]].entries()){const q=project(p[0],0,p[1]);if(i)c.lineTo(...q);else c.moveTo(...q)}
  c.fill();c.restore()
}

let train:C|undefined
emptied(()=>{train=undefined},'june')
function consist(c:C,a:JuneArt,f:Frame,t:number,tone:string){
  const nose=noseAt(t),{w,h}=f
  if(train?.canvas.width!==w||train.canvas.height!==h)train=sheet(w,h)
  const layer=train
  layer.save();layer.clearRect(0,0,w,h);lens(layer,f)
  for(const back of [...coaches].reverse())vehicle(layer,a,f,coach,nose+back)
  vehicle(layer,a,f,engine,nose);drivers(layer,nose,t)
  smoke(layer,a,t)
  layer.restore()
  // Tint the painted bodywork with the hour. Its lights are added after.
  layer.save();layer.globalCompositeOperation='source-atop';layer.fillStyle=tone;layer.fillRect(0,0,w,h);layer.restore()
  c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(layer.canvas,0,0);c.restore()
}
function lights(c:C,f:Frame,t:number,dim:number){
  const nose=noseAt(t)
  c.save();c.globalCompositeOperation='screen'
  // Carriage windows, then the headlamp and its light along the track.
  for(const back of coaches)for(let j=0;j<8;j++){
    const z=nose+back+3+j*1.95,d=depth(8.7,z);if(d<6)continue
    const [u,v]=project(8.7,2.85,z);if(u<f.left-50||u>f.left+f.width+1500/d)continue
    c.globalAlpha=.3+.6*dim;spot(c,u,v,1500/d,2100/d,'#ffcf6a8c','#ffa01d00')
  }
  // The coaches are still in the picture when the engine has passed the lens.
  if(nose<2.5){c.restore();return}
  const shift=nose-near,[u,v]=carry(engine,2182,926,shift),m=depth(10.4,near)/depth(10.4,nose)
  c.globalAlpha=.55+.45*dim
  spot(c,u,v,240*m,240*m,'#fff3c6e8','#ffc55a5e','#ff9d2400')
  // It falls fifteen metres ahead, and no nearer than the lens can see.
  const falls=Math.max(nose-15,(7-own*S)/K)
  for(const wide of [1,.72,.46,.24]){
    const [p,q]=[project(own+.7-4.4*wide,0,falls),project(own+.7+4.4*wide,0,falls)]
    c.globalAlpha=.07+.16*dim
    c.fillStyle=tint(c,u,v,(p[0]+q[0])/2,(p[1]+q[1])/2,'#ffe7a4a0','#ffcb6e38','#ffbf5a00')
    c.beginPath();c.moveTo(u,v-9*m);c.lineTo(...q);c.lineTo(...p);c.lineTo(u,v+9*m);c.fill()
  }
  c.restore()
}
function mist(c:C,f:Frame,t:number,amount:number){
  if(amount<=0)return
  c.save()
  c.globalCompositeOperation='screen'
  for(let i=0;i<16;i++){
    const z=24+i*8,x=4+rand(i*3)*66,d=depth(x,z),[u,v]=project(x+1.5*(t-cues.from),.6,z)
    const w=focal*(11+8*rand(i+4))/d
    if(u+w<f.left||u-w>f.left+f.width)continue
    c.globalAlpha=amount*(.3+.16*rand(i+8));spot(c,u,v,w,w*.11,'#c9a6c4a8','#a786b04d','#8a6ea000')
  }
  c.restore()
}

// The footbridge stands beside the lens, so it slides a little faster. Its
// painting is 1440 high. A picture taller than 16:9 gets a larger bridge, so
// that it always stands on the lower edge. The lantern keeps its place.
export function bridgeAt(f:Frame,t:number){
  const small=f.w/f.h<1.12,tall=f.width*f.h/f.w
  const plain=f.width/(small?1180:2560),s=small?plain:Math.max(plain,tall/1440)
  const drift=mix(.032,.006,ease(cues.from,cues.last,t))*f.width
  return {s,x:f.left+(small?.085*f.width-998*s:.004*f.width+998*(plain-s))+drift,
    y:f.top+(small?.735*tall-735*s:(tall-1440*s)*.5)}
}
function bridge(c:C,a:JuneArt,f:Frame,t:number,dim:number){
  const small=f.w/f.h<1.12,green=ease(cues.lamp-.02,cues.lamp+.06,t),flash=pulse(t,cues.lamp+.15,.17)
  const {s,x,y}=bridgeAt(f,t)
  c.save();c.translate(x,y);c.scale(s,s)
  // A phone sees only the lantern and the corner of the handrail.
  if(small)c.drawImage(source(a['yard-bridge']),0,520,720,920,660,520,720,920)
  else c.drawImage(source(a['yard-bridge']),660,-14,720,1454)
  if(green)
    {c.save();c.globalAlpha*=green;c.drawImage(source(a['yard-clear']),890,small?550:541.6,185,383.7);c.restore()}
  if(!small){
    c.fillStyle='#081929';c.fillRect(-900,-900,1566,3400)
    c.fillStyle=tint(c,664,0,900,0,'#081929','#081929c0','#08192900');c.fillRect(664,-900,240,3400)
  }
  c.globalCompositeOperation='screen'
  const tone=green>.5?glass[1]:glass[0],dark=since(t,cues.lamp-.06,cues.lamp+.02)
  c.globalAlpha=(1-dark)*Math.min(1,.7+.2*dim+flash)
  spot(c,998,735,210+190*flash,230+190*flash,tone+'a8',tone+'34',tone+'00')
  c.restore()
}
const since=(t:number,a:number,b:number)=>t>a&&t<b?1:0

export function yard(c:C,w:number,h:number,t:number,low:boolean,a:JuneArt){
  if(low)t=cues.still
  const f=yardCamera(w,h,t),{dawn,dusk}=daylight(t),dim=Math.max(dawn,dusk),sun=sunAt(t)
  c.save();lens(c,f)
  sky(c,a,f,t)
  ground(c,a,f,t)
  // Distant tracks fall back into the haze of the hour.
  c.fillStyle=tint(c,0,horizon-60,0,horizon+330,...['00','5c','00'].map((v,i)=>hour(hour('#ffe3a0'+v,'#ee7f7a'+['00','60','00'][i],dawn),'#d8642b'+['00','38','00'][i],dusk)))
  c.fillRect(f.left-2,horizon-60,f.width+4,390)
  c.save();c.globalCompositeOperation='multiply'
  c.globalAlpha=dawn*.92;c.fillStyle=tint(c,0,horizon-90,0,horizon+1200,'#ffffff','#a27fa6','#85689a','#75608f','#66558a','#5b4a80');if(dawn)c.fillRect(f.left-2,horizon-90,f.width+4,bottom(f)-horizon+94)
  c.globalAlpha=dusk*.95;c.fillStyle=tint(c,0,horizon-90,0,horizon+1200,'#ffffff','#7f6a96','#5a5f9c','#505a9a','#465193','#3d478a');if(dusk)c.fillRect(f.left-2,horizon-90,f.width+4,bottom(f)-horizon+94)
  c.restore()
  gleam(c,f,t,dusk)
  // Low sun along the wet rails and ballast.
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.85-.35*dim
  spot(c,mix(1500,1900,sun.u),horizon+130,1500,520,hour('#ffe08a66','#ff8a4a4a',dim),'#ffc45a22','#ffb04a00')
  c.restore()
  heat(c,f,t)
  mist(c,f,t,dawn+.5*dusk)
  for(const l of lamps)if(l.d<75)shade(c,l.x,l.z,lampHeight,.16,sun)
  const far=[...masts.map(m=>({d:m.d,draw:()=>mast(c,a,m,t,dim,sun)})),...lamps.filter(l=>l.x>own).map(l=>({d:l.d,draw:()=>lamp(c,a,f,l,t,dim)}))].sort((a,b)=>b.d-a.d)
  for(const item of far)item.draw()
  shadowOfTrain(c,noseAt(t),sun)
  const night=[dawn*.40,dusk*.46]
  consist(c,a,f,t,dawn>.01?`rgba(58,30,84,${night[0].toFixed(3)})`:`rgba(22,24,70,${night[1].toFixed(3)})`)
  lights(c,f,t,dim)
  for(const l of lamps)if(l.x<own)lamp(c,a,f,l,t,dim)
  sparks(c,f,t)
  c.restore()
  c.save();lens(c,f);bridge(c,a,f,t,dim);c.restore()
}

// The engine runs under the bridge and its steam comes up through the
// deck. The cloud covers the lens, then clears inside the station.
export function steam(c:C,w:number,h:number,p:number,a:JuneArt,old:()=>void,next:()=>void){
  const full=ease(.3,.46,p)*(1-ease(.5,.72,p))
  if(p<.48)old();else next()
  const im=source(a['yard-steam']),size=Math.max(w,h)
  c.save()
  c.globalAlpha=full;c.fillStyle=tint(c,0,0,0,h,'#5a5b78','#8b8294','#a08c86');c.fillRect(0,0,w,h)
  for(let i=0;i<26;i++){
    const wait=.24*rand(i*3+1),u=(p-wait)/(1-.24*.4-wait*.6);if(u<=0||u>=1)continue
    const x=w*(-.05+1.15*rand(i*7+2))+w*.13*(u-.4),y=h*(1.18-1.12*ease(0,.95,u)*(.62+.6*rand(i*5+3)))
    const r=size*(.24+.62*u)*(.72+.5*rand(i+11))
    c.save();c.translate(x,y);c.rotate((rand(i+21)-.5)*2.6+u*(rand(i+31)-.5))
    c.globalAlpha=ease(0,.2,u)*(1-ease(.5,.98,u))
    c.drawImage(im,-r*.75,-r*.5,r*1.5,r)
    c.restore()
  }
  c.restore()
}
