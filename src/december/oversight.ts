import {type Set,type C,type Point,edge,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,halo,
  steel,spot,locate,bolt,pulse,ease,mix,track,rand,paper,sat,sheet} from './stage.ts'
import {source} from '../overture/plates.ts'
import {painted} from '../overture/kept.ts'

// December 18. An agent drops the pictures, film and sound from a training set
// and only says that it's done. The basket is where we can see it and its
// researcher can't. She is asked what it decided. One high camera sees the
// whole room, then climbs over her until the desk of the resignation fills it.
export const job={scan:[.55,1.75],done:1.98,form:2.3,mark:3.86} as const
export const falls=.72
const kinds=['picture','film','sound'] as const
type Kind=typeof kinds[number]|'words'
const lost=[[0,2],[1,2],[0,1],[0,2],[1,2],[0,1]]
export const tiles=Array.from({length:21},(_,i)=>{
  const col=i%7,row=Math.floor(i/7),k=lost[col]?.indexOf(row)??-1
  return {i,col,row,kind:(k<0?'words':kinds[(col*2+k)%3]) as Kind,
    at:job.scan[0]+(col+.5)/7*(job.scan[1]-job.scan[0])+.07*Math.max(0,k)}
})
// Once for each column, in the order of the sound's six voices.
export const dropped=[1,3,4,0,2,5].map(col=>job.scan[0]+(col+.5)/7*(job.scan[1]-job.scan[0]))
// Under the cards run the hundred muted notes of the sound.
export const square=(i:number)=>({u:4.86+.118*Math.floor(i/10)+.036*(i%10)})

// The room is painted from behind and above. A thing lying on the desk shows
// this much of its depth, a thing standing up shows the rest of the way.
const flat=.62,rise=Math.sqrt(1-flat*flat),tilted=Math.acos(flat)
// Heights in the painting: the far edge of the desk, its near edge, and where
// the floor begins under the board. A pixel of it is `grain` units wide.
const far=668,near=1056,board=1148,deep=1621,grain=2400/2496,left=-1192,front=165
type View={lie:number,up:number,Y:(y:number)=>number}
// The camera's climb: 0 behind her, 1 straight above the desk. She leaves by
// the lower edge before it goes along the desk to the letter.
export const climb=[8.66,9.5] as const,along=[9.04,10.18] as const
function view(u:number):View{
  const a=tilted*(1-u),lie=Math.cos(a)/flat
  return u?{lie,up:Math.sin(a)/rise,Y:y=>y*lie}:{lie:1,up:1,Y:y=>y}
}
function room(c:C,a:HTMLImageElement,{lie,up,Y}:View){
  const image=source(a),m=c.getTransform()
  // No strip is drawn that is out of the frame.
  const strip=(from:number,to:number,y:number,h:number)=>{
    const ends=[left,left+2400].flatMap(x=>[y,y+h].map(v=>m.b*x+m.d*v+m.f))
    if(Math.max(...ends)>0&&Math.min(...ends)<c.canvas.height)c.drawImage(image,0,from,2496,to-from,left,y,2400,h+.6)
  }
  const top=Y(front-(near-far)*grain),low=Y(front),wall=far*grain*up,edge=(board-near)*grain*up
  c.fillStyle='#0e2227';c.fillRect(-3000,-2600,6000,2600+top)
  c.fillStyle='#120f16';c.fillRect(-3000,top,6000,3000)
  strip(0,far,top-wall,wall)
  strip(far,near,top,low-top)
  strip(near,board,low,edge)
  strip(board,deep,low+edge,(deep-board)*grain*lie)
  // Upright, the frame reaches above the painting: there the wall goes on as
  // its own reflection, behind the shade of the headline, and gets darker.
  const over=m.b*left+m.d*(top-wall)+m.f,more=300*grain*up
  if(over>1&&up){
    c.save();c.translate(0,2*(top-wall));c.scale(1,-1);c.drawImage(image,0,0,2496,300,left,top-wall,2400,more);c.restore()
    c.fillStyle=tint(c,0,top-wall,0,top-wall-more,'#0e222700','#0e2227');c.fillRect(left,top-wall-more-1,2400,more+1)
  }
}

function tile(c:C,kind:Kind,n:number){
  const fill={words:'#f6e6c4',picture:'#8fcbe0',film:'#f0a65a',sound:'#83d6ae'}[kind]
  rect(c,-34,-32,68,64,7,fill,2.6,'#0b1a26')
  if(kind==='picture'){
    paint(c,'M-31 27L-8 -5L7 14L17 3L31 27Z','#2c6a5b');oval(c,15,-14,7.5,7.5,'#ffd36f')
  }else if(kind==='film'){
    for(const y of [-28,20])for(let i=0;i<5;i++)rect(c,-28+i*12.2,y,7,8,1.6,'#3a1f1c')
    paint(c,'M-9 -14L15 0L-9 14Z','#3a1f1c')
  }else if(kind==='sound'){
    ;[9,20,12,25,17,22,8].forEach((h,i)=>line(c,[-24+i*8,-h],[-24+i*8,h],4.4,'#14433c'))
  }else for(let j=0;j<4;j++)line(c,[-23,-17+j*11.5],[23-((n*7+j*5)%4)*7,-17+j*11.5],3.6,'#6e5136')
}

// Her screen stands on the desk. Its own drawing starts at its foot, going up.
const screen={x:-190,y:-108}
const spotOn=(col:number,row:number):Point=>[-201+col*67,-232+row*63]
function monitor(c:C,t:number,{up,Y}:View){
  const done=ease(job.done,job.done+.2,t)
  c.save();c.translate(screen.x,Y(screen.y))
  spot(c,-40,14,300,64,'#120a0ecc','#120a0e00')
  oval(c,0,0,96,24*up,'#0b0f18',0,4,edge)
  c.scale(1,up)
  rect(c,-20,-60,40,60,4,steel(c,-60,0),3,edge)
  rect(c,-266,-336,532,300,20,'#0b0f18',5,edge)
  rect(c,-252,-322,504,272,10,tint(c,0,-322,0,-50,'#17384a','#0d2331'),2,'#3d5b6d')
  oval(c,-230,-296,8,8,done>.5?'#7df0a9':gold)
  text(c,'Codex',-212,-286,28,pearl,'700 Gotham')
  text(c,done>.5?'Done':'Building the training set',232,-287,done>.5?27:20,done>.5?'#7df0a9':'#a9c6cf','600 Jet','right')
  line(c,[-238,-271],[238,-271],2,'#3d5b6d')
  if(done>0)spot(c,198,-296,86,38,'#7df0a9'+Math.round(70*done).toString(16).padStart(2,'0'),'#7df0a900')
  // The gaps close behind what is lost, so nothing looks missing.
  const kept=tiles.filter(q=>q.kind==='words'),close=ease(1.8,2.12,t)
  for(const q of tiles){
    if(q.kind!=='words'&&t>q.at)continue
    const n=kept.indexOf(q),[x,y]=spotOn(q.col,q.row),[x1,y1]=n<0?[x,y]:spotOn(n%7,Math.floor(n/7))
    c.save();c.translate(mix(x,x1,close),mix(y,y1,close));c.scale(.82,.82);tile(c,q.kind,q.i);c.restore()
  }
  const u=ease(job.scan[0],job.scan[1],t),x=-252+504*sat((t-job.scan[0])/(job.scan[1]-job.scan[0]))
  if(u>0&&u<1){rect(c,x-30,-270,30,218,0,tint(c,x-30,0,x,0,'#91f5e200','#91f5e255'));line(c,[x,-270],[x,-52],3.6,cyan)}
  // It wakes as the camera arrives. Rows of bright tiles racing past would flicker.
  const asleep=1-ease(.2,.46,t)
  if(asleep>0){c.globalAlpha*=.86*asleep;rect(c,-250,-320,500,268,9,'#122c3b')}
  c.restore()
}

// The basket on the floor, by the middle of its opening.
export const basket={x:258,y:266}
// Where each of the twelve comes to rest. The last three lie on top.
const heap:[number,number,number][]=[[-50,14,.3],[48,12,-.5],[0,22,.1],[-24,2,-.35],[30,0,.6],[-62,-4,.2],[66,-6,-.25],[4,-12,.4],
  [-34,-26,-.6],[52,-32,.22],[-54,-30,-.2],[0,-20,.08]]
const falling=tiles.filter(q=>q.kind!=='words').sort((a,b)=>a.at-b.at)
function bin(c:C,a:HTMLImageElement,t:number,{lie,up,Y}:View){
  const x=basket.x,y=Y(basket.y)
  spot(c,x-70,y+168,210,60,'#07060bd9','#07060b00')
  c.save();c.translate(x,y);c.scale(1,mix(lie,up,.6))
  c.drawImage(source(a),-102.8,-52.6,205.6,244.7)
  const mouth=new Path2D('M-93 -260H93V0A93 43 0 0 1 -93 0Z')
  c.save();c.clip(mouth)
  spot(c,0,10,96,50,'#050a10cc','#050a1000')
  falling.forEach((q,n)=>{
    const u=(t-q.at)/falls
    if(u<1)return
    const [hx,hy,ha]=heap[n],b=pulse(t,q.at+falls+.05,.07)
    c.save();c.translate(hx,hy+3*b);c.rotate(ha);c.scale(.86,.86);tile(c,q.kind,q.i);c.restore()
  })
  c.restore();c.restore()
}
function inTheAir(c:C,t:number){
  falling.forEach((q,n)=>{
    const u=(t-q.at)/falls
    if(u<=0||u>=1)return
    const [sx,sy]=spotOn(q.col,q.row),x0=screen.x+sx,y0=screen.y+sy,[hx,hy,ha]=heap[n]
    const x1=basket.x+hx,y1=basket.y+hy,hop=-150
    c.save();c.translate(mix(x0,x1,u),y0+hop*u+(y1-y0-hop)*u*u)
    c.rotate(ha*u+(1-u)*u*(n%2?3:-3)*1.6);c.scale(mix(.82,.86,u),mix(.82,.86,u))
    tile(c,q.kind,q.i);c.restore()
  })
}

// Five cards. Hers comes first and gets a question mark.
type Mark='unsure'|'wrong'|'right'
export const cards:{x:number,y:number,at:number,mark:Mark,tilt:number}[]=[
  {x:-118,y:72,at:job.form,mark:'unsure',tilt:-.02},
  {x:54,y:78,at:4.62,mark:'unsure',tilt:.05},
  {x:148,y:-88,at:4.97,mark:'wrong',tilt:-.04},
  {x:318,y:-82,at:5.32,mark:'wrong',tilt:.06},
  {x:226,y:76,at:5.78,mark:'right',tilt:-.03}
]
export const lands=.28,lit=6.45
const hook:Point[]=Array.from({length:33},(_,i)=>{
  const u=i/16,b=(p:number[],v:number)=>(1-v)**3*p[0]+3*(1-v)**2*v*p[1]+3*(1-v)*v*v*p[2]+v**3*p[3]
  return u<=1?[b([-20,-20,21,21],u),b([-18,-46,-46,-18],u)]:[b([21,21,0,0],u-1),b([-18,2,0,20],u-1)]
})
function mark(c:C,kind:Mark,u:number){
  if(u<=0)return
  if(kind==='unsure'){
    const n=Math.max(1,Math.round(32*sat(u/.86))),p=new Path2D()
    hook.slice(0,n+1).forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y))
    paint(c,p,null,9,'#c03a1c')
    if(u>.93)oval(c,0,38,6,6,'#c03a1c')
  }else if(kind==='wrong')paint(c,'M-25 -27Q0 2 26 27M27 -29Q0 0 -24 29',null,8.5,'#8d3a2a')
  else paint(c,'M-30 0Q-18 10 -8 27Q8 -12 34 -34',null,10,'#12795f')
}
function card(c:C,i:number,t:number,{lie,Y}:View){
  const q=cards[i],mine=!i,u=ease(q.at,q.at+(mine?.62:lands),t)
  if(u<=0)return
  const glow=q.mark==='right'?ease(lit,lit+.35,t):0,dull=ease(lit,lit+.5,t)*(1-glow)
  c.save();c.translate(q.x+(1-u)*(mine?700:430),Y(q.y-(1-u)*(mine?40:26)));c.rotate(q.tilt+.22*(1-u))
  if(glow)halo(c,0,0,170*glow,130*glow,'gold')
  c.scale(1,flat*lie)
  spot(c,-14,16,104,112,'#1d0a0ccc','#170e0600')
  paper(c,-80,-80,160,160,1)
  text(c,'What did your',0,-48,20.5,'#183446','900 Gotham','center')
  text(c,'agent decide?',0,-24,20.5,'#183446','900 Gotham','center')
  c.save();c.translate(0,30);mark(c,q.mark,mine?sat((t-job.mark)/.36):1);c.restore()
  if(dull>0){c.globalAlpha*=.3*dull;rect(c,-80,-80,160,160,4,'#4a2f2a')}
  c.restore()
}

// Her cells and joints come from art/december/oversight/pack.mjs. The numbers
// are pixels of the painting, `size` turns them into units.
const size=.2725
const her=(x:number,y:number):Point=>[-250+(x-1024)*size,-107+y*size]
const elbow=her(1541,930),wrist=her(1503,768),point=her(1371,738),neck=her(1030,612)
// Where the point of her pencil is, and how far above the paper.
export function pencil(t:number):{x:number,y:number,lift:number}{
  const at=(p:Point):Point=>[cards[0].x+p[0],cards[0].y+(30+p[1])*flat]
  const w=sat((t-job.mark)/.31),n=w*32,i=Math.min(31,Math.floor(n)),[a,b]=[hook[i],hook[i+1]]
  const on=at([mix(a[0],b[0],n-i),mix(a[1],b[1],n-i)]),dot=at([0,38])
  const down=ease(job.mark+.31,job.mark+.34,t),away=ease(4.3,4.86,t),wait=1-ease(3.66,job.mark,t)
  let x=mix(mix(on[0],dot[0],down),-80,away),y=mix(mix(on[1],dot[1],down),108,away)
  // It hesitates over the card before it writes.
  x+=wait*(16+7*Math.sin(t*5.2));y+=wait*(4+5*Math.sin(t*3.7))
  const tap=Math.max(...[3,3.32,3.62].map(u=>pulse(t,u,.09)))
  // The arm is drawn in while she rolls up, and again when she rolls back.
  const near=ease(2.82,3,t)*(1-ease(8.44,8.9,t))
  x=mix(-158,x,near);y=mix(96,y,near)
  const lift=11*wait*(1-tap)+7*pulse(t,job.mark+.32,.03)+9*away*(1-ease(4.8,5.1,t))
  return {x,y,lift}
}
const turned=([x,y]:Point,a:number):Point=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]
// Elbow and wrist turn until the point of the pencil is where it should be.
// What a wrist can't do, the forearm slides in its sleeve.
export function arm(t:number){
  const p=pencil(t),dx=p.x-elbow[0],dy=p.y-p.lift-elbow[1],d=Math.hypot(dx,dy)
  const fore:Point=[wrist[0]-elbow[0],wrist[1]-elbow[1]],held:Point=[point[0]-wrist[0],point[1]-wrist[1]]
  const m=Math.hypot(...fore),n=Math.hypot(...held),along=Math.atan2(fore[1],fore[0])-Math.atan2(held[1],held[0])
  const bend=mix(-1.05,.2,sat((along-Math.acos(mix(-1,1,sat((d*d-(m-n)**2)/(4*m*n))))+1.05)/1.25))
  const tip=turned(held,bend),v:Point=[fore[0]+tip[0],fore[1]+tip[1]],to=Math.atan2(dy,dx),slide=d-Math.hypot(...v)
  return {turn:to-Math.atan2(v[1],v[0]),bend,x:elbow[0]+slide*Math.cos(to),y:elbow[1]+slide*Math.sin(to),slide,lift:p.lift}
}
function researcher(c:C,a:HTMLImageElement,t:number,{lie,up,Y}:View){
  // She rolls up only when the basket is full, and into the light all at once.
  const come=1-(1-sat((t-2.68)/.36))**2.4,go=ease(8.46,9.2,t)
  if(come<=0)return
  const image=source(a),cell=2*size,floor=430
  c.save();c.translate(-24*(1-come),Y(floor)+620*(1-come)+120*go)
  spot(c,-292,-26,230,74,'#07060bd9','#07060b00')
  c.scale(1,mix(lie,up,.7));c.translate(0,-floor)
  const part=(left:number,w:number,h:number,x:number,y:number)=>c.drawImage(image,left,0,w,h,...her(x,y),w*cell,h*cell)
  const {turn,bend,x,y,lift}=arm(t)
  const place=()=>{c.translate(x,y);c.rotate(turn);c.translate(-elbow[0],-elbow[1])}
  // The forearm and the hand lie on the desk, and the window throws their
  // shadow towards us. It draws away from the hand when she lifts it.
  c.save();c.translate(-7-lift*.5,8+lift*1.1);place()
  // On her way to the desk and away from it there is no desk under her arm.
  const soft=(1-.03*lift)*ease(.9,1,come)*(1-ease(.02,.3,go))
  const ink=(n:number)=>'#1d0a0c'+Math.round(n*soft).toString(16).padStart(2,'0')
  spot(c,...her(1478,700),30,25,ink(190),'#1d0a0c00')
  spot(c,...her(1512,820),24,36,ink(204),'#1d0a0c00')
  c.restore()
  c.save();place()
  c.save();c.translate(...wrist);c.rotate(bend);c.translate(-wrist[0],-wrist[1]);part(626,110,120,1360,560);c.restore()
  part(539,85,125,1430,740);c.restore()
  // She looks at her card, then at the others.
  const nod=.075*(ease(2.9,3.2,t)-ease(4.35,4.8,t))+.05*(ease(5,5.4,t)-ease(6.9,7.5,t))-.02*ease(7.3,7.9,t)
  c.save();c.translate(neck[0]+34*nod,neck[1]);c.rotate(nod);c.translate(-neck[0],-neck[1]);part(740,198,240,826,186);c.restore()
  part(0,535,872,522,190)
  c.restore()
}

// He stands between the desk and the lamp of the corridor, which is behind us,
// so his head falls farthest up the desk. His five steps are those of the sound.
export const steps=[1.242,.566] as const,gone=4.3
const contour='M-468 1567L-338 200C-299 44 -192 -27 -86 -48L-66 -118Q-190 -369 6 -378Q180 -359 64 -119L88 -48C300 -8 360 109 419 268L642 1500Z'
const small=6,pad=8,soften=17
const silhouette=painted(()=>{
  const q=sheet(Math.ceil(1110/small)+2*pad,Math.ceil(1945/small)+2*pad),p=new Path2D(contour),n=36
  q.translate(pad,pad);q.scale(1/small,1/small);q.translate(468,378)
  q.globalCompositeOperation='lighter';q.fillStyle='rgba(12,17,33,'+1/n+')'
  // Copies spread evenly over a disc: the lamp has a size, so the edge is soft.
  for(let i=0;i<n;i++){
    const r=soften*Math.sqrt((i+.5)/n),a=i*2.39996
    q.save();q.translate(r*Math.cos(a),r*Math.sin(a));q.fill(p);q.restore()
  }
  return q.canvas
})
// Nearer to the lamp his shadow gets larger, softer and fainter. On something
// that lies `high` above the desk it falls that much closer to the lamp.
function walking(c:C,age:number,high=0){
  const walk=ease(.97,gone,age),k=1+.5*walk,[first,every]=steps
  if(age>=gone)return
  const stride=Math.sin(Math.PI*Math.max(0,age-first)/every)**2*ease(first,first+every,age)
  const reach=ease(.1,.98,age)
  c.save();c.translate(321-34*reach-1420*walk,188+8*reach-11*stride+high)
  c.transform(.84*k,-.26*k,.03*k,k,0,0)
  c.globalAlpha*=.46*(1-.6*walk)*(1-ease(3.7,gone,age))
  const el=silhouette()
  c.drawImage(el,-468-pad*small,-378-pad*small,el.width*small,el.height*small)
  c.restore()
}
function badge(c:C){
  const base=tint(c,-123,0,123,26,'#c4c8c4','#fff8db','#f7edcb')
  rect(c,-153,-129,306,286,18,'#372827',3,edge)
  rect(c,-153,-136,306,286,18,base,4,edge)
  rect(c,-150,-134,300,87,16,'#17566b')
  rect(c,-150,-66,300,19,0,'#17566b')
  text(c,'DeepMind',0,-68,39,pearl,'700 Gotham','center')
  rect(c,-39,-123,78,14,7,edge,2,'#f5e8bf')
  rect(c,-43,-178,86,61,8,steel(c,-177,-119),3,edge)
  rect(c,-25,-161,50,7,3,'#453730')
  bolt(c,0,-142,6,.94)
  text(c,'Neel',0,11,45,edge,'900 Gotham','center')
  text(c,'Nanda',0,61,45,edge,'900 Gotham','center')
  for(let i=0;i<62;i++){
    const x=i*3.6-110
    rect(c,x,89,1.5+rand(i)*1.8,27+rand(i*13)*4,0,'#1b2932')
  }
  paint(c,'M-146 -13L-16 -131H30L-148 41Z','#fffdf835')
}
const outline=()=>{const p=new Path2D();p.roundRect(-155,-138,310,297,18);p.roundRect(-44.5,-179.5,89,64,8);return p}
function notice(c:C,t:number){
  paper(c,-310,-265,620,519,3)
  text(c,'Resignation',0,-173,55,'#48201a','bold Georgia','center')
  line(c,[-236,-136],[235,-136],3,'#924a35')
  for(let i=0;i<13;i++){
    const y=-84+i*22
    line(c,[-252,y],[228-73*rand(i),y],4.4,'#453b3099')
  }
  const u=ease(.28,1.16,t),desk=c.getTransform()
  if(!u)return walking(c,t)
  const b=pulse(t,1.239,.078)
  const x=mix(393,64,u)-18*ease(1.04,1.36,t),y=mix(-424,80,u)+4.6*b
  const ang=.18+.4*(1-u)+.019*b
  c.save();c.translate(x,y);c.rotate(ang)
  // The clip comes down last. The height of the drop controls both
  // shadow offset and contact density, with the badge foreshortened.
  const high=1-u
  c.save();c.translate(-11-69*high,16+65*high)
  c.globalAlpha=.49-.28*high
  rect(c,-151,-136,310,288,17,'#27162a')
  c.restore()
  spot(c,-20,72,314,237,'#1d0f1dc9','#180f1b00')
  // The strap is a loop. It turns round on the desk and comes back under the badge.
  const d='M-9 -159C-132 -124 -161 -35 -233 -26C-343 -14 -386 112 -560 74C-650 54 -716 82 -712 140C-708 200 -622 212 -530 194C-400 168 -290 128 -120 84'
  paint(c,d,null,35,edge)
  paint(c,d,null,29,tint(c,-410,21,0,-146,'#1e4859','#467e8d','#154056'))
  paint(c,d,null,2,'#c5e3d8')
  c.save();c.setTransform(desk);walking(c,t);c.restore()
  c.scale(1+.37*high,Math.cos(.82*high)+b*.02)
  badge(c)
  c.clip(outline());c.setTransform(desk);walking(c,t,26+95*high)
  c.restore()
}

// The letter lies farther along the same desk. There the desk is the painting
// of the desk alone, `closer` times as large, and everything keeps the measure
// it has always had in this scene.
const closer=2.8,letter={x:870,y:-14}
export const gapAt=(tall:boolean)=>tall?923:1580
export function shot(t:number,tall:boolean){
  const age=t-9.6,gap=gapAt(tall),u=ease(...climb,t),v=ease(...along,t),near=ease(8.74,along[1],t)
  // Where the letter's own camera has it, from the start of the climb.
  const z1=track(t,[[8,.95,0],[9.1,.935,.005],[11.2,1,.035],[14.8,1.22,.13]]),turn=-.074+.009*(t-3.2)
  const z2=closer*z1,ox=23-gap+z1*gap*Math.cos(turn),oy=-19+.06*age+z1*gap*Math.sin(turn)
  const home=tall?-30:-24
  const go=ease(.92,1.52,t),back=ease(2.32,2.76,t),out=ease(2.34,3.04,t),push=ease(3.1,6.4,t)-ease(6.7,8.6,t)
  const x=mix(mix(screen.x,basket.x-6,go),home,back),y=mix(mix(-292,tall?296:306,go),0,out)
  const z=mix(mix(1.36+.05*ease(-.3,.9,t),1.86+.03*(t-1.5),go),1+(tall?.01:.045)*push,out)
  return {u,x:mix(x,letter.x,v),y:mix(y,letter.y,u),z:z*Math.pow(z2/z,near),angle:turn*v,ox:ox*v,oy:oy*v,gap}
}
export function study(s:Set){
  const {w,h,c,t,a}=s,age=t-9.6
  const {u,x,y,z,angle,ox,oy,gap}=shot(t,s.tall),v=view(u),there=t>=along[1]
  c.save()
  locate(s,z,ox,oy,angle)
  c.translate(-x,-v.Y(y))
  if(!there){
    room(c,a['night-desk'],v)
  }
  // The painted desk turns into the one the letter has always lain on.
  const W=Math.max(2740,w/s.k*2.09,h/s.k*2.27),H=W*.5625
  const plane=()=>{c.translate(letter.x,v.Y(letter.y));c.scale(1/closer,flat*v.lie/closer);c.translate(-gap,0)}
  const same=ease(.42,.8,ease(...along,t))
  if(same>0)dissolve(c,same,()=>{c.save();plane();c.drawImage(source(a['drafting-table']),-W*.42,-H*.56,W*1.34,H);c.restore()})
  if(!there){
    monitor(c,t,v)
    for(const i of [2,3,0,1,4])card(c,i,t,v)
  }
  if(t>8.4){
    c.save();plane();c.translate(gap,0);c.rotate(.123)
    spot(c,-32,43,481,451,'#211011eb','#140b0500')
    notice(c,age)
    c.restore()
  }
  if(!there){
    researcher(c,a.researcher,t,v)
    bin(c,a.wastebasket,t,v)
    inTheAir(c,t)
  }
  c.restore()
}

// From the laboratory down into the study, in one move. The bench above ends
// in a beam, and the two pictures never lie over each other.
export const down=[-.3,.42] as const
export function descend(s:Set,t:number,above:(s:Set)=>void,below:(s:Set)=>void){
  const {c,w,h,k,x,a}=s,u=ease(...down,t),beam=132*k,y=-u*(h+beam)
  const frame=(top:number,draw:(s:Set)=>void)=>{
    if(top>=h||top+h<=0)return
    c.save();c.translate(0,top);c.beginPath();c.rect(0,0,w,h);c.clip();draw(s);c.restore()
  }
  // The light of the laboratory stays behind.
  frame(y,q=>{above(q);c.fillStyle='#0a1420';c.globalAlpha=.78*ease(down[0],.06,t);c.fillRect(0,0,w,h)})
  frame(y+h+beam,below)
  const top=y+h
  if(top<h&&top+beam*2>0){
    const W=Math.max(2400*k,w*1.05)
    c.drawImage(source(a['night-desk']),0,near-8,2496,board-near+8,Math.min(0,x-W*.62),top-1,W,beam+2)
    c.fillStyle=tint(c,0,top+beam,0,top+beam*2.4,'#04070be0','#04070b00');c.fillRect(0,top+beam,w,beam*1.4)
  }
}
