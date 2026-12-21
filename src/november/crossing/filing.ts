import {type C,type Point,type as text,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {strike} from '../../july/archive.ts'
import {fracture,hole,impact} from '../../july/fracture.ts'
import {filament} from '../../july/frame.ts'
import {groove,slope} from './office.ts'
import {back,dissolve,focus,line,metal,motes,outline,rand,rule,shine,track} from './stage.ts'
import {hit} from './timing.ts'
import type {Shot} from '../art.ts'

const glass:Point=[-78,11],stamp:Point=[84,159]
const ruleY=-128
const ink='#33221c',vermilion='#a22f29'
function docketView(w:number,h:number,t:number){
  const f=focus(w,h)
  const u=ease(71.81,73.72,t)
  const az=track(t,[[66.5,.128],[67.37,.1,-.07],[69.24,-.061],[71.9,.036],[73.84,-.16]])
  const z=track(t,[[66.49,1.59],[67.64,.97,-.155],[68.16,.916],[69.92,.996,.04],[71.48,1.056,.06],[72.16,1.21,.76],[73.81,9.49]])
  const x=track(t,[[66.45,-67],[68.22,-18],[69.93,7,6],[71.52,22],[72.37,-34,-108],[73.25,glass[0]]])
  const y=track(t,[[66.45,-133],[67.53,-57,81],[68.37,-14,21],[70.61,16,7],[71.74,28],[73.27,glass[1]]])
  const pitch=.878+.074*ease(67,70.54,t)+.048*u
  const k=f.span*z/540
  // At first the rule beneath the court heading lies precisely on top of
  // the empty slot. The page resumes its own camera move as it opens.
  if(t<67.54){
    const [gx,gy]=groove(w,h,t)
    const free=ease(66.92,67.54,t)
    return {x:mix(-52,x,free),y:mix(ruleY,y,free),
      az:mix(Math.atan(slope/pitch),az,free),pitch,k,
      px:mix(gx,f.x,free),py:mix(gy,f.y,free)}
  }
  return {x,y,az,pitch,k,px:f.x,py:f.y}
}
function project(v:ReturnType<typeof docketView>,point:Point):Point{
  const {x,y,px,py,az,pitch,k}=v
  const dx=point[0]-x,dy=point[1]-y
  return [px+k*(dx*Math.cos(az)-dy*Math.sin(az)),py+k*pitch*(dy*Math.cos(az)+dx*Math.sin(az))]
}
export const throughGlass=(w:number,h:number,t:number)=>project(docketView(w,h,t),glass)

// A single spark travels backwards along the holder, rounds the edge of
// the photograph, then strikes the original July pane. Project the whole
// trail in the current view to keep it fixed on the metal and paper.
function trace(w:number,h:number,t:number){
  const v=docketView(w,h,t)
  const [x,y]=groove(w,h,t)
  const width=groove(w,h,t,1)[0]-x
  const paper=ease(66.64,66.965,t)
  return (s:number):Point=>{
    const tab=track(s,[[65.92,223],[66.815,0,-316],[67.26,-126]])
    const px=track(s,[[66.43,59,-186],[66.815,-52,-333],[67.36,-183,-128],
      [67.59,-211],[67.77,-190,167],[hit.fracture,glass[0],308]])
    const py=track(s,[[67.36,ruleY],[67.64,-47,412],[67.85,23],
      [68.11,-4],[hit.fracture,glass[1],221]])
    const [u,vv]=project(v,[px,py])
    return [mix(x+width*tab,u,paper),mix(y+width*tab*slope,vv,paper)]
  }
}
export const glint=(w:number,h:number,t:number)=>trace(w,h,t)(t)
export function lightAcrossDesk(c:C,w:number,h:number,t:number){
  const path=trace(w,h,t)
  const width=focus(w,h).span/520
  const start=Math.max(65.92,t-.23)
  const alpha=windowed(t,65.92,66.17,hit.fracture-.015,hit.fracture+.045)
  dissolve(c,alpha,()=>{
    const gold=new Path2D()
    for(let i=0;i<=24;i++)gold.lineTo(...path(mix(start,t,i/24)))
    paint(c,gold,null,width*4.1,'#b45316a4')
    filament(c,path,start,t,'#fff3ac',1.65*width)
    shine(c,...path(t),44*width,1,.125)
    shine(c,...path(t-.094),9*width,.67,.125)
  })
}

function leaf(c:C){
  // Folded manila back, then a stack of laid paper. The rule on the
  // foremost leaf is the line traced out of the old brass groove.
  spot(c,22,27,427,453,'#1b0f12dc','#160d11bd','#26140f00')
  c.save();c.rotate(.079)
  paint(c,'M-279 -287H-227L-211 -312H-68L-51 -287H271V305H-279Z',
    tint(c,-217,-266,213,197,'#945524','#e6b067','#bd823d','#73411e'),2.81)
  c.restore()
  c.save();c.rotate(-.069)
  rule(c,-247,-270,491,561,1,'#d4a874',2,ink)
  c.restore()
  for(let i=6;i>=0;i--){
    const x=-241+i*1.65,y=-264+i*3.6
    rule(c,x,y,490,536,2,i?i%2?'#bd8f5e':'#e6cca2':
      tint(c,-222,-291,294,284,'#fffcda','#ffefc9','#f4deac','#ebc78c'),1.59,i?'#754225':'#482c1e')
  }
  for(let i=1;i<523;i++){
    const x=482*rand(3*i)-238,y=526*rand(13*i)-261
    line(c,[x,y],[x+.72+rand(i*7)*3,y+rand(i*4)],rand(5*i)+.43,'#9d71322d')
  }
  for(const y of [-231,-226,ruleY,224])line(c,[-207,y],[216,y],y===ruleY?3.4:1.43,'#5d3725')
  text(c,'COMPLAINT',4,-192,25,'#6d4126','600 Jet','center')
  text(c,'California v. OpenAI',4,-148,38,ink,'900 Gotham','center',428)
  for(let j=0;j<9;j++){
    const x=90,y=-85+14*j
    if(j!==5)line(c,[x,y],[204-rand(51*j)*36,y],3.3,'#905e38bb')
  }
  for(let j=0;j<3;j++)line(c,[-210,160+j*13],[-89-47*rand(j),160+j*13],3.6,'#8f623bba')
  const path='M-151 -232V-275Q-151 -295 -170 -295Q-188 -295 -188 -274V-195Q-188 -178 -174 -178Q-160 -178 -160 -194V-255'
  c.save();c.translate(3,5);paint(c,path,null,8,'#49281755');c.restore()
  paint(c,path,null,6.43,outline)
  paint(c,path,null,4.03,'#c98a40')
  c.save();c.translate(-.62,-1);paint(c,path,null,1.31,'#ffe49c');c.restore()
}

function pane(c:C,t:number){
  const age=t-hit.fracture
  c.save()
  c.translate(...glass)
  c.scale(.938,.938)
  c.rotate(-.056)
  rule(c,-133,-116,281,240,1,'#985e32aa')
  rule(c,-140,-124,281,240,1,'#fff6dc',1.28,'#a67a4a')
  const frame=rule(c,-131,-115,263,219,1,'#0d2335',1.51,ink)
  c.clip(frame)
  // A blue impression of the July pane. The impact, radial cracks and
  // slivers come from the archive's original cut, including their timing.
  c.scale(2.43,2.43)
  c.translate(-strike[0],-strike[1])
  c.fillStyle=tint(c,335,260,448,304,'#081121','#16425e','#366d7d','#152d4b','#0d192a')
  c.fillRect(322,223,132,122)
  for(let i=0;i<16;i++){
    const x=329+rand(i)*120
    line(c,[x,219],[x,350],1.43+rand(i*75)*2,'#07142a45')
  }
  const opening=hole(strike)
  c.save()
  if(age>=0){
    opening.rect(309,186,132,155)
    c.clip(opening,'evenodd')
  }
  paint(c,'M312 193L341 182L433 188V324L341 330L308 324Z',tint(c,303,270,435,222,
    '#edfdf74a','#53889909','#97ccda48','#fbfffe10','#93d0de15','#d3f2fd67'),1.1,'#e8feffca')
  paint(c,'M341 182V330M397 201V318L433 324M341 330L397 318',null,1.04,'#bedee693')
  paint(c,'M345 185L429 191V320L345 327Z',null,.47,'#f3ffffc0')
  c.restore()
  fracture(c,strike,impact+age)
  if(age>=0){
    const opening=hole(strike)
    dissolve(c,ease(.12,.54,age),()=>{
      paint(c,opening,tint(c,375,269,408,293,'#0b192d','#081321','#142840'),.76,'#b3edff')
      c.save();c.clip(opening)
      const heat=ease(70.89,73.47,t)
      for(let j=1;j<=48;j++){
        const a=rand(j*51)*6.283+(t-70)*.41
        const r=14*rand(3*j)
        oval(c,strike[0]+r*Math.cos(a),strike[1]+r*Math.sin(a),.22,.2,'#b0d2fdd9')
      }
      spot(c,...strike,13*heat+.001,12*heat+.001,'#f6cd877b','#ff8a4011','#ff8a4000')
      c.restore()
    })
  }
  c.restore()
}

export function pressHeight(t:number){
  const age=t-hit.stamp
  if(age<0)return track(age,[[-.96,548],[-.37,253,-918],[0,0,-491]])
  return 591*ease(.079,.724,age)
}
function seal(c:C,t:number){
  const distance=pressHeight(t),u=distance/549
  const inked=t>=hit.stamp
  c.save();c.translate(...stamp);c.rotate(-.121)
  if(inked){
    rule(c,-123,-55,246,111,4,null,5,vermilion)
    rule(c,-116,-48,232,97,1,null,1.84,vermilion)
    text(c,'FILED',0,-5,46,vermilion,'900 Gotham','center')
    line(c,[-99,3],[99,3],1.62,vermilion)
    text(c,'NOV 16 2026',0,37,31,vermilion,'600 Jet','center',218)
    for(let i=1;i<=68;i++){
      const x=-118+rand(i*7)*232,y=-52+rand(i*19)*102
      line(c,[x,y],[x+rand(i*4)*3.73,y-1],.73,'#ffefc8bd')
    }
  }
  if(u<.99){
    dissolve(c,1-u,()=>{
      spot(c,24+u*128,-7-u*181,207+u*67,99+u*49,'#291215db','#2a192079','#1f0d1000')
    })
    c.translate(distance*(.67+.94*ease(.58,.98,u)),-distance*1.31)
    c.rotate(u*.411)
    const k=1+.37*u
    c.scale(k,k)
    const wood=tint(c,-126,-22,108,11,'#492117','#c9703a','#823620','#46211e')
    rule(c,-132,-58,264,124,5,'#341b21',3)
    rule(c,-131,-68,262,123,6,wood,2.5)
    rule(c,-133,-82,266,118,6,tint(c,0,-88,19,52,'#f3aa69','#ab4c27','#61281a'),2.47)
    rule(c,-122,-72,244,98,5,null,2,'#ffdf8d')
    oval(c,0,-29,55,29,tint(c,-57,0,49,-9,...metal),0,2.4,outline)
    paint(c,'M-33 -124Q-13 -79 -35 -36C-43 -6 47 -6 35 -36Q11 -86 33 -124Z',wood,2.36)
    oval(c,0,-125,49,40,tint(c,-32,-162,26,-89,'#f5a65e','#a44228','#66231c','#36191a'),0,2.62,outline)
    oval(c,-19,-143,15,5.6,'#ffdda496',-.57)
    shine(c,-34,-37,19)
  }
  c.restore()
}

export const filing:Shot=(c,w,h,t,a)=>{
  const v=docketView(w,h,t)
  back(c,a.oak,w,h,.469+.041*Math.sin(t*.684),.57,1.17)
  c.fillStyle=tint(c,w*.26,0,w,h,'#130d18da','#59301c81','#361b1bd1')
  c.fillRect(0,0,w,h)
  c.save()
  const jolt=pulse(t,hit.stamp+.048,.044)
  c.translate(v.px,v.py+jolt*2.5*v.k)
  c.scale(v.k,v.k*v.pitch)
  c.rotate(v.az)
  c.translate(-v.x,-v.y)
  leaf(c)
  pane(c,t)
  seal(c,t)
  c.restore()
  motes(c,w,h,t,[v.px,v.py],.837*Math.min(w,h))
}
