import {type C,type Set,TAU,edge,brass,pearl,cyan,gold,pen,paint,line,text,tint,oval,rect,dissolve,
  halo,indicator,specks,steel,enamel,spot,bench,camera,locate,bolt,pulse,windowed,ease,mix,track,rand,mod} from './stage.ts'

export const pulls=[[.32,1.23],[2.74,4.16]] as const
export function brew(t:number){
  return {
    grip:windowed(t,1.39,1.72,2.31,2.52),
    reach:windowed(t,.84,1.44,2.52,2.97),
    dial:ease(1.78,2.27,t),
    cups:ease(1.4,2.56,t),
    pressure:pulls.reduce((n,[a,b])=>n+windowed(t,a-.19,a+.02,b-.17,b+.05),0)
  }
}
function beans(c:C,t:number){
  c.save();c.translate(158,-197);c.scale(.934,.934)
  paint(c,'M-102 -102 L-84 -12 Q-83 19 -52 39 H52 Q83 21 84 -12 L102 -102Z','#acc6ccbb',4,edge)
  for(let j=0;j<6;j++){
    const y=25-j*21
    const n=j===0?5:j+6
    for(let i=0;i<n;i++){
      const r=rand(i*23+j*11)
      const shake=Math.sin(53*t+i)*1.7*pulse(t,2.43,.24)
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
function gauge(c:C,t:number,p:number){
  c.save();c.translate(-117,-170)
  oval(c,0,0,95,95,brass(c,-74,94),0,4,edge)
  oval(c,0,0,81,81,tint(c,0,-87,0,81,'#d0a76f','#fff6d5','#ffe5b5'),0,5,edge)
  for(let i=0;i<36;i++){
    const a=2.4+4.62*i/35
    const r=i%5?63:55
    line(c,[r*Math.cos(a),r*Math.sin(a)],[71*Math.cos(a),71*Math.sin(a)],i%5?2:4,i>26?'#ad472c':edge)
  }
  text(c,'TIME',0,40,20,'#39221d','700 Jet','center')
  const phase=pulls.reduce((n,[a,b])=>n+ease(a,b,t)*(1-ease(b+.2,b+.6,t)),0)
  const angle=2.43+phase*mix(2.3,3.93,ease(1.5,2.6,t))+p*.024*Math.cos(t*52)
  c.save();c.rotate(angle)
  pen(c,[[-16,-5],[67,0],[-16,6]],'#c83522',2,'#681b15')
  c.restore();bolt(c,0,0,10,angle)
  c.restore()
}
function grinder(c:C,t:number){
  const {reach,grip,dial}=brew(t)
  c.save();c.translate(160,-68)
  rect(c,-111,-105,218,356,32,enamel(c,-155,258),4,edge)
  rect(c,-100,-95,199,332,24,null,2,'#ffd89199')
  text(c,'GRIND',0,106,26,pearl,'600 Jet','center')
  indicator(c,0,157,14,windowed(t,1.86,2.21,2.95,3.57))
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
  const end=ease(3.86,5,t)
  const z=track(t,[[-.3,1.5],[.4,1,-.1],[1.53,.93,.01],[2.1,.97,.013],[2.73,.93,-.03],[3.8,1.15,.49],[5.05,4.67,3.12]])
  const dx=119*end*z,dy=14-91*end*z
  c.save();camera(s,z/.87,dx,dy)
  bench(s,'cafe',.737,174,.55,1.2)
  locate(s,.87)
  spot(c,-5,239,512,72,'#261220f2','#27132300')
  rect(c,-287,-283,556,208,47,tint(c,0,-274,0,-75,'#a92f24','#ec6443','#a42b23','#68251e'),4,edge)
  rect(c,-261,-130,51,362,12,steel(c,-130,221),3,edge)
  rect(c,0,-130,51,362,12,steel(c,-130,221),3,edge)
  rect(c,-264,-107,300,298,48,'#121e29',4,edge)
  rect(c,-293,-96,559,34,8,brass(c,-96,-62),3,edge)
  rect(c,-197,-66,166,37,10,steel(c,-66,-28),4,edge)
  rect(c,-152,-31,66,28,8,brass(c,-30,-4),3,edge)
  rect(c,-131,-4,24,25,4,steel(c,-5,22),2,edge)
  rect(c,-76,-49,126,18,8,enamel(c,-49,-31),3,edge)
  gauge(c,t,pressure)
  rect(c,-462,188,748,70,17,enamel(c,187,258),4,edge)
  rect(c,-449,204,714,10,4,brass(c,203,216),1,edge)
  for(const x of [-423,-393,215,246])bolt(c,x,235,6,x*.3)
  rect(c,-457,185,542,19,5,steel(c,185,204),2,edge)
  for(let j=0;j<12;j++)rect(c,-443+mod(j*46-cups*264,524),196,18,5,2,edge)
  cup(c,t,0,-119-264*cups)
  cup(c,t,1,145-264*cups)
  beans(c,t)
  grinder(c,t)
  specks(c,t)
  c.restore()
}
