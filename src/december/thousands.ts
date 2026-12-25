import {type C,type Set,type Point,cover,rect,line,oval,spot,sheet,pen,rand,dissolve,mix,tint,ease,
  sat,mod,pulse,halo,track,sparkle,windowed,brass,focus,text,paint,edge} from './stage.ts'
import {offices,storeys} from './windows.ts'
import {source} from '../overture/plates.ts'
import {emptied} from '../overture/kept.ts'

// White is a hand, gold and cyan are the agents. In January nothing runs
// unless the cursor comes to it. In December the same five windows are five
// of 43,000, and the cursor is still at its five.
const beat=.4
export const cues={
  // The hand reaches the five terminals, each time a little faster, and
  // afterwards goes on at every beat. A terminal runs until it needs him.
  touches:[[.4,0],[1.2,1],[1.8,2],[2.4,3],[2.8,4],
    ...Array.from({length:21},(_,i)=>[3.2+i*beat,i%5])] as [time:number,terminal:number][],
  stops:[1.35,2.1,2.65,3.15,3.6],
  back:3.2,
  // His neighbours, his tower, the first towers past us, the next, all of
  // them, and then the traffic between them.
  answers:[3.2,4,4.8,5.6,6.4,7.2],
  white:[7.2,8,8.8],
  waves:[8,9,9.8,10.6],
  dive:9.5
}
const ran=.9
export function working(i:number,t:number){
  const n=cues.touches.findLastIndex(([at,k])=>k===i&&at-.03<=t)
  if(n<0)return {on:i?0:windowed(t,-.02,.12,.19,.33),since:t-.4,waited:i?.6:sat(t-.25)}
  const [at]=cues.touches[n],stop=cues.stops[n]??at+ran
  return {on:ease(at-.03,at+.05,t)*(1-ease(stop,stop+.15,t)),since:t-at,waited:Math.max(0,t-stop)}
}

// The towers of December 15 in real space. Units are those of windows.ts: a
// window every ten, a facade 200 wide with its lights from 0 to 500. Z runs
// away from the viewer. The boulevard in front of the main tower stays clear.
const F=1000,cell=10,deep=170,pitch=300,street=760
const plan:[z:number,columns:number[],roof:number][]=[
  [840,[-2,1,3],-262],[560,[-4,-3,-2,-1,0,1,2,3],-176],[280,[-4,-3,-2,-1,0,1,2,3],-92],
  [0,[-4,-3,-2,-1,0,1,2,3],24],[-280,[-3,-2,-1,1,2,3],76],[-560,[-3,-2,-1,1,2,3],128],[-840,[-2,-1,1,2],190]
]
export const skyline=plan.flatMap(([z,columns,roof],row)=>columns.map(i=>{
  const seed=171*(row+1)+i,main=row===3&&!i
  return {x:main?0:i*pitch+(rand(seed+5)-.5)*46,y:main?0:roof+(rand(seed+32)-.5)*128,z:main?0:z+(rand(seed+9)-.5)*70,
    row,seed,main,cool:rand(seed*7)>.62&&!main}
}))
export type Tower=typeof skyline[number]
const crown=(r:Tower)=>r.main?58:23+32*rand(r.seed+1)
const mast=(r:Tower)=>-crown(r)-(r.seed%2||r.main?28:r.seed%3===1?38:5)

// His five windows: floor 3 of the main tower, columns 8 to 12. The one in the
// middle is the window that December 15 began with.
const first=8,floor=3
const middle:Point=[5.8,34]
const paneAt=(i:number,j:number):Point=>[-100+i*cell+2.2,j*cell+1.15]
const cardW=7.2,cardH=cardW*.8

export function closeUp(w:number,h:number,t:number){
  const {x,y,k,tall}=focus(w,h),rest=k*(tall?15:17.2)
  // Still coming nearer when the scene before hands over, then at rest.
  const s=rest*(t<0?.8*Math.exp(.8*t):Math.exp(-.2231*Math.exp(-3.585*t)))
  return {x:x-middle[0]*s,y:y-middle[1]*s,s}
}
// The white light of the scene before, straight up the front of the dark tower
// and into the first of the five.
export function lightIn(w:number,h:number,t:number){
  const v=closeUp(w,h,t),[x,y]=paneAt(first,floor)
  const below=t<0?-(t*31+13*t*t):0
  return {x:v.x+(x+cardW/2)*v.s,y:v.y+(y+cardH/2+below)*v.s,halo:v.s*3.4,core:v.s*.42}
}

// From 9.5 on we fly into the city, and through the cut.
const rushing=1.7,far=3600
export const travelled=(t:number)=>t<=cues.dive?0:far*((t-cues.dive)/rushing)**2.7
export const speed=(t:number)=>t<=cues.dive?0:2.7*far/rushing*((t-cues.dive)/rushing)**1.7
export function lens(w:number,h:number,t:number){
  const {x,y,k,tall}=focus(w,h),f=F*k
  const near=f/closeUp(w,h,t).s,start=Math.log(F/(tall?15:17.2)),city=Math.log(tall?1280:1130),end=Math.log(tall?2230:2020)
  const back=track(t,[[cues.back,start],[4,start+.72,1.32],[5.05,start+2.2,1.3],[6.3,city,.32],[9.5,end,.12],[10.1,end+.035]])
  const d=(t<cues.back?near:Math.exp(back))-travelled(t)
  const dive=ease(cues.dive,10.7,t)
  const cx=track(t,[[cues.back,middle[0]],[6.6,0]])+150*dive
  const cy=mix(track(t,[[cues.back,middle[1]],[4.5,16,-70],[6.3,tall?-560:-390,-150],[9.5,tall?-930:-660,-70],[10.1,tall?-950:-680]]),40,dive)
  const vy=mix(track(t,[[cues.back,y],[6.4,h*(tall?.175:.19),-h*.02],[9.5,h*(tall?.14:.165)]]),y,dive)
  const at=([p,q,z]:Vec):[x:number,y:number,s:number]=>{const s=f/Math.max(6,z+d);return [x+(p-cx)*s,vy+(q-cy)*s,s]}
  const ground=(z:number)=>vy+(street-cy)*f/Math.max(6,z+d)
  return {w,h,k,tall,d,cx,cy,x,y:vy,f,at,ground}
}
type Lens=ReturnType<typeof lens>
type Vec=[x:number,y:number,z:number]

// ------------------------------------------------------------------ windows
// Ten by ten windows on a sheet, each one a terminal at work, in a few versions
// and phases. Every tower is laid out from them, at every distance.
const versions=3,phases=4,sizes=[48,34,24,17,12,8,6,4]
const gold=[['#ffe9ac','#fbb755'],['#fdcf80','#dd9340'],['#41301f','#2b2320']]
const cyan=[['#cdf6ef','#67d4de'],['#8edce0','#429fb0'],['#1c3f4c','#152c3a']]
function frame(c:C,i:number,j:number,seed:number,close:boolean){
  const x=i*cell,y=j*cell
  c.fillStyle='#0f182a';c.fillRect(x,y,cell+.1,cell+.1)
  rect(c,x,y,1.1,cell+.1,0,i%5?'#a87a4a':'#dcb76f')
  rect(c,x+1.1,y,.7,cell+.1,0,'#0c1424')
  rect(c,x+2,y+.75,7.7,8.55,.3,'#080d1b')
  rect(c,x+2.2,y+1,7.3,8.1,.2,tint(c,x,y,x+4,y+9,'#26405a','#152338','#0c1829'))
  if(rand(seed*7)>.4)rect(c,x+2.2,y+1,7.3,1+rand(seed*3)*4.6,0,'#7c99ab1c')
  rect(c,x+1.9,y+9.35,8.1,.4,0,'#c2965c')
  if(j%5===0)rect(c,x,y,cell,.6,0,'#a88758')
  // Snow has settled on every ledge.
  if(close)paint(c,'M'+(x+2)+' '+(y+9.42)+'q1.1 -.72 2.4 -.5t2.4 .1 2.8 .42z','#dbe6f2')
  else rect(c,x+2,y+9.1,7.8,.34,0,'#b9c9db')
}
function lines(c:C,x:number,y:number,seed:number,ink:string,n=4){
  // One terminal of the opening, 60 by 48, without a number.
  c.save();c.translate(x,y);c.scale(cardW/60,cardW/60)
  paint(c,'M8 10 l6 5 -6 5 M18 20 h7',null,2.3,ink)
  c.fillStyle=ink
  for(let i=0;i<n;i++)c.fillRect(8,26+5.4*i,11+rand(seed+i*37)*33,2.1)
  c.restore()
}
function desk(c:C,x:number,y:number,light:string,a=.62){
  // What it lights: the desk under it.
  dissolve(c,a,()=>rect(c,x-.05,y+cardH+.35,cardW+.1,1.75,.1,tint(c,0,y+cardH,0,y+cardH+2.1,light,light+'00')))
}
// How brightly a window burns: the same at every distance, and it stays so. Now
// and then one is dark; close by, among his neighbours, not a single one.
function glow(seed:number,close:boolean){
  const u=rand(rand(seed*13)*997)
  return u<.6?0:close||u<.945?1:2
}
function terminal(c:C,i:number,j:number,seed:number,cool:boolean,phase:number,close:boolean){
  const [x,y]=[i*cell+2.2,j*cell+1.15],[a,b]=(cool?cyan:gold)[glow(seed,close)]
  desk(c,x,y,b)
  rect(c,x,y,cardW,cardH,.12,tint(c,0,y,0,y+cardH,a,b),close?.12:0,'#ffe9ad')
  lines(c,x,y,seed*3+phase*(seed%3+1)*17,cool?'#0d4552':'#693a14')
}
// From across the city a window is a light and what it throws on its wall.
function lamp(c:C,i:number,j:number,seed:number,kind:Kind,phase:number,size:number){
  const x=i*cell,y=j*cell
  c.fillStyle='#0c1424';c.fillRect(x,y,cell+.1,cell+.1)
  c.fillStyle=i%5?'#4a3a30':'#8a6a44';c.fillRect(x,y,.9,cell+.1)
  if(j%5===0){c.fillStyle='#6d5a48';c.fillRect(x,y,cell+.1,.8)}
  if(kind==='dark'){c.fillStyle='#1a2b44';c.fillRect(x+2,y+1,7.4,7.4);return}
  const cool=kind==='cyan',[a,b]=(cool?cyan:gold)[glow(seed,false)]
  c.fillStyle=b;c.globalAlpha=.2;c.fillRect(x+.9,y+.2,9.1,9.6)
  c.globalAlpha=1;c.fillStyle=tint(c,0,y+1,0,y+8,a,b);c.fillRect(x+2.1,y+1.2,7.1,6.2)
  if(size>12){c.fillStyle=cool?'#0d4552':'#693a14';c.globalAlpha=.5
    for(let n=0;n<3;n++)c.fillRect(x+3,y+2.6+1.5*n,1.6+rand(seed*3+phase*(seed%3+1)*17+n*37)*3.6,.6)
    c.globalAlpha=1}
}
type Kind='dark'|'gold'|'cyan'
const store=new Map<string,HTMLCanvasElement>()
function block(kind:Kind,v:number,p:number,size:number):HTMLCanvasElement{
  if(size<=12)p=0
  const key=kind+v+'/'+p+'/'+size,known=store.get(key)
  if(known)return known
  let made:HTMLCanvasElement
  if(size<sizes[0]){
    const q=sheet(size*10,size*10)
    q.scale(size/cell,size/cell)
    for(let j=0;j<10;j++)for(let i=0;i<10;i++)lamp(q,i,j,v*1009+i*113+j*367+19,kind,p,size)
    made=q.canvas
  }else{
    const close=size>sizes[0],n=close?5:10,q=sheet(size*n,size*n)
    q.scale(size/cell,size/cell)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const seed=v*1009+i*113+j*367+19
      frame(q,i,j,seed,close)
      if(kind!=='dark')terminal(q,i,j,seed,kind==='cyan',p,close)
    }
    made=q.canvas
  }
  store.set(key,made)
  return made
}
// The foot of a tower: a lit arcade behind drifts of snow, 200 by 210.
function foot(cool:boolean):HTMLCanvasElement{
  const key='foot'+cool,known=store.get(key)
  if(known)return known
  const q=sheet(400,420),light=cool?['#d6fbf3','#5fc3cf','#1d4556']:['#ffeab4','#e79a45','#5a3527']
  q.scale(2,2)
  rect(q,0,0,200,8,0,brass(q,0,8));rect(q,0,8,200,5,0,'#0a1220')
  for(let i=0;i<6;i++){
    const x=9+31.5*i
    const arch=new Path2D('M'+x+' 210V44a11.5 11.5 0 0 1 23 0V210Z')
    paint(q,arch,tint(q,0,34,0,210,...light),2.4,'#0d1626')
    line(q,[x+11.5,33],[x+11.5,210],1.6,'#1a2234')
    for(let y=62;y<205;y+=26)line(q,[x,y],[x+23,y],1.3,'#1a223499')
    line(q,[x+27.3,16],[x+27.3,210],3,'#8a6844')
  }
  paint(q,'M0 210V199q22 -9 46 -3t52 0t50 -1t52 2V210Z','#dbe5f1')
  store.set(key,q.canvas)
  return q.canvas
}
const near=144
// Everything the scene needs, in small steps, so that the scene before it
// never has to wait. A jump makes the rest on the spot.
function* work():Generator<void>{
  for(const v of [0,1]){block('dark',v,0,near);yield}
  for(let p=0;p<phases;p++){block('gold',0,p,near);yield}
  foot(true);foot(false);yield
  for(const kind of ['gold','cyan'] as const)for(let v=0;v<versions;v++)for(const size of sizes)
    for(let p=0;p<(size>12?phases:1);p++){block(kind,v,p,size);if(size>12)yield}
}
let working_:Generator<void>|undefined,done=false
export function furnish(){
  if(done)return
  working_??=work()
  done=!!working_.next().done
}
export function clearOut(){
  if(!done&&!working_)return
  store.clear();shutter=undefined;working_=undefined;done=false
}
emptied(clearOut)
const step=(t:number,seed:number)=>mod(Math.floor(t*4.6+rand(seed)*phases*3),phases)

// ------------------------------------------------------------------- towers
function front(c:C,v:Lens,r:Tower,t:number,x:number,y:number,s:number){
  const want=s*cell*.68,size=sizes.findLast(n=>n>=want)??sizes[0]
  const kind:Kind=r.cool?'cyan':'gold',W=100*s
  for(let b=0;b<5;b++)for(let a=0;a<2;a++){
    const px=x+(a-1)*W,py=y+b*W
    if(px>v.w||px+W<0||py>v.h||py+W<0)continue
    const seed=r.seed*7+a*3+b*11
    c.drawImage(block(kind,Math.floor(rand(seed)*versions),step(t,seed),size),px,py,W+.6,W+.6)
  }
}
// Work comes nearer from all sides, window by window, and stops at the five.
export function litAt(i:number,j:number){
  const r=Math.hypot(i-10,(j-floor)*1.25)
  return Math.max(3.12,3.98-.115*r-.2*rand(i*31+j*17))
}
const his=(i:number,j:number)=>j===floor&&i>=first&&i<first+5
function closeFront(c:C,v:Lens,t:number,x:number,y:number,s:number){
  const S=cell*s,i0=Math.max(0,Math.floor((-x)/S+10)),i1=Math.min(offices-1,Math.floor((v.w-x)/S+10))
  const j0=Math.max(0,Math.floor(-y/S)),j1=Math.min(storeys-1,Math.floor((v.h-y)/S))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const px=x+(i-10)*S,py=y+j*S,lit=his(i,j)?0:ease(litAt(i,j)-.03,litAt(i,j)+.1,t),q=i%5*near,o=j%5*near
    if(lit<1)c.drawImage(block('dark',(i+j)%2,0,near),q,o,near,near,px,py,S+.6,S+.6)
    if(lit>0)dissolve(c,lit,()=>c.drawImage(block('gold',0,step(t,i*7+j*53),near),q,o,near,near,px,py,S+.6,S+.6))
  }
}
function tower(c:C,v:Lens,r:Tower,t:number,heat:number){
  const zf=Math.max(r.z,-v.d+14),behind=r.z+deep
  if(behind+v.d<30)return
  const [x,y,s]=v.at([r.x,r.y,r.z]),there=r.z+v.d>10
  const [bx,by,bs]=v.at([r.x,r.y,behind])
  const side=v.cx<r.x?-1:1
  const [fx,fy,fs]=v.at([r.x+side*100,r.y,zf]),ex=bx+side*100*bs
  const away=(p:number,q:number)=>Math.max(p,q)<-20||Math.min(p,q)>v.w+20
  // The flank, with a line of light for every fourth floor. In the dive these
  // lines become the first streaks.
  if(!away(fx,ex)&&Math.abs(fx-ex)>.4){
    pen(c,[[fx,fy],[ex,by],[ex,v.ground(behind)],[fx,v.ground(zf)]],tint(c,fx,0,ex,0,'#0e1829','#1a2d45'))
    const a=ease(.6,5,Math.abs(fx-ex)/v.k)*(.2+.62*ease(9.7,10.7,t))
    c.save();c.globalAlpha*=a;c.lineCap='butt'
    const n=v.d<900||t>9.6?2:4
    for(let j=1;j<storeys;j+=n){
      const q=j*cell+4,p0=fy+q*fs,p1=by+q*bs
      if(Math.max(p0,p1)<0||Math.min(p0,p1)>v.h)continue
      line(c,[fx,p0],[ex,p1],Math.min(3.4*v.k,Math.max(.5,2.1*bs)),rand(r.seed+j)>.3?r.cool?'#5cbac8':'#d69a4c':'#3a4a5c')
    }
    c.restore()
  }
  if(!there)return
  const l=x-100*s,W=200*s
  if(l>v.w+40*s||l+W<-40*s)return
  if(v.cy<r.y){
    // Snow on the roof, blue in the night, warm along the edge.
    const [lx,ly,ls]=[bx-100*bs,by,bs]
    pen(c,[[l,y],[l+W,y],[lx+200*ls,ly],[lx,ly]],tint(c,0,y,0,ly,'#c9d3e2','#8fa6c4','#6d86aa'),Math.min(1.4*v.k,1.2*s),'#2a3a55')
  }
  roof(c,v,r)
  // The wall down to the street, its arcade, and their light on the snow.
  const low=v.ground(r.z)
  if(low>y+500*s&&y+500*s<v.h){
    const [gx,gy,gs]=v.at([r.x,street,r.z-34])
    dissolve(c,.5,()=>halo(c,gx,gy,170*gs,Math.max(8*gs,v.ground(r.z-90)-v.ground(r.z+20)),r.cool?'cyan':'gold'))
    rect(c,l,y+500*s,W,low-y-500*s,0,tint(c,0,y+500*s,0,low,'#101b2e','#2a2a3a'))
    c.drawImage(foot(r.cool),l,low-210*s,W,210*s)
  }
  // From his neighbours to one of 43 fronts, without a jump.
  const near=r.main&&t<cues.dive?ease(34,62,s*cell/v.k*(v.tall?1.15:1)):0
  if(near<1)front(c,v,r,t,x,y,s)
  if(near>0)dissolve(c,near,()=>closeFront(c,v,t,x,y,s))
  // The light thins out towards the street.
  if(s*200>30*v.k)rect(c,l,y,W,501*s,0,tint(c,0,y+60*s,0,y+500*s,'#0b162a00','#0b162a59','#0b162ac8'))
  if(heat>0){
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=heat*.42
    front(c,v,r,t,x,y,s);c.restore()
  }
  rect(c,l-5*s,y-9*s,W+10*s,9*s,s,brass(c,y-10*s,y+2*s),Math.min(2,.9*s),'#242026')
  rect(c,l-5*s,y-11.4*s,W+10*s,3.2*s,1.4*s,'#e6eef7')
}
function roof(c:C,v:Lens,r:Tower){
  const [x,y,s]=v.at([r.x,r.y,r.z+deep*.42]),high=crown(r)
  if(y-(high+40)*s>v.h||y<-60*s)return
  c.save();c.translate(x,y);c.scale(s,s)
  const cap=tint(c,0,-high,0,0,'#25404d','#31495a','#101d33'),snow='#dfe8f3'
  spot(c,6,2,104,17,'#0a142a9c','#0a142a00')
  rect(c,-84,-13,168,13,1,'#22324a',1.6,edge);rect(c,-86,-16,172,4,2,snow)
  rect(c,-64,-high,128,high-10,1,cap,1.8,edge)
  const warm=r.cool?['#2f8f9d','#8ee6e0']:['#a8622a','#ffd38a']
  for(let i=-4;i<=4;i++)line(c,[i*12,-high+7],[i*12,-13],4.4,i%2?warm[0]:warm[1])
  rect(c,-68,-high-3.4,136,5,2,snow)
  if(r.seed%3===1)for(let i=0;i<3;i++){
    rect(c,-43+i*11,-high-13-i*12,86-i*22,12,0,cap,1,'#e3ac6e')
    rect(c,-44+i*11,-high-15-i*12,88-i*22,3,1,snow)
  }
  if(r.seed%5<2)for(const i of [-1,1])pen(c,[[i*61,-high],[i*72,-12],[i*48,-12]],'#a98a5d',1,edge)
  const top=mast(r)
  if(r.seed%2||r.main)line(c,[0,top],[0,-high],2.2,'#a99577')
  oval(c,0,top,2.4,2.4,'#ffa474');halo(c,0,top,13,13,'rose')
  c.restore()
}

// ------------------------------------------------------------------- lights
export type Flight={from:Vec,to:Vec,start:number,end:number,kind:'gold'|'cyan'|'white',near:boolean,cool?:boolean}
const ends=(r:Tower,n:number):Vec=>n?[r.x-100+cell*(1+Math.floor(rand(r.seed*3+n*29)*18))+5.8,r.y+cell*Math.floor(rand(r.seed+n*47)*[9,24][n%2])+4,r.z]
  :[r.x,r.y+mast(r),r.z+deep*.42]
const points=skyline.flatMap(r=>[0,1,2,3,4,5,6].map(n=>({r,n,at:ends(r,n)})))
// What each tower covers of the picture behind it, wall, roof and crown. From
// above, the roof behind the edge and the crown on it cover more than the wall.
const covers=new WeakMap<Lens,{r:Tower,box:[left:number,right:number,top:number][]}[]>()
function covered(v:Lens){
  let list=covers.get(v)
  if(!list)covers.set(v,list=skyline.filter(r=>r.z+v.d>=14).map(r=>({r,box:([[r.y-12,0,104],[r.y,deep,102],[r.y-crown(r)-(r.seed%3===1?42:6),deep*.42,72]] as const).map(([y,z,half])=>{
    const [px,py,s]=v.at([r.x,y,r.z+z])
    return [px-half*s,px+half*s,py]
  })})))
  return list
}
// Is this point in the open part of the picture, with nothing in front of it?
export function seen(v:Lens,[x,y,z]:Vec,own?:Tower){
  if(z+v.d<40)return false
  const [px,py]=v.at([x,y,z]),[l,top]=v.tall?[.04,.235]:[.445,.09]
  if(px<v.w*l||px>v.w*.975||py<v.h*top||py>v.h*.965)return false
  return !covered(v).some(({r,box})=>r!==own&&r.z<z-1&&box.some(b=>px>b[0]&&px<b[1]&&py>b[2]))
}
let route:{key:string,list:Flight[]}|undefined
export function flights(w:number,h:number):Flight[]{
  const key=w+'x'+h
  if(route?.key===key)return route.list
  const list:Flight[]=[]
  // On his own tower: a light lands, that window starts, and it sends the next.
  let n=0
  for(let i=0;i<46;i++){
    const start=3.16+i*.052,a=10+(rand(i*7+2)-.5)*(9+i*.24),b=Math.max(0,floor+(rand(i*11+5)-.4)*(6+i*.4))
    const to:Vec=[-100+cell*Math.round(sat(a/19)*19)+5.8,cell*Math.round(b)+4,0]
    if(his(Math.round((to[0]+94.2)/cell),Math.round((to[1]-4)/cell)))continue
    const angle=rand(i*3)*6.3,far=26+44*rand(i*5+3)
    list.push({from:[to[0]+Math.cos(angle)*far*1.3,Math.max(4,to[1]+Math.sin(angle)*far),0],to,start,end:start+.42+.2*rand(i),kind:i%3?'gold':'cyan',near:true})
  }
  const landed:{at:Vec,time:number,r?:Tower}[]=[]
  const gap=(t:number)=>t<5.6?.15:t<6.4?.085:t<7.2?.046:t<9.7?.0235:.05
  for(let t=4.75;t<10.3;t+=gap(t)){
    n++
    const span=.95+.5*rand(n*5+1),end=t+span,a=lens(w,h,t),b=lens(w,h,end)
    // It starts where another one has just arrived, if there is one in sight.
    const ready=landed.findLast(p=>p.time<t-.04&&p.time>t-.6&&seen(a,p.at,p.r))
    let from=ready?.at,own=ready?.r,best:typeof points[number]|undefined,most=-1
    if(ready)landed.splice(landed.indexOf(ready),1)
    for(let i=0;i<14&&!from;i++){
      const p=points[Math.floor(rand(n*31+i*7)*points.length)]
      if(seen(a,p.at,p.r)){from=p.at;own=p.r}
    }
    if(!from)continue
    const [ax,ay]=b.at(from)
    for(let i=0;i<16;i++){
      const p=points[Math.floor(rand(n*17+i*13+3)*points.length)]
      if(p.r===own||!seen(b,p.at,p.r))continue
      const [x,y]=b.at(p.at),d=Math.hypot(x-ax,y-ay)/b.k
      const score=d<70||d>560?0:rand(n+i*3)+.5*sat(d/300)
      if(score>most){most=score;best=p}
    }
    if(!best||most<=0)continue
    list.push({from,to:best.at,start:t,end,kind:n%3?'gold':'cyan',near:false})
    landed.push({at:best.at,time:end,r:best.r})
  }
  // Three of them are white and come from the hand.
  const white:typeof points=[],late=lens(w,h,9.6)
  cues.white.forEach((start,i)=>{
    const terminal=cues.touches.find(([at])=>Math.abs(at-start)<.01)![1],[x,y]=paneAt(first+terminal,floor)
    const end=start+1.25,v=lens(w,h,end),from:Vec=[x+3.6,y+2.9,0],[fx,fy]=v.at(from)
    let best:typeof points[number]|undefined,most=-1
    // Into a window that stays in sight, large enough to be seen turning bright.
    for(const p of points){
      if(p.r.main||!p.n||white.some(q=>q.r===p.r)||![v,late].every(v=>[-14,0,46].every(q=>seen(v,[p.at[0],p.at[1]+q,p.at[2]],p.r))))continue
      const [px,py,ps]=v.at(p.at),d=Math.hypot(px-fx,py-fy)/v.k,way=[px>fx,px<fx,px>fx][i]
      const score=sat(d/300)+(way?.7:0)+1.1*ps/v.k-(d>430?1:0)
      if(score>most){most=score;best=p}
    }
    if(best){white.push(best);list.push({from,to:best.at,start,end,kind:'white',near:false,cool:best.r.cool})}
  })
  list.sort((a,b)=>+(a.kind==='white')-+(b.kind==='white')||a.start-b.start)
  route={key,list}
  return list
}
export function flightAt(f:Flight,t:number):Vec{
  const p=sat((t-f.start)/(f.end-f.start)),u=mix(p,p*p*(3-2*p),.6),arc=4*u*(1-u)
  const d=Math.hypot(f.to[0]-f.from[0],f.to[1]-f.from[1],f.to[2]-f.from[2])
  return [mix(f.from[0],f.to[0],u),mix(f.from[1],f.to[1],u)-arc*d*(f.near?.16:.3),mix(f.from[2],f.to[2],u)-arc*(f.near?3:26)]
}
const ink={gold:'#ffcf73',cyan:'#88faef',white:'#ffffff'}
function carry(c:C,v:Lens,f:Flight,t:number){
  const live=ease(f.start-.12,f.start,t)*(1-ease(f.end+.02,f.end+.36,t)),n=f.kind==='white'?26:9,gap=f.kind==='white'?.034:.026
  if(t<f.start-.12||t>f.end+n*gap)return
  const here=v.at(flightAt(f,t)),white=f.kind==='white'
  const size=f.near?Math.max(.8*v.k,.17*here[2]):v.k*(white?2.35:mix(.7,1.15,sat(here[2]/v.k)))
  c.save();c.strokeStyle=ink[f.kind];c.lineCap='butt'
  const alpha=c.globalAlpha
  let last=v.at(flightAt(f,t))
  for(let i=1;i<=n&&t>f.start;i++){
    const p=v.at(flightAt(f,t-i*gap)),u=1-i/(n+1)
    if(Math.hypot(p[0]-last[0],p[1]-last[1])>.2){
      c.globalAlpha=alpha*u**1.3*.95;c.lineWidth=size*(.7+2.1*u)
      c.beginPath();c.moveTo(last[0],last[1]);c.lineTo(p[0],p[1]);c.stroke()
    }
    last=p
  }
  c.restore()
  if(live<=0)return
  const flare=1+1.1*pulse(t,f.end+.03,.09)
  dissolve(c,live,()=>{
    halo(c,here[0],here[1],16*size*flare,16*size*flare,f.kind)
    oval(c,here[0],here[1],1.9*size,1.9*size,white?'#ffffff':f.kind==='gold'?'#ffe6a6':'#bff9f2')
    if(white)sparkle(c,here[0],here[1],10*size*flare,t*1.4)
  })
}
// What a person said has arrived: that window burns brighter than all the others.
function arrived(c:C,v:Lens,f:Flight,t:number){
  const on=ease(f.end-.03,f.end+.12,t)
  if(f.kind!=='white'||on<=0||f.to[2]+v.d<20)return
  const [x,y,s]=v.at(f.to),W=Math.max(cardW*s,10.5*v.k),H=W*.8,flare=pulse(t,f.end+.05,.13)
  dissolve(c,on,()=>{
    halo(c,x,y,(30+34*flare)*v.k,(26+30*flare)*v.k,'white')
    rect(c,x-W/2,y-H/2,W,H,1.2*v.k,'#ffffff',1.6*v.k,f.cool?'#9ff3ee':'#ffd98a')
  })
}
// Lamps along the boulevard, down to his tower.
function lamps(c:C,v:Lens){
  for(let z=-40;z>=-1000;z-=120){
    const near=z+v.d
    if(near<150)break
    const a=ease(150,420,near)
    for(const x of [-64,64]){
      const [px,py,s]=v.at([x,street,z]),top=py-44*s
      if(py<0||top>v.h)continue
      dissolve(c,a,()=>{
        spot(c,px,py,46*s,Math.max(3*s,46*s*(v.ground(z-46)-py)/(46*s)),'#ffc67a66','#ffb05a00')
        line(c,[px,py],[px,top],Math.max(.7,1.5*s),'#101828')
        halo(c,px,top,15*s,15*s,'gold');oval(c,px,top,2.6*s,2.2*s,'#fff0c4')
      })
    }
  }
}
// A wave of work runs through the city, each time from somewhere else.
const sources:Point[]=[[640,660],[-560,300],[330,-330],[-80,900]]
function heat(r:Tower,t:number){
  let most=0
  cues.waves.forEach((at,i)=>{
    const d=Math.hypot(r.x-sources[i][0],r.z-sources[i][1])/2600
    most=Math.max(most,windowed(t,at+d,at+d+.13,at+d+.19,at+d+.6))
  })
  return most
}
// The field of lights beside the train. It repeats for ever: the next scene
// goes on with the same lights, at its own speed.
const deepField=3000
export function rush(s:Pick<Set,'c'|'w'|'h'>,distance:number,length:number,strength=1){
  const {c,w,h}=s,{x,y,k}=focus(w,h),f=F*k
  if(strength<=0)return
  c.save();c.lineCap='round'
  const alpha=c.globalAlpha*strength
  for(let i=0;i<440;i++){
    const side=i%2?1:-1,z=mod(rand(i*3+1)*deepField-distance,deepField)
    const p=side*(58+430*rand(i*5+2)**1.7),q=(rand(i*7+4)-.54)*640
    const z0=Math.max(z,9),z1=z0+length,a=f/z0,b=f/z1
    const px=x+p*a,py=y+q*a
    if(z1<12||(x+p*b<-9||x+p*b>w+9||y+q*b<-9||y+q*b>h+9))continue
    c.globalAlpha=alpha*(1-ease(deepField*.45,deepField*.96,z))*(.6+.4*rand(i*11))
    c.strokeStyle=i%3?ink.gold:ink.cyan
    c.lineWidth=Math.min(3.3*k,Math.max(.8*k,.95*a))
    c.beginPath();c.moveTo(px,py);c.lineTo(x+p*b,y+q*b);c.stroke()
  }
  c.restore()
}
function snow(c:C,v:Lens,past:Lens,t:number,a:number){
  // Flakes hang in a box around the camera, so that we fall through them.
  const L=[430,330,520]
  c.save();c.strokeStyle='#eaf2fb';c.lineCap='round'
  const alpha=c.globalAlpha
  for(let i=0;i<150;i++){
    const wrap=(n:number,mid:number)=>mid+mod(rand(i*5+n)*L[n]-mid+[9*Math.sin(t*.7+i),15*t,-4*t][n],L[n])-L[n]/2
    const p:Vec=[wrap(0,v.cx),wrap(1,v.cy),wrap(2,-v.d+L[2]/2)]
    const deepness=p[2]+v.d
    if(deepness<16)continue
    const [x,y,s]=v.at(p),[u,q]=past.at([p[0],p[1]-.4,p[2]])
    if(x<-20||x>v.w+20||y<-20||y>v.h+20)continue
    c.globalAlpha=alpha*a*ease(16,60,deepness)*(1-ease(330,515,deepness))*(.35+.5*rand(i*9))
    c.lineWidth=Math.min(5*v.k,Math.max(1.1*v.k,.34*s))
    const d=Math.hypot(x-u,y-q),most=Math.min(1,.12*v.h/Math.max(1,d))
    c.beginPath();c.moveTo(x,y);c.lineTo(mix(x,u,most)+.01,mix(y,q,most));c.stroke()
  }
  c.restore()
}

// ------------------------------------------------------------------ the five
function five(c:C,x:number,y:number,s:number,t:number,k:number){
  const small=s*cell<30*k
  c.save();c.translate(x,y);c.scale(s,s)
  for(let i=0;i<5;i++){
    const [px,py]=paneAt(first+i,floor),{on,since,waited}=working(i,t),born=ease(.02+.06*i,.26+.06*i,t)
    if(on>0)dissolve(c,on*(.6+.4*pulse(since,.05,.16)),()=>{c.globalCompositeOperation='screen';halo(c,px+3.6,py+3,16,14)})
    c.save();c.translate(px,py)
    if(on>0)dissolve(c,on,()=>{c.save();c.translate(-px,-py);desk(c,px,py,'#ffc766',.8);c.restore()})
    c.scale(cardW/60,cardW/60)
    // Waiting: dark as before it ever started, and it asks.
    const ask=(1-on)*born,body=new Path2D('M0 0 H60 V48 H0 Z')
    dissolve(c,born,()=>paint(c,body,'#122938',1.4,'#90afbd'))
    if(on>0)dissolve(c,on,()=>paint(c,body,tint(c,0,0,0,48,'#ffe7a3','#f7ad49'),1.4,'#ffe195'))
    const lit=on>.5,tc=lit?'#60340f':'#94b2bc'
    if(!small)dissolve(c,born,()=>{
      text(c,String(i+1),51,21,19,tc,'600 Jet','right')
      paint(c,'M8 10 l6 5 -6 5 M18 20 h7',null,2.15,tc)
    })
    if(lit&&!small){
      const tick=Math.floor(since*(9+i*.7))
      c.fillStyle=tc
      dissolve(c,.85,()=>{for(let j=0;j<3;j++)c.fillRect(8,27+6.2*j,12+rand(43*i+71*j+tick)*(32-4*j),2.4)})
    }
    if(ask>.02&&!small){
      const blink=.5+.5*Math.cos((t+i*.23)*2*Math.PI/.8),press=sat(waited/.5)
      dissolve(c,ask*(.72+.28*blink)*(.7+.3*press),()=>{
        spot(c,30,34,34,24,'#ff9a3c66','#ff7a1c00')
        text(c,'?',30,46,33,'#ffbe63','700 Jet','center')
      })
      const ring=mod(t+i*.23,.8)/.8
      dissolve(c,ask*press*(1-ring)*.85,()=>{c.lineWidth=2.4;c.strokeStyle='#ffab55';c.beginPath();c.roundRect(-2-9*ring,-2-9*ring,64+18*ring,52+18*ring,3+5*ring);c.stroke()})
    }
    c.restore()
  }
  c.restore()
}
const spotOn=(i:number):Point=>{const [x,y]=paneAt(first+i,floor);return [x+4.7,y+3.5]}
export function hand(t:number){
  const n=cues.touches.findLastIndex(([at])=>at<=t),next=cues.touches[n+1]??cues.touches.at(-1)!
  const [at,i]=n<0?[-.35,-1] as const:cues.touches[n],b=spotOn(next[1]),a:Point=i<0?[46,64]:spotOn(i)
  const leave=Math.max(at+.09,next[0]-.37),p=sat((t-leave)/(next[0]-.015-leave)),u=p*p*p*(10-15*p+6*p*p)
  const lift=Math.min(5,.16*Math.abs(b[0]-a[0]))*4*u*(1-u)
  const press=Math.max(0,...cues.touches.slice(Math.max(0,n),n+2).map(([q])=>pulse(t,q,.055)))
  return {x:mix(a[0],b[0],u),y:mix(a[1],b[1],u)+lift,press,since:n<0?9:t-at,on:i}
}
const arrow='M0 0L0 17.2L4.1 13.4L6.9 19.9L9.9 18.6L7.1 12.2L12.7 12Z'
function cursor(c:C,x:number,y:number,s:number,t:number,k:number,least:number){
  const now=hand(t),size=Math.max(3.35*s,least*k)/19.9,a=ease(.02,.16,t)
  const at=(q:{x:number,y:number}):Point=>[x+q.x*s,y+q.y*s]
  const [px,py]=at(now)
  dissolve(c,a,()=>{
    if(now.since<.36&&now.on>=0){
      const [i,j]=spotOn(now.on),u=now.since/.36,r=Math.max(4.6*s,13*k)*(.2+.8*(1-(1-u)**3))
      dissolve(c,(1-u)**1.4,()=>{c.lineWidth=Math.max(.24*s,1.5*k);c.strokeStyle='#fff';c.beginPath();c.arc(x+i*s,y+j*s,r,0,7);c.stroke()})
    }
    halo(c,px+size*5,py+size*8,size*21,size*21,'white')
    // Where the hand has just been.
    for(let i=4;i>0;i--){
      const p=at(hand(t-i*.017))
      if(Math.hypot(p[0]-px,p[1]-py)<size*2)continue
      c.save();c.globalAlpha*=.1+.05*(4-i);c.translate(...p);c.scale(size,size);paint(c,arrow,'#fff');c.restore()
    }
    const z=size*(1-.17*now.press)
    c.save();c.translate(px,py);c.scale(z,z)
    c.save();c.translate(1.3,1.8);paint(c,arrow,'#050b1788');c.restore()
    paint(c,arrow,'#ffffff',1.5,'#151319');c.restore()
  })
}

// Drawn out away from (x,y), as an open shutter would. Three doublings make
// eight pictures of it, the first two at half the size.
let shutter:[C,C]|undefined
function smear(c:C,w:number,h:number,x:number,y:number,by:number,a:number){
  const W=Math.ceil(w/2),H=Math.ceil(h/2)
  if(shutter?.[0].canvas.width!==W||shutter[0].canvas.height!==H)shutter=[sheet(W,H),sheet(W,H)]
  let [from,to]=shutter
  from.globalAlpha=1;from.drawImage(c.canvas,0,0,w,h,0,0,W,H)
  for(const n of [1,2]){
    const z=1+by*n
    to.globalAlpha=1;to.drawImage(from.canvas,0,0)
    to.globalAlpha=.5;to.drawImage(from.canvas,(x-x*z)/2,(y-y*z)/2,W*z,H*z)
    ;[from,to]=[to,from]
  }
  const z=1+by*4
  dissolve(c,a,()=>c.drawImage(from.canvas,0,0,w,h))
  dissolve(c,a*.5,()=>c.drawImage(from.canvas,x-x*z,y-y*z,w*z,h*z))
}
export function thousands(s:Set){
  const {c,w,h,t,k,a}=s
  while(!done)furnish()
  const v=lens(w,h,t),gone=ease(10.72,11.14,t),far=v.at([0,-200,1000])[1]
  const air=ease(120,1300,v.d)
  c.fillStyle='#0a1526';c.fillRect(0,0,w,h)
  if(t>cues.back){
    cover(c,source(a.sidereal),w,h,.5,.32)
    rect(c,0,0,w,h,0,tint(c,0,0,0,h,'#05122996','#5b3a5a52','#071627f2'))
    spot(c,v.x,far+30*k,w*.7,170*k,'#ffb26a3a','#ff8c4a00')
    // Snow in the streets, warm from all those windows.
    const top=v.ground(1250)
    if(top<h&&v.d>200){
      rect(c,0,top,w,h-top,0,tint(c,0,top,0,Math.max(h,top+300*k),'#2b2f4a','#3d4767','#2a3a5a'))
      // The boulevard: two kerbs, and tracks in the snow between them.
      const end=Math.max(-v.d+22,-2600)
      for(const [i,x] of [-150,-46,-30,30,46,150].entries()){
        const [px,py]=v.at([x,street,20]),[qx,qy]=v.at([x,street,end])
        line(c,[px,py],[qx,qy],i%5?1.6*k:2.6*k,i%5?'#16254166':'#dbe5f155')
      }
    }
  }
  {
    let row=-1
    for(const r of skyline){
      if(r.row!==row){
        // Air between the rows.
        if(row>=0&&air>0)dissolve(c,air,()=>rect(c,0,far-190*k,w,h,0,tint(c,0,far-190*k,0,far+60*k,'#14284600','#1428461c')))
        row=r.row
      }
      if(t>=cues.back||r.main)tower(c,v,r,t,heat(r,t))
    }
  }
  if(t>4.8&&gone<1)dissolve(c,ease(4.8,6,t),()=>lamps(c,v))
  if(t<4.2){
    // January is dark. What light there is falls from the five.
    dissolve(c,.6*(1-ease(cues.back+.05,4.1,t)),()=>rect(c,0,0,w,h,0,'#040a17'))
  }else dissolve(c,ease(4.8,6.6,t),()=>rect(c,0,0,w,h,0,tint(c,0,h*.55,0,h,'#05183000','#06172a5c')))
  // At this speed every window is drawn out into a line, away from the axis.
  const pace=ease(10.25,10.85,t),leap=windowed(t,3.5,3.98,4.5,4.95)
  if(pace>0&&gone<1)smear(c,w,h,v.x,v.y,.027*pace,ease(0,.3,pace))
  // The same on the way back, away from the five.
  if(leap>0){const [fx,fy]=v.at([middle[0],middle[1],0]);smear(c,w,h,fx,fy,.016*leap,ease(0,.3,leap))}
  if(gone>0)dissolve(c,gone,()=>rect(c,0,0,w,h,0,'#0a1526'))
  const [mx,my,ms]=v.at([0,0,0])
  if(v.d>20){
    // The routes are worked out once, in a quiet moment of January.
    if(t>.9)for(const f of flights(w,h)){arrived(c,v,f,t);carry(c,v,f,t)}
    if(gone<1)dissolve(c,1-gone,()=>{five(c,mx,my,ms,t,k);cursor(c,mx,my,ms,t,k,v.tall?21:16)})
  }
  if(t<.3){
    const l=lightIn(w,h,t)
    dissolve(c,1-ease(0,.22,t),()=>{halo(c,l.x,l.y,l.halo,l.halo,'white');oval(c,l.x,l.y,l.core,l.core,'#fffdf6')})
  }
  snow(c,v,lens(w,h,t-1/60),t,ease(3.1,4.2,t)*(1-.72*ease(6.2,7.1,t)))
  rush(s,travelled(t),Math.max(5,speed(t)/50),ease(10.2,10.95,t))
}
