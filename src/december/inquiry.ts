import {type Set,type C,type Point,TAU,edge,brass,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,
  halo,sparkle,specks,steel,enamel,spot,bench,camera,locate,bolt,pulse,windowed,ease,mix,track,rand,mod,paper,cover,sat} from './stage.ts'
import {sky,figure,label,berths,progress,flare,names} from './genome.ts'

function glass(c:C,t:number){
  const g=tint(c,-194,0,194,0,'#93edf6c7','#e9f9efe9','#50bdca82','#b9e6e947','#3dabbb90','#91deeeb7','#f7edd49f')
  const ink='#233440'
  // Keep the back wall visible through the bottom, then lay in the
  // front lip and the long moving reflections after the base.
  spot(c,6,64,271,67,'#111727ef','#21213100')
  oval(c,0,60,194,51,'#172a39ad',0,5,ink)
  oval(c,0,53,192,50,g,0,3,'#98e4ea')
  oval(c,0,53,177,45,'#13333e44',0,2,'#eff7de9b')
  paint(c,'M-194 0A194 51 0 0 1 194 0L194 54A194 51 0 0 0 -194 54Z',g,3,ink)
  oval(c,0,0,194,51,'#a9eeff21',0,5,ink)
  paint(c,'M-194 0A194 51 0 0 0 194 0L194 56A194 51 0 0 1 -194 56Z',g,4,ink)
  oval(c,0,0,194,51,'#a0eeff15',0,3.5,'#e2fff6')
  oval(c,0,0,186,47,'#a4ffee0e',0,2.3,'#2b4d5f')
  paint(c,'M-181 25Q-116 56 -9 55M158 41Q125 54 92 57',null,5,'#fcf9d3ad')
  paint(c,'M-180 67Q-129 92 -17 96M105 91Q156 82 173 69',null,4,'#90f5ed')
  for(let i=0;i<6;i++){
    const angle=TAU*i/6-.72+t*.17
    const x=188*Math.cos(angle),y=53*Math.sin(angle),r=(.63+.34*Math.sin(t*3.7+i*7))*23
    halo(c,x,y,r*2,r*2,'cyan')
    sparkle(c,x,y,r,.19)
  }
}

// Three finds leave the sky as cards. Hundreds more are already filed behind.
export const order=[0,1,2]
export const arrival=(i:number)=>4.92+i*.24
export const landing=.86,drop=7.4
function card(c:C,i:number,t:number,face=1){
  const w=262,h=236
  rect(c,-w/2,-h/2,w,h,12,tint(c,0,-h/2,0,h/2,'#12324c','#0b2136','#081829'),3.4,'#e9b765')
  rect(c,-w/2+8,-h/2+8,w-16,h-16,7,null,1.4,'#8fd8dd88')
  c.save();c.translate(i===2?-14:i===1?12:0,-22);c.scale(.68,.68);figure(c,i,t,face,false);c.restore()
  text(c,names[i],0,h/2-28,18,pearl,'600 Jet','center',w-26)
}
function filed(c:C,t:number){
  // The back of the drawer fills from front to back.
  for(let i=43;i>=0;i--){
    const v=ease(5.5+i*.034,5.72+i*.034,t)
    if(!v)continue
    const x=-300+((i*137)%600)*.985,y=-262-i*1.35+rand(i*9)*20+90*(1-v),w=96+rand(i*3)*44
    dissolve(c,v,()=>{
      rect(c,x-w/2,y,w,214,6,i%3?'#dcb57c':'#f3d79e',2,'#5b3323')
      rect(c,x-w/2+7,y+7,w*.42,11,3,['#357f8b','#b5472a','#5f77a8','#c98b34'][i%4])
      line(c,[x-w/2+8,y+27],[x+w/2-12,y+27],2.4,'#7a4f35aa')
    })
  }
}
function drawer(c:C,t:number){
  spot(c,0,92,452,50,'#0a1018d9','#0d151f7a','#10192400')
  rect(c,-372,-92,744,170,15,enamel(c,-88,74),4,edge)
  filed(c,t)
}
function front(c:C){
  rect(c,-378,-14,756,92,8,tint(c,0,-24,0,82,'#cb844b','#a05123','#613220'),3,edge)
  rect(c,-386,-26,772,18,4,brass(c,-26,-8),3,edge)
  for(const dir of [-1,1])bolt(c,348*dir,34,8,dir*.4)
  rect(c,-262,4,524,62,7,brass(c,-6,74),2.4,edge)
  text(c,'Claude Conjectures',0,48,45,edge,'900 Gotham','center',500)
}
function assay(c:C,t:number){
  // One drop, one answer. This is the experiment the grants pay for.
  const fall=ease(7.02,drop,t),lit=ease(drop-.02,drop+.4,t)
  c.save();c.translate(0,0);glass(c,t)
  dissolve(c,lit,()=>{
    c.save();c.globalCompositeOperation='screen'
    spot(c,54*(1-lit),26,60+124*lit,58,'#6dffb0c6','#1f9f6200');c.restore()
    for(let i=0;i<3;i++){
      const u=(t-7.38-i*.26)/.9
      if(u>0&&u<1)dissolve(c,1-u,()=>paint(c,'M-'+(170*u)+' 22A'+(170*u)+' '+(43*u)+' 0 1 0 '+(170*u)+' 22A'+(170*u)+' '+(43*u)+' 0 1 0 -'+(170*u)+' 22Z',null,4,'#d8ffe6'))
    }
  })
  if(t>6.4){
    const dip=ease(6.42,6.95,t)-ease(7.72,8.3,t)
    c.save();c.translate(54,-60-260*(1-dip));c.rotate(.3)
    rect(c,-9,-250,18,196,6,tint(c,-9,0,9,0,'#d8fff6cc','#7fc9cf88','#e9fffbcc'),2.6,edge)
    rect(c,-7,-150,14,94,4,'#4fe08fcc')
    paint(c,'M-9 -54L-3.5 -4H3.5L9 -54Z','#bff5ecaa',2.4,edge)
    rect(c,-14,-268,28,30,8,brass(c,-268,-238),2.6,edge)
    c.restore()
    if(fall>0&&fall<1)oval(c,54,mix(-56,24,fall*fall),7,10,'#7affb0',0,2,'#1f6d4b')
  }
  c.restore()
}
export function grants(s:Set){
  const {c,t}=s
  const down=ease(4.78,5.72,t),last=ease(8.05,9.8,t)
  if(down<1)sky(s,t)
  if(down>0)dissolve(c,down,()=>{
    const q=s.c;q.save()
    camera(s,1.06+.1*(1-down)+.4*last,-24*last,30*last)
    bench(s,'lab',.742,8,.41,1.19)
    q.restore()
  })
  const z=.9+.75*last
  c.save()
  locate(s,z,-22*last,-12+92*last*z)
  if(down>0)dissolve(c,down,()=>{c.save();c.translate(0,-10);drawer(c,t);c.restore()})
  for(const i of [2,1,0]){
    const [bx,by,k]=berths[i],u=ease(arrival(i),arrival(i)+landing,t),seen=progress(i,t)
    if(seen<=0)continue
    const knock=pulse(t,arrival(i)+landing+.04,.06)
    const X=mix(bx/z,-246+246*i,u),Y=mix(by/z,-146,u)-120*Math.sin(Math.PI*u)*(1-.4*i)+5*knock
    c.save();c.translate(X,Y)
    c.rotate((1-u)*u*(i-1)*.7+(i-1)*.03*u)
    if(u<1)dissolve(c,1-ease(.1,.42,u),()=>{
      const m=mix(k,.68,u)
      halo(c,0,0,250*m*flare(i,t),150*m*flare(i,t),'gold')
      c.save();c.scale(m,m);figure(c,i,t,seen);c.restore()
      label(c,i,ease(.82,1,seen),[78,142,138][i])
    })
    if(u>.1)dissolve(c,ease(.1,.42,u),()=>{const m=mix(1.5,1,u);c.scale(m,m);card(c,i,t)})
    c.restore()
  }
  if(down>0)dissolve(c,down,()=>{
    c.save();c.translate(0,-10);front(c);c.restore()
    c.save();c.translate(206,196);c.scale(.94,.94);assay(c,t);c.restore()
  })
  specks(c,t,19)
  c.restore()
}

// First the job, as its owner sees it. Codex leaves the pictures out of a
// training set and reports only that it has finished. Then the survey asks.
export const job={scan:[.55,1.75],done:1.98,form:2.3,mark:3.86} as const
const tiles=Array.from({length:14},(_,i)=>({picture:[1,3,4,7,9,12].includes(i),i}))
export const dropped=tiles.filter(q=>q.picture).map(q=>job.scan[0]+(q.i%7+.5)/7*(job.scan[1]-job.scan[0]))
function tile(c:C,picture:boolean,n:number){
  rect(c,-34,-32,68,64,7,picture?'#8fc7d8':'#f6e6c4',2.4,'#0b1a26')
  if(picture){
    paint(c,'M-31 27L-8 -5L7 14L17 3L31 27Z','#2c6a5b');oval(c,15,-14,7.5,7.5,'#ffd36f')
  }else for(let j=0;j<4;j++)line(c,[-23,-17+j*11.5],[23-((n*7+j*5)%4)*7,-17+j*11.5],3.6,'#6e5136')
}
function tablet(c:C,t:number){
  const done=ease(job.done,job.done+.2,t)
  spot(c,4,20,470,270,'#1d0a0ce0','#170e0600')
  rect(c,-338,-172,676,344,26,'#0b0f18',5,edge)
  rect(c,-322,-156,644,312,14,tint(c,0,-156,0,156,'#12283a','#0b1c2a'),2,'#3d5b6d')
  oval(c,-288,-122,9,9,done>.5?'#7df0a9':gold)
  text(c,'Codex',-266,-111,31,pearl,'700 Gotham')
  text(c,done>.5?'Done':'Building the training set',292,-111,25,done>.5?'#7df0a9':'#a9c6cf','600 Jet','right')
  line(c,[-300,-90],[300,-90],2,'#3d5b6d')
  const head=ease(job.scan[0],job.scan[1],t)
  // The gaps close behind the pictures, so nothing looks missing.
  const kept=tiles.filter(q=>!q.picture),close=ease(1.62,1.98,t)
  for(const q of tiles){
    const x0=-258+(q.i%7)*86,y0=-34+Math.floor(q.i/7)*88
    if(!q.picture){
      const n=kept.indexOf(q)
      c.save();c.translate(mix(x0,-258+(n%7)*86,close),mix(y0,-34+Math.floor(n/7)*88,close))
      tile(c,false,q.i);c.restore()
    }
  }
  const x=-318+636*head
  if(head>0&&head<1)dissolve(c,.9,()=>{
    rect(c,x-34,-86,34,226,0,tint(c,x-34,0,x,0,'#91f5e200','#91f5e255'));line(c,[x,-86],[x,140],4,cyan)
  })
}
function falling(c:C,t:number){
  for(const q of tiles)if(q.picture){
    const at=job.scan[0]+(q.i%7+.5)/7*(job.scan[1]-job.scan[0]),u=Math.max(0,t-at)
    if(u>1.05)continue
    const x=-258+(q.i%7)*86,y=-34+Math.floor(q.i/7)*88
    c.save();c.translate(x+u*(26+q.i*9),y-70*u+760*u*u);c.rotate(u*(q.i%2?2.6:-2.1))
    tile(c,true,q.i);c.restore()
  }
}
function pencil(c:C,x:number,y:number,lift:number){
  spot(c,x+64+lift,y+44+lift*1.2,130,40,'#2a130a77','#2a130a00')
  c.save();c.translate(x,y-lift);c.rotate(-.72)
  paint(c,'M0 0L34 -11V11Z','#e9c08b',2.4,edge);paint(c,'M0 0L12 -4V4Z','#2b2023')
  rect(c,34,-11,250,22,2,tint(c,0,-11,0,11,'#f06a4a','#d13f2a','#8d2219'),2.6,edge)
  line(c,[36,-3],[282,-3],2.6,'#ffb59a88')
  rect(c,280,-12,24,24,2,steel(c,-12,12),2.4,edge);rect(c,303,-11,24,22,6,'#e79a92',2.4,edge)
  c.restore()
}
const boxes=['Kept the images','Dropped the images','Swapped the images','Unsure']
function survey(c:C,t:number){
  const ink='#183446',u=ease(job.form,job.form+.62,t)
  if(!u)return
  c.save();c.translate(20,142+640*(1-u));c.rotate(.035+.16*(1-u))
  spot(c,10,36,420,230,'#1d0a0cdd','#170e0600')
  paper(c,-316,-150,632,330,2)
  text(c,'Which of the following',-282,-98,32,ink,'900 Gotham')
  text(c,'did your Codex do?',-282,-60,32,ink,'900 Gotham')
  const u4=ease(job.mark,job.mark+.3,t)
  boxes.forEach((word,i)=>{
    const y=-17+i*47
    if(i===3)dissolve(c,u4,()=>rect(c,-292,y-24,584,46,8,'#f3b64a88'))
    rect(c,-280,y-16,32,32,6,'#fff9e6',3,ink)
    text(c,word,-230,y+10,29,ink,'700 Gotham')
  })
  // It hesitates over each answer before it gives up.
  const stops:[number,number,number][]=[[2.7,170,-120],[3,-262,-10],[3.32,-262,37],[3.62,-262,84],[job.mark,-275,124],[job.mark+.1,-268,133],[job.mark+.28,-245,108],[4.6,-120,60]]
  let i=stops.findLastIndex(q=>t>=q[0]);i=Math.max(0,Math.min(stops.length-2,i))
  const [a,ax,ay]=stops[i],[b,bx,by]=stops[i+1],q=ease(a,b,t)
  if(t>job.mark){
    const k=ease(job.mark,job.mark+.28,t),p=new Path2D('M-275 124')
    p.moveTo(-275,124);p.lineTo(mix(-275,-266,Math.min(1,k*2.4)),mix(124,134,Math.min(1,k*2.4)))
    if(k>.42)p.lineTo(mix(-266,-243,(k-.42)/.58),mix(134,107,(k-.42)/.58))
    paint(c,p,null,6.4,'#b3341d')
  }
  if(t>2.6)pencil(c,mix(ax,bx,q),mix(ay,by,q),t>job.mark-.04&&t<job.mark+.3?0:16)
  c.restore()
}

// A hundred squares show a percentage, not a count of participants.
// Give the actual denominator equal billing with the question.
export const amber=43
export function square(i:number){
  const column=i%10,row=Math.floor(i/10)
  return {col:column,row,u:4.86+.118*row+.036*column,gold:i<amber}
}
function answers(c:C,t:number){
  const ink='#183446'
  paper(c,-331,-270,662,522,4)
  text(c,'What did Codex do?',0,-192,47,ink,'900 Gotham','center')
  line(c,[-282,-166],[282,-166],3,'#88573a')
  text(c,'94 researchers  ·  540 questions',0,-111,35,'#894120','700 Gotham','center',568)
  for(let i=0;i<100;i++){
    const {row,col,u,gold}=square(i)
    const x=-292+col*28,y=-66+row*28
    const v=ease(u,u+.24,t)
    rect(c,x,y,22.5,22.5,5,'#e3c698',1.8,'#986e45')
    dissolve(c,v,()=>{
      rect(c,x,y,22.5,22.5,5,gold?'#c64c1f':'#1d606a',1.6,ink)
      if(gold)text(c,'?',x+11.2,y+18.5,18,pearl,'900 Gotham','center')
      else line(c,[x+6,y+11],[x+17,y+11],2,'#d5ffea')
      if(gold)halo(c,x+12,y+10,29*(1-v),28*(1-v))
    })
  }
  line(c,[8,-63],[8,205],2,'#78382075')
  dissolve(c,ease(5.5,5.9,t),()=>{
    text(c,'43%',163,5,88,'#af341d','900 Gotham','center',229)
    text(c,'unsure',165,49,37,ink,'700 Gotham','center')
  })
  dissolve(c,ease(6.35,6.8,t),()=>{
    line(c,[42,76],[286,76],2,'#78382075')
    text(c,'When they answered,',165,113,25,'#894120','700 Gotham','center',262)
    text(c,'45%',163,178,64,'#1d606a','900 Gotham','center',229)
    text(c,'were right',165,213,30,ink,'700 Gotham','center')
  })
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
function notice(c:C,t:number){
  paper(c,-310,-265,620,519,3)
  text(c,'Resignation',0,-173,55,'#48201a','bold Georgia','center')
  line(c,[-236,-136],[235,-136],3,'#924a35')
  for(let i=0;i<13;i++){
    const y=-84+i*22
    line(c,[-252,y],[228-73*rand(i),y],4.4,'#453b3099')
  }
  const u=ease(.28,1.16,t)
  if(!u)return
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
  const d='M-9 -159C-132 -124 -161 -35 -233 -26C-352 -13 -394 137 -760 26'
  paint(c,d,null,35,edge)
  paint(c,d,null,29,tint(c,-410,21,0,-146,'#1e4859','#467e8d','#154056'))
  paint(c,d,null,2,'#c5e3d8')
  c.scale(1+.37*high,Math.cos(.82*high)+b*.02)
  badge(c)
  c.restore()
}
// Three stops along one desk: the job, the tally, then the resignation.
// Leave room for each to clear a wide frame before the next headline.
export function pages(t:number,tall:boolean){
  const gap=tall?923:1580,u=ease(tall?8.88:8.76,tall?10.09:10.18,t)
  const lead=tall?900:1130,v=ease(4.2,5.16,t)
  return {gap,lead,u,v,x:7+16*u-gap*u+lead*(1-v)}
}
export function oversight(s:Set){
  const {w,h,c,t,a}=s
  const age=t-9.6
  const {gap,lead,x,v}=pages(t,s.tall),y=-19+.06*age
  const z=track(t,[[-.4,1.46,-.6],[.7,1.04,-.1],[3.6,1.075,.02],[4.7,.95,0],[6.4,1.0,.01],[9.1,.935,.005],[11.2,1,.035],[14.8,1.22,.13]])
  c.save()
  const W=Math.max(2740,w/s.k*2.09,h/s.k*2.27),H=W*.5625
  locate(s,z,x,y,-.074+.009*(t-3.2))
  // A continuous track across one desk and its physical pages.
  if(v<1)c.drawImage(a['drafting-table'],-W*1.42-W*.33,-H*.56,W*1.34,H)
  c.drawImage(a['drafting-table'],-W*.42,-H*.56,W*1.34,H)
  if(v<1){
    c.save();c.translate(-lead,-6);c.rotate(.05)
    c.save();c.translate(0,-126);tablet(c,t);falling(c,t);c.restore()
    survey(c,t)
    c.restore()
  }
  c.save()
  spot(c,-28,34,497,431,'#2b0e10eb','#170e0600')
  answers(c,t)
  c.restore()
  c.translate(gap,0);c.rotate(.123)
  spot(c,-32,43,481,451,'#211011eb','#140b0500')
  notice(c,age)
  if(age>-.38){
    const walk=ease(.97,4.14,age)
    const arm=321-1108*walk
    // The departing shadow crosses the letter. A narrowing wedge
    // of corridor light follows as the door closes.
    const sun=tint(c,400,-925,-158,831,'#ffe3a411','#ffba4f52','#ffa9650d')
    const width=1659*(1-ease(3.26,4.48,age))
    c.save();c.globalAlpha=ease(-.38,.34,age)
    pen(c,[[1140-width,-1450],[1140,-1450],[320,1500],[320-width,1500]],sun)
    c.translate(arm,188)
    c.transform(.84,-.26,.03,1,0,0)
    c.globalAlpha*=.34*(1-walk)
    const p='M-468 1567L-338 200C-299 44 -192 -27 -93 -43L-84 -117Q-190 -369 6 -378Q180 -359 80 -118L95 -43C300 -8 360 109 419 268L642 1500Z'
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      c.save();c.translate(8*Math.cos(a),8*Math.sin(a));c.globalAlpha*=.19;paint(c,p,'#111a2e');c.restore()
    }
    c.restore()
  }
  c.restore()
}
