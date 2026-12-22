import {type Set,type C,type Point,TAU,edge,brass,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,
  halo,sparkle,specks,steel,enamel,spot,bench,camera,locate,bolt,pulse,windowed,ease,mix,track,rand,mod,paper,cover,sat} from './stage.ts'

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

function thesis(c:C,n:number){
  const colors=['#377682','#a94421','#385b87','#984536','#3d8169']
  const ink=colors[n]
  paper(c,-91,-133,182,266,0)
  rect(c,-75,-119,150,31,6,ink)
  text(c,'Idea '+(n+1),0,-96,22,pearl,'600 Jet','center')
  for(let j=0;j<3;j++)line(c,[-68,68+j*17],[55-(j%2)*18,68+j*17],3.4,ink)
  if(n===2){
    paint(c,'M-12 42Q-4 12 3 -16',null,5,ink)
    paint(c,'M2 -7Q45 -8 54 -65Q7 -61 2 -7M-8 21Q-51 9 -52 -33Q-4 -29 -8 21',ink)
    paint(c,'M2 -7L34 -42M-9 20L-34 -12',null,2.6,pearl)
  }else{
    for(let j=0;j<3;j++){
      const q=j*2.094+n*4
      const x=38*Math.cos(q),y=-12+42*Math.sin(q)
      line(c,[0,-12],[x,y],3,ink)
      oval(c,x,y,12,12,ink)
    }
    oval(c,0,-12,22,22,pearl,0,4,ink)
    text(c,'?',0,-.5,34,ink,'900 Georgia','center')
  }
}
export const order=[1,3,4,2,0]
export const arrival=(i:number)=>.54+order[i]*.285
function rack(c:C,t:number){
  // The tray stands on its lower rail. Keep the darkest part of the
  // shadow under that edge and let the rest fall towards us.
  spot(c,0,82,392,44,'#0a1018d9','#0d151f7a','#10192400')
  for(let i=0;i<24;i++)rect(c,-312-i*1.5,60+i*.4,624+i*3,14+i*1.5,7+i*.8,'#080d150d')
  rect(c,-321,-84,642,159,15,enamel(c,-77,70),4,edge)
  for(const j of [4,3,0,1,2]){
    const start=arrival(j)
    const u=ease(start-.04,start+.72,t)
    if(!u)continue
    const b=j-2
    const landed=pulse(t,start+.763,.052)
    const a=(1-u)*(.77-.246*j)+b*.073
    const x=113*b+(1-u)*(270-j*42),y=-82-((1-u)**2)*855+landed*4
    c.save();c.translate(x,y);c.rotate(a)
    spot(c,12,61,163,175,'#0a2132a6','#0a213200')
    thesis(c,j)
    c.restore()
  }
  rect(c,-323,-23,646,86,6,tint(c,0,-34,0,69,'#cb844b','#a05123','#613220'),3,edge)
  rect(c,-330,-33,659,17,4,brass(c,-33,-16),3,edge)
  for(const dir of [-1,1])bolt(c,299*dir,12,7,dir*.4)
  rect(c,-184,-10,368,55,6,brass(c,-18,62),2,edge)
  text(c,'Hypotheses',0,30,39,edge,'900 Gotham','center')
}
export function grants(s:Set){
  const {c,t}=s
  const u=ease(-.08,1.06,t)
  const last=ease(3.41,5.11,t)
  const z=1.04+1.04*(1-u)+1.36*last
  const dx=76*(1-u)+32*u-42*last,dy=-149*z*(1-u)+68*last*z
  c.save()
  camera(s,z/.927,dx,dy)
  bench(s,'lab',.742,8,.41,1.19)
  locate(s,.927)
  c.save();c.translate(0,-38);rack(c,t);c.restore()
  c.save();c.translate(-57,166);glass(c,t);c.restore()
  specks(c,t,19)
  c.restore()
}

// A hundred squares show a percentage, not a count of participants.
// Give the actual denominator equal billing with the question.
export const amber=43
export function square(i:number){
  const column=i%10,row=Math.floor(i/10)
  return {col:column,row,u:.74+.143*row+.043*column,gold:i<amber}
}
function answers(c:C,t:number){
  const ink='#183446'
  paper(c,-331,-270,662,522,4)
  text(c,'Codex decisions',0,-192,47,ink,'900 Gotham','center')
  line(c,[-282,-166],[282,-166],3,'#88573a')
  text(c,'94 researchers  ·  540 questions',0,-111,35,'#894120','700 Gotham','center',568)
  for(let i=0;i<100;i++){
    const {row,col,u,gold}=square(i)
    const x=-278+col*28,y=-66+row*28
    const v=ease(u,u+.24,t)
    rect(c,x,y,22.5,22.5,5,'#e3c698',1.8,'#986e45')
    dissolve(c,v,()=>{
      rect(c,x,y,22.5,22.5,5,gold?'#c64c1f':'#1d606a',1.6,ink)
      if(gold)text(c,'?',x+11.2,y+18.5,18,pearl,'900 Gotham','center')
      else line(c,[x+6,y+11],[x+17,y+11],2,'#d5ffea')
      if(gold)halo(c,x+12,y+10,29*(1-v),28*(1-v))
    })
  }
  line(c,[26,-63],[26,205],2,'#78382075')
  dissolve(c,ease(1.76,2.26,t),()=>{
    text(c,'43%',163,33,91,'#af341d','900 Gotham','center',229)
    text(c,'unsure',165,94,42,ink,'700 Gotham','center')
  })
  const q=ease(2.25,2.91,t)
  if(q>0)line(c,[66,122],[66+202*q,117],4.2,'#af341d')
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
// Leave enough desk between the pages for the first to clear a wide frame.
// Otherwise its answers sit behind the next headline.
export function pages(t:number,tall:boolean){
  const gap=tall?923:1580,u=ease(tall?5.68:5.56,tall?6.89:6.98,t)
  return {gap,u,x:7+16*u-gap*u}
}
export function oversight(s:Set){
  const {w,h,c,t,a}=s
  const age=t-6.4
  const {gap,x}=pages(t,s.tall),y=-19+.06*age
  const z=track(t,[[-.4,1.52,-.62],[.76,1.065,-.16],[3.42,.989,-.028],[5.9,.93,.005],[8,1,.035],[11.6,1.22,.13]])
  c.save()
  const W=Math.max(2740,w/s.k*2.09,h/s.k*2.27),H=W*.5625
  locate(s,z,x,y,-.074+.009*t)
  // A continuous track across one desk and two physical pages.
  c.drawImage(a['drafting-table'],-W*.42,-H*.56,W*1.34,H)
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
