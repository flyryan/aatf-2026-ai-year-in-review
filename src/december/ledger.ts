import {type C,type Set,type Point,bench,camera,locate,ease,mix,dissolve,text,rect,oval,brass,spot,line,
  steel,bolt,edge,halo,windowed,track,tint,paint,pen,specks,rand,sheet,pearl,TAU,sparkle,indicator,pulse,sat} from './stage.ts'

function microphone(c:C,t:number){
  c.save()
  spot(c,-16,5,200,48,'#0e1014da','#21141300')
  paint(c,'M-96 -31 Q-262 -55 -245 45 Q-214 135 -1520 94',null,16,'#121623')
  paint(c,'M-96 -33 Q-262 -58 -245 41 Q-214 132 -1520 91',null,3,'#9e7356')
  paint(c,'M-119 -42 Q-122 -74 -92 -78H68Q92 -74 113 -40L124 -7Q121 5 113 5H-119Z',
    tint(c,-117,-76,71,0,'#578897','#1c394d','#182639','#2f3d45'),4,edge)
  rect(c,-121,-31,246,38,10,tint(c,0,-29,0,6,'#283b4c','#111a28','#273341'),3,edge)
  rect(c,-120,-4,245,5,1,brass(c,-4,1),1,edge)
  for(const x of [-106,108])bolt(c,x,-14,6,x*.6)
  // Articulated gooseneck. Both the cable and the lamp terminate at
  // the side of the same foot as the table comes into focus.
  const neck='M0 -48V-165 C0 -255 -84 -229 -112 -354'
  paint(c,neck,null,29,edge);paint(c,neck,null,20,tint(c,-76,-310,10,-227,'#18212b','#65747a','#24323e'))
  c.save();c.setLineDash([2.4,4.6]);paint(c,neck,null,20,'#1018259e');c.restore()
  oval(c,0,-51,56,18,'#151e2b',0,3,edge)
  rect(c,-23,-103,46,55,9,tint(c,-23,0,23,0,'#203039','#758b8b','#27313e','#111927'),4,edge)
  rect(c,-26,-67,52,12,5,brass(c,-67,-55),2,edge)
  const light=ease(.09,.28,t)
  indicator(c,70,-46,10,light,'#ff5c34')
  c.translate(-112,-354);c.rotate(-.46)
  rect(c,-24,-78,48,91,14,tint(c,-24,0,24,0,'#1a3037','#8aa0a0','#17252f','#091827'),2.9,edge)
  rect(c,-27,-29,54,14,5,light>.75?'#ff6441':'#791e21',2.3,edge)
  dissolve(c,light,()=>{halo(c,0,-22,74,39,'rose')})
  rect(c,-50,-170,100,126,43,tint(c,-50,-117,50,-113,'#3c4448','#70919b','#384754','#141b2c','#0e1520'),4,edge)
  const grill=rect(c,-46,-164,92,114,41,null)
  c.clip(grill)
  for(let i=-130;i<130;i+=6)for(const side of [-1,1])line(c,[i,-168],[i+side*67,-46],1.6,'#070f18b2')
  rect(c,-53,-82,106,16,0,brass(c,-82,-66),3,edge)
  rect(c,-42,-166,82,78,37,tint(c,-35,-164,28,-88,'#c8ffff35','#c8ffff00'))
  c.restore()
}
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
function docket(c:C){
  leaf(c)
  for(let i=0;i<5;i++)sparkle(c,W*.5+42*(i-2),58,i===2?17:11,0,copper)
  text(c,'U.S. SENATE',W*.5,131,52,ink,'900 Gotham','center')
  text(c,'Jensen Huang',W*.5,190,46,copper,'700 Gotham','center')
  line(c,[77,217],[W-77,217],3,ink)
  line(c,[77,224],[W-77,224],1.25,copper)
  text(c,'NVIDIA',W*.5,286,42,ink,'700 Jet','center')
  for(let i=0;i<10;i++)line(c,[84,331+i*13],[379+rand(i)*141,331+i*13],3,'#886344aa')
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
      oval(c,x,v,36,36,'#b89d6011',0,2.7,'#458675')
      const k=1-((1-a)**2)
      line(c,[x-22,v],[x-22+16*k,v+16*k],9,'#116557')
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
    c.translate(x+165*(1-motion),y+185*(1-motion))
    c.rotate(.69+.04*Math.sin(u*4))
    paint(c,'M0 0L42 8H345V28H38Z','#40281d38')
    paint(c,'M0 0L38 -11H310V11H38Z',tint(c,0,-11,0,11,'#ec753a','#f7bf66','#ae281f','#611819'),2,edge)
    paint(c,'M0 0L38 -11L44 -5L38 0L42 6L38 11Z','#e9b67d',1.6,edge)
    paint(c,'M0 0L11 -3L11 3Z',copper)
    rect(c,294,-11,21,22,2,brass(c,-11,11),2,edge)
  }
  c.restore()
}
let faces:HTMLCanvasElement[]=[]
function page(i:number){
  if(!faces[i]){
    const q=sheet(W*2,H*2)
    q.scale(2,2)
    if(!i)docket(q);else evidence(q)
    faces[i]=q.canvas
  }
  return faces[i]
}
// The desk lamp only reaches the right-hand page. In a wide frame the
// headline sits over the other one, so it has to fall into the dark.
function dusk(c:C,level:number){
  if(level>0)dissolve(c,level,()=>{
    for(let i=0;i<4;i++)rect(c,-W-10-i*3,-8-i*3,W-20,H+16+i*6,4,
      tint(c,-W,0,-30,0,'#071525','#0a1a2bf5','#101d2ac4','#1a1f2600'))
  })
}
// Sweep the paper about its bound edge. Each strip is foreshortened
// independently and casts its own shadow on the leaf beneath it.
function turn(c:C,img:HTMLCanvasElement,u:number,shaded=0){
  if(u<=0){c.drawImage(img,0,0,W,H);return}
  if(u>=1){
    rect(c,-W,0,W,H,2,tint(c,-W,0,0,0,'#d7aa70','#fff0d4','#ffefcc','#dfbd8c'),2,'#834824')
    rect(c,-66,0,66,H,0,tint(c,-66,0,0,0,'#682e1700','#38221a66'))
    dusk(c,shaded)
    return
  }
  const n=64
  const curl=Math.sin(Math.PI*u)
  let x=0,z=0,v=0
  for(let i=0;i<n;i++){
    const a=u*Math.PI+curl*.87*(i/n-.38)
    x+=W/n*Math.cos(a);z+=W/n*Math.sin(a)
    const k=1550/(1550-z)
    const u1=x*k,w=u1-v
    const top=(1-k)*H/2
    if(w>0){
      c.drawImage(img,img.width*i/n,0,img.width/n,img.height,v,top,w+.55,H*k)
      rect(c,v,top,w+1,H*k,0,'rgba(35,17,12,'+(.24*curl*i/n)+')')
    }else rect(c,u1,top,-w+1,H*k,0,tint(c,u1,top,u1,H*k,'#cc935e','#ffeabe','#efc587'))
    v=u1
  }
  dusk(c,shaded*ease(.5,.95,u))
}
export function papers(s:Set){
  const {w,h,c,t}=s
  const look=ease(1.17,3.47,t),page1=ease(2.8,3.84,t),page2=ease(7.24,8.58,t)
  const zoom=track(t,[[0,1.1,-.065],[1.22,1.008,-.07],[3.88,1.047,.037],[7.3,1.135,0],[9.27,1.05,-.018],[12.92,1.01,.01],[14.9,1.43,1.3]])
  const rim=mix(s.y+s.k*56,-h*.15,look)
  const room=s.a.hearing,desk=s.a['drafting-table']
  const Hroom=Math.max(h,w*.563)*1.17,Wroom=Hroom*1.778
  if(rim>0)c.drawImage(room,(w-Wroom)*.48,rim-.748*Hroom,Wroom,Hroom)
  const wide=Math.max(w,h*1.38),th=Math.max(h-rim+1,wide*.256)
  c.drawImage(desk,.025*w-.05*wide,rim,wide*1.05,th)
  rect(c,0,rim-1,w,6*s.k,0,'#552e20',1.3,'#ffa95d')
  c.save();locate(s,zoom)
  const dx=mix(-94,-303,look),dy=mix(163,-267,look)
  // The table's far edge rises with the tilt. Nothing on the desk
  // ghosts through the chamber walls during the camera move.
  c.save();c.translate(-113-(s.tall?329:830)*look,160-271*look);c.scale(1-.195*look,1-.41*look)
  microphone(c,t);c.restore()
  c.save();c.translate(dx,dy);c.rotate(mix(-.039,.048,look)-.006*(t-2));c.scale(1,mix(.423,1,look))
  spot(c,W*.53,H*.66,W*.86,H*.68,'#100e1dc2','#190d1700')
  rect(c,-36,-26,W+57,H+55,10,'#4c221b',4,'#281922')
  rect(c,-39,-39,W+57,H+57,10,tint(c,-20,-12,351,H,'#972e25','#61251f','#862d21'),4,edge)
  for(let i=4;i>=0;i--)rect(c,-4+i*3,-3+i*4,W+1,H,4,i?'#fff2c8':'#d1a671',1.1,'#774a31')
  if(page2>0){
    leaf(c)
    chart(c,t-8)
  }
  const shaded=s.tall?0:1
  if(page1>0)turn(c,page(1),page2,shaded)
  if(page2<1)turn(c,page(0),page1,shaded)
  if(t>=3.84&&t<7.24){
    const route=sat((t-4.17)/1.55)
    const point=(f:number):Point=>[264+199*f,238-39*Math.sin(f*Math.PI)+56*f]
    for(let j=0;j<Math.floor(23*route);j+=2)line(c,point(j/23),point((j+1)/23),6,copper)
    const [x,y]=point(route)
    dissolve(c,ease(4.1,4.26,t),()=>{
      oval(c,x,y,12,12,'#b32920',0,3,pearl)
      halo(c,x,y,39,39,'rose')
    })
  }
  for(let i=0;i<6;i++){
    const y=42+i*92
    oval(c,13,y,9,9,edge)
    rect(c,-35,y-8,53,16,7,brass(c,y-8,y+8),2,edge)
  }
  c.restore()
  specks(c,t,17)
  c.restore()
}
