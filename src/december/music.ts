import {type Set,type C,pearl,edge,gold,cyan,paint,tint,oval,line,rect,bolt,brass,spot,text,ease,
  halo,sparkle,pulse,TAU,dissolve,track,rand,specks,mix,sheet,windowed} from './stage.ts'
import {source} from '../overture/plates.ts'
import {painted} from '../overture/kept.ts'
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
export const flips=[3.2,6.4] as const
// Four to the floor once the genre changes.
export const kick=(t:number)=>t<flips[1]?0:pulse((t-flips[1])%.4,.03,.09)
export const techno=(t:number)=>windowed(t,flips[1]-.26,flips[1]+.18,9.25,9.9)
function machine(c:C,t:number){
  const v=kick(t),step=Math.max(0,Math.floor((t-flips[1])/.1))%16
  c.save();c.translate(0,-8)
  spot(c,0,58,130,20,'#050b1acc','#050b1a00')
  rect(c,-112,-62,224,118,12,tint(c,0,-62,0,56,'#3a3b4e','#20212f','#12131d'),3.4,edge)
  rect(c,-106,-57,212,107,9,null,1.5,'#8f8fb088')
  for(let i=0;i<4;i++){
    const x=-84+i*31,a=-2.3+4.2*(.5+.42*Math.sin(t*1.7+i*1.9))
    oval(c,x,-34,11,11,'#0c0d15',0,2,'#787a94')
    line(c,[x,-34],[x+9*Math.cos(a),-34+9*Math.sin(a)],2.6,i%2?'#ff62c6':cyan)
  }
  rect(c,44,-49,54,31,5,'#170b26',2,'#ff62c6')
  for(let i=0;i<9;i++){
    const h=4+18*Math.abs(Math.sin(t*9+i*1.7))*(.45+.55*v)
    rect(c,48+i*5.2,-21-h,3.6,h,1,i%3?'#ff62c6':cyan)
  }
  for(let i=0;i<16;i++){
    const x=-98+(i%8)*25,y=i<8?-6:22,hit=i%4===0,on=i===step
    rect(c,x,y,20,21,4,on?'#fff6d2':hit?'#d4308f':i%4===2?'#1b8f9f':'#343648',1.6,'#0a0a12')
    if(on)halo(c,x+10,y+10,34,34,hit?'rose':'cyan')
  }
  c.restore()
}
// A lamp's beam in the haze: brightest along its middle, with no edge. One
// picture for each colour, narrow at the lamp and `flare` wide at its end.
const flare=.11
const cone=painted(color=>{
  const q=sheet(64,160),across=Array.from({length:17},(_,i)=>(1-(i/8-1)**2)**2)
  for(let y=0;y<160;y++){
    const v=(y+.5)/160,half=32*mix(.09,.97,v),along=v<.6?mix(.86,.3,v/.6):.3*(1-(v-.6)/.4)
    q.fillStyle=tint(q,32-half,0,32+half,0,...across.map(k=>color+Math.round(255*k*along).toString(16).padStart(2,'0')))
    q.fillRect(0,y,64,1)
  }
  return q.canvas
})
// The same room, now a dance floor. Every reflection comes from one ball.
function lights(s:Set,x:number,y:number,k:number){
  const {c,w,h,t}=s,on=techno(t)
  if(on<=0)return
  const v=kick(t)
  dissolve(c,on,()=>{
    c.save();c.globalCompositeOperation='multiply'
    c.fillStyle='#a585e6';c.fillRect(0,0,w,h);c.restore()
    c.save();c.globalCompositeOperation='screen'
    const colors=['#ff3fae','#29e6ff','#8b55ff','#ff3fae','#29e6ff']
    for(let i=0;i<5;i++){
      const px=x+(i-2)*.34*w*.5,a=Math.PI/2+(i-2)*-.12+.38*Math.sin(t*2.6+i*1.31),L=h*1.35
      c.globalAlpha=on*(.5+.5*v)
      c.save();c.translate(px,-10);c.rotate(a-Math.PI/2)
      c.drawImage(cone(colors[i]),-flare*L,0,2*flare*L,L)
      c.restore()
    }
    c.globalAlpha=on
    // The panel is a light source now. It washes the lid, keys and wall.
    spot(c,x-10*k,y-120*k,430*k,330*k,v>.3?'#ff4fb48c':'#c04cff5e','#5a1fa000')
    spot(c,x+30*k,y+190*k,520*k,120*k,'#19c9ff52','#0a4d9000')
    for(let i=0;i<64;i++){
      const u=((rand(i)+t*.052*(i%2?1:-1))%1+1)%1,q=rand(i*7+3)
      const r=(4+7*rand(i*3))*k*(.7+.4*v)
      oval(c,u*w,q*h*.86,r*1.5,r,colors[i%3]+'70',.3)
    }
    c.restore()
    // The ball drops in on a chain and turns.
    const drop=ease(flips[1]-.24,flips[1]+.42,t),R=64*k,bx=x-250*k,by=-R*1.3+drop*(R*1.3+(s.tall?.315:.17)*h)+4*k*Math.sin(t*2)
    line(c,[bx,0],[bx,by-R],3*k,'#c7bfe0')
    oval(c,bx,by,R,R,'#2b2546',0,3*k,edge)
    c.save();c.clip(oval(c,bx,by,R,R,'#39305e'))
    for(let j=-4;j<=4;j++){
      const a=j/5*1.45,rr=Math.cos(a)*R
      for(let i=0;i<9;i++){
        const f=((i/9+t*.21)%1)*Math.PI,px=bx-rr*Math.cos(f),pw=rr*Math.sin(f)*.33
        const g=.5+.5*Math.sin(i*2.4+j*3.7+t*5)
        rect(c,px-pw/2,by+Math.sin(a)*R-5*k,pw,9.4*k*Math.cos(a*.7),1,g>.8?'#fffbe8':g>.5?'#ff8ad2':g>.25?'#5fe3f5':'#6a5aa8',.8*k,'#221c3a')
      }
    }
    c.restore()
    halo(c,bx-R*.3,by-R*.35,R*(.8+.7*v),R*(.8+.7*v),'white')
    sparkle(c,bx-R*.3,by-R*.35,R*(.3+.55*v),t)
  })
}
function player(c:C,t:number,v:number){
  const turn=ease(flips[0]-.28,flips[0]+.23,t)+ease(flips[1]-.28,flips[1]+.23,t)
  const angle=Math.PI*turn,side=Math.round(turn)
  const name=['Piano','Strings','Techno'][side],hue=[gold,cyan,'#ff8ad2'][side]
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
  halo(c,0,-20,136+v*24,109+v*18,side===2?'rose':side?'cyan':'gold')
  c.save();c.translate(0,-16)
  c.scale(.856,.86)
  if(side===0)piano(c,v)
  else if(side===1)violin(c,t)
  else machine(c,t)
  c.restore()
  rect(c,-111,61,222,50,14,brass(c,57,112),3,edge)
  rect(c,-105,65,210,41,11,'#1a2632',2,edge)
  text(c,name,0,97,36,hue,'900 Gotham','center')
  c.restore()
  dissolve(c,Math.abs(Math.sin(angle)),()=>{
    c.save();c.transform(1,-.105,.09,1,317,274)
    rect(c,-128,-13,256,17,4,brass(c,-13,4),2,edge)
    c.restore()
  })
}
export function lyria(s:Set){
  const {c,w,h,t,x,y,k,a}=s
  const age=t/.8
  const z=track(t,[[-.4,3.25],[0,2.85,-1.04],[.91,1.36,-.088],[2.41,1.33,.036],[3.41,1.55,.251],[4.71,1.44,-.1],[5.8,1.36,-.02],[6.62,1.27,-.02],[8.9,1.36,.09],[9.95,2.16,1.61]])
  const seek=ease(-.21,.81,t)
  const cx=mix(683,656,seek)-27*ease(2.43,3.28,t)
  const cy=mix(355,283,seek)-19*ease(2.43,3.28,t)
  const scale=Math.max(k*z,(w-x)/(1000-cx))
  const left=cx-x/scale,top=cy-y/scale
  c.save()
  c.translate(x,y);c.scale(scale,scale);c.translate(-cx,-cy)
  room(c,source(a.stage),left,top,top+h/scale,true)
  cast(c)
  casework(c,source(a.case),source(a.postcard))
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
      halo(c,px,py,42,42,on<4?'gold':on<8?'cyan':'rose')
      sparkle(c,px,py,14*(1-u)+4,u)
    })
  }
  c.translate(650,295);specks(c,t,32);c.restore()
  lights(s,x,y,k)
}
