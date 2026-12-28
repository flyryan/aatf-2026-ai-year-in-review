import {type Set,type C,text,paint,bolt,line,oval,rect,TAU,rand,spot,tint,brass,enamel,
  cyan,edge,gold,pearl,cover,locate,spin,cabinet,steel,ease,halo,sparkle,dissolve} from './stage.ts'
import {distance,pitch,pickup,star,produced,finish,span} from './departure.ts'

function pass(c:C,t:number){
  const ink='#182a37'
  // Continuous perforated ticket, driven into view by the lower roller.
  const paper=new Path2D('M-303 -155H303V-24A24 24 0 0 0 303 24V155H-303V24A24 24 0 0 0 -303 -24Z')
  paint(c,paper,tint(c,-303,-155,285,160,'#b87533','#ffda8e','#fff0c0','#f6ba60','#ad5f28'),4,'#482922')
  c.save();c.clip(paper)
  line(c,[-187,-160],[-187,160],1.8,'#8c522e')
  for(let j=0;j<26;j++){
    oval(c,-187,-150+12*j,2.9,2.8,ink)
    line(c,[-300,-143+j*11],[300,-140+j*11],.75,'#68382221')
  }
  for(const i of [-1,1]){
    line(c,[-293,i*143],[302,i*143],2,'#7e4828')
    line(c,[-293,i*136],[302,i*136],1.2,'#7e4828')
  }
  c.save();c.translate(-234,0);c.rotate(-TAU/4)
  text(c,'OPENAI',0,13,35,ink,'900 Gotham','center')
  c.restore()
  // Engraved constellation and the same four-sided light that
  // eventually comes through one of the frames.
  for(let i=0;i<91;i++){
    const x=rand(i+3)*407-151,y=rand(3*i+34)*226-114
    oval(c,x,y,1.3,1.3,'#64371c56')
  }
  for(let i=0;i<3;i++)oval(c,50,-63,47,15,'transparent',i*Math.PI/3,1.7,ink)
  sparkle(c,50,-63,28,.17,'#ab3919')
  line(c,[-139,-64],[-15,-64],1.9,ink);line(c,[113,-64],[238,-64],1.9,ink)
  text(c,'Voyager',50,49,84,ink,'900 Gotham','center',404)
  text(c,'EARLY ACCESS',50,111,32,'#73331f','700 Jet','center')
  // From off one side of the ticket to off the other.
  const x=-396+838*ease(1.55,2.86,t)
  if(t>1.55&&t<2.86){
    c.globalCompositeOperation='screen'
    paint(c,'M'+x+' -163 h90 l-115 333h-90Z','#fff2bf5a')
    paint(c,'M'+(x-12)+' -163 h-12 l-115 333h12Z','#fff6cc6e')
  }
  c.restore()
}
function strip(c:C,t:number,fast:boolean){
  const d=distance(t,fast),color=fast?gold:cyan
  c.save();c.translate(0,fast?132:-62)
  text(c,fast?'Optimized by GPT-Ada':'Astra in Codex',-295,-65,32,color,'700 Gotham','left',530)
  rect(c,-303,-47,606,94,9,brass(c,-48,48),3,edge)
  rect(c,-296,-40,592,80,5,'#071421',2,edge)
  c.save()
  c.beginPath();c.rect(-290,-38,580,76);c.clip()
  for(let i=Math.floor((-322-d)/pitch);i<=(322-d)/pitch;i++){
    const x=i*pitch+d
    for(const j of [-36,31])for(let n=0;n<4;n++)rect(c,x-27+16*n,j,8,5,1,'#deb267')
    rect(c,x-29,-27,58,54,3,tint(c,0,-26,0,24,'#34425a','#132235','#1b3441'),1.4,color)
    for(let j=1;j<9;j++){
      const v=i*103+j*13+41
      oval(c,x+rand(v)*48-24,rand(v+15)*41-21,.95,.95,pearl)
    }
    if(!fast||i!==0||t<pickup){
      halo(c,x,0,19,19,fast?'gold':'cyan')
      sparkle(c,x,0,11,0,color)
    }
  }
  rect(c,-294,-40,588,80,3,tint(c,-294,0,294,0,'#020d19ed','#09131700','#ffffff0c','#12213700','#060e1fe7'))
  line(c,[-290,-28],[290,-28],1.3,'#a2bed6bf')
  c.restore()
  for(const x of [-322,322])spin(c,x,0,26,d/24,6)
  // What the row has delivered since the doors opened.
  const n=produced(t,fast),base=span/1.3
  rect(c,-303,55,606,17,8,'#071421',2.4,'#b28449')
  if(n>1){
    c.save();c.clip(rect(c,-300,58,600,11,5,null))
    c.fillStyle=color;c.fillRect(-300,58,Math.min(n,base),11)
    if(n>base){c.fillStyle='#ff9b4a';c.fillRect(-300+base,58,n-base,11)}
    c.restore()
    dissolve(c,1-ease(finish-.05,finish+.2,t),()=>halo(c,-300+n,63,26,22,fast?'gold':'cyan'))
  }
  line(c,[-300+base,51],[-300+base,76],2.4,pearl)
  c.restore()
}
function gate(c:C,t:number){
  const retract=ease(3.45,4.41,t),rise=ease(.12,1.44,t)
  const open=rise*(1-retract),door=ease(3.72,4.64,t)
  const a=1-ease(4.64,5,t)
  dissolve(c,a,()=>{
    c.save()
    c.beginPath();c.roundRect(-354,-264,708,526,13);c.clip()
    for(const p of [1,-1]){
      const y=p*277*door
      c.save();c.translate(0,y)
      const b=p>0?0:-269
      rect(c,-362,b,724,269,2,enamel(c,b,b+269),2,edge)
      for(let j=0;j<22;j++){
        const x=-342+j*32
        line(c,[x,b],[x,b+269],1.4,'#040f1e96')
        line(c,[x+2,b],[x+2,b+269],1.1,'#ecc6835a')
      }
      rect(c,-346,b+11,692,247,11,null,2,'#edad52')
      for(const x of [-331,331])bolt(c,x,b+28,7,1)
      c.restore()
    }
    c.save();c.translate(0,275*door)
    rect(c,-330,145,660,62,12,edge,3,'#ffc678')
    c.save()
    c.beginPath();c.rect(-340,-700,680,870);c.clip()
    c.translate(0,336-351*open)
    c.fillStyle='#0006';c.fillRect(-298,-140,603,304)
    pass(c,t)
    c.restore()
    rect(c,-319,168,638,35,9,brass(c,168,203),3,edge)
    for(const x of [-327,327])spin(c,x,179,26,-open*14.7,7)
    c.restore()
    c.restore()
  })
}
export function voyager(s:Set){
  const {t,c,a,w,h}=s
  cover(c,a.concourse,w,h,.62,.55)
  dissolve(c,ease(2.7,6.2,t),()=>cover(c,a.universe,w,h,.67,.43))
  c.fillStyle='#04102056';c.fillRect(0,0,w,h)
  const fly=ease(8.34,9.95,t)
  locate(s,.935+.008*t+fly**3*.47,0,15*(1-ease(.2,3,t)))
  c.save()
  c.rotate(-.032*(1-ease(0,2.5,t)))
  spot(c,0,220,430,145,'#080913c5','#09091500')
  // The ticket machine hangs from the same station rafters as the signs.
  for(const x of [-246,246]){
    rect(c,x-9,-1700,18,1423,1,tint(c,x-9,0,x+9,0,'#131927','#c0a472','#5a4735','#171929'),2,edge)
    rect(c,x-15,-337,30,51,6,steel(c,-337,-286),3,edge)
    rect(c,x-33,-303,66,32,9,brass(c,-303,-271),3,edge)
    bolt(c,x,-320,7,.46)
  }
  cabinet(c,-374,-284,748,568,36)
  rect(c,-356,-266,712,530,14,'#0d1d2a',4,'#c19356')
  if(t>3.6){
    strip(c,t,false);strip(c,t,true)
    text(c,'Similar response time',0,244,27,pearl,'700 Jet','center')
    // Carry the first row's total down to the second, where the extra
    // tokens run on past it.
    dissolve(c,ease(finish-.3,finish+.12,t),()=>{
      const x=-300+span/1.3
      for(let y=16;y<186;y+=10)if(y<26||y>66)line(c,[x,y],[x,y+5],2,'#fff0c2c4')
      text(c,'30%+ more',303,58,33,'#ffa45c','900 Gotham','right')
    })
    text(c,'Tokens per second',0,-215,42,pearl,'900 Gotham','center',601)
    line(c,[-280,-192],[280,-192],2,'#e2bd72ba')
  }
  if(t<5)gate(c,t)
  c.restore()
  if(t>=pickup){
    const {x,y,radius:r}=star(t)
    halo(c,x,y,r*3.4,r*3.4)
    halo(c,x,y,r*6.8,r*.26,'white')
    sparkle(c,x,y,r,-(t-pickup)*.71)
    if(fly>.3)spot(c,x,y,r*4.7,r*4.7,'#ffffecc7','#ffa8542d','#fdae3600')
  }
}
