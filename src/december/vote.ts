// "The House voted 331 to 0", December 21. Two places and one light.
// The sky of the scene before is the dark glass of a voting board. The camera
// draws back from it, the galaxies drop into their sockets, and from there the
// votes spread. When everybody has answered the lamps go out, all but one.
// The camera goes in on it. It goes out as well, and comes back as the red
// lamp of a crate on a quay: that shipment can be followed now. The next scene
// takes it as the first of its hundred lights.
import {type C,type Set,type Art,type Point,sat,mix,ease,sheet,oval,rect,line,text,tint,brass,edge,rand,
  halo,dissolve,windowed,spot} from './stage.ts'
import {source} from '../overture/plates.ts'
import {emptied,gone} from '../overture/kept.ts'
import {disk,everyone,courier,developed,framing,veil,stars} from './universe.ts'
import {expansion} from './departure.ts'
import {begin,beam,lampOf,glassOf,ember,redGlass,dark as night} from './metr.ts'
import {face,socket,members,columns,rows,seeds,survivor,answers,leaves,lit,yeas,nays,last,hidden,shown,blinks,stays} from './rollcall.ts'
import {at as starts} from './timing.ts'

const before=starts.vote-starts.cosmos
// The size of the two paintings, before they were packed. The glass of the crate's lamp is here in its own.
const room={w:2180,h:1530},pier={w:2336,h:1752}
const lens={x:1883,y:873.5,r:21.5}
// The tracking lamp beats every other beat, and stays on for the next scene.
export const beacon=(t:number)=>t>=stays-.2?ease(stays-.01,stays+.05,t):
  Math.max(...blinks.map(b=>windowed(t-b,-.01,.05,.4,.66)))

type Frame=Pick<Set,'w'|'h'|'x'|'y'|'k'|'tall'>
// A painting on the screen: px=x+s*u, py=y+s*v.
export type Lay={x:number,y:number,s:number}
const on=(l:Lay,u:number,v:number):Point=>[l.x+l.s*u,l.y+l.s*v]
const about=(l:Lay,fx:number,fy:number,z:number):Lay=>({x:fx+(l.x-fx)*z,y:fy+(l.y-fy)*z,s:l.s*z})

// ------------------------------------------------------------------ cameras
export function chamber({w,h,x,y,k,tall}:Frame):Lay{
  const cx=face.x+face.w/2,s=Math.max((tall?800:735)*k/face.w,x/cx*1.004,(w-x)/(room.w-cx)*1.004)
  const top=Math.max(y-(tall?472:452)*k,h*.03)
  return {x:x-cx*s,y:top-face.y*s,s}
}
// Where the camera stands at the start, the board's glass fills the picture.
function opening(f:Frame){
  const l=chamber(f),[cx,cy]=on(l,face.x+face.w/2,face.y+face.h/2)
  const z=Math.max(f.w/(face.w*l.s),f.h/(face.h*l.s))*1.02
  return {l,z,fx:(f.w/2-z*cx)/(1-z),fy:(f.h/2-z*cy)/(1-z)}
}
type Opening=ReturnType<typeof opening>
export function look(f:Frame,t:number):Lay{
  const {l,z,fx,fy}=opening(f)
  const out=about(l,fx,fy,Math.exp(Math.log(z)*(1-ease(0,1.5,t))+.045*ease(.7,4.1,t)))
  // Towards the last lamp, until its ring is as large as the one on the crate.
  const u=ease(3.42,4.12,t)
  if(!u)return out
  const [sx,sy]=on(out,...socket(survivor)),q=quay(f,last+.1),[px,py]=on(q,lens.x,lens.y)
  const near=about(out,sx,sy,Math.exp(Math.log(lens.r*q.s/(glassR*out.s))*u))
  return {...near,x:near.x+(px-sx)*u,y:near.y+(py-sy)*u}
}
export function quay(f:Frame,t:number):Lay{
  const {w,h,x,y,k,tall}=f,to=begin(w,h,f),mid=1523
  const s=Math.max(840*k/1137,x/mid*1.004,(w-x)/(pier.w-mid)*1.004,to.x/lens.x*1.002,(w-to.x)/(pier.w-lens.x)*1.002)
  // The whole crate first. Then the camera looks up, and the lamp comes to
  // where the next scene has its first light.
  const rise=ease(5.15,6.35,t),foot=tall?mix(h,y,.36):h*.905
  const lay={x:mix(x-mid*s,to.x-lens.x*s,rise),y:mix(foot-1440*s,to.y-lens.y*s,rise),s}
  const [px,py]=on(lay,lens.x,lens.y)
  return about(lay,px,py,1+.12*(1-ease(3.9,5.5,t)))
}

// ------------------------------------------------------------------ glass
const glassR=9.1,collar=12.8
// Glass that isn't lit still has its neighbours in it, along its rim. One cell for
// each of the eight directions: green in the glass, gold on the brass around it.
const cell=64,unit=16.4,sides=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]
function rims(){
  const c=sheet(8*cell,cell);c.lineCap='round'
  for(const [i,[x,y]] of sides.entries()){
    const a=Math.atan2(y,x),m=cell*(i+.5)
    c.globalAlpha=.34;c.strokeStyle='#6dffb0';c.lineWidth=unit*.2
    c.beginPath();c.arc(m,cell/2,unit*.76,a-.3,a+.3);c.stroke()
    c.globalAlpha=.26;c.strokeStyle='#e8c07a';c.lineWidth=unit*.16
    c.beginPath();c.arc(m,cell/2,unit*1.27,a-.36,a+.36);c.stroke()
  }
  return c.canvas
}
type Sprites=Record<'green'|'off'|'glow'|'rims'|'red'|'ember',HTMLCanvasElement>
const blow=():Sprites=>({green:glassOf('#0c8f55','#3df09a','#f4fff2'),off:glassOf('#0b1a1c','#16292b','#2b4443',.5),
  glow:lampOf([0,'#c9ffdd'],[.1,'#5be69a'],[.24,'#1f8a57'],[.45,'#0a3d28'],[.7,'#031610'],[1,'#000000']),
  rims:rims(),red:redGlass(),ember:ember()})
// The two windows under the lamps, in pixels of the painting.
const window=(n:0|1)=>({x:face.x+(n?628:248),y:face.y+463,w:n?52:134,h:66})
const zoom=2
// The board without a light in it: a row of sockets at a time.
function* mount(a:Art,{off}:Sprites):Generator<void,HTMLCanvasElement>{
  const c=sheet(face.w*zoom,face.h*zoom);c.scale(zoom,zoom);c.translate(-face.x,-face.y);c.imageSmoothingQuality='high'
  for(let i=0;i<members;i++){
    if(i&&i%columns===0)yield
    const [x,y]=socket(i),s=glassR/lens.r,r=glassR*1.07
    spot(c,x+1.2,y+2.4,collar*1.3,collar*1.3,'#01050cd0','#01050c88','#01050c00')
    // The painted ring, down to its raised collar.
    c.save();c.beginPath();c.arc(x,y,collar,0,7);c.clip()
    c.drawImage(source(a.bezel),x-48*s,y-48.5*s,96*s,96*s);c.restore()
    // The brass catches some light of its own, lit lamp or not.
    c.save();c.globalCompositeOperation='lighter';c.lineWidth=1.5
    c.strokeStyle=tint(c,x,y-collar,x,y+collar,'#c99a55','#6b4a22','#2a1a0c');c.beginPath();c.arc(x,y,collar-1.6,0,7);c.stroke();c.restore()
    oval(c,x,y,collar,collar,'#0000',0,1.1,'#0b1018')
    c.drawImage(off,x-r,y-r,2*r,2*r)
  }
  yield
  for(const n of [0,1] as const){
    const {x,y,w,h}=window(n)
    text(c,n?'NAYS':'YEAS',x-16,y+45,34,'#d9b67a','900 Gotham','right')
    rect(c,x-6,y-6,w+12,h+12,7,brass(c,y-6,y+h+6),1.6,edge)
    rect(c,x,y,w,h,3,'#04080f',1.2,'#02040a')
  }
  return c.canvas
}
let glass:Sprites|undefined,board:HTMLCanvasElement|undefined,work:ReturnType<typeof mount>|undefined,made:Art|undefined
const unhang=()=>{gone(board);board=work=undefined}
// One part of it, for the pictures before the scene. A jump does the rest at once.
// The board is large, and nobody sees it any more once the crate stands there.
export function wire(a:Art,t:number){
  if(made!==a){unwire();made=a}
  if(!glass)glass=blow()
  else if(t>=hidden)unhang()
  else if(!board){
    const steps=work??=mount(a,glass);work=undefined
    const {done,value}=steps.next()
    if(done)board=value
    else work=steps
    return false
  }
  return !!board||t>=hidden
}
export function unwire(){
  if(!made)return
  unhang();if(glass)gone(...Object.values(glass))
  glass=made=undefined
}
emptied(unwire)

// ------------------------------------------------------------------ painting
// The paintings are as wide as the widest frame. On a phone there is more
// above and below: there they go on as their own mirror, under the headline.
function lay(c:C,im:CanvasImageSource,size:typeof room,{x,y,s}:Lay,h:number){
  const w=size.w*s,H=size.h*s
  c.drawImage(im,x,y,w,H)
  for(const [show,edge] of [[y>0,y],[y+H<h,y+H]] as const)if(show){
    c.save();c.translate(0,2*edge);c.scale(1,-1);c.drawImage(im,x,y,w,H);c.restore()
  }
}
function add(c:C,im:CanvasImageSource,size:typeof room,l:Lay,h:number,much:number){
  if(much<=0)return
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,much);lay(c,im,size,l,h);c.restore()
}
function shade(c:C,w:number,h:number,much:number){
  if(much>0)dissolve(c,much,()=>{c.fillStyle=night;c.fillRect(0,0,w,h)})
}
const burns=(i:number,t:number)=>t<answers[i]-.02?0:ease(answers[i]-.02,answers[i]+.09,t)*(1-ease(leaves[i],leaves[i]+.13,t))
function digits(c:C,n:0|1,value:number,glow:number){
  const {x,y,w,h}=window(n),cell=n?w:w/3,s=String(value).padStart(n?1:3,' ')
  for(const [i,d] of [...s].entries()){
    const u=x+i*cell
    rect(c,u+1.5,y+1.5,cell-3,h-3,3,tint(c,0,y,0,y+h,'#1b2836','#26384a','#141f2b','#1d2b39'))
    if(d!==' ')text(c,d,u+cell/2,y+h/2+19.5,55,'#fff3d2','900 Gotham','center')
    line(c,[u+1.5,y+h/2],[u+cell-1.5,y+h/2],1.5,'#050a11')
    if(glow)dissolve(c,.16*glow,()=>rect(c,u+1.5,y+1.5,cell-3,h-3,3,'#6dffb0'))
  }
}
const quiet=answers.flatMap((t,i)=>t>1e6?[i]:[]),around=quiet.map(i=>sides.flatMap(([x,y],n)=>{
  const u=i%columns+x,v=Math.floor(i/columns)+y
  return u>=0&&u<columns&&v>=0&&v<rows?[[v*columns+u,n]]:[]
}))
function mirrors(c:C,l:Lay,all:number[],im:HTMLCanvasElement){
  const r=glassR*l.s*cell/unit/2
  c.save();c.globalCompositeOperation='lighter'
  for(const [q,i] of quiet.entries()){
    const [x,y]=on(l,...socket(i))
    for(const [j,n] of around[q])if(all[j]>.02){
      c.globalAlpha=all[j];c.drawImage(im,n*cell,0,cell,cell,x-r,y-r,2*r,2*r)
    }
  }
  c.restore()
}
function lamps(c:C,l:Lay,t:number,{glow,green}:Sprites,which:number[],wide=2.7){
  const list=which.flatMap(i=>{
    const a=burns(i,t)
    return a>.004?[[...on(l,...socket(i)),a,Math.exp(-(t-answers[i])*8)]]:[]
  })
  c.save();c.globalCompositeOperation='lighter'
  for(const [x,y,a,pop] of list){
    const r=glassR*l.s*(wide+2.6*pop)
    c.globalAlpha=Math.min(1,a*(.62+.38*pop));c.drawImage(glow,x-r,y-r,2*r,2*r)
  }
  c.restore();c.save()
  for(const [x,y,a] of list){
    const r=glassR*l.s*1.07
    c.globalAlpha=a;c.drawImage(green,x-r,y-r,2*r,2*r)
  }
  c.restore()
}
const others=answers.flatMap((_,i)=>i===survivor?[]:[i])
// Where a point of the last picture of the scene before has got to, in the glass.
function skyward(f:Opening,l:Lay){
  const z=l.s/(f.l.s*f.z)
  return {z,to:(u:number,v:number):Point=>[l.x+(u-(f.fx+(f.l.x-f.fx)*f.z))*z,l.y+(v-(f.fy+(f.l.y-f.fy)*f.z))*z]}
}
const pane=(c:C,l:Lay)=>{c.beginPath();c.rect(...on(l,face.x,face.y),face.w*l.s,face.h*l.s);c.clip()}
// The sky as the scene before leaves it, now only as wide as the glass it is in.
function sky(s:Set,f:Opening,l:Lay,t:number){
  const {c,w,h,a,x,y,k}=s,{z,to}=skyward(f,l),show=1-ease(.3,1.1,t)
  c.save();pane(c,l)
  dissolve(c,show,()=>{
    c.translate(...to(0,0));c.scale(z,z)
    // The same painting in the same place, but not cut off at the frame, for the glass is
    // larger. Where the painting ends as well, it goes on as its own mirror.
    const im=source(a.universe),q=Math.max(w/im.width,h/im.height),W=im.width*q,H=im.height*q
    const X=(w-W)*framing[0],Y=(h-H)*framing[1]
    for(const i of [0,-1,1])for(const j of [0,-1,1]){
      const l=X+i*W,u=Y+j*H
      if(l>2*w||l+W<-w||u>2*h||u+H<-h)continue
      c.save();c.translate(i?l+W:l,j?u+H:u);c.scale(i?-1:1,j?-1:1);c.drawImage(im,0,0,W,H);c.restore()
    }
    c.fillStyle=veil;c.fillRect(-w,-h,3*w,3*h)
    c.translate(x,y);c.scale(k,k);c.globalCompositeOperation='lighter'
    stars(c,before+t,[-x/k,-y/k,(w-x)/k,(h-y)/k],show)
    // The light that has left is out of the picture before its edge comes in.
    if(t<.23)dissolve(c,1-ease(.14,.23,t),()=>courier(c,before+t+5.5*t*t))
  })
  c.restore()
}
// The galaxies, on this side of the glass. Each one has a socket to go to.
function arrivals(s:Set,f:Opening,l:Lay,t:number){
  const {c,x,y,k}=s,{z,to}=skyward(f,l),g=expansion(before+t)
  c.save();pane(c,l);c.globalCompositeOperation='lighter'
  for(const [i,[u,v,b,angle,flat]] of everyone.entries()){
    const {lamp,at:land}=seeds[i]
    if(t>=land+.1)continue
    const p=sat(t/land),fall=p*p*(2.4-1.4*p)
    const [hx,hy]=on(l,...socket(lamp)),[gx,gy]=to(x+k*g*u,y+k*g*v)
    const px=mix(gx,hx,fall),py=mix(gy,hy,fall),size=mix(b*1.29*k*z,glassR*1.6*l.s,fall)
    dissolve(c,(i?.42+.54*rand(i+70):1)*(1-ease(.78,1,p)),()=>disk(c,before+t,px,py,i,size,angle*(1-fall),mix(flat,.9,fall)))
    dissolve(c,ease(.35,.9,p)*(1-ease(land,land+.1,t)),()=>{
      halo(c,px,py,size*1.1,size*1.1,'white');halo(c,px,py,size*.42,size*.42,'white')
    })
  }
  c.restore()
}

export function vote(s:Set){
  const {c,w,h,a,t}=s
  // Whatever wasn't ready, after a jump, is made now.
  while(!wire(a,t));
  const k=glass!
  if(t<hidden)hall(s,k)
  else shade(c,w,h,1)
  if(t>shown)dissolve(c,ease(shown,shown+.38,t),()=>harbour(s))
  // One ring of brass stays while the place around it changes.
  if(t>last-.1&&t<last+.7)ring(s,k)
  // In the dark behind the cloud it takes the size it has in the next scene.
  const l=quay(s,t);beam(c,k.ember,k.red,...on(l,lens.x,lens.y),mix(lens.r*l.s,begin(w,h,s).r,ease(5.95,6.35,t)),beacon(t))
}
function hall(s:Set,k:Sprites){
  const {c,w,h,a,t}=s,f=opening(s),l=look(s,t),show=ease(.16,.8,t)
  c.fillStyle='#040a14';c.fillRect(0,0,w,h)
  lay(c,source(a.chamber),room,l,h)
  if(t<1.2)sky(s,f,l,t)
  dissolve(c,show,()=>c.drawImage(board!,...on(l,face.x,face.y),face.w*l.s,face.h*l.s))
  if(t<1.2){developed();arrivals(s,f,l,t)}
  const all=answers.map((_,i)=>burns(i,t)),level=all.reduce((n,a)=>n+a,0)/yeas
  add(c,source(a['chamber-light']),room,l,h,level)
  c.save();c.translate(l.x,l.y);c.scale(l.s,l.s)
  dissolve(c,show*ease(.35,.8,t),()=>{digits(c,0,lit(t),level);digits(c,1,nays,level)})
  c.restore()
  const late=ease(3.5,last+.1,t)
  shade(c,w,h,late)
  if(level>0&&late<.9)mirrors(c,l,all,k.rims)
  lamps(c,l,t,k,others)
  lamps(c,l,t,k,[survivor],4.2)
}
function harbour(s:Set){
  const {c,w,h,a,t}=s,l=quay(s,t)
  lay(c,source(a.quay),pier,l,h)
  add(c,source(a['quay-light']),pier,l,h,beacon(t))
  // A cloud before the moon. In the dark nothing is left but the lamp.
  shade(c,w,h,ease(5.95,6.38,t))
}
function ring(s:Set,k:Sprites){
  const {c,a,t}=s,early=t<last+.1,q=quay(s,t),l=look(s,t)
  const [x,y]=early?on(l,...socket(survivor)):on(q,lens.x,lens.y),z=early?glassR*l.s/lens.r:q.s
  dissolve(c,.8*ease(last-.1,last+.04,t)*(1-ease(last+.3,last+.7,t)),()=>c.drawImage(source(a.bezel),x-48*z,y-48.5*z,96*z,96*z))
  if(early)lamps(c,l,t,k,[survivor],4.2)
}
