import {type C,type Point,type as label,ease,mix,TAU,tint,paint,spot,oval,sheet,windowed} from '../overture/paint.ts'
import {cubic,filament,box,mint,cream} from '../august/stage.ts'
import type {Shot} from './art.ts'
import {zoom,scope,at,set,alpha,edge,flecks,rand,star,rem,coin,amber,portrait,sky} from './stage.ts'
import {travel} from './camera.ts'
import {emptied} from '../overture/kept.ts'

const scale=5/3
function academy(w:number,h:number,t:number){
  const f=scope(w,h,668,267,986,552,.685,.508,.59)
  const tilt=ease(124.5,130.6,t)
  return zoom(f,705,230,1.05+.124*ease(123.16,129.58,t),0,-h*.083*tilt)
}
export const doorway=(w:number,h:number,t:number)=>at(academy(w,h,t),425.33*scale,138.42*scale)
const colors=['#fff5cd','#ffdc8b','#c2e9e1']
const glyphs:HTMLCanvasElement[]=[]
emptied(()=>{glyphs.length=0})
function slip(tone:number){
  if(glyphs[tone])return glyphs[tone]
  const p=sheet(176,224)
  paint(p,'M9 6H126L167 47V216H9Z',tint(p,0,0,147,195,'#fffcf2',colors[tone],tone===2?'#61b8b0':'#e3af62'),4,'#754427')
  paint(p,'M125 5L167 47H123Z','#fffbed',3,'#956b42')
  for(let i=0;i<8;i++){
    const top=i===0
    edge(p,[29,46+i*19],[top?78:i===7?96:144,46+i*19],top?8:4,top?'#a44828':'#856644b0')
  }
  return glyphs[tone]=p.canvas
}
function note(c:C,x:number,y:number,r:number,tilt:number,roll:number,tone=0){
  c.save();c.translate(x,y);c.rotate(roll)
  c.scale(Math.cos(tilt),1)
  c.drawImage(slip(tone),-r*.786,-r,1.572*r,2*r)
  c.restore()
}

// Distances in the moving camera's space. The closest sheet climbs
// towards the arch along the same route that the far ones take.
function flight(c:C,t:number){
  const arch:Point=[425.33,138.42]
  const until=ease(123.39,124.69,t)
  const origin:Point=[478,409]
  const point=(p:number)=>p<.5?
    cubic(origin,[625,226],[259,314],[325,218],2*p):
    cubic([325,218],[352,183],[430,196],arch,2*p-1)
  const head=Math.min(1,until*1.03)
  filament(c,point,.02,head,'#ffa73f',1.03,272)
  for(let i=102;i>=0;i--){
    const born=122.65+i*.0487
    const p=(t-born)/(2.08+.19*rand(i*9+1))
    if(p<0||p>1)continue
    const [x,y]=point(p)
    const twist=TAU*rand(i+7)+p*7.3
    const amp=(1-p)*54*(.33+rand(i*71))
    const X=x+Math.sin(twist)*amp,Y=y+Math.cos(twist)*amp*.61
    const r=(3+28*(1-p)**2)*(.78+.54*rand(i*810))
    const wave=t*4.3+i*.9
    if(r>8)spot(c,X,Y,r*2,r*2,'#ffbf7247','#ff970500')
    const phase=windowed(p,0,.07,.947,.999)
    alpha(c,phase,()=>{
      note(c,X,Y,r,twist+.32*Math.sin(wave),Math.sin(wave*.8)*.78+p*.9,i%3)
      if(i%4===1)star(c,X,Y-r*.75,r*.39)
    })
  }
  alpha(c,ease(124.32,126.26,t),()=>{
    c.globalCompositeOperation='lighter'
    spot(c,...arch,60,56,'#ffed9d85','#ffad362b','#ff8c0400')
    star(c,...arch,3.88+1.5*Math.sin(t*3.4))
    for(const [x,y] of [[413,54],[364,78],[475,120],[395,86],[364,128],[324,112]]){
      star(c,x,y,1.6*(1+Math.sin(x+2.7*t)))
    }
  })
}

export const count=725,team=32*32
const seeds=Array.from({length:team},(_,i)=>({
  theta:i*2.39996323,dist:Math.sqrt(i/count),
  gx:(i%32-15.5)/32,gy:(Math.floor(i/32)-15.5)/32,
  hash:rand(i*710+7),orbit:rand(i*891+3)
}))
const bank=(w:number,h:number):Point=>[w*(portrait(w,h)?.5:.709),h*(portrait(w,h)?.636:.52)]
// The coin starts above the picture, however tall that is. `above` is how far the
// top edge is from the middle of the bill. The end of the fall is always the same.
function coinAt(t:number,above:number){
  const landed=ease(129.72,130.34,t),higher=Math.max(0,above-343)
  return (1-landed)*-413-higher*(1-ease(129.72,130.2,t))-29*Math.sin(ease(130.34,130.84,t)*Math.PI)
}
function sunburst(c:C,t:number,above:number){
  const fly=ease(128.28,130.32,t),open=ease(130.78,134.78,t)
  const turn=ease(135.68,137.33,t)
  const t1=t-130
  const spin=.12*t1+.22*open+.61*turn
  const k=1+.14*open+turn*.68
  c.save();c.scale(k,k)
  const x=mix(-543,0,fly)
  const y=mix(507,0,fly)-132*Math.sin(fly*Math.PI)
  // The first bill is one of the 725. It comes out of the stream
  // before the camera pulls back to see the whole spiral.
  const opening=ease(130.98,132.88,t)
  if(t<137.44)alpha(c,1-turn,()=>{
    const radius=mix(149,5.88,opening)
    spot(c,x,y,316,316,'#d39a444d','#e77a0e00')
    note(c,x,y,radius,2.81*(1-fly),-.46*(1-fly)+.108*Math.sin(t*1.8))
  })
  const n=Math.min(count-1,Math.ceil((count-1)*ease(130.96,134.36,t)**1.77))
  c.save()
  c.rotate(spin)
  for(let i=n;i>0;i--){
    const {theta,dist,hash}=seeds[i]
    const a=theta-.7*(1-open)
    const born=130.96+3.16*dist
    const shake=1-ease(born,born+.67,t)
    const flight=turn*(.77+.21*hash)
    const r=dist*211+shake*268+flight*(457*hash+102)
    const X=r*Math.cos(a+shake*1.31-flight),Y=r*Math.sin(a+shake*1.31-flight)
    const opacity=(1-shake)*(1-turn)
    if(opacity<.003)continue
    c.globalAlpha=opacity*(1-ease(136.44,137.38,t))
    note(c,X,Y,5.95+14*shake+11*flight,shake*4.57+.29*Math.cos(t*2+theta),
      a+1.53+shake*.76,i%7===0?2:i%3?0:1)
    if(i%19===0&&opacity>.38)star(c,X,Y,1.68*(1+Math.sin(i+t*4)))
  }
  c.restore()
  const landed=ease(129.72,130.34,t)
  if(landed>0){
    const flip=3.95*(1-landed)+3.11*turn
    c.save();c.translate(0,coinAt(t,above))
    c.scale(Math.max(.064,Math.abs(Math.cos(flip))),1)
    const r=58-28*opening+213*turn
    spot(c,0,0,r*1.4,r*1.4,'#492000d3','#57290b00')
    coin(c,0,0,r)
    label(c,'$',0,r*.4,r*1.1,'#95571f','900 Gotham','center')
    label(c,'$',0,r*.37,r*1.1,'#fff1a8','900 Gotham','center')
    c.restore()
  }
  c.restore()
}

function rebuild(c:C,t:number){
  // The coin has to be out of the way first.
  const reveal=ease(137.24,137.62,t)
  if(!reveal)return
  const finish=ease(144.25,145.82,t)
  const f=ease(137.64,141.33,t)
  const grid=281+f*26
  // The square is 32 by 32. No fractional agents or dummy positions.
  // The scores are independent of population, on equal-length rails.
  c.save()
  c.translate(0,-62+62*finish)
  c.rotate(-.065+.071*f+.32*finish)
  const spread=1-ease(137.65,139.52,t)
  c.save()
  c.globalAlpha*=reveal*(1-finish)
  note(c,seeds[0].gx*grid*(1-spread),seeds[0].gy*grid*(1-spread),81*spread+4.83,1.62*(1-reveal),.093*(1-f))
  c.restore()
  for(let i=1;i<team;i++){
    const {gx,gy,orbit,hash}=seeds[i]
    const stagger=Math.hypot(gx,gy)*3.44+.29*hash
    const u=ease(137.49+stagger,138.88+stagger,t)
    if(u===0)continue
    const d=(1-u)*.92
    const theta=1.23*d+2.16*finish
    const co=Math.cos(theta),si=Math.sin(theta)
    const r=grid*u*(1+finish*(1+orbit))
    const x=(gx*co-gy*si)*r,y=(gx*si+gy*co)*r
    const before=c.globalAlpha
    c.globalAlpha*=u*reveal*(1-finish)
    note(c,x,y,4.69+9*d+finish*18,d*5.4+.17*Math.sin(t*3+hash*7),d*(hash-.5)+finish*4.33,
      (hash+orbit*.32>1)?1:2)
    c.globalAlpha=before
  }
  c.restore()
  c.save();c.globalAlpha*=reveal*(1-ease(144,144.45,t));c.translate(0,4)
  const rise=ease(137.73,139.12,t)
  for(const [step,value,title,fill] of [
    [rise,.3389,'1 agent',cream],
    [ease(140.05,142.24,t),.5506,'1,024 agents',amber]
  ] as const){
    const y=title==='1 agent'?140:200
    const x=-205,track=410
    label(c,title,x,y,27,cream,'700 Gotham')
    // The number counts with its bar.
    alpha(c,ease(0,.16,step),()=>label(c,(100*value*step).toFixed(1)+'%',-x,y,32,fill,'900 Gotham','right'))
    box(c,x,y+9,track,6,3,'#dfefed44')
    if(step){
      box(c,x,y+9,step*value*track,6,3,fill)
      star(c,x+step*value*track,y+12,6*Math.sin(Math.PI*step))
    }
  }
  c.restore()
}

export const library:Shot=(c,w,h,t,a)=>{
  const f=academy(w,h,t)
  set(c,f,a.school);c.scale(scale,scale)
  flecks(c,t,399,156,362,356,89)
  if(t<130.69)flight(c,t)
  c.restore()
  const [x,y]=bank(w,h)
  const close=ease(128.39,130.44,t)
  if(close===0)return
  alpha(c,close,()=>{
    c.fillStyle=tint(c,x,0,x,h,sky,'#122837',sky)
    c.fillRect(0,0,w,h)
    spot(c,x,y,w*.51,h*.56,'#21637459','#17314400')
  })
  const k=portrait(w,h)?Math.min(.00176*w,.000891*h):Math.min(.001005*w,.00152*h)
  c.save();c.translate(x,y);c.scale(k,k)
  flecks(c,t,0,0,681,688,116)
  if(t<137.69)alpha(c,1-ease(136.44,137.38,t),()=>sunburst(c,t,y/k))
  if(t>137.24)rebuild(c,t)
  c.restore()
}
export {bank}
