import {type C,type Set,type Art,type Point,cover,rect,line,oval,pen,spot,sheet,rand,dissolve,mix,sat,tint,ease,
  halo,brass,bolt,windowed,indicator,edge} from './stage.ts'
import {source} from '../overture/plates.ts'
import {skyline,glaze,type Tower} from './windows.ts'
import {disk,neighbourhood,courier,develop} from './universe.ts'
import {expansion} from './departure.ts'
import {closeUp,lightIn} from './thousands.ts'
import {R,rise,tread,steps,bar,foot,top,level,half,arm,desk,box,go,lamp as warn,shut,halt,heroes,
  result,rehearse,where,turn,ground,stepAt,type Place} from './marbles.ts'
import {emptied} from '../overture/kept.ts'

// A street that ends in a flight of wide stone steps, on a wet night. A
// hundred red lights run at the barrier. It stops 15. The night watchman at
// the top looks out through the open archway, so he sees no more than the two
// that cross his desk. Then all of them stand still and turn white: a test.
export {rehearse}
const end=11.2,rises=10
// Red to white, from the barrier up to the desk. The last one is the light
// that goes on into the window.
let order:number[]|undefined
export function whitens(i:number){
  if(!order){
    const {seen}=result(),chosen=hero()
    const rank=box.map((_,j)=>j).sort((a,b)=>key(a)-key(b))
    order=[]
    function key(j:number){return j===chosen?99:seen.includes(j)?98:where(j,halt).z+.03*where(j,halt).x}
    rank.forEach((j,n)=>{order![j]=8.4+1.55*n/99})
  }
  return order[i]
}
export const hero=()=>result().seen.reduce((a,b)=>where(a,halt).x>where(b,halt).x?a:b)
// For the sound: what happens when, and where on the screen from -1 to 1.
export function cues(){
  const r=result(),side=(x:number,z:number)=>+(x*28/z/3).toFixed(3)
  const hits=(l:{t:number,x:number,z:number,v:number}[])=>l.map(({t,x,z,v})=>({t:+t.toFixed(3),x:side(x,z),v:+v.toFixed(2)})).sort((a,b)=>a.t-b.t)
  return {run:go,lamp:warn,bar:shut,stopped:hits(r.bars),leaps:hits(r.leaps),clicks:hits(r.clicks),
    stairs:r.stairs.map(({t,x,z,v,step})=>({t:+t.toFixed(3),x:side(x,z),v:+v.toFixed(2),step})).sort((a,b)=>a.t-b.t),
    desk:r.desks.map(d=>({in:+d.t.toFixed(3),ball:d.ball})),halt,
    white:box.map((_,i)=>({t:+whitens(i).toFixed(3),x:side(where(i,halt).x,where(i,halt).z)})).sort((a,b)=>a.t-b.t),rise:rises}
}

// ------------------------------------------------------------------ camera
// A long lens on a crane. It looks up between the towers, sinks to the street
// and follows the lights forward until everything stands in one picture. The
// plate of the lens shifts, so that walls stay upright.
const F=3727
function camera(w:number,h:number,t:number,s:Pick<Set,'x'|'y'|'k'|'tall'>){
  const {x,y,k,tall}=s
  const down=ease(.9,6.3,t),f=F*k*(tall?.97:1)
  const H=mix(8.6,tall?5.3:4.6,down),cz=mix(-4,0,down)
  // The point of the street that stays at one height in the picture.
  const aim=mix(15.1,tall?21.1:21.4,ease(1.4,6.2,t)),low=y+k*(tall?mix(410,455,down):mix(426,424,down))
  const tilt=1420*k*(1-ease(-.1,1.52,t))
  return {k,f,H,cz,vx:x-14*k,vy:low-f*H/(aim-cz)+tilt,tilt,w,h,tall}
}
type View=ReturnType<typeof camera>
const X=(v:View,x:number,z:number)=>v.vx+v.f*x/(z-v.cz)
const Y=(v:View,e:number,z:number)=>v.vy+v.f*(v.H-e)/(z-v.cz)
const scale=(v:View,z:number)=>v.f/(z-v.cz)

// ------------------------------------------------------------------ stone
type Stone={ground:HTMLCanvasElement,step:HTMLCanvasElement,risers:HTMLCanvasElement[],wall:HTMLCanvasElement}
type Quarry={day:Stone,night:Stone,glow:Record<'red'|'white'|'warm',HTMLCanvasElement>,ball:Record<'red'|'white',HTMLCanvasElement>}
let quarry:Partial<Quarry>&{key?:Art}={}
const slab={x:131,y:128,w:768,h:768}
// One slab at a time: Safari takes about 4 ms over each.
function* cutStone(a:Art,tone?:string[]):Generator<void,Stone>{
  const make=(w:number,h:number,draw:(c:C)=>void)=>{
    const c=sheet(w,h);c.imageSmoothingQuality='high';draw(c)
    if(tone){c.globalCompositeOperation='multiply';c.fillStyle=tint(c,0,0,0,h,...tone);c.fillRect(0,0,w,h)}
    return c.canvas
  }
  // Already as flat as it will be seen, or the joints flicker on the way.
  const {x,y,w,h}=slab
  const flat=make(1536,192,c=>{for(const i of [0,1])c.drawImage(source(a.paving),x,y,w,h,i*768,0,768,192)});yield
  const step=make(1200,40,c=>{for(let i=0;i<4;i++)c.drawImage(source(a.paving),x+(i%3)*90,y+130*(i%2)+3,512,120,i*330-60,0,332,40)});yield
  const wall=make(1200,480,c=>{for(const i of [0,1])c.drawImage(source(a.paving),x,y,w,h*.8,i*600,0,600,480)})
  const risers:HTMLCanvasElement[]=[]
  for(let i=0;i<steps;i++){
    yield
    risers.push(make(1200,48,c=>{
      const row=1+i%3,W=451
      for(let j=-1;j<3;j++){
        c.save();const flip=(i+j)%2!==0;c.translate(j*W+(i*173)%W+(flip?W:0),0);c.scale(flip?-1:1,1)
        c.drawImage(source(a.riser),0,160*row+1,1493,158,0,0,W+.6,48);c.restore()
      }
    }))
  }
  return {ground:flat,step,risers,wall}
}
function lampOf(...colors:[number,string][]){
  const c=sheet(256,256),g=c.createRadialGradient(128,128,0,128,128,128)
  for(const [at,color] of colors)g.addColorStop(at,color)
  c.fillStyle=g;c.fillRect(0,0,256,256)
  return c.canvas
}
// Glass with a light in it. The window of the sky in it stays where it is,
// only the inside turns.
function glassOf(rim:string,body:string,core:string){
  const c=sheet(128,128);c.translate(64,64);c.scale(60,60)
  const g=c.createRadialGradient(.06,.14,0,0,0,1)
  g.addColorStop(0,core);g.addColorStop(.42,body);g.addColorStop(.86,rim);g.addColorStop(1,rim)
  oval(c,0,0,1,1,g)
  c.lineWidth=.06;c.strokeStyle='#1c0d1688';c.beginPath();c.arc(0,0,.965,0,7);c.stroke()
  // Light gathers on the side away from the sky.
  c.globalCompositeOperation='lighter'
  c.lineWidth=.13;c.strokeStyle=core+'66';c.beginPath();c.arc(0,0,.78,.5,2.5);c.stroke()
  c.globalCompositeOperation='source-over'
  oval(c,-.36,-.44,.27,.15,'#ffffffd8',-.75)
  oval(c,-.62,-.12,.07,.12,'#ffffff8c',.2)
  return c.canvas
}
// Cut and ground before the scene begins, one piece at a call. A jump cuts
// the rest on the spot.
let slabs:Generator<void,Stone>|undefined
function cut(a:Art,tone?:string[]){
  const {done,value}=(slabs??=cutStone(a,tone)).next()
  if(!done)return
  slabs=undefined
  return value
}
export function build(a:Art){
  if(quarry.key!==a){quarry={key:a};slabs=undefined}
  if(!quarry.day)quarry.day=cut(a)
  else if(!quarry.night)quarry.night=cut(a,['#1d3049','#243a55','#1b2d45'])
  else if(!quarry.glow)quarry.glow={
    red:lampOf([0,'#ff9468'],[.07,'#e5573a'],[.17,'#9c2a1a'],[.33,'#4a110c'],[.6,'#160403'],[1,'#000000']),
    white:lampOf([0,'#fff6e6'],[.07,'#d8c8b0'],[.17,'#8b7f70'],[.33,'#403a35'],[.6,'#131110'],[1,'#000000']),
    warm:lampOf([0,'#ffd694'],[.2,'#d99a4e'],[.5,'#6d4219'],[.8,'#1c0f05'],[1,'#000000'])
  }
  else if(!quarry.ball)quarry.ball={red:glassOf('#b32c1f','#ff7650','#fff0dc'),white:glassOf('#8d95a6','#eeebe6','#ffffff')}
  else return true
  return false
}
function prepare(a:Art){while(!build(a));return quarry as Quarry}
export function strike(){
  if(!quarry.key&&!layers.sum)return
  for(const c of Object.values(layers))c.canvas.width=c.canvas.height=0
  quarry={};slabs=undefined;layers={};still=''
}
emptied(strike)

const cap=level+.36
function strips(c:C,v:View,tile:HTMLCanvasElement,e:number,from:number,to:number,left:number,right:number){
  // One slice of the ground at a time, each at its own size.
  const size=3.2
  for(let z=to;z>from+1e-6;){
    const near=Math.max(from,Math.ceil((z-1e-6)/.4-1)*.4),mid=(z+near)/2,m=scale(v,mid)
    const y0=Y(v,e,z),y1=Y(v,e,near)
    if(y1>0&&y0<v.h){
      const row=(near/size+1e-6)%1*192,tall=Math.min(192-row,(z-near)/size*192)
      for(let x=Math.floor(left/6.4)*6.4;x<right;x+=6.4){
        const X0=v.vx+m*x
        if(X0>v.w||X0+m*6.4<0)continue
        // Far is up on the screen, and up on the tile.
        c.drawImage(tile,0,192-row-tall,1536,tall,X0,y0-.4,m*6.4+.6,y1-y0+.8)
      }
    }
    z=near
  }
}
function masonry(c:C,v:View,s:Stone,day:boolean){
  const bottom=Math.max(9,v.cz+v.f*v.H/(v.h-v.vy)-.5)
  strips(c,v,s.ground,level,foot,top,-10,6)
  strips(c,v,s.ground,level,top,36.2,-10,6)
  // The walls on both sides of the steps, first their inner faces.
  for(const side of [-1,1])for(let i=0;i<steps;i++){
    const a=foot+i*tread,b=i===steps-1?top+1.2:a+tread,e=rise*(i+1),p=side*half
    pen(c,[[X(v,p,a),Y(v,cap,a)],[X(v,p,b),Y(v,cap,b)],[X(v,p,b),Y(v,e,b)],[X(v,p,a),Y(v,e,a)]],
      day?(i%2?'#5b6a76':'#657480'):i%2?'#121f31':'#142439')
    line(c,[X(v,p,b),Y(v,cap,b)],[X(v,p,b),Y(v,e,b)],1.2*v.k,day?'#2c3844':'#0a1422')
  }
  for(let i=steps;i>0;i--){
    const z=foot+(i-1)*tread,e=rise*i,m=scale(v,z)
    const left=X(v,-half,z),y0=Y(v,e,z)
    // The tread first, then the face in front of it.
    if(i<steps){
      const back=Y(v,e,z+tread),mid=scale(v,z+tread/2)
      c.drawImage(s.step,0,0,1200,40,v.vx-half*mid,back-.4,2*half*mid,y0-back+.8)
    }
    const y1=Y(v,e-rise,z)
    c.drawImage(s.risers[i-1],left,y0,2*half*m,y1-y0+.5)
    // A worn, wet edge catches what light there is.
    c.fillStyle=day?'#dfe8ec':'#6f8ba3';c.globalAlpha=day?.9:.55
    c.fillRect(left,y0-.6*v.k,2*half*m,1.5*v.k)
    c.fillStyle=day?'#2a3440':'#060d18';c.globalAlpha=day?.6:.8
    c.fillRect(left,y0+1.1*v.k,2*half*m,1.1*v.k)
    c.fillRect(left,y1-1.2*v.k,2*half*m,1.4*v.k)
    c.globalAlpha=1
  }
  strips(c,v,s.ground,0,bottom,foot,-10,6)
  // The walls that hold the landing face the street.
  const m=scale(v,foot),y0=Y(v,cap,foot),y1=Y(v,0,foot)
  for(const [a,b] of [[-half-5,-half],[-half-10,-half-5],[half,half+5]]){
    const l=X(v,a,foot),W=(b-a)*m
    if(l>v.w||l+W<0)continue
    c.drawImage(s.wall,0,0,1200,470,l,y0,W+.5,y1-y0)
    c.fillStyle=day?'#8fa0ab':'#1d3048';c.fillRect(l-(a===half?5*v.k:0),y0-7*v.k,W+5*v.k,11*v.k)
    c.fillStyle=day?'#d2dde2':'#5a7690';c.fillRect(l-(a===half?5*v.k:0),y0-7*v.k,W+5*v.k,1.6*v.k)
    c.fillStyle=day?'#39444e':'#08101c';c.fillRect(l,y0+4*v.k,W,2.4*v.k)
    c.fillRect(l,y1-2*v.k,W,3*v.k)
  }
}
// Ten by ten rings of chalk. Somebody has set this up.
function chalk(c:C,v:View,day:boolean){
  c.lineWidth=2.1*v.k
  c.strokeStyle=day?'#ffffff':'#a9bccb'
  const front=box[0].z+.36,back=box[99].z-.36,wide=.44*5+.1
  for(const [i,{x,z}] of box.entries()){
    const m=scale(v,z),y=Y(v,0,z),flat=v.H/(z-v.cz)
    if(y>v.h+20)continue
    c.globalAlpha=(day?.9:.62)*(.75+.25*rand(i))
    c.beginPath();c.ellipse(X(v,x,z),y,.172*m,.172*m*flat*1.08,0,.3*rand(i*3),6.1+.3*rand(i*5));c.stroke()
  }
  c.globalAlpha=day?.9:.6;c.lineWidth=2.8*v.k
  c.beginPath();c.moveTo(X(v,-wide,front),Y(v,0,front));c.lineTo(X(v,wide,front),Y(v,0,front))
  c.lineTo(X(v,wide,back),Y(v,0,back));c.lineTo(X(v,-wide,back),Y(v,0,back));c.closePath();c.stroke()
  c.globalAlpha=1
}

// ------------------------------------------------------------------ city
// December 15's towers as the wings of a stage. The nearest one on the right
// stays dark: that is where the last light goes.
type Wing={z:number,x:number,m:number,start:number,r:Tower}
const wing=(z:number,x:number,row:number,seed:number,start:number,main=false):Wing=>
  ({z,x,m:.035,start,r:{x:x<0?.001:-.001,y:0,d:1,start,main,row,seed}})
const city:Wing[]=[
  wing(330,-3,0,201,.62),wing(330,25,0,208,.74),wing(300,-27,0,212,.7),wing(300,10.5,0,217,.82),wing(270,-13,0,223,.58),
  wing(230,19,1,371,.86),wing(230,-23,1,374,.8),wing(200,-8.4,1,380,.72),wing(200,31,1,383,.94),wing(180,9.6,1,389,.9),
  wing(140,-13.6,2,541,.84),wing(140,17,2,545,.98),wing(110,-6.9,2,548,1.3),wing(110,-20,2,556,.9),wing(100,7.9,2,559,1.3),
  wing(70,-9.6,3,712,1.02),wing(70,-17.6,3,717,1.1),wing(52,-13.4,3,720,1.14),wing(46,-7.7,3,733,1.3),
  wing(46,7.7,3,740,1e6,true)
]
const tall=17.5
const tower=(v:View,q:Wing)=>{
  const s=scale(v,q.z)*q.m
  return {x:X(v,q.x,q.z),y:Y(v,tall,q.z),s}
}
const home=city[city.length-1]
function skies(s:Set,v:View){
  const {c,w,h,a,t}=s
  const horizon=v.vy
  c.fillStyle='#0a1830';c.fillRect(0,0,w,h)
  const start=1420*v.k-v.tilt
  if(start<h*1.05){
    c.save();c.translate(0,-start)
    cover(c,source(a.universe),w,h,.67,.43)
    c.fillStyle='#07132b43';c.fillRect(0,0,w,h)
    c.restore()
  }
  if(t>1.2&&horizon>0)dissolve(c,ease(1.2,1.6,t),()=>{
    const H=Math.max(h*.75,w*.5)
    c.save();c.beginPath();c.rect(0,horizon-H,w,H);c.clip();c.translate(0,horizon-H)
    cover(c,source(a.sidereal),w,H,.5,.8);c.restore()
    rect(c,0,horizon-H,w,H,0,tint(c,0,horizon-H,0,horizon,'#07152c96','#0b1c38a8','#2c3350c8'))
  })
  // The glow of the city over its own streets.
  const mist=ease(.1,1.1,t)
  dissolve(c,mist,()=>{
    spot(c,v.vx,horizon,560*v.k,300*v.k,'#c98a5a66','#80506a33','#3a315000')
    c.fillStyle=tint(c,0,horizon-40*v.k,0,horizon+90*v.k,'#17263f00','#17263f','#101c30')
    c.fillRect(0,horizon-40*v.k,w,h)
  })
}
function streets(s:Set,v:View,go?:Follow){
  const {c,t,w,h}=s
  // Nothing of them shows below the foot of the archway.
  const wall=Y(v,level+.9,36),[l,u,z]=go?[go.px*(1-1/go.z),go.py*(1-1/go.z),go.z]:[0,0,1]
  if(wall<u)return
  glaze()
  let misty=false
  for(const q of city){
    if(!misty&&q.z<100){
      // The far streets lie in haze, and nobody sees where those towers stand.
      misty=true
      const y=Y(v,0,100)
      c.fillStyle=tint(c,0,v.vy-120*v.k,0,Math.max(v.vy+1,y-20*v.k),'#1a294400','#1a2944d0','#131f36')
      c.fillRect(0,v.vy-120*v.k,w,h-v.vy+120*v.k)
    }
    const {x,y,s:m}=tower(v,q)
    if(x+150*m<l||x-150*m>l+w/z||y-100*m>Math.min(wall,u+h/z)||y+508*m<u)continue
    // From the street their arcades are behind the walls.
    c.save();c.translate(x,y);c.scale(m,m)
    c.beginPath();c.rect(-300,-300,600,808);c.clip()
    skyline(c,q.r,q.r.main?Math.max(t,2.1):t,m,[],false)
    c.restore()
  }
}
// The galaxies come down into the city. Each one goes in at a window, turns
// warm on the way, and its light runs on through the rooms next door.
type Nest=[q:number,column:number,floor:number,land:number]
const nests:Nest[]=[[18,18,34,.58],[12,15,31,.42],[14,3,29,.46],[12,8,35,.5],[14,5,36,.54],[18,19,29,.64],[12,17,24,.36],
  [14,1,25,.4],[12,5,28,.46],[14,2,39,.6],[12,11,33,.44],[18,16,37,.66],[14,6,32,.5]]
const pane=(v:View,[q,i,j]:Nest)=>{
  const {x,y,s}=tower(v,city[q]),a=i*10-94
  return {x:x+a*s,y:y+(j*10+5+(q===14?.035:-.035)*a)*s,s}
}
function rooms(c:C,v:View,t:number){
  for(const [n,nest] of nests.entries()){
    const [q,i0,j0,land]=nest,age=t-land
    if(age<0)continue
    const {x,y,s}=pane(v,nest),reach=1+17*age,wide=Math.ceil(reach)
    if(y<-60*s)continue
    for(let j=-wide;j<=wide;j++)for(let i=-wide;i<=wide;i++){
      const far=Math.hypot(i,j*1.15),seed=n*311+i*37+j*91
      if(i0+i<0||i0+i>19||far>reach||far&&rand(seed)<.3+.035*far)continue
      const px=x+i*10*s,py=y+(j*10+(q===14?.35:-.35)*i)*s,on=ease(far-.2,far+1.1,reach)
      c.globalAlpha=on;c.fillStyle=rand(seed+7)>.6?'#ffe3a0':'#eda955'
      c.fillRect(px-3.4*s,py-3.8*s,6.6*s,7.4*s)
      c.globalAlpha=on*.5;c.fillStyle='#fff3cc';c.fillRect(px-3.4*s,py-.6*s,6.6*s,3*s)
    }
    c.globalAlpha=1
    c.save();c.globalCompositeOperation='lighter'
    dissolve(c,.5,()=>halo(c,x,y,(30+90*age)*s,(30+90*age)*s,'gold'));c.restore()
  }
}
function galaxies(s:Set,v:View){
  const {c,t,k,x,y}=s
  if(t>1)return
  for(let i=0;i<3;i++)develop()
  rooms(c,v,t)
  const drift=(1420*v.k-v.tilt)/k,g=expansion(6.4+t)
  c.save();c.translate(x,y);c.scale(k,k)
  c.globalCompositeOperation='lighter'
  const list=[[0,0,169/1.29*1.26,-.41,.687],...neighbourhood]
  for(const [i,[u,p,b,angle,flat]] of list.entries()){
    const nest=nests[i],land=nest[3]
    if(t>=land+.12)continue
    const f=sat((t+.12)/(land+.12)),fall=f*f*(2.2-1.2*f),to=pane(v,nest)
    const bx=(to.x-x)/k,by=(to.y-y)/k,small=9*to.s/k
    const px=mix(g*u,bx,ease(0,1,fall)),py=mix(g*p-drift,by,fall)
    const size=mix(b*1.29,small,fall**.7),warm=ease(.3,.85,f)
    dissolve(c,(i?.42+.54*rand(i+70):1)*(1-ease(.7,1,f)),()=>disk(c,6.4+t,px,py,i,size,angle*(1-fall),mix(flat,.6,fall)))
    dissolve(c,warm*(1-ease(land,land+.12,t)),()=>{
      halo(c,px,py,Math.max(size*.95,small*3),Math.max(size*.8,small*3),'gold')
      oval(c,px,py,Math.max(small*.5,size*.09),Math.max(small*.5,size*.08),'#fff0c4')
    })
  }
  c.translate(0,-drift)
  if(t<.4)courier(c,6.4+t)
  c.restore()
}

// ------------------------------------------------------------------ furniture
const man={x:-.06,z:32.35,m:1/466},table={m:1/408}
function archway(c:C,v:View,a:Art){
  const im=source(a.archway),z=36,m=scale(v,z),W=8.6*m,H=W*798/1560,x=X(v,0,z),y=Y(v,level,z)+2*v.k
  for(const side of [-1,1]){
    const w=W*.262
    for(let i=0;i<4;i++){
      const l=side<0?x-W/2-(i+1)*w:x+W/2+i*w
      if(l>v.w||l+w<0)continue
      c.drawImage(im,side<0?0:1560*.738,0,1560*.262,798,l,y-H,w+.5,H)
    }
  }
  c.drawImage(im,x-W/2,y-H,W,H)
}
function bureau(c:C,v:View,a:Art){
  const m=scale(v,desk.z0)*table.m,x=X(v,0,desk.z0),y=Y(v,level,desk.z0)
  c.drawImage(source(a['guard-desk']),x-530*m,y-619*m,1060*m,624*m)
}
// His head follows the light through the lamp, and goes back to his book.
const turned=(t:number)=>ease(6.62,6.92,t)*(1-ease(7.5,7.82,t))
function watchman(c:C,v:View,a:Art,t:number){
  const m=scale(v,man.z)*man.m,x=X(v,man.x,man.z),y=Y(v,level,man.z)
  const look=turned(t),b=look>.5
  c.save();c.translate(x,y);c.scale(m,m);c.translate(-168,-762)
  // Two drawings of the head. The first leans into the turn, the second
  // comes out of it.
  const lean=b?-(1-look)*.36:look*.3,breath=1.6*Math.sin(t*1.7)
  c.save();c.translate(168,190+breath)
  c.transform(1-Math.abs(lean)*.34,0,-lean*.16,1,lean*16,0)
  c.rotate(.02*Math.sin(t*.9)+(b?.02:0))
  c.drawImage(source(a.watchman),b?680:340,0,336,762,-168,-190,336,762)
  c.restore()
  c.drawImage(source(a.watchman),0,0,336,762,0,breath*.6,336,762)
  c.restore()
}

// ------------------------------------------------------------------ the arm
const swing=(t:number)=>{
  const fall=sat((t-warn-.02)/(shut-warn-.02)),after=t-shut
  return after<0?1.5*(1-fall*fall):after<.6?.055*Math.abs(Math.sin(after*11))*Math.exp(-after*6):0
}
export const blink=(t:number)=>t<warn?0:windowed((t-warn)%.8,-.01,.05,.42,.66)
function barrier(c:C,v:View,t:number){
  const m=scale(v,bar),x=X(v,arm.post,bar),floor=Y(v,0,bar),y=Y(v,arm.y+.12,bar)
  const on=blink(t),L=(arm.post-arm.tip)*m
  oval(c,x+.02*m,floor,.34*m,.06*m,'#02060dc0')
  c.save();c.translate(x,y);c.rotate(swing(t))
  // The arm lies level, a hand above the street.
  c.translate(0,.12*m)
  const r=arm.r*m
  rect(c,-L,-r,L+.2*m,2*r,r*.5,brass(c,-r,r),1.6*v.k,edge)
  rect(c,-L+.04*m,-r*.62,L-.18*m,1.24*r,r*.2,tint(c,0,-r,0,r,'#f4e4c2','#d9c4a0','#8f7a68'))
  c.save();c.beginPath();c.rect(-L+.04*m,-r*.62,L-.18*m,1.24*r);c.clip()
  for(let i=0;i<12;i++){
    const a=-L+(.1+i*.34)*m
    pen(c,[[a,-r],[a+.17*m,-r],[a+.09*m,r],[a-.08*m,r]],'#a83722')
  }
  c.restore()
  rect(c,.1*m,-r*1.9,.19*m,3.8*r,r*.5,tint(c,0,-2*r,0,2*r,'#43566a','#22334a','#111d2e'),1.6*v.k,edge)
  c.restore()
  // The post with its lamp.
  rect(c,x-.13*m,y-.2*m,.26*m,floor-y+.2*m,.04*m,tint(c,x-.13*m,0,x+.13*m,0,'#101c2d','#3d5266','#1b2b3e','#0c1625'),1.8*v.k,edge)
  rect(c,x-.19*m,floor-.07*m,.38*m,.08*m,.02*m,'#1b2a3b',1.6*v.k,edge)
  bolt(c,x,y,.075*m,.7)
  rect(c,x-.045*m,y-.42*m,.09*m,.24*m,2*v.k,brass(c,y-.42*m,y-.18*m),1.4*v.k,edge)
  indicator(c,x,y-.53*m,.105*m,on,'#ffb648')
}

// ------------------------------------------------------------------ the lights
type Light=Place&{i:number,X:number,Y:number,r:number,white:number,pop:number,h:number,soft:number}
const painted=10
const dimmed=(t:number)=>.9*ease(rises-.02,rises+.26,t)
function lights(v:View,t:number):Light[]{
  const chosen=t>=rises?hero():-1
  const list=box.map((_,i)=>{
    const p=where(i,t),m=scale(v,p.z),up=Math.max(0,p.y-R-level)
    // The painted desk shows more of its top than the lens would.
    const lift=p.z>32&&p.z<34&&Math.abs(p.x)<1.6&&p.y>level+R+.05?sat(up/.9)*painted*.5*v.k:0
    const at=whitens(i),white=ease(at,at+.12,t)
    return {i,...p,X:v.vx+m*p.x,Y:Y(v,p.y,p.z)-lift,r:R*m,white,pop:t<at?0:Math.exp(-(t-at)*7),
      h:lift?0:p.y-R-ground(p.z),soft:1}
  })
  crowd(list)
  // The others go dim when the last one rises. Bright, they would flicker past
  // while the camera climbs.
  const rest=1-dimmed(t)
  for(const p of list)p.soft*=rest
  return list.filter(p=>p.i!==chosen&&p.Y-9*p.r<v.h&&p.Y+9*p.r>0).sort((a,b)=>b.z-a.z)
}
// In a dense crowd each one holds its light back, so that one sees a hundred
// agents and not one red field.
function crowd(list:Light[]){
  const near=new Float32Array(list.length)
  for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
    const a=list[i],b=list[j],far=3.5*(a.r+b.r),dx=a.X-b.X,dy=a.Y-b.Y
    if(dx>far||dx<-far||dy>far||dy<-far)continue
    const w=1-Math.sqrt(dx*dx+dy*dy)/far
    if(w>0){near[i]+=w;near[j]+=w}
  }
  for(const [i,p] of list.entries())p.soft=1-.55*ease(3.6,9.5,near[i])
}
// A soft disc of light, cut off where the surface it falls on ends.
function pool(c:C,im:HTMLCanvasElement,x:number,y:number,rx:number,ry:number,y0:number,y1:number){
  const a=Math.max(y-ry,y0),b=Math.min(y+ry,y1)
  if(b<=a)return
  c.drawImage(im,0,(a-y+ry)/ry*128,256,(b-a)/ry*128,x-rx,a,2*rx,b-a)
}
function shine(c:C,v:View,list:Light[],t:number){
  const {glow}=quarry as Quarry
  for(const p of list){
    const near=1/(1+(p.h/.16)**2),step=stepAt(p.z),e=ground(p.z),onDesk=p.y>desk.y
    for(const kind of ['red','white'] as const){
      const part=(kind==='white'?p.white*(1+.5*p.pop):1-p.white)*p.soft
      if(part<=.01)continue
      const im=glow[kind],m=scale(v,p.z)
      const draw=(a:number,...rest:[number,number,number,number,number,number])=>{if(a>.012){c.globalAlpha=Math.min(1,a);pool(c,im,...rest)}}
      // Into the air and on to whatever stands close by.
      draw(.17*part,p.X,p.Y,1.3*m,1.3*m,-1e5,1e5)
      if(onDesk){draw(.7*part,p.X,p.Y+p.r,.7*m,.16*m,-1e5,1e5);continue}
      const front=step?foot+(step-1)*tread:0,back=step===steps?36:foot+step*tread
      const y0=Y(v,e,back),y1=step?Y(v,e,front):1e5,floor=Y(v,e,p.z)
      const flat=(v.H-e)/(p.z-v.cz)
      // The pool under it, and its image in the wet stone.
      draw((.3+.5*near)*part,p.X,floor,(.72+p.h)*m,(.72+p.h)*m*flat*1.25,y0,y1)
      draw(.95*part,p.X,floor+(.16+p.h)*m,.15*m,(step?.3:.5)*m,floor+p.h*m*.9,y1)
      if(step<steps){
        // The face of the next step stands in its light, and a little of the one above.
        const d=back-p.z,M=scale(v,back)
        const cy=Y(v,p.y,back),cx=X(v,p.x,back)
        draw(part*1.05/(1+(d/.42)**2),cx,cy,(.34+.75*d)*M,(.34+.75*d)*M,Y(v,e+rise,back),Y(v,e,back))
        const far=back+tread
        if(step+1<steps)draw(part*.75/(1+((d+tread)/.65)**2),X(v,p.x,far),Y(v,p.y,far),1*scale(v,far),.8*scale(v,far),Y(v,e+2*rise,far),Y(v,e+rise,far))
      }
    }
  }
  c.globalAlpha=1
}
function fixed(c:C,v:View,t:number){
  // What burns all night: two lanterns, his lamp, and the barrier's.
  const {glow}=quarry as Quarry,m=scale(v,35.8),e=level
  for(const x of [-1.83,1.83]){
    c.globalAlpha=.85;pool(c,glow.warm,X(v,x,35),Y(v,e,35),2.1*m,.5*m,Y(v,e,36),Y(v,e,top))
    c.globalAlpha=.5;pool(c,glow.warm,X(v,x,36),Y(v,e+1.9,36),1.6*m,1.6*m,-1e5,1e5)
  }
  const d=scale(v,desk.z0)
  c.globalAlpha=.6;pool(c,glow.warm,X(v,.62,desk.z0),Y(v,desk.y,desk.z0),1.1*d,.8*d,-1e5,1e5)
  c.globalAlpha=.5;pool(c,glow.warm,X(v,.5,31.6),Y(v,e,31.6),2.4*d,.45*d,Y(v,e,36),Y(v,e,top))
  const on=blink(t)
  if(on){
    const b=scale(v,bar)
    c.globalAlpha=.85*on;pool(c,glow.warm,X(v,arm.post,bar),Y(v,0,bar)+.05*b,2.3*b,.75*b,Y(v,0,foot),1e5)
    c.globalAlpha=.5*on;pool(c,glow.warm,X(v,arm.post,bar),Y(v,.7,bar),1.5*b,1.5*b,-1e5,1e5)
  }
  // When everything has turned white, the street is a street again.
  const calm=ease(8.6,10.2,t)
  if(calm){c.globalAlpha=.3*calm;pool(c,glow.white,v.vx,Y(v,.8,foot),5.4*m,3.6*m,-1e5,1e5)}
  c.globalAlpha=1
}
function aura(c:C,p:Light){
  const {glow}=quarry as Quarry,{X:x,Y:y,r}=p
  c.save();c.globalCompositeOperation='lighter'
  const g=r*(3.6+1.5*p.pop)
  if(p.white<1){c.globalAlpha=.72*p.soft*(1-p.white);c.drawImage(glow.red,x-g,y-g,2*g,2*g)}
  if(p.white>0){c.globalAlpha=Math.min(1,p.soft*p.white*(.42+.5*p.pop));c.drawImage(glow.white,x-g,y-g,2*g,2*g)}
  c.restore()
}
function marble(c:C,p:Light,t:number){aura(c,p);glass(c,p,t)}
function glass(c:C,p:Light,t:number){
  const {ball}=quarry as Quarry,{X:x,Y:y,r}=p
  // Pressed dark right under the glass, where it touches.
  if(p.h<.3)dissolve(c,.7*(1-p.h/.3),()=>oval(c,x,y+r*.98+p.h*r/R,r*.62,r*.16,'#0a0206'))
  const s=r*128/120
  if(p.white<1)c.drawImage(ball.red,x-s,y-s,2*s,2*s)
  if(p.white>0)dissolve(c,p.white,()=>c.drawImage(ball.white,x-s,y-s,2*s,2*s))
  // Two leaves of light crossed in the glass turn with it.
  const [a,b,d,e]=turn(p.i,t),white=p.white>.5
  c.save();c.translate(x,y)
  for(const n of [0,1]){
    const nx=n?1-2*(d*d+e*e):2*(b*d-a*e),ny=n?2*(b*d+a*e):1-2*(b*b+e*e),nz=n?2*(b*e-a*d):2*(d*e+a*b)
    c.globalAlpha=n?.5:.66;c.fillStyle=n?white?'#c3cad8':'#ffb48a':white?'#ffffff':'#fff0da'
    c.beginPath();c.ellipse(0,0,r*(n?.5:.62),r*(n?.5:.62)*Math.max(.12,Math.abs(nz)*(n?.6:.8)),Math.atan2(-ny,nx)+Math.PI/2,0,7);c.fill()
  }
  c.restore()
  const dim=dimmed(t)
  if(dim>0)dissolve(c,dim*.85,()=>oval(c,x,y,r,r,'#18253a'))
}

type Layer='day'|'sum'|'cut'|'night-still'|'day-still'
let layers:Partial<Record<Layer,C>>={},still=''
function sized(name:Layer,w:number,h:number){
  const c=layers[name]??=sheet(w,h)
  if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over'
  return c
}
// Everything that does not move, by night and by day.
function scenery(c:C,v:View,a:Art,day:boolean){
  const q=quarry as Quarry
  archway(c,v,a);masonry(c,v,day?q.day:q.night,day);chalk(c,v,day);bureau(c,v,a)
}

// The last light goes up the front of the dark tower. The camera goes after
// it, towards one point high on that wall, until the next scene has the view.
function follow(v:View,t:number,w:number,h:number){
  const u=sat((t-rises)/(end-.22-rises)),grow=u*u*(1.65-.65*u)
  const now=tower(v,home),to=closeUp(w,h,t-end),Z=to.s/now.s
  const px=(to.x-Z*now.x)/(1-Z),py=(to.y-Z*now.y)/(1-Z)
  return {px,py,z:Math.exp(Math.log(Z)*grow),now,u}
}

type Follow=ReturnType<typeof follow>

export function metr(s:Set){
  const {c,w,h,a,t}=s
  const q=prepare(a),v=camera(w,h,t,s)
  const go=t>rises?follow(v,t,w,h):undefined,W=Math.ceil(w/2),H=Math.ceil(h/2)
  const pose=(c:C)=>{if(go){c.translate(go.px,go.py);c.scale(go.z,go.z);c.translate(-go.px,-go.py)}}
  // From here on the camera rests, and one picture of the place is enough.
  const rests=t>=6.32&&!go
  if(rests&&still!==w+'x'+h){
    still=w+'x'+h
    const n=sized('night-still',w,h),d=sized('day-still',W,H)
    skies({...s,c:n},v);streets({...s,c:n},v);scenery(n,v,a,false)
    d.clearRect(0,0,W,H);d.scale(.5,.5);scenery(d,v,a,true)
  }
  c.save();pose(c)
  if(rests)c.drawImage(layers['night-still']!.canvas,0,0)
  else{skies(s,v);streets(s,v,go);galaxies(s,v)}
  const down=Y(v,level+4.6,36)
  const seen=!go||go.py+(down-go.py)*go.z<h
  if(seen&&down<h){
    if(!rests)scenery(c,v,a,false)
    watchman(c,v,a,t)
    // What the stone looks like by day, times the light that falls on it now.
    const day=sized('day',W,H),sum=sized('sum',W,H)
    day.clearRect(0,0,W,H)
    if(rests)day.drawImage(layers['day-still']!.canvas,0,0)
    day.scale(.5,.5);pose(day)
    if(!rests)scenery(day,v,a,true)
    watchman(day,v,a,t)
    sum.fillStyle='#000';sum.fillRect(0,0,W,H);sum.scale(.5,.5);pose(sum)
    sum.globalCompositeOperation='lighter'
    const list=lights(v,t)
    fixed(sum,v,t);shine(sum,v,list,t)
    sum.setTransform(1,0,0,1,0,0);sum.globalAlpha=1
    sum.globalCompositeOperation='multiply';sum.drawImage(day.canvas,0,0)
    c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='lighter'
    c.drawImage(sum.canvas,0,0,W,H,0,0,W*2,H*2);c.restore()

    const m=scale(v,desk.z0)
    c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.5
    c.drawImage(q.glow.warm,X(v,.62,33)-.5*m,Y(v,desk.y+.52,33)-.5*m,m,m);c.restore()
    let armed=false
    for(const p of list){
      if(!armed&&p.z<bar){armed=true;barrier(c,v,t)}
      if(p.y>desk.y&&Math.abs(p.x-man.x)<.62)behind(s,v,p)
      else marble(c,p,t)
    }
    if(!armed)barrier(c,v,t)
    flakes(c,v,t)
  }
  c.restore()
  if(go){
    // Up there the wall is as dark as the next scene finds it.
    const l=go.px+(go.now.x-103*go.now.s-go.px)*go.z,dim=ease(10.45,11,t)
    if(dim)dissolve(c,dim,()=>rect(c,l,0,w-l+1,h,0,tint(c,0,0,0,h,'#0a122466','#0a12247a')))
    ascent(s,v,go)
  }
}
// The first snow of the night, few and slow.
function flakes(c:C,v:View,t:number){
  const show=ease(1.5,2.4,t)
  if(!show)return
  c.fillStyle='#dce8f5'
  for(let i=0;i<54;i++){
    const z=11+25*rand(i*3+1),m=scale(v,z),fall=.55+.5*rand(i*5+2)
    const e=6.4-(6.4*rand(i*7+3)+fall*t)%6.4,x=(rand(i*11+4)-.5)*(3+z*.36)+.12*Math.sin(t*1.3+i*2.4)
    const px=X(v,x,z),py=Y(v,e,z),r=(.011+.012*rand(i))*m
    if(e<ground(z)||px<0||px>v.w||py<0||py>v.h)continue
    c.globalAlpha=show*(.3+.4*rand(i*13));c.beginPath();c.arc(px,py,r,0,7);c.fill()
  }
  c.globalAlpha=1
}
// On the far side of the watchman.
function behind(s:Set,v:View,p:Light){
  const {c,a,t}=s,size=Math.ceil(s.k*150),x=Math.round(p.X-size/2),y=Math.round(p.Y-size/2)
  const q=sized('cut',size,size)
  q.clearRect(0,0,size,size);q.translate(-x,-y)
  glass(q,p,t)
  q.globalCompositeOperation='destination-out';q.globalAlpha=1
  watchman(q,v,a,t)
  dissolve(c,.6,()=>aura(c,p))
  c.drawImage(q.canvas,x,y)
}
function ascent(s:Set,v:View,go:Follow){
  const {c,w,h,t}=s,p=where(hero(),halt),m=scale(v,p.z)
  const view=(x:number,y:number):Point=>[go.px+(x-go.px)*go.z,go.py+(y-go.py)*go.z]
  // In the units of the tower's front, from the desk to the first window.
  const from:Point=[(v.vx+m*p.x-go.now.x)/go.now.s,(Y(v,p.y,p.z)-painted*.5*v.k-go.now.y)/go.now.s]
  const place=(t:number)=>{
    const l=lightIn(w,h,Math.min(0,t-end)),c0=closeUp(w,h,Math.min(0,t-end))
    const to:Point=[(l.x-c0.x)/c0.s,(l.y-c0.y)/c0.s]
    const u=sat((t-rises)/(end-.3-rises)),lift=u*u*(2.4-1.4*u),over=ease(.02,.8,u)
    return [mix(from[0],to[0],over),mix(from[1],to[1],lift)] as Point
  }
  const [x,y]=place(t),at=view(go.now.x+x*go.now.s,go.now.y+y*go.now.s)
  const l=lightIn(w,h,Math.min(0,t-end)),u=ease(.45,1,go.u)
  const r=mix(R*m*go.z,l.core,u),glow=mix(r*4.5,l.halo,u)
  for(let i=9;i>0;i--){
    const [a,b]=place(t-i*.016),[p,q]=place(t-(i-1)*.016)
    const A=view(go.now.x+a*go.now.s,go.now.y+b*go.now.s),B=view(go.now.x+p*go.now.s,go.now.y+q*go.now.s)
    if(Math.hypot(A[0]-B[0],A[1]-B[1])>.3)dissolve(c,.5*(1-i/10)**1.4,()=>line(c,A,B,r*1.5*(1-i/12),'#fff1d8'))
  }
  halo(c,at[0],at[1],glow,glow,'white')
  oval(c,at[0],at[1],r,r,'#fffdf6')
}
