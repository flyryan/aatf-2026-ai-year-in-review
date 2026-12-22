import {type Set,type C,pearl,edge,gold,cyan,paint,tint,oval,line,rect,bolt,brass,spot,text,ease,
  halo,sparkle,pulse,TAU,dissolve,track,rand,specks,mix} from './stage.ts'
import {room,casework,cast} from '../february/music.ts'
import {mechanism} from '../february/boxMechanism.ts'

import {brassRoll,music} from './reprise.ts'

function piano(c:C,v:number){
  const lid='M-99 24V-14C-83 -46 -58 -100 -11 -98C49 -100 12 -47 57 -39Q94 -31 101 15L95 32H-94Z'
  for(const x of [-82,73])paint(c,'M'+x+' 34l3 39h9l5 -39Z',edge,2,'#140e12')
  paint(c,lid,tint(c,0,-99,0,31,'#51352b','#251d24','#9f6338'),4,edge)
  for(let i=0;i<17;i++)line(c,[-80+i*10,12],[-34+i*5,-76+.74*i],1.2,'#cb9a56')
  c.save()
  c.translate(-99,-9);c.rotate(-.29+.02*v)
  paint(c,'M0 -13H184Q198 -17 194 -5L5 0Z','#241c26',3,edge)
  line(c,[4,-11],[187,-11],2,'#eeb658')
  c.restore()
  line(c,[80,16],[87,-63],6,edge)
  rect(c,-103,-2,208,58,6,tint(c,0,-2,0,50,'#724130','#201d24','#100f17'),3,edge)
  rect(c,-95,12,192,29,2,'#dd9d52')
  for(let i=0;i<21;i++){
    rect(c,-94+i*9,13,8.3,26,1,i===5?gold:pearl,.5,edge)
    if(i%7!==2&&i%7!==6)rect(c,-87+i*9,12,5.4,16,1,'#181419')
  }
  line(c,[-99,47],[100,47],2,'#f6c984')
}
function violin(c:C,t:number){
  c.save()
  c.rotate(.67)
  c.translate(0,19)
  const outline='M0 -47C-15 -47 -39 -42 -34 -18Q-21 -13 -26 2Q-28 7 -36 2C-61 33 -41 66 0 66C41 66 61 33 36 2Q28 7 26 2Q21 -13 34 -18C39 -42 15 -47 0 -47Z'
  paint(c,outline,tint(c,-46,0,42,0,'#662111','#ec933e','#ffc774','#db6327','#862818'),5,edge)
  c.save();c.scale(.91,.92)
  paint(c,outline,null,1.6,'#7d311b');c.restore()
  for(const x of [-1,1]){
    c.save();c.scale(x,1)
    paint(c,'M14 -15C24 -22 14 31 28 19',null,3.7,'#5e210e')
    oval(c,16,-15,3.1,3.8,edge)
    oval(c,27,20,3.5,3.2,edge)
    for(const b of [-82,-99]){
      line(c,[2,b],[16,b],3,edge);oval(c,16,b,5,4.3,edge)
    }
    c.restore()
  }
  oval(c,0,-109,9,12,'#eca64f',0,3,edge)
  paint(c,'M-6 -101H6L11 -7H-11Z',edge,2,edge)
  oval(c,20,48,18,11,'#231821',-.53)
  paint(c,'M-11 27H11L6 62H-6Z',edge)
  line(c,[-13,16],[13,16],4,gold)
  for(let i=-1.5;i<=1.5;i++)line(c,[2.4*i,-91],[4*i,33],.89,'#ffefba')
  c.save()
  c.translate(47*Math.sin(TAU*t*1.25),5);c.rotate(-.062)
  line(c,[-126,1],[110,1],3,'#dccdb3')
  paint(c,'M-128 -6L-101 -8Q12 -3 109 -11L115 2L107 3L105 -5Q0 0 -103 -3L-104 4L-124 5Z','#8a4225',2.7,edge)
  c.restore();c.restore()
}
function player(c:C,t:number,v:number){
  const turn=ease(2.92,3.43,t)
  const angle=Math.PI*turn
  c.save()
  // The music box lid is pitched to the desk. The sides of the
  // rotating brass insert share the hinge pins in the wooden surround.
  c.transform(1,-.105,.09,1,317,274)
  line(c,[-160,-3],[160,-3],15,edge)
  line(c,[-160,-8],[160,-8],5,gold)
  for(const side of [-1,1])bolt(c,side*154,-4,8,angle)
  c.scale(1,Math.abs(Math.cos(angle))+.001)
  rect(c,-126,-114,252,199,23,brass(c,-101,99),4,edge)
  rect(c,-118,-106,236,183,17,tint(c,0,-103,0,83,'#153049','#3c7f7b','#132b34'),3,edge)
  halo(c,0,-20,136+v*24,109+v*18,turn>.5?'cyan':'gold')
  c.save();c.translate(0,-16)
  c.scale(.856,.86)
  if(turn<.5)piano(c,v)
  else violin(c,t)
  c.restore()
  rect(c,-111,61,222,50,14,brass(c,57,112),3,edge)
  rect(c,-105,65,210,41,11,'#1a2632',2,edge)
  text(c,turn<.5?'Piano':'Strings',0,97,36,turn<.5?gold:cyan,'900 Gotham','center')
  c.restore()
  dissolve(c,Math.sin(angle),()=>{
    c.save();c.transform(1,-.105,.09,1,317,274)
    rect(c,-128,-13,256,17,4,brass(c,-13,4),2,edge)
    c.restore()
  })
}
export function lyria(s:Set){
  const {c,w,h,t,x,y,k,a}=s
  const age=t/.8
  const z=track(t,[[-.4,3.25],[0,2.85,-1.04],[.91,1.36,-.088],[2.41,1.33,.036],[3.41,1.55,.251],[4.71,1.47,-.171],[5.61,1.325,-.018],[6.71,2.16,1.61]])
  const seek=ease(-.21,.81,t)
  const cx=mix(683,656,seek)-27*ease(2.43,3.28,t)
  const cy=mix(355,283,seek)-19*ease(2.43,3.28,t)
  const scale=Math.max(k*z,(w-x)/(1000-cx))
  const left=cx-x/scale,top=cy-y/scale
  c.save()
  c.translate(x,y);c.scale(scale,scale);c.translate(-cx,-cy)
  room(c,a.stage,left,top,top+h/scale)
  cast(c)
  casework(c,a.case,a.postcard)
  let fire=0
  for(const [on,n] of music)if(n>50)fire+=pulse(age,on+.03,.123)
  player(c,t,fire)
  c.restore()
  mechanism(c,age,brassRoll)
  for(const [on,n] of music){
    const u=(age-on)/1.34
    if(u<0||u>=1||n<50)continue
    const sx=592+(n-58)*7,sy=381-(n-58)*1.29
    const px=mix(sx,582,u)+54*Math.sin(u*3.3),py=mix(sy,208,u)
    dissolve(c,1-u,()=>{
      halo(c,px,py,42,42,on<4?'gold':'cyan')
      sparkle(c,px,py,14*(1-u)+4,u)
    })
  }
  c.translate(650,295);specks(c,t,32);c.restore()
}
