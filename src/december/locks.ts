import {type C,type Set,type Art,type Point,rect,line,oval,spot,sheet,rand,dissolve,mix,sat,tint,ease,pen,
  halo,sparkle,windowed,cabinet,indicator,bolt,cyan} from './stage.ts'
import {source} from '../overture/plates.ts'
import {emptied,gone} from '../overture/kept.ts'
import type {Paints} from '../overture/paint.ts'
import {lock,monitor} from './desktop.ts'
import {warm} from './layers.ts'
import {across,cast,found,home,pins,rayHeight,start as gate,type Pin} from './range.ts'

// December 5: weaknesses in cryptography. The power light of the gaming PC
// comes to the lock of an old door and goes in. Inside, the pins stand like a
// mountain range. A thin line of light is stopped three times and then finds
// the one way through, which was there all along. It goes back out. The door
// stays shut. Then the city exchanges its old locks, window by window.
// Six bars. The way opens on the third bar line.
export const cues={
  enter:.62,stopped:[2,2.4,2.8],through:3.2,arrives:3.86,back:4.42,out:4.86,
  first:5.25,next:[5.62,5.94,6.2,6.42,6.6],wave:6.95,last:7.95,end:9.6
}

// ------------------------------------------------------------------- lens
const smooth5=(x:number)=>{x=sat(x);return x*x*x*(x*(6*x-15)+10)}
// Everything outside is measured in bays: one window of the house is 1 wide
// and 4/3 high. Z runs away from the viewer, the first house stands at 0.
const bay=4/3,lens=3000
export const radius=.092,plate=.205
const door1:Point=[0,1.0337],door2:Point=[2,-.2996]
type Eye={m:number,cx:number,cy:number,vx:number,vy:number,k:number,w:number,h:number,tall:boolean}
export function eye(s:Pick<Set,'x'|'y'|'k'|'tall'|'w'|'h'>,t:number):Eye{
  const {x,y,k,tall,w,h}=s
  const close=lock/radius,near=tall?300:330,wide=tall?66:74,deep=11000/radius
  // Sizes multiply, so the camera moves along their logarithm.
  const L=Math.log,into=smooth5((t-.55)/(1.62-.55)),out=smooth5((t-4.4)/(5.62-4.4)),back=smooth5((t-6.62)/(7.55-6.62)),go=smooth5((t-8.05)/(9.6-8.05))
  let log=mix(L(close)+.03*t,L(deep),into)
  const m1=near*Math.exp(-.035*(t-5.6)),m0=wide*Math.exp(-.022*(t-7.7))
  if(t>4)log=mix(L(deep),L(m1),out)
  log=mix(log,L(m0),back)
  const goal=monitor(s,t-cues.end),fin=goal.size*710/plate/k
  if(go>0)log=mix(log,L(fin),go)
  const m=Math.exp(log)*k
  // The lock is looked at straight on. Then six doors of the house find their place in
  // the picture, then the house in its town, and the last lock comes to where the monitor
  // will stand. Every one of these ways is a straight line for the camera.
  let cx:number,cy:number
  const hole:Point=[door1[0],door1[1]-.13*radius],doors:Point=[tall?.02:.06,.4],wideAt:Point=[0,.2]
  if(t<4){
    const inside=ease(.55,1,t);cx=door1[0];cy=mix(door1[1],hole[1],inside)
  }else if(go<=0){
    const u=sat((k/m-1/deep)/(1/m1-1/deep)),g=sat((k/m-1/m1)/(1/m0-1/m1))*ease(6.62,6.8,t)
    cx=mix(mix(hole[0],doors[0],u),wideAt[0],g);cy=mix(mix(hole[1],doors[1],u),wideAt[1],g)
  }else{
    const from:Point=[x+(door2[0]-wideAt[0])*m0*k,y+(door2[1]-wideAt[1])*m0*k]
    const g=sat((1-m0*k/m)/(1-m0/fin))
    cx=door2[0]-(mix(from[0],goal.x,g)-x)/m;cy=door2[1]-(mix(from[1],goal.y,g)-y)/m
  }
  return {m,cx,cy,vx:x,vy:y,k,w,h,tall}
}
const size=(v:Eye,z=0)=>v.m/(1+z*v.m/(lens*v.k))
const place=(v:Eye,[a,b]:Point,z=0):Point=>{const s=size(v,z);return [v.vx+(a-v.cx)*s,v.vy+(b-v.cy)*s]}

// ----------------------------------------------------------------- pieces
// The pins stand on four shelves, the farther ones smaller and in more haze. Each shelf is one
// sheet, so that the graphics card draws a whole range without changing it. The sheet has rows
// of the same nine columns: five brass halves, five steel ones two by two, and the spring.
type Shelf={c:HTMLCanvasElement,q:number}
type Inside={shelves:Shelf[],beam:HTMLCanvasElement,hollow:HTMLCanvasElement}
type Outside={walls:HTMLCanvasElement[],roofs:HTMLCanvasElement[],plates:HTMLCanvasElement,kit:HTMLCanvasElement}
type Stock=Inside&Outside
let kept:{a?:Art,size:number,inside?:Inside,outside?:Outside}={size:0}
let forging:Generator<void,Inside>|undefined,building:Generator<void,Outside>|undefined
// Whatever is on its way or finished, by the half of the scene that needs it.
let inner:HTMLCanvasElement[]=[],outer:HTMLCanvasElement[]=[]
const depths=[{z:17,q:.75,fog:.05},{z:23,q:.59375,fog:.17},{z:30,q:.5,fog:.28},{z:38,q:.421875,fog:.4}]
const shelfAt=(d:number)=>d<20?0:d<26.5?1:d<34?2:3
const cw=208,row=512,wide=9*cw,foot=200,eyeHeight=5
type Cell={x:number,y:number,foot:number,own:number}
const tops=[288,437,342,484,390]
const lower:Cell[]=tops.map((own,i)=>({x:i*cw,y:0,foot:508,own}))
const upper:Cell[]=tops.map((_,i)=>({x:(5+(i>>1))*cw,y:i%2*256,foot:i%2*256+253,own:250}))
const spring:Cell={x:8*cw,y:0,foot:508,own:480}
// The hole that a pin stands in has the free place under the last steel half.
const bore={x:7.5*cw,y:384,r:88}
// Dusk is always there on the side of the far keyhole. The rows with light have half as much again.
const low0=.495,up0=.385,most=1.5
type Row={y:number,x:number,k:number}
const base:Row={x:0,y:0,k:1},left:Row={x:0,y:row,k:1},right:Row={x:0,y:2*row,k:1}
const litLeft:Row={x:0,y:3*row,k:.5},litRight:Row={x:wide/2,y:3*row,k:.5},wet:Row={x:0,y:3.5*row,k:.5}
function* forge(a:Art,size:number):Generator<void,Inside>{
  const keep=(c:C)=>{inner.push(c.canvas);return c}
  const shelves:Shelf[]=[]
  const table=Array.from({length:4},()=>keep(sheet(1,1))),[flat,round,one,mask]=table
  for(const {z,q:full,fog} of depths){
    // Asked for anew every time: between two steps its bitmap may be given back.
    const image=source(a['lock-pins'])
    const q=full*size,W=Math.ceil(wide*q),H=Math.ceil(row*q)
    for(const c of table){c.canvas.width=W;c.canvas.height=H;c.imageSmoothingQuality='high'}
    const to=keep(sheet(W,4*H));to.imageSmoothingQuality='high'
    for(const c of [...table,to])c.scale(q,q)
    lower.forEach(({x},i)=>flat.drawImage(image,i*232+12,0,cw,500,x,8,cw,500))
    upper.forEach(({x,y},i)=>flat.drawImage(image,(5+i)*232+12,72,cw,428,x,y,cw,253.5))
    flat.drawImage(image,10*232+12,0,cw,500,spring.x,8,cw,500)
    yield
    // Seen from above, the foot of a round thing bends down towards us. Whole columns
    // of the sheet, so that no line shows between them. The upper halves hang at the height of the eye.
    round.drawImage(flat.canvas,5*cw*q,0,W-5*cw*q,H,5*cw,0,wide-5*cw,H/q)
    const end=Math.floor(5*cw*q)
    for(let x=0;x<end;x+=2){
      const n=Math.min(2,end-x),u=Math.min(1,Math.abs(((x+n/2)/q)%cw-cw/2)/(foot/2)),sag=(1-Math.sqrt(1-u*u))*foot/2*eyeHeight/z
      round.drawImage(flat.canvas,x,0,n,508*q,x/q,0,n/q,508-sag)
    }
    yield
    const clean=(c:C)=>{c.globalCompositeOperation='source-over';c.clearRect(0,0,wide,row+2);return c}
    const lay=(c:C,from:C)=>c.drawImage(from.canvas,0,0,W/q,H/q)
    const wash=(c:C,ink:string,op:GlobalCompositeOperation)=>{c.globalCompositeOperation=op;c.fillStyle=ink;c.fillRect(0,0,wide,row+2)}
    // Top to bottom of every half pin. Multiplying also paints where there is no metal, so the shape is cut again.
    const shade=(c:C,...colors:string[])=>{
      c.globalCompositeOperation='multiply'
      for(const [x,y,w,h,top] of [[0,0,5*cw,row,0],[5*cw,0,3*cw,256,-64],[5*cw,256,3*cw,256,192],[8*cw,0,cw,row,0]]){c.fillStyle=tint(c,0,top,0,y+h,...colors);c.fillRect(x,y,w,h)}
      c.globalCompositeOperation='destination-in';lay(c,round)
    }
    lay(clean(one),round);shade(one,'#7d6a63','#5a4c55','#37374d','#23293f')
    if(fog){wash(one,`rgba(38,42,72,${fog})`,'source-atop')}
    for(const {y} of [base,left,right])to.drawImage(one.canvas,0,y,W/q,H/q)
    oval(to,bore.x,bore.y,bore.r,bore.r,'#070a14',0,4.5,'#5a4030')
    yield
    for(const [r,lit,cold] of [[left,false,false],[right,true,false],[litLeft,false,true],[litRight,true,true]] as const){
      lay(clean(one),round)
      // Brass under a cold light: half its own color, half the light's.
      if(cold){wash(one,'rgba(180,255,240,.34)','source-atop');shade(one,'#0c1a1c','#3f8f8a','#b9fff0','#e8fff8')}
      else{wash(one,'rgba(255,196,120,.38)','source-atop');shade(one,'#ffc67a','#ffab60','#d07a45','#6a3d26')}
      // One side of every pin stays, the rest goes.
      clean(mask)
      for(let x=0;x<wide;x+=cw){
        const g=mask.createLinearGradient(lit?x+4:x+cw-4,0,lit?x+cw-4:x+4,0)
        for(const [at,v] of cold?[[0,0],[.3,.12],[.62,.62],[.84,1],[1,.8]]:[[0,0],[.5,.02],[.74,.3],[.9,1],[1,1]])g.addColorStop(at,'rgba(0,0,0,'+v+')')
        mask.fillStyle=g;mask.fillRect(x,0,cw,row+2)
      }
      one.globalCompositeOperation='destination-in';lay(one,mask)
      if(cold)to.drawImage(one.canvas,r.x,r.y,W/q/2,H/q/2)
      else{
        to.globalCompositeOperation='lighter';to.drawImage(one.canvas,0,r.y,W/q,H/q)
        to.globalAlpha=most-1;to.drawImage(one.canvas,0,r.y,W/q,H/q);to.globalAlpha=1;to.globalCompositeOperation='source-over'
      }
      yield
    }
    // On the floor only the brass halves are seen, upside down and not sharply.
    lay(clean(one),round);shade(one,'#3a3a56','#3a3a56')
    one.globalCompositeOperation='destination-in';one.fillStyle=tint(one,0,row*.3,0,row,'#0000','#000a');one.fillRect(0,0,wide,row+2)
    to.save();to.translate(0,wet.y+row/2);to.scale(.5,-.5);to.drawImage(one.canvas,0,0,5*cw*q,H,0,0,5*cw,H/q);to.restore()
    shelves.push({c:to.canvas,q});yield
  }
  for(const c of table)gone(c)
  // The old lock with its keyhole open.
  const disc=Math.round(840*size),hollow=keep(sheet(disc,disc));hollow.imageSmoothingQuality='high'
  hollow.drawImage(source(a['lock-old']),0,0,disc,disc)
  hollow.globalCompositeOperation='destination-out';keyhole(hollow,disc/2,disc/2,disc/2);hollow.fill()
  // Light across the line: a hard thread in a soft sleeve.
  const b=keep(sheet(128,4)),g=b.createLinearGradient(0,0,128,0)
  for(const [at,v] of [[0,0],[.2,.05],[.36,.18],[.455,.5],[.485,1],[.515,1],[.545,.5],[.64,.18],[.8,.05],[1,0]])g.addColorStop(at,`rgba(${Math.round(mix(90,245,v))},${Math.round(mix(225,255,v))},${Math.round(mix(214,250,v))},${v})`)
  b.fillStyle=g;b.fillRect(0,0,128,4)
  return {shelves,beam:b.canvas,hollow:hollow.canvas}
}
const mist:[string,number][]=[['#1c2650',0],['#222c58',.2],['#2a3465',.42],['#333c70',.6]]
export const columns=7
const kit={flame:[0,0,64,64],lamp:[64,0,64,64],mote:[128,0,32,32],dark:[164,0,16,128],gold:[192,0,128,128],cyan:[320,0,128,128],
  old:[448,0,160,160],shut:[608,0,160,160],done:[768,0,256,192],bare:[1024,0,256,192],hole:[0,68,64,64],brass:[68,68,16,16]} as const
const draw=(c:C,q:Stock,[x,y,w,h]:readonly [number,number,number,number],X:number,Y:number,W:number,H:number)=>c.drawImage(q.kit,x,y,w,h,X,Y,W,H)
function* build(a:Art,size:number):Generator<void,Outside>{
  const make=(w:number,h:number)=>{const c=sheet(Math.round(w),Math.round(h));c.imageSmoothingQuality='high';outer.push(c.canvas);return c}
  const walls:HTMLCanvasElement[]=[],roofs:HTMLCanvasElement[]=[]
  // A whole front of seven by six windows for every depth of haze.
  for(const [i,[color,amount]] of mist.entries()){
    const n=(i?64:104)*size,one=make(n,n*bay);one.drawImage(source(a['lock-front']),0,0,one.canvas.width,one.canvas.height)
    const c=make(n*columns,n*bay*6)
    for(let x=0;x<columns;x++)for(let y=0;y<6;y++){
      c.save();c.translate(x*n+(x%2?0:n),y*n*bay);c.scale(x%2?1:-1,1)
      c.drawImage(one.canvas,0,0,n+.4,n*bay+.4);c.restore()
    }
    gone(one)
    const veil=(q:C)=>{if(amount){q.globalCompositeOperation='source-atop';q.globalAlpha=amount;q.fillStyle=color;q.fillRect(0,0,q.canvas.width,q.canvas.height)}}
    veil(c);walls.push(c.canvas);yield
    const r=make((i?520:1000)*size,(i?196:377)*size)
    r.drawImage(source(a['lock-roof']),0,0,r.canvas.width,r.canvas.height)
    veil(r);roofs.push(r.canvas);yield
  }
  const p=make(284,188);p.scale(.4,.4);p.translate(355,234);fresh(p,1)
  // Everything small is on one sheet, or a town of windows would take the graphics card its time.
  const g=make(1280,192),put=(cell:readonly number[],draw:()=>void)=>{g.save();g.beginPath();g.rect(cell[0],cell[1],cell[2],cell[3]);g.clip();g.translate(cell[0]+cell[2]/2,cell[1]+cell[3]/2);draw();g.restore()}
  put(kit.flame,()=>{halo(g,0,0,32,32,'gold');g.fillStyle='#ffdf9c';g.fillRect(-4,-5.5,8,11)})
  put(kit.lamp,()=>{halo(g,0,0,32,32,'cyan');g.fillStyle='#d5fff5';g.fillRect(-4.5,-4.5,9,9)})
  put(kit.gold,()=>halo(g,0,0,64,64,'gold'));put(kit.cyan,()=>halo(g,0,0,64,64,'cyan'))
  put(kit.mote,()=>oval(g,0,0,14,14,'#eaf4ff'))
  put(kit.dark,()=>{g.fillStyle=tint(g,0,-64,0,64,'#0a122800','#0a122844','#080e22aa');g.fillRect(-8,-64,16,128)})
  const old=()=>g.drawImage(source(a['lock-old']),-80,-80,160,160)
  put(kit.old,old);put(kit.shut,()=>{old();keyhole(g,0,0,120);g.fillStyle='#ffe6a6';g.fill()})
  // The new lock as it looks some fingers high, with its bolt out and its lamp on.
  for(const cell of [kit.done,kit.bare])put(cell,()=>{
    const out=cell===kit.done
    g.scale(.36,.36);g.translate(-60,-50);g.fillStyle='#04081277';g.fillRect(-350,-95,705,470)
    if(out){g.fillStyle='#c99a55';g.fillRect(330,-46,150,92)}
    g.drawImage(p.canvas,-355,-234,710,470)
    if(out)oval(g,300,205,68,68,'#d8fff6')
  })
  put(kit.hole,()=>{oval(g,0,0,30,30,'#2b1b14');spot(g,2,3,29,29,'#fff0c4','#ffd68a','#e0953f','#9c5a2a00');g.lineWidth=2.4;g.strokeStyle='#c08a55';g.beginPath();g.arc(0,0,29.5,.1,3);g.stroke()});put(kit.brass,()=>{g.fillStyle='#c99a55';g.fillRect(-8,-8,16,16)})
  yield
  return {walls,roofs,plates:p.canvas,kit:g.canvas}
}
// The sheets are painted while the scene before is on, one piece at a call. A jump paints the
// rest at once. A phone gets smaller ones. What belongs to the inside goes as soon as the
// camera has left it.
const sized=(k:number)=>k<1?.75:1
export const outside=5.45
function step(a:Art,size:number,t:number){
  if(kept.a!==a||kept.size<size){strike();kept={a,size}}
  if(t>=outside)leave()
  else if(!kept.inside){
    const {done,value}=(forging??=forge(a,kept.size)).next()
    if(done){kept.inside=value;forging=undefined;inner=[...value.shelves.map(s=>s.c),value.beam,value.hollow]}
    return false
  }
  if(!kept.outside){
    const {done,value}=(building??=build(a,kept.size)).next()
    if(done){kept.outside=value;building=undefined}
    return false
  }
  return true
}
const names=['lock-pins','lock-front','lock-old','lock-roof'] as const
export function ahead({a,k,t}:Set){if(names.every(n=>a[n].complete))step(a,sized(k),t)}
function prepared({a,k,t}:Set){while(!step(a,sized(k),t));return {...kept.inside,...kept.outside} as Stock}
function leave(){
  if(!inner.length)return
  gone(...inner);inner=[];kept.inside=forging=undefined
}
export function strike(){
  leave();gone(...outer);outer=[];forging=building=undefined;kept={size:0}
}
emptied(strike)
// A dot of dust, snow or a star.
function mote(c:C,q:Stock,x:number,y:number,r:number){draw(c,q,kit.mote,x-r*16/14,y-r*16/14,r*32/14,r*32/14)}

// ------------------------------------------------------------ inside a lock
const F=1300,floorLine=.728,middle=.517,ring=.155,wall=11.5
type Lens={f:number,cx:number,cz:number,H:number,vx:number,vy:number,k:number,w:number,h:number}
function lensAt(s:Set,t:number):Lens{
  const {x,y,k,w,h,tall}=s
  // From beside the way into its own plane: only there do the gaps line up.
  const slide=ease(1,3.25,t),rise=ease(2.7,4.6,t),leave=ease(4.35,5.1,t)
  const cx=mix(4.2,-.75,slide)+.1*rise,cz=mix(-15,-7.4,ease(.9,2.6,t))+.9*ease(2.9,4.6,t)-10*leave
  return {f:F*k*(tall?.86:1),cx,cz,H:mix(4.3,5.2,rise),vx:x,vy:y+k*(tall?70:44),k,w,h}
}
const at=(v:Lens,x:number,e:number,z:number):Point=>{const s=v.f/(z-v.cz);return [v.vx+(x-v.cx)*s,v.vy+(v.H-e)*s]}
// Which way the light looks, and how far it gets.
const turns=[.26,-.33,-.08]
// Which try is on: each one leaves shortly before its beat, stops there and goes out.
const attempt=(t:number)=>cues.stopped.findIndex(b=>t<b+.29)
export function aim(t:number){const n=attempt(t);return n<0?found:turns[n]}
export function reach(t:number){
  const n=attempt(t)
  if(n>=0){
    const b=cues.stopped[n],{far}=cast(turns[n]),u=sat((t-b+.13)/.13)
    return far*u*(2-u)*(1-ease(b+.2,b+.29,t))
  }
  const p=sat((t-cues.through+.1)/(cues.arrives-cues.through+.1)),run=mix(p,p*p*(3-2*p),.6)
  // On the way back the far end lets go first.
  const u=sat((t-cues.back)/(cues.out-.12-cues.back))
  return t<cues.back?across*run:across*(1-u*u*(2-u))
}
const keyhole=(()=>{
  const r=.15,x=.066
  return (c:C,cx:number,cy:number,R:number)=>{
    c.beginPath()
    c.arc(cx,cy-.13*R,r*R,.5*Math.PI+.46,2.5*Math.PI-.46)
    c.lineTo(cx+(x+.003)*R,cy+.03*R);c.lineTo(cx+.1*R,cy+.293*R);c.lineTo(cx-.1*R,cy+.293*R);c.lineTo(cx-(x+.003)*R,cy+.03*R)
    c.closePath()
  }
})()
// `seen` is what of it can be seen through the keyhole.
type Box={l:number,o:number,r:number,u:number}
function inside(s:Set,t:number,q:Stock,seen:Box){
  const {c,a,w,h,k}=s,v=lensAt(s,t),[hx,hy]=at(v,home.x,home.e,home.z)
  const horizon=v.vy,head=reach(t),angle=aim(t)
  const dirX=Math.sin(angle),dirZ=Math.cos(angle)
  const got=ease(cues.arrives-.06,cues.arrives+.3,t)*(1-.55*ease(cues.back,cues.out,t))
  // The barrel of the lock, closed by a round wall with dusk on it.
  const far=v.f/(home.z+.6-v.cz),wallY=at(v,0,wall*(floorLine-middle)/ring*9/16,home.z+.6)[1]
  const W=Math.max(wall*far/ring,2.02*Math.max(hx,w-hx)),H=W*9/16,big=W*ring/(wall*far)
  c.fillStyle='#0a1024';c.fillRect(0,0,w,h)
  c.drawImage(source(a['lock-barrel']),hx-W/2,mix(wallY,horizon,1-1/big)-H*middle,W,H)
  const edge=mix(wallY,horizon,1-1/big)+H*(floorLine-middle)
  const foot=edge+H*(1-floorLine)
  if(foot<h+40*k){
    // Where the painting ends before the picture does, the floor goes on into the dark.
    c.fillStyle=tint(c,0,mix(edge,foot,.35),0,foot-2,'#0a102400','#0a1024');c.fillRect(0,mix(edge,foot,.35),w,foot);c.fillStyle='#0a1024';c.fillRect(0,foot-2,w,h)
  }
  c.fillStyle=tint(c,0,edge,0,h,'#0b112400','#0b1124aa','#080d1cee');c.fillRect(0,edge,w,h-edge)
  const star=windowed(t,cues.arrives-.05,cues.arrives+.12,cues.arrives+.45,cues.back+.05),holeR=home.size*v.f/(home.z-v.cz)
  // The keyhole on the other side: somebody is at home. Its light lies on the floor, too.
  c.save();c.globalCompositeOperation='lighter'
  dissolve(c,.42+.3*got,()=>halo(c,hx,hy,(230+120*got)*k,(230+120*got)*k,'gold'))
  dissolve(c,.4+.4*got,()=>halo(c,hx,edge+120*k,70*k,300*k,'gold'));c.restore()
  keyhole(c,hx,hy+.13*holeR,holeR*1.07);c.fillStyle='#3a2216';c.fill()
  keyhole(c,hx,hy+.13*holeR,holeR);c.fillStyle=tint(c,0,hy-.2*holeR,0,hy+.45*holeR,'#fff6d6','#ffe3a0','#ffc468');c.fill()

  const wave=mix(40,2,ease(cues.arrives-.02,cues.arrives+.62,t)),waved=windowed(t,cues.arrives-.05,cues.arrives+.05,cues.arrives+.7,cues.back+.2)
  const n=attempt(t),hit=n<0?undefined:cast(angle),since=n<0?0:t-cues.stopped[n]
  const struck=n<0?0:ease(-.02,.03,since)*(1-ease(.17,.29,since))
  const end=gate.z+head*dirZ,nearest=gate.z-4.5
  const point=(z:number)=>{const d=(z-gate.z)/dirZ;return at(v,gate.x+dirX*d,rayHeight(d),z)}
  const thick=(z:number)=>Math.max(17*k,.42*v.f/(z-v.cz))
  const ray=(top:number,low:number)=>{
    // Cut on whole rows of the picture, so that no seam shows.
    const [x1,y1]=point(top),[x0,y0]=point(low),m1=v.f/(top-v.cz),m0=v.f/(low-v.cz)
    const from=Math.round(y1),to=Math.round(y0),up=to<from,n=from===to||Math.min(from,to)>h?0:Math.ceil(Math.abs(to-from)/90)
    c.globalCompositeOperation='lighter'
    for(let i=0;i<n;i++){
      const ya=Math.round(mix(from,to,i/n)),yb=Math.round(mix(from,to,(i+1)/n)),a=up?yb:ya,b=up?ya:yb;if(b<=a)continue
      const f=(a-from)/(to-from),g=(b-from)/(to-from),xa=mix(x1,x0,f),xb=mix(x1,x0,g),width=Math.max(17*k,.42*mix(m1,m0,(f+g)/2))
      c.save();c.transform(1,0,(xb-xa)/(b-a),1,xa-(xb-xa)/(b-a)*a,0)
      c.drawImage(q.beam,0,0,128,4,-width/2,a,width,b-a);c.restore()
    }
    c.globalCompositeOperation='source-over'
  }
  // Light travels between the pins, so both are drawn from far to near. The line is only
  // interrupted for a pin that covers a part of it.
  let z=home.z
  const beam=(near:number,x0=-Infinity,x1=Infinity)=>{
    const top=Math.min(z,end),low=Math.max(near,nearest)
    if(head<=.05||top<=low)return
    const [a]=point(top),[b]=point(low),r=thick(low)/2
    if(Math.max(a,b)+r<x0||Math.min(a,b)-r>x1)return
    ray(top,low);z=near
  }
  const light:Light={t,hx,head,dirX,dirZ,wave,waved,got,hit:0}
  for(const p of pins){
    const d=p.z-v.cz
    if(d<4)continue
    const m=v.f/d,[px,py]=at(v,p.x,0,p.z),reach=p.r*1.13*m
    // The caption's shade hides what stands far to the left.
    if(px+reach<Math.max(s.tall?0:.14*w,seen.l)||px-reach>seen.r)continue
    beam(p.z,px-reach,px+reach)
    light.hit=hit?.pin===p?struck:0
    pinned(c,q,v,p,px,py,m,d,light)
    if(light.hit>0&&hit){
      // Here it ends: a glint on the metal, and a few sparks that fall.
      const e=rayHeight(hit.far),[ax,ay]=at(v,gate.x+dirX*hit.far,e,gate.z+dirZ*hit.far),first=Math.exp(-Math.max(0,since)/.09)
      c.save();c.globalCompositeOperation='lighter'
      dissolve(c,struck,()=>{halo(c,ax,ay,(1.1+.9*first)*m,(1.1+.9*first)*m,'cyan');halo(c,ax,ay,.42*m,.42*m,'white')});c.restore()
      dissolve(c,struck,()=>sparkle(c,ax,ay,(.45+.75*first)*m,.2+.5*since,'#ffffff'))
      for(let i=0;i<9;i++){
        const g=Math.max(0,since),dx=(rand(n*31+i)-.5)*5*g,dy=(-2.2*rand(n*17+i*3)-.3)*g+7*g*g
        dissolve(c,struck*(1-ease(.1,.28,g)),()=>oval(c,ax+dx*m,ay+dy*m,.022*m,.022*m,'#e2fff8'))
      }
    }
  }
  beam(nearest)
  // High up the springs go into the dark, and the dusk has its sky back.
  c.fillStyle=tint(c,0,0,0,horizon-60*k,'#0a1228ff','#0b142ef8','#141b3cb8','#2a254800');c.fillRect(0,0,w,horizon-60*k)
  // The head of the light, and the moment it arrives.
  if(n<0&&head>.4){
    const [ax,ay]=at(v,gate.x+dirX*head,rayHeight(head),end),r=Math.max(15*k,.35*v.f/(end-v.cz))
    c.save();c.globalCompositeOperation='lighter'
    dissolve(c,t<cues.arrives+.1||t>cues.back?.9:.15,()=>halo(c,ax,ay,r*2.4,r*2.4,'cyan'));c.restore()
  }
  if(star>0){
    c.save();c.globalCompositeOperation='lighter';dissolve(c,star*.45,()=>halo(c,hx,hy,190*k,190*k,'cyan'));c.restore()
    dissolve(c,star*.9,()=>sparkle(c,hx,hy,(34+4*Math.sin(t*5))*k,.12*Math.sin(t*2),'#ffffff'))
  }
  // Dust of a hundred years, seen where the light passes.
  if(head>1)for(let i=0;i<46;i++){
    const d=1.5+rand(i*7)*(across-2);if(d>head)continue
    const x=gate.x+dirX*d+.5*(rand(i*3)-.5)+.06*Math.sin(t*1.3+i),e=rayHeight(d)+.8*(rand(i*5)-.4)+.05*Math.sin(t*.9+i*2),zz=gate.z+dirZ*d
    if(zz-v.cz<1.2)continue
    const [ax,ay]=at(v,x,e,zz)
    c.globalAlpha=Math.max(0,(.35+.35*Math.sin(t*3+i*1.7))*ease(0,2,head-d));mote(c,q,ax,ay,Math.max(.8*k,.018*v.f/(zz-v.cz)))
  }
  c.globalAlpha=1
}
type Light={t:number,hx:number,head:number,dirX:number,dirZ:number,wave:number,waved:number,got:number,hit:number}
function pinned(c:C,stock:Stock,v:Lens,p:Pin,x:number,y:number,m:number,d:number,l:Light){
  const {k}=v,{c:sheet,q}=stock.shelves[shelfAt(d)],W=p.r*2*m*cw/foot,flat=v.H/d
  // Above this line the springs are lost in the dark anyway.
  const dark=.3*(v.vy-60*k)
  // One piece of the pin: which row and cell, how high it is there, where it stands and how high it is here.
  const piece=(from:Row,cell:Cell,e:number,tall:number,a:number)=>{
    if(a<.03)return
    const one=tall*m/cell.own,Y=y-e*m
    if(Y-tall*m>v.h||Y<dark)return
    const r=from.k*q,top=Math.max(cell.y,cell.foot-cell.own-4),lead=cell.foot-top,high=lead+3
    c.globalAlpha=Math.min(1,a)
    c.drawImage(sheet,(from.x+cell.x*from.k)*q,(from.y+top*from.k)*q,cw*r,high*r,x-W/2,Y-one*lead,W,one*high)
  }
  const over=p.tall+p.gap,high=over+p.upper,ceiling=40
  const all=(from:Row,low:number,up:number,wire=up)=>{
    piece(from,lower[p.kind],0,p.tall,low)
    // The spring goes on up into the dark, one length after another.
    if(wire>=.03)for(let e=high-.12;e<ceiling&&y-e*m>dark;e+=p.r*4.3)piece(from,spring,e,p.r*4.42,wire*(e>high&&from!==base?.8:1))
    piece(from,upper[p.over-5],over,p.upper,up)
  }
  // It stands in its bore, and the oiled floor shows it upside down.
  if(y<v.h+30*k){
    const cell=lower[p.kind],s=.6*p.tall*m/cell.own
    c.globalAlpha=.75;c.drawImage(sheet,cell.x*wet.k*q,(wet.y+1)*q,cw*wet.k*q,(row*wet.k-1)*q,x-W/2,y-2*s,W,s*(row-2))
    // Painted once: as seventy paths a picture, the graphics card left stray lines on the floor.
    const rx=p.r*m*1.1*100/88*.97
    c.globalAlpha=1;c.drawImage(sheet,(bore.x-100)*q,(bore.y-100)*q,200*q,200*q,x-rx,y-rx*flat,2*rx,2*rx*flat)
  }
  // Dusk from the far side along the edge that faces it, and the wave of light that runs over all.
  const more=.5*Math.exp(-Math.abs(x-l.hx)/(420*k))+.45*l.got
  const sweep=l.waved*Math.exp(-(((p.z-l.wave)/5)**2))
  const low=(low0+Math.min(1,more*.9+sweep))/most,up=Math.min(1,more*.7+sweep)
  all(base,1,1)
  // As we pass, a pin crosses the far keyhole. Its light wanders from one edge to the other, and right before it both shine.
  const past=ease(-150*k,150*k,x-l.hx)
  for(const [from,back,a] of [[right,left,1-past],[left,right,past]] as const)if(a>0){
    if(sweep>.04)all(back,a*sweep*.8/most,a*sweep*.6/most,0)
    all(from,a*low,a*(up0+up)/most,a*(up0+1.1*Math.max(0,up-.14))/most)
  }
  // The line of light, seen from this pin.
  if(l.head>.1){
    const dx=p.x-gate.x,dz=p.z-gate.z,along=dx*l.dirX+dz*l.dirZ,off=dx*l.dirZ-dz*l.dirX
    const near=Math.exp(-Math.max(0,Math.abs(off)-p.r-.3)/.8)*ease(l.head+1.2,l.head-1,along)*ease(-1.5,.5,along)
    const e=rayHeight(Math.max(0,along)),up=Math.exp(-Math.max(0,over-e)/1.6)
    if(l.hit>0||near>.05){
      c.globalCompositeOperation='lighter'
      const cold=(from:Row,a:number)=>all(from,a,a*up,1.1*Math.max(0,a*up-.14))
      if(l.hit>0){cold(litLeft,l.hit*.9);cold(litRight,l.hit*.9)}
      else cold(off>0?litLeft:litRight,near*.95)
      c.globalCompositeOperation='source-over'
    }
  }
  c.globalAlpha=1
}

// ----------------------------------------------------------------- outside
// The new lock is built like the monitor in the next scene, screw by screw.
function fresh(c:C,on:number){
  cabinet(c,-355,-234,710,469,19)
  rect(c,-324,-203,648,406,8,'#030f1d',5,'#090f12')
  c.fillStyle=tint(c,-324,-203,324,203,'#1d4058','#0b2233','#071724','#0d2c3c');c.beginPath();c.roundRect(-321,-200,642,400,6);c.fill()
  pen(c,[[-315,-200],[-73,-200],[-309,124]],'#f1fcff16')
  pen(c,[[-30,-200],[30,-200],[-206,200],[-266,200]],'#f1fcff0c')
  indicator(c,309,218,6,on)
}
// What makes it a lock: a square brass bolt that runs into its keeper. That one is on the frame before the lock comes.
function keeper(c:C){
  rect(c,452,-88,64,176,8,tint(c,0,-88,0,88,'#b88a4e','#8d6236','#5c3d24'),4,'#130d12')
  for(const y of [-66,66])bolt(c,484,y,8,y)
  rect(c,452,-46,30,92,3,'#0b0d14')
}
function deadbolt(c:C,out:number){
  const x=mix(330,466,out)
  c.fillStyle='#04081277';c.fillRect(300,44,x-300,14)
  rect(c,300,-40,x-300,80,5,tint(c,0,-40,0,40,'#d8aa64','#a97a42','#6b4727'),4,'#130d12')
  line(c,[312,-25],[x-8,-25],5,'#ffe3a577')
}
type Swap={old:{y:number,turn:number,lift:number},plate:{y:number,lift:number,on:number,bolt:number}|null,open:boolean}
export const falls=.375
// How one lock is exchanged. Seconds from its first turn, heights in bays.
export function swapAt(u:number):Swap{
  const loose=ease(0,.24,u),drop=Math.max(0,u-.24),g=5.2
  let y=.5*g*drop*drop,turn=-.7*loose-1.9*drop
  const lands=Math.sqrt(2*falls/g)
  if(drop>lands){const b=drop-lands,hop=.11;y=falls-Math.max(0,4*.03*(b/hop)*(1-b/hop));if(b>hop)y=falls;turn=-.7-1.9*lands-.5*ease(0,.2,b)}
  const n=sat((u-.36)/.46),come=1-(1-n)**3
  const plate=u<.36?null:{y:-.42*(1-come),lift:.24*(1-ease(.45,1,n))+.012*Math.sin(Math.PI*sat((u-.82)/.12)),on:ease(.98,1.08,u),bolt:ease(.84,.98,u)}
  return {old:{y,turn,lift:.16*loose*(1-ease(.24,.5,u))},plate,open:u>.02}
}
type Stage={v:Eye,q:Stock,a:Art,t:number,s:Set}
function disc(c:C,q:Stock,im:CanvasImageSource|undefined,x:number,y:number,R:number,turn:number){
  c.save();c.translate(x,y);c.rotate(turn);if(im)c.drawImage(im,-R,-R,2*R,2*R);else draw(c,q,kit.old,-R,-R,2*R,2*R);c.restore()
}
// Light from the room behind, on the wood around the hole.
function glowing(c:C,x:number,y:number,R:number,a:number){
  c.save();c.globalCompositeOperation='lighter'
  dissolve(c,.5*a,()=>halo(c,x,y,2.9*R,2.9*R,'gold'));c.restore()
}
// A whole door with its lock, large enough to see how it works.
function doorway(g:Stage,c:C,at:Point,u:number,open=0,lamp=1){
  const {v,q,a}=g,m=v.m,[x,y]=place(v,at),R=radius*m,old=R>70?source(a['lock-old']):undefined
  if(u<0){
    if(!open)glowing(c,x,y-.05*R,R,1)
    disc(c,q,open?q.hollow:old,x,y,R,0)
    keyhole(c,x,y,R);c.fillStyle=tint(c,0,y-.3*R,0,y+.3*R,'#ffe9b0','#ffc062','#e8893c')
    dissolve(c,1-open,()=>c.fill())
    return
  }
  const w=swapAt(u)
  // Without its lock the door has a round hole, and the room shines through.
  c.save();c.beginPath();c.arc(x,y,.56*R,0,7);c.fillStyle='#1b120f';c.fill()
  c.clip();c.fillStyle='#2b1b14';c.fillRect(x-R,y-R,2*R,2*R)
  spot(c,x+.06*R,y+.08*R,.5*R,.5*R,'#ffe5a8','#f7b257','#9c5a2a00');c.restore()
  c.lineWidth=.05*R;c.strokeStyle='#c08a55';c.beginPath();c.arc(x,y,.565*R,.1,3.0);c.stroke()
  c.strokeStyle='#130d12';c.beginPath();c.arc(x,y,.565*R,3.1,6.2);c.stroke()
  glowing(c,x,y,1.15*R,w.plate?1-ease(.3,0,w.plate.lift):1)
  const oy=y+w.old.y*m,near=1+w.old.lift
  spot(c,x+.2*R*w.old.lift/.16,oy+R*(.12+2*w.old.lift),1.2*R*near,1.16*R*near,'#04081299','#04081255','#04081200')
  disc(c,q,old,x,oy,R*near*(w.old.y>=falls-.001?.97:1),w.old.turn)
  rail(g,c,at)
  const ready=ease(.1,.3,u)
  if(ready>0){
    const s=plate*m/710
    dissolve(c,ready,()=>{c.save();c.translate(x,y);c.scale(s,s);keeper(c);c.restore()})
  }
  // The light on the door lies behind the plate, as it does further off.
  const wide=(w.plate?.on??0)*lamp*(1-ease(190*v.k,520*v.k,m))
  if(wide>0){const d=.24*m*(1+1.2*windowed(u,.96,1.05,1.12,1.75));c.save();c.globalCompositeOperation='lighter';dissolve(c,wide,()=>halo(c,x+.435*plate*m,y+.307*plate*m,d,d,'cyan'));c.restore()}
  if(w.plate){
    const s=plate*m/710*(1+w.plate.lift),py=y+w.plate.y*m,sh=w.plate.lift
    dissolve(c,sat(1.15-sh*2.4),()=>{
      const X=x+R*sh*1.6,Y=py+R*(.1+3.2*sh),W=plate*m*(.62+.5*sh),H=W*.7
      spot(c,X,Y,W,H,'#030712d0','#0307129c','#03071200')
    })
    c.save();c.translate(x,py);c.scale(s,s);deadbolt(c,w.plate.bolt)
    if(s*710>240)fresh(c,w.plate.on*lamp);else{c.drawImage(q.plates,-355,-234,710,470);if(w.plate.on<1){oval(c,309,218,7,7,'#163339')}}
    c.restore()
    if(w.plate.on>0){
      const lx=x+309*s,ly=py+218*s,flash=windowed(u,.98,1.06,1.1,1.6)
      c.save();c.globalCompositeOperation='lighter'
      dissolve(c,w.plate.on*lamp*(.4+.6*flash),()=>halo(c,lx,ly,R*(.3+.9*flash),R*(.3+.9*flash),'cyan'))
      c.restore()
    }
  }
}
// The bars in front of the door, from the same painting.
const bars={x:466/1752,y:1630/1752,w:820/1752,h:470/1752}
function rail(g:Stage,c:C,[X,Y]:Point){
  const {v,a}=g,[x,y]=place(v,[X-.5+bars.x,Y-.767+bars.y])
  c.drawImage(source(a['lock-rail']),x,y,bars.w*v.m,bars.h*v.m)
}
type House={x:number,roof:number,z:number,rows:number,tone:number,seed:number}
// The first house, and the hill of the old town behind it.
export const main:House={x:-3.5,roof:-2.4,z:0,rows:9,tone:0,seed:1}
export const hill:House[]=[[170,-25,3,3],[120,-17.5,3,3],[80,-11.4,3,3],[55,-7.6,3,2],[36,-4.9,4,2],[22,-2.6,6,1],[11,-.6,9,1]].flatMap(([z,roof,rows,tone],row)=>{
  const wide=1750/(lens/(lens/70+z)),n=Math.ceil(wide/(columns*1.03))+2
  return Array.from({length:n},(_,i)=>{
    const seed=(row+2)*97+i
    return {x:-wide*.74+(i+.6*rand(row*7+3)-.3)*columns*1.045,roof:roof*(1+.13*(rand(seed)-.5))-(1.1+z*.012)*(rand(seed*3)-.5)*1.5,z,rows,tone,seed}
  })
})
// Its windows, each with its turn.
type Window={i:number,j:number,due:number}
const all=new WeakMap<House,Window[]>()
function windows(o:House){
  let list=all.get(o)
  if(!list)all.set(o,list=Array.from({length:columns*o.rows},(_,n)=>{const i=n%columns,j=Math.floor(n/columns);return {i,j,due:due(o,i,j)}}))
  return list
}
// When a window has its turn: the first house one by one, then on up the hill.
export function due(o:House,i:number,j:number){
  const X=o.x+i+.5,Y=o.roof+(j+.575)*bay,n=o.seed*61+i*13+j*29
  if(!o.z){
    const is=(x:number,y:number)=>X===x&&Math.abs(Y-y)<.01,[,low]=door1,[,high]=door2
    if(is(0,low))return cues.first
    if(is(...door2))return cues.last
    const turn=([[1,low],[1,high],[0,high],[-1,high],[-1,low]] as Point[]).findIndex(d=>is(...d))
    if(turn>=0)return cues.next[turn]
    return cues.wave-.7+.17*Math.hypot(X-door1[0],Y-door1[1])**.9+.2*rand(n)
  }
  return cues.wave-.35+.003*o.z+.015*Math.abs(X-door1[0])*70/(70+o.z)+.95*rand(n)
}
function house(g:Stage,c:C,o:House,hidden?:{x0:number,x1:number,y0:number}){
  const {v,q,t}=g,m=size(v,o.z),[x,y]=place(v,[o.x,o.roof],o.z),W=columns*m,bottom=y+o.rows*bay*m
  if(x>v.w||x+W<0||y-.42*W>v.h||bottom<0||hidden&&x>hidden.x0&&x+W<hidden.x1&&y-.42*W>hidden.y0)return
  const wall=q.walls[o.tone],roof=q.roofs[o.tone]
  for(let r=0;r<o.rows;r+=6){
    const n=Math.min(6,o.rows-r),top=y+r*bay*m
    if(top<v.h&&top+n*bay*m>0)c.drawImage(wall,0,0,wall.width,wall.height*n/6,x,top,W,n*bay*m+.6)
  }
  // Far down it is darker, between the houses.
  const low=Math.min(o.rows,6)*bay*m
  c.drawImage(q.kit,kit.dark[0]+2,.5,12,127,x,y,W,low)
  if(o.rows>6){c.fillStyle='#080e22aa';c.fillRect(x,y+low,W,(o.rows-6)*bay*m)}
  const rw=W*1.035,rh=rw*roof.height/roof.width
  c.drawImage(roof,x-W*.0175,y-rh+.035*W,rw,rh)
  // The shade of this house on its neighbor.
  c.fillStyle='#070d2055';c.fillRect(x-.02*W,y,.02*W,o.rows*bay*m)
  const R=radius*m,small=m<=42*v.k
  const seen=windows(o).flatMap(({i,j,due})=>{
    const X=x+(i+.5)*m,Y=y+(j+.575)*bay*m
    if(X<-9||X>v.w+9||Y<-9||Y>v.h+9||hidden&&X>hidden.x0&&X<hidden.x1&&Y>hidden.y0||!v.tall&&X<.1*v.w)return []
    return [{X,Y,u:t-due}]
  })
  // All light first, then all locks: one change of the way of painting for a whole house.
  c.globalCompositeOperation='lighter'
  for(const {X,Y,u} of seen)if(small)distant(g,c,X,Y,m,u);else shining(g,c,X,Y,m,u)
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
  if(!small)for(const {X,Y,u} of seen)miniature(g,c,X,Y,m,u,R)
}
// The same exchange, some fingers high. At the size where the large doors take over, both look the same.
const nearer=(m:number,k:number)=>ease(60*k,185*k,m)
function shining({q,v:{k}}:Stage,c:C,x:number,y:number,m:number,u:number){
  const near=nearer(m,k),room=1-ease(.4,.7,u),lit=ease(.98,1.08,u)
  if(room>0){const r=Math.max(15*k,mix(.24,.267,near)*m);c.globalAlpha=mix(.95,.5,near)*room;draw(c,q,kit.gold,x-r,y-r,2*r,2*r)}
  if(lit>0){const r=Math.max(17*k,.24*m)*(1+1.2*windowed(u,.96,1.05,1.12,1.75));c.globalAlpha=lit;draw(c,q,kit.cyan,x+mix(.3,.435,near)*plate*m-r,y+mix(.2,.307,near)*plate*m-r,2*r,2*r)}
}
function miniature({q,a,v:{k}}:Stage,c:C,x:number,y:number,m:number,u:number,R:number){
  const near=nearer(m,k),Q=Math.max(R,5.6*k),wide=Math.max(plate*m,12.5*k)/710
  const lock=(cell:typeof kit.done|typeof kit.bare,s:number,Y:number)=>draw(c,q,cell,x+(60-128/.36)*s,Y+(50-96/.36)*s,256/.36*s,192/.36*s)
  if(u<=0){
    if(near<=0){draw(c,q,kit.shut,x-Q,y-Q,2*Q,2*Q);return}
    disc(c,q,undefined,x,y,Q,0)
    keyhole(c,x,y,Q*mix(1.5,1,near));c.fillStyle=near>.5?'#ffc870':'#ffe6a6';c.fill()
    return
  }
  if(u>1.8&&m<=80*k){lock(kit.done,wide,y);return}
  const {old,plate:made}=swapAt(u)
  if(!made||made.lift>.04)draw(c,q,kit.hole,x-.64*Q,y-.64*Q,1.28*Q,1.28*Q)
  // Brass catches the light of the room it leaves.
  // Further off, a lock that has fallen is lost in the dark of its balcony.
  const close=ease(80*k,185*k,m),there=mix((1-ease(.62,1.05,u))*(1-ease(.3,.6,u)),1,close)
  if(there>0){
    c.globalAlpha=there;disc(c,q,undefined,x,y+old.y*m,Q*(1+old.lift),old.turn)
    const shine=there*windowed(u,.1,.25,.55,.75)*close*mix(.7,.15,near)
    if(shine>0){c.globalCompositeOperation='lighter';c.globalAlpha=shine;draw(c,q,kit.gold,x-2.6*Q,y+old.y*m-2.6*Q,5.2*Q,5.2*Q);c.globalCompositeOperation='source-over'}
    if(close>0){c.globalAlpha=there;c.drawImage(source(a['lock-rail']),x+(bars.x-.5)*m,y+(bars.y-.767)*m,bars.w*m,bars.h*m)}
  }
  if(made){
    const s=wide*(1+made.lift),Y=y+made.y*m*mix(.6,1,near)
    c.globalAlpha=ease(.36,.5,u)
    lock(kit.bare,s,Y);draw(c,q,kit.brass,x+330*s,Y-46*s,mix(20,150,made.bolt)*s,92*s)
    if(made.on>0){const r=Math.max(1.35*k,20*s)*16/14;draw(c,q,kit.mote,x+300*s-r,Y+205*s-r,2*r,2*r)}
  }
  c.globalAlpha=1
}
function distant({q,v:{k}}:Stage,c:C,x:number,y:number,m:number,u:number){
  const r=Math.max(6.2*k,.2*m)
  if(u<.4){c.globalAlpha=1-ease(.12,.4,u);draw(c,q,kit.flame,x-r,y-r,2*r,2*r)}
  else if(u>.7){
    const flash=windowed(u,.7,.8,.86,1.5),z=r*(.92+1.3*flash)
    c.globalAlpha=ease(.7,.8,u)*(.72+.28*flash);draw(c,q,kit.lamp,x-z,y-z,2*z,2*z)
  }
}
function sky(g:Stage,c:C){
  const {v,t}=g,{w,h,k}=v,low=place(v,[0,-18],170)[1]
  c.fillStyle=tint(c,0,0,0,Math.max(low+80*k,h*.3),'#0a1434','#1b2759','#3f4684','#6c6199');c.fillRect(0,0,w,h)
  for(let i=0;i<70;i++){
    const x=rand(i*3+1)*w,y=rand(i*5+2)*Math.max(60,low),r=(.5+1.1*rand(i))*k
    c.globalAlpha=.3+.4*rand(i*11)+.2*Math.sin(t*2+i*2.4);mote(c,g.q,x,y,r)
  }
  c.globalAlpha=1
}
function town(g:Stage,c:C,open:number,through:()=>void){
  const {v}=g,m=v.m/v.k
  // While one door fills the picture there is nothing else to see.
  if(m<560){
    sky(g,c)
    // What stands behind the first house need not be drawn.
    const [fx,fy]=place(v,[main.x,main.roof]),hidden={x0:fx+.02*v.m,x1:fx+(columns-.02)*v.m,y0:fy+.1*v.m}
    let z=170
    for(const o of hill){
      if(o.z!==z){z=o.z;c.fillStyle='#39427614';c.fillRect(0,0,v.w,v.h)
        // Between two houses it is dark down to the street.
        const y=place(v,[0,o.roof+3],z)[1];c.fillStyle=tint(c,0,y,0,y+160*v.k,'#10183400','#101834');c.fillRect(0,y,v.w,v.h-y)}
      house(g,c,o,hidden)
    }
  }
  if(v.m/v.k<150){house(g,c,main);return}
  // Close to: every window from the large painting, with its own lock.
  const {q,t,a}=g,M=v.m,[x0,y0]=place(v,[main.x,main.roof])
  const roof=q.roofs[0],W=columns*M
  for(let j=0;j<main.rows;j++)for(let i=0;i<columns;i++){
    const x=x0+i*M,y=y0+j*bay*M
    if(x>v.w||x+M<0||y>v.h||y+bay*M<0)continue
    c.save();c.translate(x+(i%2?0:M),y);c.scale(i%2?1:-1,1)
    // Far below the size of the painting, the browser would skip its lines.
    c.drawImage(source(a['lock-front']),0,0,M+.5,bay*M+.5);c.restore()
  }
  const fine=ease(900,1500,m)
  for(const d of [door1,door2])if(fine>0){
    const [x,y]=place(v,[d[0]-.5+426/1752,d[1]-.767+1090/1752]),W2=900/1752*M
    if(x<v.w&&x+W2>0&&y<v.h&&y+W2>0)dissolve(c,fine,()=>c.drawImage(source(a['lock-close']),x,y,W2,W2*506/900))
  }
  const rw=W*1.035,rh=rw*roof.height/roof.width
  if(y0>0)c.drawImage(roof,x0-W*.0175,y0-rh+.035*W,rw,rh)
  if(open)through()
  for(const {i,j,due} of windows(main)){
    const at:Point=[main.x+i+.5,main.roof+(j+.575)*bay],[x,y]=place(v,at)
    if(x<-M||x>v.w+M||y<-M||y>v.h+M)continue
    const u=t-due
    if(M>190*v.k)doorway(g,c,at,u,at[0]===door1[0]&&Math.abs(at[1]-door1[1])<.01?open:0);else{c.globalCompositeOperation='lighter';shining(g,c,x,y,M,u);c.globalAlpha=1;c.globalCompositeOperation='source-over';miniature(g,c,x,y,M,u,radius*M)}
  }
}
function snow(c:C,q:Stock,v:Eye,t:number,much:number){
  if(much<=0)return
  dissolve(c,much,()=>{for(let i=0;i<90;i++){
    const near=.35+.65*rand(i*3),r=v.k*(1+2.4*near*near),x=((rand(i*7)*1.2+.03*Math.sin(t*.8+i)+t*.012*near)%1.2-.1)*v.w,y=((rand(i*13)+t*(.05+.11*near))%1.1-.05)*v.h
    c.globalAlpha=much*(.25+.5*near);mote(c,q,x,y,r)
  }})
}
// The light itself: a lamp's glass at first, then a bead that goes in at the
// keyhole, comes out again and stays as the lamp of the first new lock.
function bead(g:Stage,c:C){
  const {v,t}=g,R=radius*v.m,[x,y]=place(v,door1),k=v.k
  const shine=(X:number,Y:number,r:number,a=1)=>{
    c.save();c.globalCompositeOperation='lighter'
    dissolve(c,a*.85,()=>halo(c,X,Y,Math.max(5*r,60*k),Math.max(5*r,60*k),'cyan'));c.restore()
    dissolve(c,a,()=>{oval(c,X,Y,r,r,cyan);spot(c,X,Y,r,r,'#ffffff','#ffffffcc','#e5fff800');oval(c,X-r*.27,Y-r*.4,r*.4,r*.2,'#ffffffcc',-.32)})
  }
  if(t<1.25){
    // It leaves the lamp's glass and gathers in front of the hole.
    const u=ease(-.05,.46,t),r=mix(229/330*330*k,15*k,u**.6),up=-.13*R*u-.0*R
    shine(x,y+up-14*k*Math.sin(Math.PI*ease(.3,.95,t)),r*(1-.55*ease(.6,1.1,t)),1-ease(1.1,1.25,t))
  }
  const land=ease(cues.first+.62,cues.first+1,t),show=windowed(t,4.7,4.8,cues.first+1,cues.first+1.06)
  if(t>4.65&&show>0){
    // It comes out where the line of light has drawn back to.
    const L=lensAt(g.s,t),d=reach(t),s=plate*v.m/710,from=at(L,gate.x+Math.sin(found)*d,rayHeight(d),gate.z+Math.cos(found)*d)
    const hover:Point=[x+1.28*R,y-.62*R+6*k*Math.sin(t*5)],out=ease(4.78,5.2,t)
    const X=mix(mix(from[0],hover[0],out),x+309*s,land),Y=mix(mix(from[1],hover[1],out)-.3*R*Math.sin(Math.PI*out),y+218*s,land)-.1*R*Math.sin(Math.PI*land)
    shine(X,Y,mix(11,6*s/k*1.2,land)*k,show)
  }
}

export function locks(s:Set){
  const {c,w,h,a}=s,t=s.low?s.t:Math.max(-.2,s.t),q=prepared(s),v=eye(s,t),g:Stage={v,q,a,t,s}
  const R=radius*v.m,[x,y]=place(v,door1),within=t>.4&&t<outside-.05
  // After a jump into this scene, Skunky's layers for the next one are cut here.
  if(t>5.7)warm(a as Paints)
  // Inside the round part of the hole there is nothing else to see.
  const top=y-.13*R
  if(within&&R*.125>Math.hypot(Math.max(x,w-x),Math.max(top,h-top))){inside(s,t,q,{l:0,o:0,r:w,u:h});return}
  const open=within&&R*.6>40*s.k?t<4?ease(.4,.6,t):1-ease(5.12,5.32,t):0
  town(g,c,open,()=>{
    // Through the keyhole. The old lock with its open hole is laid over this afterwards. Drawn
    // through a clip in the shape of the hole, the graphics card left thin lines on the brass.
    const l=Math.max(0,Math.floor(x-.17*R)),o=Math.max(0,Math.floor(y-.3*R)),r=Math.min(w,Math.ceil(x+.17*R)),u=Math.min(h,Math.ceil(y+.31*R))
    glowing(c,x,y-.05*R,R,1)
    if(r<=l||u<=o)return
    c.save();c.beginPath();c.rect(l,o,r-l,u-o);c.clip()
    inside(s,t,q,{l,o,r,u})
    // The thickness of the plate.
    keyhole(c,x,y,R);c.lineWidth=.05*R;c.strokeStyle='#1a0f0c';c.stroke()
    keyhole(c,x+.012*R,y+.014*R,R);c.lineWidth=.022*R;c.strokeStyle=tint(c,x-.12*R,y-.26*R,x+.1*R,y+.3*R,'#8a5c33','#dca45c','#a06d3a','#6b4528');c.stroke()
    c.restore()
  })
  snow(c,q,v,t,ease(5,5.8,t)*(1-ease(8.5,9.3,t)))
  bead(g,c)
}
