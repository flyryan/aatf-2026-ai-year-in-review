import {type C,type Point,TAU,sheet,type,paint,oval,tint,pulse,ease,mix,spot} from '../overture/paint.ts'
import {rand,sat} from '../stage/math.ts'
import {cues,leaves,spokenBound} from './timing.ts'
import {type Shot,alpha,amber,at,cream,edge,filament,flare,lens,mint,plane,plate,portrait,view,zoom} from './stage.ts'

const sockets:Point[]=[[715.4,210.7],[740.4,204.6],[766.1,197.3],[793.7,188.9]]
const stock=plane([675,239.6],[846,197.1],[845.5,456],[651,437])
const cache=new Map<number,HTMLCanvasElement>()

// Print each leaf once. The ink and paper then travel on the same
// curved surface as the bottom edge lifts, rolls over and flies off.
function page(day:number){
  let leaf=cache.get(day)
  if(!leaf){
    const c=sheet(640,818)
    const done=day===leaves.length
    c.fillStyle=tint(c,0,110,488,731,'#fff6dd','#fffdf0','#ffefcd','#f9e4bd')
    c.fillRect(0,0,640,818)
    for(let i=0;i<2500;i++){
      c.fillStyle=i%2?'#ab6d3311':'#fffeef56'
      c.fillRect(640*rand(i*74),818*rand(i*3),rand(2*i)*6,rand(9*i)*2)
    }
    const ink=done?'#105c58':'#88362b'
    type(c,!day?'Estimate':done?'With Codex':'Day',320,193,72,'#50362a','700 Gotham','center',536)
    edge(c,[81,239],[556,239],4,'#bc854c')
    type(c,String(!day?5:done?2:day),320,day&&!done?607:554,368,ink,'900 Gotham','center',535)
    if(done||!day)type(c,done?'weeks':'years',320,698,112,ink,'700 Gotham','center')
    else for(let i=1;i<15;i++)oval(c,92+35*(i-1),714,10,10,i<=day?'#286465':'#cca577')
    leaf=c.canvas
    cache.set(day,leaf)
  }
  return leaf
}

export function preparePaper(){
  page(0);page(leaves.length)
}
export function releasePaper(){cache.clear()}

function sheetAt(c:C,index:number,turn:number){
  const im=page(index)
  const roll=ease(0,.91,turn)
  const peel=ease(.31,1,turn)
  const bottom=238*roll,offset=peel*206
  // A circular curl travels up from the free edge. Upper corners stay
  // pinned until the perforation releases.
  const map=(u:number,v:number):Point=>{
    const [x,y]=stock(u,v)
    const z=ease(0,.86,v+.92*turn-.72)
    const arc=Math.sin(Math.PI*v)
    return [
      x-(.53+.47*v)*offset-45*z*roll+16*arc*roll,
      y-48*peel-bottom*v*(1.09+.16*u)-234*z*turn-82*peel*u
    ]
  }
  const count=turn>0?31:22
  c.save()
  const path=new Path2D()
  for(let i=0;i<=count;i++)path.lineTo(...map(0,i/count))
  for(let i=count;i>=0;i--)path.lineTo(...map(1,i/count))
  path.closePath()
  if(turn>0){
    c.save();c.translate(-4,6+15*roll)
    paint(c,path,'#3417043d');c.restore()
  }
  paint(c,path,'#f6e3c1',1,'#866344')
  c.clip(path)
  for(let i=0;i<count;i++){
    const u=i/count,v=(i+1)/count
    const [x,y]=map(0,u),[r,b]=map(1,u),[l,k]=map(0,v),[s,n]=map(1,v)
    c.save()
    const dx=(l-x+s-r)*.5,dy=(k-y+n-b)*.5
    c.transform(r-x,b-y,dx,dy,x,y)
    if(dy>0)c.drawImage(im,0,u*im.height,im.width,im.height/count,-.007,-.09,1.014,1.192)
    else {c.fillStyle=tint(c,0,0,1,0,'#edd8ab','#fff8e5','#f4e4bf');c.fillRect(-.01,-.14,1.02,1.35)}
    c.restore()
  }
  if(turn>0){
    c.fillStyle=tint(c,0,173-235*roll,0,403-235*roll,'#f3be7200','#fffbdf49','#e7a55000','#8752245b')
    c.fillRect(190,-700,800,1300)
  }
  c.restore()
}

function calendarCam(w:number,h:number,t:number){
  const inHall=ease(11.16,13.77,t),out=ease(18.92,21.27,t)
  const f=view(w,h,747,313,751,362,.698,.509,.632)
  return zoom(f,753,320,.86+.18*inHall+.099*ease(13.6,19.1,t),w*((1-inHall)*.12-out*.487))
}
export const almanac:Shot=(c,w,h,t,a,low)=>{
  const f=calendarCam(w,h,t)
  c.save();lens(c,f);plate(c,f,a.calendar)
  for(const [i,[x,y]] of sockets.entries()){
    const on=low?1:ease(cues.workers[i]-.08,cues.workers[i]+.04,t)
    if(on===0)continue
    const key=['#ff7465','#ffca75','#ffed96','#77ffe9'][i]
    alpha(c,on,()=>{
      spot(c,x,y,19,21,key,key+'87',key+'00')
      oval(c,x,y,5,5.8,cream)
      flare(c,x,y,18+16*pulse(t,cues.workers[i],.11),key)
    })
  }
  const n=low?leaves.length:leaves.filter(time=>time<=t).length
  sheetAt(c,n,0)
  if(!low){
    for(let i=n-1;i>=Math.max(0,n-2);i--){
      const roll=sat((t-leaves[i])/.41)
      alpha(c,1-ease(.72,.99,roll),()=>sheetAt(c,i,roll))
    }
    if(n===leaves.length)flare(c,803,403,72,cream,.68*pulse(t,18.08,.28))
  }
  c.restore()
}

function dialCam(w:number,h:number,t:number){
  const arrival=ease(18.82,21.52,t)
  const f=view(w,h,673.4,247,794,414,.693,.503,.633)
  return zoom(f,673.4,247,.885+.173*arrival+.075*ease(21.2,25.5,t)+1.43*ease(24.76,27.24,t),
    w*.464*(1-arrival))
}
const coord=(v:number,r=92):Point=>[r*Math.cos(2.39+4.645*v),r*Math.sin(2.39+4.645*v)]
export function pin(w:number,h:number,t:number){
  const [x,y]=coord(.672,100)
  return at(dialCam(w,h,t),673.4+x,247+y)
}

export const meridian:Shot=(c,w,h,t,a,low)=>{
  const f=dialCam(w,h,t)
  c.save();lens(c,f);plate(c,f,a.ring)
  c.translate(673.4,247)
  const n=spokenBound(t)
  const progress=n/100
  const k=ease(21.08,23.46,t)
  const color=mix(0,1,k)>.99?amber:cream
  oval(c,0,0,111,111,tint(c,-24,-93,30,104,'#102842','#0f1c2f','#090f22'))
  const tip=coord(progress)
  for(let i=0;i<68;i++){
    const ph=rand(i*7+13)
    const [x,y]=coord(ph,rand(i+138)*110)
    oval(c,x,y,.41,.6,'#caedf691')
  }
  c.save();c.lineCap='round'
  for(let i=0;i<=100;i++){
    edge(c,coord(i/100,i%10?99:97),coord(i/100,i%10?102:106),i%10?.7:1.5,
      i/100<=progress?amber:'#85accb8f')
  }
  c.beginPath();c.arc(0,0,92,2.39,7.035)
  c.lineWidth=5.8;c.strokeStyle='#586681';c.stroke()
  filament(c,v=>coord(v),0,progress,amber,3.2,98)
  oval(c,...tip,3.4,3.4,cream)
  flare(c,...tip,18+18*pulse(t,cues.starlight[1],.27)+68*ease(24.87,26.61,t),amber,.91)
  c.restore()
  const [x,y]=coord(.416)
  edge(c,coord(.416,85),coord(.416,105),1.66,cream)
  if(k>.29)alpha(c,ease(.29,.79,k),()=>oval(c,x,y,2.8,2.8,cream))
  alpha(c,1-ease(.01,.31,k),()=>type(c,'Previous bound',0,-25,13.7,mint,'700 Gotham','center',145))
  alpha(c,ease(.32,.78,k),()=>type(c,'Proven minimum',0,-25,13.7,mint,'700 Gotham','center',145))
  type(c,n.toFixed(1)+'%',0,19,41,color,'900 Gotham','center',158)
  edge(c,[-57,34],[57,34],.85,'#98ccb371')
  type(c,'Riemann predicted',0,54,12.3,cream,'600 Gotham','center',133)
  type(c,'100%',0,76,20.6,cream,'700 Gotham','center')
  c.restore()
}
