import {type C,type Set,type Point,locate,ease,dissolve,text,rect,oval,brass,spot,line,
  steel,edge,halo,windowed,track,tint,paint,pen,specks,rand,sheet,pearl,TAU,sparkle,sat} from './stage.ts'
import {testify,ready,strike,rings,landing} from './witness.ts'
import {emptied} from '../overture/kept.ts'
import {there} from '../overture/early.ts'

const W=598,H=541
const copper='#94422b',ink='#193543'
function leaf(c:C){
  rect(c,0,0,W,H,2,tint(c,0,0,W,H,'#ffdf9e','#fff8e0','#fae7be','#e2be89'),2,'#844d32')
  rect(c,18,17,W-36,H-34,4,null,1.97,'#a26d3a')
  rect(c,23,22,W-46,H-44,4,null,.77,'#af8a5f')
  for(let i=0;i<420;i++)oval(c,rand(i)*W,rand(7*i)*H,.7+rand(i*3)*2,1,'#8545210d')
  rect(c,0,0,32,H,0,tint(c,0,0,32,0,'#7e43275c','#9a693400'))
}
function rack(c:C,x:number,y:number){
  c.save();c.translate(x,y)
  pen(c,[[0,0],[31,-21],[140,-21],[112,0]],'#789496',2,edge)
  pen(c,[[112,0],[140,-21],[140,94],[112,115]],'#3d5760',2,edge)
  rect(c,0,0,112,116,3,'#172a3a',3,edge)
  for(let i=0;i<5;i++){
    const y=6+i*21
    rect(c,5,y,101,18,2,steel(c,y,y+19),2,edge)
    for(let j=0;j<6;j++)rect(c,14+j*7,y+4,3,9,1,ink)
    line(c,[60,y+8],[91,y+8],4,ink)
    oval(c,97,y+8,2.9,2.9,'#ffc05f')
  }
  for(let i=0;i<3;i++)line(c,[118+i*7,5-i*5],[118+i*7,92-i*5],2,ink)
  c.restore()
}
// A title page, set low enough to stay out of the first grazing view.
function docket(c:C){
  leaf(c)
  for(let i=0;i<5;i++)sparkle(c,W*.5+46*(i-2),112,i===2?21:13,0,copper)
  text(c,'U.S. SENATE',W*.5,296,60,ink,'900 Gotham','center')
  line(c,[77,325],[W-77,325],3,ink)
  line(c,[77,332],[W-77,332],1.25,copper)
  text(c,'Hearing',W*.5,393,48,copper,'700 Gotham','center')
  text(c,'December 3',W*.5,439,28,ink,'600 Jet','center')
}
function evidence(c:C){
  leaf(c)
  text(c,'Testimony',W*.5,96,49,ink,'700 Gotham','center')
  line(c,[49,114],[W-49,114],3,copper)
  for(let i=0;i<4;i++)line(c,[66,139+i*14],[367+rand(i)*164,139+i*14],4,'#ae835c')
  for(let j=0;j<7;j++)for(let i=0;i<13;i++)rect(c,60+i*36,233+27*j,34,26,0,'#6f926a18')
  for(let j=0;j<2;j++)rack(c,87+j*114,271)
  text(c,'China',457,365,46,copper,'900 Gotham','center')
  line(c,[57,424],[538,424],2,'#946e48')
  text(c,'Computers with NVIDIA chips',W*.5,475,30,ink,'600 Jet','center',482)
}
function chart(c:C,u:number){
  c.save()
  c.translate(W/2,0)
  text(c,'Computer checks',0,81,44,ink,'700 Gotham','center',487)
  line(c,[-245,106],[245,106],3,copper)
  for(const side of [-1,1]){
    const x=side*125,y=224
    text(c,side<0?'Riemann':'Navier–Stokes',x,353,30,ink,'700 Gotham','center',226)
    oval(c,x,y,91,91,tint(c,x-82,y-70,x+74,y+72,'#467788','#0d283c','#173f51'),0,4,'#81452d')
    oval(c,x,y,85,85,'#0a183266',0,2,'#f4cc84')
    if(side<0){
      for(let j=0;j<58;j++)oval(c,x+145*rand(j)-72,y+145*rand(j+9)-72,1.35,1.3,'#fff4b5a6')
      halo(c,x,y,59,68);sparkle(c,x,y,69,.07)
      for(let i=0;i<3;i++){
        c.save();c.translate(x,y);c.rotate(-.6+i*.6)
        oval(c,0,0,71,28,'#d2c6770a',0,1.4,pearl);c.restore()
      }
    }else{
      for(let j=0;j<5;j++){
        const p=new Path2D()
        for(let i=0;i<112;i++){
          const d=i/111,v=5+d*68,a=TAU*j/5+5*d+.09*u
          p.lineTo(x+v*Math.sin(a),y+v*Math.cos(a))
        }
        paint(c,p,null,4.6,j%2?'#96e9ed':pearl)
      }
    }
    const at=side<0?.85:1.65
    const a=ease(at,at+.38,u),b=ease(at+.36,at+.58,u)
    if(a>0){
      const v=420
      const k=1-((1-a)**2)
      dissolve(c,ease(0,.3,a),()=>{
        oval(c,x,v,36,36,'#b89d6011',0,2.7,'#458675')
        line(c,[x-22,v],[x-22+16*k,v+16*k],9,'#116557')
      })
      if(b>0)line(c,[x-6,v+16],[x-6+35*b,v+16-38*b],9,'#116557')
    }
  }
  const u0=ease(2.52,4.38,u)
  const trace=(q:number):Point=>[-87+174*q,420-14*Math.sin(Math.PI*q)]
  if(u0>0){
    for(let i=0;i<32&&i/32<u0;i++)line(c,trace(i/32),trace(Math.min(u0,(i+1)/32)),3,copper)
    oval(c,-86,420,5,5,copper)
    dissolve(c,ease(4.2,4.45,u),()=>oval(c,86,420,5,5,copper))
  }
  const motion=windowed(u,2.07,2.52,4.38,4.97)
  if(motion>0){
    const [x,y]=trace(u0)
    // It comes from beyond the edge of the picture and leaves over it.
    c.translate(x+300*(1-motion),y+340*(1-motion))
    c.rotate(.69+.04*Math.sin(u*4))
    paint(c,'M0 0L42 8H345V28H38Z','#40281d38')
    paint(c,'M0 0L38 -11H310V11H38Z',tint(c,0,-11,0,11,'#ec753a','#f7bf66','#ae281f','#611819'),2,edge)
    paint(c,'M0 0L38 -11L44 -5L38 0L42 6L38 11Z','#e9b67d',1.6,edge)
    paint(c,'M0 0L11 -3L11 3Z',copper)
    rect(c,294,-11,21,22,2,brass(c,-11,11),2,edge)
  }
  c.restore()
}
// The computers' way to China, drawn on the page.
function route(c:C,u:number,dot=1){
  const point=(f:number):Point=>[264+199*f,238-39*Math.sin(f*Math.PI)+56*f]
  for(let j=0;j<Math.floor(23*u);j+=2)line(c,point(j/23),point((j+1)/23),6,copper)
  const [x,y]=point(u)
  dissolve(c,dot,()=>{
    oval(c,x,y,12,12,'#b32920',0,3,pearl)
    halo(c,x,y,39,39,'rose')
  })
}
let faces:HTMLCanvasElement[]=[]
function page(i:number){
  if(!faces[i]){
    const q=sheet(W*2,H*2)
    q.scale(2,2)
    if(!i)docket(q)
    else if(i===1)evidence(q)
    // The testimony as it looks when the route is finished.
    else{q.drawImage(page(1),0,0,W,H);route(q,1)}
    faces[i]=q.canvas
  }
  return faces[i]
}
// The desk lamp only reaches the right-hand page. In a wide frame the
// headline sits over the other one, so it has to fall into the dark.
const around=150
function gloom(c:C){
  for(let i=0;i<4;i++){
    c.fillStyle=tint(c,-W,0,-30,0,'#071525','#0a1a2bf5','#101d2ac4','#1a1f2600')
    c.fillRect(-W-around,-around,W+around-30-3*i,H+2*around)
  }
}
// On the desk around the page the dark runs out softly. With the edge of the
// page it looked like a board.
let veil:HTMLCanvasElement|undefined
emptied(()=>{faces=[];veil=undefined},'december')
function dusk(c:C,level:number){
  if(level<=0)return
  if(!veil){
    const q=sheet((W+around)/2,(H+2*around)/2)
    q.scale(.5,.5);q.translate(W+around,around);gloom(q)
    q.globalCompositeOperation='destination-in'
    const soften=(x0:number,y0:number,x1:number,y1:number)=>{
      const g=q.createLinearGradient(x0,y0,x1,y1)
      for(let i=0;i<=12;i++)g.addColorStop(i/12,'rgba(0,0,0,'+ease(0,1,i/12)+')')
      q.fillStyle=g;q.fillRect(-W-around,-around,W+around,H+2*around)
    }
    soften(0,-around,0,-6);soften(0,H+around,0,H+6);soften(-W-around,0,-W-6,0)
    veil=q.canvas
  }
  dissolve(c,level,()=>c.drawImage(veil!,-W-around,-around,W+around,H+2*around))
}
// A page that has been turned, from behind.
function turned(c:C){
  rect(c,-W,0,W,H,2,tint(c,-W,0,0,0,'#d7aa70','#fff0d4','#ffefcc','#dfbd8c'),2,'#834824')
  rect(c,-66,0,66,H,0,tint(c,-66,0,0,0,'#682e1700','#38221a66'))
}
// The angle of a turning page, `f` of its width out from the bound edge.
const slope=(u:number,f:number)=>u*Math.PI+Math.sin(Math.PI*u)*.87*(f-.38)
// Sweep the paper about its bound edge. Each strip is foreshortened
// independently and casts its own shadow on the leaf beneath it. Returns what
// the paper covers beyond its own holes.
function turn(c:C,img:HTMLCanvasElement,u:number,shaded=0){
  if(u<=0){c.drawImage(img,0,0,W,H);return}
  const n=216,over:Point=[W,-W]
  const curl=Math.sin(Math.PI*u),all=new Path2D()
  let x=0,z=0,v=0
  for(let i=0;i<n;i++){
    const a=slope(u,i/n)
    x+=W/n*Math.cos(a);z+=W/n*Math.sin(a)
    const k=1550/(1550-z)
    const u1=x*k,w=u1-v
    const top=(1-k)*H/2
    all.rect(Math.min(v,u1),top,Math.abs(w)+1,H*k)
    if(w>0){
      c.drawImage(img,img.width*i/n,0,img.width/n,img.height,v,top,w+.55,H*k)
      rect(c,v,top,w+1,H*k,0,'rgba(35,17,12,'+(.24*curl*i/n)+')')
    }else rect(c,u1,top,-w+1,H*k,0,tint(c,u1,top,u1,H*k,'#cc935e','#ffeabe','#efc587'))
    if(i*W/n>=22){over[0]=Math.min(over[0],v,u1);over[1]=Math.max(over[1],v,u1)}
    v=u1
  }
  // Past the spine it leaves the light of the lamp too, and as it comes down
  // the fold beside the rings fills with shadow.
  const down=ease(.7,1,u)
  if(down+shaded>0){
    c.save();c.clip(all)
    dissolve(c,down,()=>turned(c))
    dissolve(c,shaded,()=>gloom(c))
    c.restore()
  }
  return over
}
// The page slides along the rings with its holes. On the way up it hides them
// from its holes on, on the way down it lies over their left half.
function thread(c:C,u:number,[a,b]:Point,left?:number){
  const lean=Math.cos(slope(u,6.5/W))
  const within=(x0:number,x1:number,draw:()=>void)=>{
    if(x1<=x0)return
    c.save();c.beginPath();c.rect(x0,0,x1-x0,H);c.clip();draw();c.restore()
  }
  within(-40,a,()=>rings(c,left,Math.max(0,lean)))
  // Each strip reaches one unit past its right end.
  within(lean<0?b:b+1,40,()=>rings(c,lean<0?lean:left))
}
// The camera has landed square over the binder before its first page
// turns. Everything up to then belongs to the witness table.
const settle=(t:number)=>({zoom:track(t,[[0,1.1,-.065],[1.22,1.008,-.07],[3.88,1.047,.037],[7.3,1.135,0],[9.27,1.05,-.018],[12.92,1.01,.01],[14.9,1.43,1.3]]),
  turn:.048-.006*(t-2),x:-303,y:-267})
const first=(q:C)=>q.drawImage(page(0),0,0,W,H)
// The witness table takes some twenty steps to lay out. They begin a second before it is seen, if its
// paintings are there by then.
export function lay(s:Set){
  if(s.t>=-1&&s.t<0&&there(s.a.hearing,s.a['drafting-table']))ready(s,settle(landing),first)
}
export {strike} from './witness.ts'
export function papers(s:Set){
  const {w,h,c,t}=s
  const page1=ease(2.8,3.84,t),page2=ease(7.24,8.58,t)
  const {zoom,turn:angle,x,y}=settle(t)
  if(t<landing){
    testify(s,settle(landing),first)
    c.save();locate(s,zoom);specks(c,t,17);c.restore()
    return
  }
  strike()
  const wide=Math.max(w,h*1.38),rim=-h*.15
  c.drawImage(s.a['drafting-table'],.025*w-.05*wide,rim,wide*1.05,Math.max(h-rim+1,wide*.256))
  c.save();locate(s,zoom)
  c.save();c.translate(x,y);c.rotate(angle)
  spot(c,W*.53,H*.66,W*.86,H*.68,'#100e1dc2','#190d1700')
  rect(c,-36,-26,W+57,H+55,10,'#4c221b',4,'#281922')
  rect(c,-39,-39,W+57,H+57,10,tint(c,-20,-12,351,H,'#972e25','#61251f','#862d21'),4,edge)
  for(let i=4;i>=0;i--)rect(c,-4+i*3,-3+i*4,W+1,H,4,i?'#fff2c8':'#d1a671',1.1,'#774a31')
  if(page2>0){
    leaf(c)
    chart(c,t-8)
  }
  const lamp=s.tall?0:1,shaded=lamp*ease(.5,.95,page1)
  if(page1>=1)turned(c)
  dusk(c,shaded)
  let over:Point|undefined,left:number|undefined
  if(page1>0&&page2<1){
    const sent=sat((t-4.17)/1.55),done=t>=5.9
    over=turn(c,page(done?2:1),page2,shaded)
    if(!done&&t>=4.1)route(c,sent,ease(4.1,4.26,t))
  }
  if(page1<1)over=turn(c,page(0),page1,shaded)
  else left=-1
  if(over)thread(c,page1<1?page1:page2,over,left)
  else rings(c,left)
  c.restore()
  specks(c,t,17)
  c.restore()
}
