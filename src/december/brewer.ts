import {type C,type Set,TAU,edge,brass,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,
  halo,indicator,specks,steel,enamel,spot,bench,camera,locate,bolt,pulse,windowed,ease,mix,track,rand,mod} from './stage.ts'

// Both shots run on one clock, 12.4 film seconds to the second.
export const seconds=[19,24] as const
export const pulls=[[.42,.42+19/12.4],[4.28,4.28+24/12.4]] as const
export const clock=(t:number)=>{
  const i=t<3.75?0:1,[a,b]=pulls[i]
  return {shot:i,value:Math.round(seconds[i]*Math.min(1,Math.max(0,(t-a)/(b-a)))),done:t>=b}
}
export function brew(t:number){
  return {
    grip:windowed(t,2.74,3.04,3.66,3.86),
    reach:windowed(t,2.06,2.78,3.86,4.3),
    dial:ease(3.1,3.6,t),
    cups:ease(2.75,3.92,t),
    pressure:pulls.reduce((n,[a,b])=>n+windowed(t,a-.19,a+.02,b-.17,b+.05),0)
  }
}
function beans(c:C,t:number){
  c.save();c.translate(261,-164);c.scale(.8,.8)
  paint(c,'M-102 -102 L-84 -12 Q-83 19 -52 39 H52 Q83 21 84 -12 L102 -102Z','#acc6ccbb',4,edge)
  for(let j=0;j<6;j++){
    const y=25-j*21
    const n=j===0?5:j+6
    for(let i=0;i<n;i++){
      const r=rand(i*23+j*11)
      const shake=Math.sin(53*t+i)*1.7*pulse(t,3.75,.26)
      const x=(i-(n-1)*.5)*(j>3?15:17)+r*7-3
      c.save();c.translate(x,y+shake+r*7);c.rotate(i*3.75+4.72*j)
      oval(c,0,0,16,9,tint(c,0,-9,0,9,'#b67a48','#643223','#331e19'),0,2,'#22141b')
      paint(c,'M-13 -2C0 1 -2 6 14 0',null,2.9,'#321914')
      c.restore()
    }
  }
  paint(c,'M-102 -102 L-84 -12 Q-83 19 -52 39 H52 Q83 21 84 -12 L102 -102Z',
    tint(c,-89,0,95,0,'#d2fbff79','#a9e4f81e','#1e334543','#82d5ea17','#dcf9ff67'),4,edge)
  line(c,[-83,-90],[-67,-10],8,'#fffae6a0')
  rect(c,-109,-120,218,26,10,brass(c,-120,-91),4,edge)
  oval(c,0,-119,105,11,steel(c,-131,-109),0,2,edge)
  rect(c,-24,-137,48,20,9,enamel(c,-137,-115),3,edge)
  c.restore()
}
// The needle counts each shot against the time the robot was asked to hit.
const sweep=(n:number)=>2.43+4.3*n/32
function gauge(c:C,t:number,p:number){
  const {shot,value,done}=clock(t),[a,b]=pulls[shot]
  const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  const angle=sweep(seconds[shot]*u*(shot?1:1-ease(3.3,3.72,t)))+p*.018*Math.cos(t*52)
  c.save();c.translate(-117,-186)
  oval(c,0,0,113,113,brass(c,-92,112),0,4,edge)
  oval(c,0,0,99,99,tint(c,0,-105,0,99,'#d0a76f','#fff6d5','#ffe5b5'),0,5,edge)
  const band=new Path2D();band.arc(0,0,82,sweep(23),sweep(27))
  paint(c,band,null,21,'#2b8d63')
  for(let i=0;i<=32;i++){
    const q=sweep(i),r=i%5?76:68
    line(c,[r*Math.cos(q),r*Math.sin(q)],[90*Math.cos(q),90*Math.sin(q)],i%5?2:4,edge)
  }
  c.save();c.rotate(angle)
  pen(c,[[-18,-6],[80,0],[-18,7]],'#c83522',2,'#681b15')
  c.restore();bolt(c,0,0,11,angle)
  text(c,'TARGET',0,58,20,'#1f6d4b','700 Jet','center')
  c.restore()
  // The readout keeps the first result up until the next cup is in place.
  const good=shot===1&&done,bad=shot===0&&done
  c.save();c.translate(76,-186)
  rect(c,-68,-58,150,112,15,enamel(c,-58,54),3.4,edge)
  rect(c,-59,-49,132,68,9,'#06151e',2.4,'#0b0e14')
  text(c,value+'s',8,4,54,good?'#8ff5bd':bad?'#ff9270':pearl,'700 Jet','center')
  text(c,good?'On target':bad?'Too fast':'Shot '+(shot+1),7,44,21,good?'#8ff5bd':bad?'#ffb08f':pearl,'700 Gotham','center',134)
  if(good)dissolve(c,.6*pulse(t,b+.06,.3),()=>halo(c,8,-15,150,110,'cyan'))
  c.restore()
}
function grinder(c:C,t:number){
  const {reach,grip,dial}=brew(t)
  c.save();c.translate(262,-52);c.scale(.86,.86)
  rect(c,-111,-105,218,356,32,enamel(c,-155,258),4,edge)
  rect(c,-100,-95,199,332,24,null,2,'#ffd89199')
  text(c,dial>.5?'FINER':'GRIND',0,127,30,dial>.5?'#8ff5bd':pearl,'700 Jet','center')
  indicator(c,0,178,15,windowed(t,3.16,3.5,4.4,5))
  oval(c,0,4,88,87,brass(c,-86,93),0,4,edge)
  for(let i=-5;i<=5;i++){
    const angle=i*.247
    line(c,[68*Math.sin(angle),-68*Math.cos(angle)],[79*Math.sin(angle),-79*Math.cos(angle)],3,edge)
  }
  // The wrist, two pads and raised index on the dial all rotate about
  // the same pin during contact. Return the wrist only after release.
  const theta=dial*.493
  c.save();c.rotate(theta)
  oval(c,0,0,59,60,steel(c,-67,60),0,3,edge)
  oval(c,0,0,49,49,tint(c,-10,-60,47,57,'#fc8855','#af3623','#79261c'),0,3,edge)
  pen(c,[[-12,-24],[0,-52],[12,-24]],pearl)
  bolt(c,0,0,13,-.3+theta);c.restore()
  if(reach>0){
    c.save();c.translate(459*(1-reach),67*(1-reach))
    c.rotate(-.21+theta)
    const v=94-35*grip
    rect(c,148,-28,1210,56,14,steel(c,-28,28),3,edge)
    rect(c,169,-34,108,68,17,enamel(c,-34,34),4,edge)
    line(c,[201,-27],[201,29],3,brass(c,-34,30))
    for(const side of [-1,1]){
      c.save();c.scale(1,side)
      const end=118-25*grip
      const path=new Path2D()
      path.moveTo(-13,v+15);path.lineTo(75,v+12);path.lineTo(end,43);path.lineTo(146,22)
      paint(c,path,null,29,edge);paint(c,path,null,20,steel(c,28,v+20))
      rect(c,-22,v,56,21,7,'#404055',3,edge)
      for(let i=0;i<5;i++)line(c,[-14+11*i,v+2],[-14+11*i,v+9],2,'#959da9')
      bolt(c,75,v+12,10,.31);bolt(c,end,43,10,.21)
      c.restore()
    }
    oval(c,155,0,46,46,steel(c,-43,46),0,4,edge)
    oval(c,155,0,29,29,enamel(c,-29,29),0,3,edge)
    indicator(c,155,0,13,.19+.81*grip)
    c.restore()
  }
  c.restore()
}
// The cups stand on a belt that runs the length of the tray. They are three
// slats apart, and each slat goes exactly as far as they do.
export const belt={left:-452,right:384,slat:88,cups:[-119,145],swap:264}
function conveyor(c:C,on:number){
  const {left,right,slat,cups,swap}=belt,w=right-left,first=mod(cups[0]+slat/2-left-on*swap,slat)
  c.save();c.clip(rect(c,left,183,w,21,10,steel(c,183,206),3,edge))
  for(let x=left+first-slat;x<right+slat;x+=slat){
    rect(c,x+3,185,slat/2-6,4,2,'#fff3cf8c')
    // A dark joint under the middle of each cup, a brass rib between two.
    rect(c,x+slat/2-3,182,6,24,0,'#1d2a35')
    rect(c,x-8,184,16,20,4,brass(c,183,206),2.4,edge)
  }
  // It goes round and under at both ends.
  for(const [x,to] of [[left,left+26],[right,right-26]])rect(c,Math.min(x,to),180,26,27,0,tint(c,x,0,to,0,'#0d1722d9','#0d172200'))
  c.restore()
}
function cup(c:C,t:number,i:number,pos:number){
  const [start,end]=pulls[i],fill=ease(start+.03,end+.03,t)
  const color=i?['#c1fcdf','#46af9e','#195c64']:['#ffbf8b','#e95434','#922e23']
  c.save();c.translate(pos,88)
  spot(c,2,101,117,19,'#030d1ff7','#09191d00')
  paint(c,'M75 22C143 -12 146 71 59 71',null,23,edge)
  paint(c,'M75 22C143 -12 146 71 59 71',null,14,color[1])
  oval(c,0,93,49,12,color[2],0,3,edge)
  paint(c,'M-84 0 Q-81 74 -44 93 Q1 110 45 93 Q81 75 84 0Z',
    tint(c,-78,0,78,0,color[2],color[1],color[0],color[1],color[2]),3.4,edge)
  paint(c,'M-82 9 Q0 47 82 9',null,4,pearl)
  paint(c,'M-40 81 Q-2 94 36 82',null,4,'#ffcb66')
  oval(c,0,0,84,22,pearl,0,3,edge)
  c.save();c.clip(oval(c,0,0,76,16,tint(c,0,-18,0,16,'#ac8957','#fff5cf')))
  const y=19.8-19.8*fill
  if(fill>0){
    oval(c,0,y,79,15,tint(c,0,y-17,0,y+9,'#ffbf6c','#b96126','#482214'),0,3,'#d9984f')
    for(let j=0;j<30;j++){
      const a=rand(1+j)*TAU+t*.306
      oval(c,67*Math.sin(a),y+11*Math.cos(a),rand(j*17)*3.8,1.5,'#ffd99499')
    }
    const run=windowed(t,start,end-.24,end,end+.1)
    oval(c,5,y,run*18,run*4,'#451815')
  }
  c.restore()
  if(Math.abs(pos+119)<8){
    const tip=ease(start-.1,start+.07,t)
    const gone=ease(end-.03,end+.12,t)
    const flow=tip-gone
    if(flow>0){
      const top=-68*(1-gone),bottom=-68*(1-tip)
      const x=1.1*Math.cos(37*t)
      const p='M-1 '+top+'Q'+x+' '+(top+bottom)/2+' 1 '+bottom
      paint(c,p,null,9*flow,'#572713')
      paint(c,p,null,4*flow,'#d68436')
    }
  }
  dissolve(c,fill*.43,()=>{
    for(let j=0;j<3;j++){
      const path=new Path2D()
      for(let n=0;n<20;n++){
        const u=n/19
        path.lineTo(-50+j*36+8*Math.sin(j*11+t*3-u*7)*u,-111*u)
      }
      paint(c,path,null,5,tint(c,0,-4,0,-111,'#ffedbcba','#ffe9b400'))
    }
  })
  c.restore()
}
export function espresso(s:Set){
  const {w,h,c,t}=s
  const {pressure,cups}=brew(t)
  const end=ease(7.02,8.2,t)
  const z=track(t,[[-.3,1.44],[.5,.94,-.07],[2,.915,.01],[3.3,.96,.02],[4.4,.915,0],[6.4,.96,.05],[7,1.12,.5],[8.25,4.67,3.12]])
  const dx=119*end*z,dy=14-91*end*z
  c.save();camera(s,z/.87,dx,dy)
  bench(s,'cafe',.737,174,.55,1.2)
  locate(s,.87)
  spot(c,-5,239,512,72,'#261220f2','#27132300')
  rect(c,-300,-316,520,241,47,tint(c,0,-307,0,-75,'#a92f24','#ec6443','#a42b23','#68251e'),4,edge)
  rect(c,-261,-130,51,362,12,steel(c,-130,221),3,edge)
  rect(c,0,-130,51,362,12,steel(c,-130,221),3,edge)
  rect(c,-264,-107,300,298,48,'#121e29',4,edge)
  rect(c,-306,-96,532,34,8,brass(c,-96,-62),3,edge)
  rect(c,-197,-66,166,37,10,steel(c,-66,-28),4,edge)
  rect(c,-152,-31,66,28,8,brass(c,-30,-4),3,edge)
  rect(c,-131,-4,24,25,4,steel(c,-5,22),2,edge)
  rect(c,-76,-49,126,18,8,enamel(c,-49,-31),3,edge)
  gauge(c,t,pressure)
  rect(c,-462,188,856,70,17,enamel(c,187,258),4,edge)
  rect(c,-449,204,822,10,4,brass(c,203,216),1,edge)
  for(const x of [-423,-393,322,353])bolt(c,x,235,6,x*.3)
  conveyor(c,cups)
  for(const i of [0,1])cup(c,t,i,belt.cups[i]-belt.swap*cups)
  beans(c,t)
  grinder(c,t)
  specks(c,t)
  c.restore()
}
