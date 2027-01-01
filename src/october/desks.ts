import {type C,type Point,TAU,ease,mix,oval,sheet,spot,tint} from '../overture/paint.ts'
import {edge,rand,source} from '../september/stage.ts'
import {glow} from './light.ts'
import {type Art} from './art.ts'
import {polygon} from './studio.ts'
import {type Camera,type Mark,bays,eaves,level,radius,step,point} from './cupola.ts'
import {recognize} from './witness.ts'
import {emptied} from '../overture/kept.ts'
import {lettered} from '../overture/stream.ts'

// Around the galleries people work at desks like Skunky's, each under a green
// lamp. In every notebook the last line is unfinished when the printed proof
// comes down on it. Then the lamps go out, and later one comes back on.
export const morning=61.5
export const home={bay:bays-1,story:2}
export const again=70.2
export type Desk={a:number,floor:number,bay:number,story:number,seed:number,lit:number,land:number,out:number,on:number}
export const desks:Desk[]=[]
for(let story=1;story<5;story++)for(let bay=0;bay<bays;bay++){
  const k=(bay-home.bay+bays*1.5)%bays-bays/2,seed=story*bays+bay
  const near=story===home.story?[0,1,-1].indexOf(k):-1
  const land=near<0?67.2+.085*Math.min(8,Math.abs(k))+.09*Math.abs(story-home.story)+.42*rand(seed*7):recognize[near]
  desks.push({a:(bay<=bays/2?bay:bay-bays)*step,floor:eaves-level*story-.05,bay,story,seed,
    lit:62.3+.9*rand(seed*3),land,out:near<0?land+.42+.62*rand(seed*11):land+[1.36,.96,.62][near],on:near?1e6:again})
}
export const burning=(d:Desk,t:number)=>ease(d.lit,d.lit+.27,t)*(1-ease(d.out,d.out+.17,t))+ease(d.on,d.on+.32,t)

// Metres. The writing surface leans towards the reader, who stands between it
// and the rail. The painting shows it from straight above.
const wide=1.36,deep=.72,back=1.07,front=.91,lean=Math.atan2(back-front,deep)
const slope=Math.hypot(deep,back-front),picture={w:2048,h:1056}
type Place=(x:number,y:number,d:number)=>Mark
type Surface=(u:number,v:number)=>Mark
function place(cam:Camera,{a,floor}:Desk):Place{
  const ca=Math.cos(a),sa=Math.sin(a)
  return (x,y,d)=>{
    const r=radius-.09-d
    return cam.project(sa*r+ca*x,floor+y,ca*r-sa*x)
  }
}
// Across, down the slope, and up from it.
const board=(p:Place)=>(x:number,s:number,up=0)=>
  p(x,back-s*Math.sin(lean)+up*Math.cos(lean),s*Math.cos(lean)+up*Math.sin(lean))

// A picture on a surface in perspective, cut into strips of equal depth. Each
// is laid whole, without a clip, so it stays cheap in Safari. Pieces with
// nothing on them can be left out.
export function lay(c:C,im:CanvasImageSource&{width:number,height:number},at:Surface,rows=0,cols=1,from=0,most=90,empty?:(u:number,v:number,U:number,V:number)=>boolean){
  const a=at(0,from),b=at(1,from),d=at(1,1),e=at(0,1)
  const across=Math.max(Math.hypot(b.x-a.x,b.y-a.y),Math.hypot(d.x-e.x,d.y-e.y))
  const depth=Math.abs(Math.log(Math.max(.2,a.depth)/Math.max(.2,e.depth)))
  const tall=Math.max(Math.hypot(e.x-a.x,e.y-a.y),Math.hypot(d.x-b.x,d.y-b.y))
  rows=Math.max(rows,Math.min(Math.ceil(tall/2.5),most,Math.ceil(across/cols*depth/2.2)+1))
  // Every piece starts and ends on whole pixels of the picture. Cut anywhere
  // else, WebKit leaves out a piece that leans right and drops further than it
  // is tall, and the falling sheet is only an outline.
  const w=im.width,h=im.height,first=Math.round(h*from)
  rows=Math.min(rows,h-first)
  const row=(j:number)=>first+Math.round((h-first)*j/rows),col=(i:number)=>Math.round(w*i/cols)
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=col(i),y=row(j),sw=col(i+1)-x,sh=row(j+1)-y
    const u=x/w,U=(x+sw)/w,v=y/h,V=(y+sh)/h
    const m=at((u+U)/2,(v+V)/2),l=at(u,(v+V)/2),r=at(U,(v+V)/2),n=at((u+U)/2,v),s=at((u+U)/2,V)
    if(m.depth<.3||empty?.(u,v,U,V))continue
    const ux=r.x-l.x,uy=r.y-l.y,vx=s.x-n.x,vy=s.y-n.y
    // The pieces overlap by at least half a pixel on the screen.
    const px=Math.min(w-x-sw,Math.ceil(.6*sw/Math.max(1,Math.hypot(ux,uy)))),py=Math.min(h-y-sh,Math.ceil(.7*sh/Math.max(1,Math.hypot(vx,vy))))
    c.save()
    c.transform(ux,uy,vx,vy,m.x-(ux+vx)/2,m.y-(uy+vy)/2)
    c.drawImage(im,x,y,sw+px,sh+py,0,0,1+px/sw,1+py/sh)
    c.restore()
  }
}

// What stands in the notebook. Years of work, in the hand of nobody in
// particular, up to the line that breaks off.
const pen='#27405c',rust='#a4472a'
function write(c:C,s:string,x:number,y:number,size=40,color=pen){
  c.font='700 '+size+'px Caveat, cursive';c.fillStyle=color;c.textBaseline='alphabetic';c.fillText(s,x,y)
}
function tick(c:C,x:number,y:number){
  c.strokeStyle=rust;c.lineWidth=4.4;c.beginPath();c.moveTo(x,y-13);c.lineTo(x+9,y-2);c.lineTo(x+28,y-31);c.stroke()
}
function strike(c:C,x:number,y:number,w:number){
  c.strokeStyle=rust;c.lineWidth=3.6;c.beginPath();c.moveTo(x,y-9);c.bezierCurveTo(x+.3*w,y-19,x+.6*w,y-3,x+w,y-15);c.stroke()
}
function notes(c:C){
  c.save();c.lineCap='round';c.lineJoin='round'
  const page=(x:number,lines:[string,string,...string[]][],top=242)=>{
    let y=top
    for(const [day,...text] of lines){
      write(c,day,x,y,35,rust);y+=43
      for(const s of text){write(c,s,x+8,y);y+=46}
      y+=16
    }
  }
  page(604,[['March 2021','Is it true for every n?','n = 2, 3, 5, 7'],['Oct 2022','Induction fails at n = 12.'],['Jan 2024','New idea: 5 separate cases.','Draw it first:']])
  tick(c,824,331)
  strike(c,607,437,360)
  // The drawing: a wheel of points and the chords between them.
  const dots=Array.from({length:9},(_,i):Point=>[790+76*Math.cos(i*TAU/9-1.4),735+76*Math.sin(i*TAU/9-1.4)])
  c.strokeStyle=pen;c.lineWidth=2.3
  for(let i=0;i<9;i++)for(const k of [2,4]){c.beginPath();c.moveTo(...dots[i]);c.lineTo(...dots[(i+k)%9]);c.stroke()}
  for(const [x,y] of dots)oval(c,x,y,6,6,rust)
  page(1060,[['Aug 2025','Lemmas 1 to 4','Lemma 5 is hard.'],['Sept 2026','Case 4 works!']])
  tick(c,1283,285);tick(c,1268,436)
  write(c,'Oct 5',1060,532,35,rust)
  write(c,'Only case 5 is left.',1068,580)
  write(c,'Suppose it fails. Then',1068,630)
  write(c,'there is a',1068,680)
  c.restore()
}
function pencil(c:C){
  c.save();c.translate(1256,672);c.rotate(.36)
  c.fillStyle='#2a140a44';c.fillRect(24,12,330,20)
  c.fillStyle=tint(c,0,-11,0,11,'#f0b645','#d08a25','#8f5417');c.fillRect(46,-11,270,22)
  c.fillStyle='#e9cfa0';c.beginPath();c.moveTo(46,-11);c.lineTo(0,0);c.lineTo(46,11);c.closePath();c.fill()
  c.fillStyle='#25262e';c.beginPath();c.moveTo(14,-3.4);c.lineTo(0,0);c.lineTo(14,3.4);c.closePath();c.fill()
  c.fillStyle='#b9b4a8';c.fillRect(316,-11,22,22);c.fillStyle='#b8574c';c.fillRect(338,-11,24,22)
  c.strokeStyle='#241720';c.lineWidth=3;c.strokeRect(46,-11,316,22)
  c.beginPath();c.moveTo(46,-11);c.lineTo(0,0);c.lineTo(46,11);c.stroke()
  c.restore()
}
// The other desks are too far away to read.
function scribble(c:C,seed:number){
  c.save();c.lineCap='round';c.strokeStyle=pen;c.lineWidth=5
  for(let j=0;j<20;j++){
    const right=j>12,x=right?1070:612,y=250+45*(right?j-13:j),w=(.45+.5*rand(seed+j*7))*380
    c.beginPath();c.moveTo(x,y)
    for(let q=1;q<=22;q++)c.lineTo(x+w*q/22,y-(q%2?9:0)*(.4+rand(seed+q+j*31)))
    c.stroke()
  }
  c.restore()
}

// The proof as it came off the printer.
const print={w:496,h:640},body='#3a302c'
function proof(border:boolean){
  const c=sheet(print.w,print.h)
  c.fillStyle=tint(c,0,0,496,640,'#fffdf4','#fdf5e2');c.fillRect(0,0,496,640)
  const text=(s:string,x:number,y:number,size:number,color=body,align:CanvasTextAlign='left')=>{
    c.font='500 '+size+'px Newsreader, Georgia, serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)
  }
  text('October 6, 2026',248,52,22,'#8d5a3a','center')
  c.fillStyle='#2b2430';c.fillRect(86,78,324,11);c.fillRect(140,99,216,11)
  text('Theorem.',46,166,33);text('True for every n.',58+c.measureText('Theorem.').width,166,33)
  text('Proof.',46,216,29)
  c.fillStyle='#74675d'
  for(let j=0;j<14;j++){
    if(j===5||j===6)continue
    const x=j===0?132:46,w=(j===13?208:450)-x-(j%4===2?26:0)
    c.fillRect(x,206+25.4*j,w,5.4)
  }
  text('case 1, 2, 3, 4, 5',248,356,27,body,'center')
  c.strokeStyle='#2b2430';c.lineWidth=3.4;c.strokeRect(430,520,17,17)
  text('1',248,610,19,'#8d7a6a','center')
  // From close by, the sheet gets its outline where it is drawn.
  if(border){c.strokeStyle='#5d4632';c.lineWidth=3;c.strokeRect(1.5,1.5,493,637)}
  return c.canvas
}

type Papers={own:HTMLCanvasElement[],others:HTMLCanvasElement[][],proof:HTMLCanvasElement[],bare:HTMLCanvasElement[],final:boolean}
let made=new WeakMap<HTMLImageElement,Papers>()
emptied(()=>{made=new WeakMap()},'october')
// Half as large each time, so a far desk doesn't sparkle.
function sizes(im:HTMLCanvasElement,n:number){
  const all=[im]
  while(all.length<n){
    const last=all.at(-1)!,c=sheet(last.width/2,last.height/2)
    c.imageSmoothingQuality='high';c.drawImage(last,0,0,c.canvas.width,c.canvas.height);all.push(c.canvas)
  }
  return all
}
// The notebook is written only once. If a jump comes before its typefaces, it
// is written again as soon as they are here.
const hands=['700 40px Caveat','500 40px Newsreader']
let typeset=false
const ready=()=>typeset||=hands.every(f=>document.fonts.check(f))
export const typefaces=()=>lettered(hands).catch(()=>{})
export function prepareDesks(a:Art){
  const im=a.worktop
  let entry=made.get(im)
  if(entry&&(entry.final||!ready()))return entry
  const painting=(w:number,flip:boolean,ink:(c:C)=>void)=>{
    const c=sheet(w,Math.round(w*picture.h/picture.w))
    c.scale(w/picture.w,w/picture.w)
    c.save();if(flip){c.translate(picture.w,0);c.scale(-1,1)}
    c.drawImage(source(im),0,0,picture.w,picture.h);c.restore()
    ink(c)
    return c.canvas
  }
  entry={own:sizes(painting(picture.w,false,c=>{notes(c);pencil(c)}),5),
    others:[0,1,2].map(i=>sizes(painting(picture.w/2,i===1,c=>{scribble(c,i*97+5);if(i!==1)pencil(c)}),4)),
    proof:sizes(proof(true),4),bare:sizes(proof(false),4),final:ready()}
  made.set(im,entry)
  return entry
}
const fitting=(all:HTMLCanvasElement[],w:number)=>all.findLast(im=>im.width>=w*.92)??all[0]

const night='#071224'
// The lamp's pool lies on the page and fades towards the edges of the desk.
function daylight(c:C,shape:Point[],from:Mark,s:number,on:number){
  if(on<.999){c.save();c.globalAlpha*=(1-on)*.71;polygon(c,shape,night);c.restore()}
  if(on>.001){
    const g=c.createRadialGradient(from.x,from.y,0,from.x,from.y,s*.98)
    g.addColorStop(0,'#ffc65e2e');g.addColorStop(.36,'#c9741f1f');g.addColorStop(.63,'#1c14247d');g.addColorStop(1,'#071224d9')
    c.save();c.globalAlpha*=on;polygon(c,shape,g);c.restore()
  }
}
function hull(p:Point[]){
  const all=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=(list:Point[])=>{
    const out:Point[]=[]
    for(const q of list){
      while(out.length>1){
        const [a,b]=[out.at(-2)!,out.at(-1)!]
        if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])>0)break
        out.pop()
      }
      out.push(q)
    }
    return out.slice(0,-1)
  }
  return [...half(all),...half(all.reverse())]
}
const shade={x:.37,y:1.55,d:.3,length:.36,r:.1}
function lamp(c:C,p:Place,on:number,s:number,line:number,below:boolean){
  // Reflections and seams are finer than a pixel on the desks further away.
  const close=ease(55,100,s)
  const foot=p(.47,back-.03,.13),neck=p(.47,back+.27,.1),head=p(shade.x,shade.y+.02,shade.d-.04)
  oval(c,foot.x,foot.y,.085*s,.05*s,close?tint(c,foot.x-.08*s,0,foot.x+.08*s,0,'#5b3a19','#f0c26a','#a87231','#4a2c16'):'#a3773a',0,line)
  const brass=close?tint(c,neck.x-.03*s,0,neck.x+.03*s,0,'#6e451c','#ffd885','#8c5a26'):'#b98a45'
  for(const [w,ink] of [[.034*s+2*line,'#201420'],[.034*s,brass]] as const){
    c.beginPath();c.moveTo(foot.x,foot.y);c.quadraticCurveTo(neck.x,neck.y,head.x,head.y)
    c.lineWidth=w;c.strokeStyle=ink;c.lineCap='round';c.stroke()
  }
  const at=(side:number,q:number)=>point(p(shade.x+side*shade.length/2,shade.y+shade.r*.82*Math.sin(q),shade.d+shade.r*Math.cos(q)))
  const arc=Array.from({length:9},(_,i)=>-.12+(Math.PI+.24)*i/8)
  const skin=hull([-1,1].flatMap(side=>arc.map(q=>at(side,q))))
  const [x,y]=at(0,.15),[X,Y]=at(0,2.9)
  polygon(c,skin,tint(c,x,y,X,Y,'#2f9a63','#5fd397','#1d7a4c','#0e4a35','#0a3029'),line*1.15,'#160f16')
  if(on<.999){c.save();c.globalAlpha*=(1-on)*.66;polygon(c,skin,night);c.restore()}
  // Glass: a long soft reflection, a short one, and the seam at each end.
  if(close){
    c.save();c.globalAlpha*=close*(.25+.75*on);c.lineCap='round'
    for(const [q,from,to,w,ink] of [[1.2,-.82,.7,.03,'#a8f5c83d'],[1.24,-.7,.35,.011,'#e8ffeea6'],[1.24,.47,.6,.011,'#e8ffee80']] as const)
      edge(c,at(from,q),at(to,q),w*s,ink)
    c.restore()
    const opacity=c.globalAlpha
    for(const side of [-.93,.93]){
      c.beginPath();for(const q of arc)c.lineTo(...at(side,q))
      c.lineWidth=line*.7;c.strokeStyle='#0b2a20';c.globalAlpha=opacity*close;c.stroke()
    }
    c.globalAlpha=opacity
  }
  if(on>.01){
    c.save();c.globalAlpha*=on
    if(below)polygon(c,[at(-1,-.1),at(1,-.1),at(1,Math.PI+.1),at(-1,Math.PI+.1)],'#fff3c0')
    else edge(c,at(-.94,-.1),at(.94,-.1),.017*s,'#fff2ae')
    c.restore()
  }
}

// A sheet comes down in the lamplight, tilting this way and that, and lies
// down on the unfinished line. Its shadow meets it there.
const leaf={w:.33,h:.33*print.h/print.w,x:.172,s:.385}
function falling(d:Desk,t:number){
  // The first one waits until the notebook has been read. Then it drops
  // quickly from the left, clear of the lamp.
  const own=d.on<1e3,time=own?.6:1.05
  const k=Math.min(1,Math.max(0,(t-d.land+time)/time)),free=1-k,sway=d.seed*2.4
  return {k,up:1.62*free**1.55,x:leaf.x+(own?-.47*free**1.2:.34*free*Math.sin(3.9*k+sway)),s:leaf.s-.12*free*Math.cos(3.1*k+sway),
    turn:.085+(own?-.62:d.seed%2?.9:-.8)*free**1.3,roll:.62*free**.8*Math.sin(6.6*k+sway),pitch:.5*free**.8*Math.cos(5.7*k+sway),curl:.075*free}
}
function paper(c:C,d:Desk,t:number,p:Place,pages:HTMLCanvasElement[],on:number,s:number,line:number){
  const f=falling(d,t)
  if(f.k<=0)return
  const top=board(p),co=Math.cos(f.turn),si=Math.sin(f.turn)
  const spread=(up:number,dx=0,ds=0,grow=1):Surface=>(u,v)=>{
    const x=(u-.5)*leaf.w*grow,y=(v-.5)*leaf.h*grow
    return top(f.x+dx+x*co-y*si,f.s+ds+x*si+y*co,up&&Math.max(.004,f.up+x*Math.sin(f.roll)*2.1+y*Math.sin(f.pitch)*2.1+f.curl*Math.sin(Math.PI*v)*2-.02*(1-f.k)))
  }
  const corners=(at:Surface)=>[at(0,0),at(1,0),at(1,1),at(0,1)].map(point)
  const near=s>130
  c.save()
  if(near){c.beginPath();for(const [x,q] of [[-wide/2,0],[wide/2,0],[wide/2,slope],[-wide/2,slope]])c.lineTo(...point(top(x,q)));c.clip()}
  c.globalAlpha*=.5*(.3+.7*on)*Math.exp(-2.3*f.up)
  // The lamp stands on the right, so the shadow runs ahead to the left.
  polygon(c,corners(spread(0,-.014-.46*f.up,.016+.3*f.up,1+.2*f.up)),'#120a10')
  c.restore()
  const at=spread(1)
  if(at(.5,.5).depth<.45)return
  const rim=near?[...Array.from({length:9},(_,i)=>at(0,1-i/8)),...Array.from({length:9},(_,i)=>at(1,i/8))].map(point):corners(at)
  if(s*leaf.w>26){
    c.save()
    // One clip around the whole sheet keeps its curled edges clean. While it
    // twists, the strips don't quite meet: plain paper lies underneath.
    if(near){c.beginPath();for(const q of rim)c.lineTo(...q);c.clip();c.fillStyle='#fef9eb';c.fill()}
    lay(c,fitting(pages,s*leaf.w),near?(u,v)=>at(-.02+1.04*u,-.01+1.02*v):at,f.k<1&&near?26:1)
    c.restore()
    if(near)polygon(c,rim,null,line*.8,'#4a3526')
  }else polygon(c,corners(at),'#f8eed6',line*.6,'#5d4632')
  const under=(1-on)*(.62-.2*(1-f.k))
  if(under>.01){c.save();c.globalAlpha*=under;polygon(c,rim,night);c.restore()}
}

const size=(cam:Camera,p:Place)=>{const m=p(0,1,.36);return {m,s:m.depth>.3?cam.f/m.depth:0}}
const visible=(cam:Camera,m:Mark,s:number)=>s>9&&m.x>-1.4*s&&m.x<cam.w+1.4*s&&m.y>-1.6*s&&m.y<cam.h+1.6*s
export function desk(c:C,cam:Camera,d:Desk,t:number,a:Art){
  const p=place(cam,d),{m,s}=size(cam,p)
  if(!visible(cam,m,s))return
  const here=ease(morning,morning+.8,t)
  if(here<=0)return
  const {own,others,proof:pages,bare}=prepareDesks(a),top=board(p)
  const on=burning(d,t),line=Math.max(.55,Math.min(3.2,s*.0085)),h=wide/2
  const front4=(x:number,X:number,y:number,Y:number,q:number)=>[p(x,Y,q),p(X,Y,q),p(X,y,q),p(x,y,q)].map(point)
  c.save();c.globalAlpha*=here
  if(cam.altitude>d.floor-.5){
    // Legs and the dark under the desk, then its front edge.
    const under=p(0,front-.1,deep-.12),floor=p(0,0,deep-.12)
    polygon(c,front4(-h+.03,h-.03,0,front-.1,deep-.12),s>60?tint(c,under.x,under.y,floor.x,floor.y,'#0f0a13','#1a1118','#2b1c1d'):'#130d16')
    if(s>40)for(const x of [-h+.02,h-.1])polygon(c,front4(x,x+.08,0,front-.1,deep-.03),'#2d1a18',line*.8,'#120b12')
    const lip=front4(-h,h,front-.115,front,deep)
    polygon(c,lip,on>.5?'#70411f':'#33201f',line,'#160f16')
    const shape=[top(-h,0),top(h,0),top(h,slope),top(-h,slope)].map(point)
    if(s>34){
      const all=d.bay===home.bay&&d.story===home.story?own:others[d.seed%3]
      lay(c,fitting(all,s*wide),(u,v)=>top((u-.5)*wide,v*slope),1,Math.abs(cam.axis+d.a)>.03&&s>150?3:1)
    }else{
      polygon(c,shape,'#8a5229')
      polygon(c,[top(-.31,.12),top(.31,.12),top(.31,.58),top(-.31,.58)].map(point),'#efdfba')
    }
    daylight(c,shape,top(.24,.3),s,on)
    polygon(c,shape,null,line,'#160f16')
  }
  lamp(c,p,on,s,line,cam.altitude<d.floor+shade.y)
  // The lamp stands at the back, so a falling sheet passes in front of it.
  if(cam.altitude>d.floor-.5)paper(c,d,t,p,s>130?bare:pages,on,s,line)
  c.restore()
}
// The light in the air around each lamp and on the books behind it.
export function lamplight(c:C,cam:Camera,t:number){
  if(t<morning)return
  c.save();c.globalCompositeOperation='screen'
  const opacity=c.globalAlpha,haze=glow()
  for(const d of desks){
    const on=burning(d,t)
    if(on<.004)continue
    const p=place(cam,d),{m,s}=size(cam,p)
    if(!visible(cam,m,s))continue
    const {x,y}=p(shade.x,shade.y-.05,shade.d+.04),close=ease(230,620,s)
    // In the dark a single lamp reaches further.
    const alone=t>d.on?1.5:1
    c.globalAlpha=opacity*on*mix(.86,.2,close)
    const r=s*alone*mix(.86,.62,close)
    c.drawImage(haze,x-r,y-r,2*r,2*r)
    c.globalAlpha=opacity*on*mix(.34,.1,close)
    c.drawImage(haze,x-2.3*r,y-1.7*r,4.6*r,3.4*r)
  }
  c.restore()
}
