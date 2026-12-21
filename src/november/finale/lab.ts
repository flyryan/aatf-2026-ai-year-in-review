// The last calendar grid swings down onto the bench. The arm is a
// closed-form two-link rig. The pipette is always vertical, and never
// moves laterally between release and contact with the surface.
import {type C,type Art,type Point,focus,oval,rect,paint,pen,line,brass,bolt,
  tint,spot,foley,track,ease,halo,dissolve,mix,pulse,sparkle,rand,TAU,sat} from './stage.ts'
const black='#18212b',deep='#19272d'
const shoulder:Point=[274,4]
export const links=[292,293] as const

function map(x:number,z:number,y=0){
  const s=1780/(1780-z)
  const p:Point=[x*s,(174+z*.419-y)*s]
  return {s,p}
}
function well(index:number){
  return map((index%7-3)*90,(Math.floor(index/7)-2.5)*57)
}
export const places=[14,22,16,24,18]

export function elbow(a:Point,b:Point):Point{
  const [l,r]=links
  const u=b[0]-a[0],v=b[1]-a[1],span=Math.hypot(u,v)
  const d=(l*l-r*r+span*span)/(2*span)
  const m=Math.sqrt(Math.max(0,l*l-d*d))
  return [a[0]+(u*d-v*m)/span,a[1]+(v*d+u*m)/span]
}
export function labMotion(t:number){
  const cue=foley.droplets
  let x=-218,y=119
  for(let i=0;i<cue.length;i++){
    const u=ease(i===0?333.88:cue[i]-.736,cue[i]-.243,t)
    const {p}=well(places[i])
    x=mix(x,p[0],u);y=mix(y,p[1],u)
  }
  // Follow through the edit. The next chapter can pick up this exact
  // pose and velocity. There is no stop or end pose at the cut.
  const sweep=ease(338.735,340.74,t)
  x=mix(x,289,sweep)
  const rest=cue.reduce((s,at)=>s+ease(at-.477,at-.229,t)*(1-ease(at+.03,at+.313,t)),0)
  const tip:Point=[x,y-76+32*rest-96*sweep]
  const wrist:Point=[x,tip[1]-201]
  return {shoulder,joint:elbow(shoulder,wrist),tip,wrist,sweep}
}

function beam(c:C,a:Point,b:Point,r:number,upper:boolean){
  const w=Math.hypot(b[0]-a[0],b[1]-a[1])
  c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]))
  const metal=tint(c,0,-r,0,r,'#8b6655','#f4d8ae','#fff4cf','#dec497','#b29f81','#46454a')
  const enamel=tint(c,0,-r,0,r,'#214451','#5b8f8f','#407787','#31606a','#19384d','#142434')
  rect(c,-r*.4,-r+11,w+r*.9,2*r,r*.84,'#1e2129',3,black)
  rect(c,-r*.4,-r,w+r*.92,2*r,r*.84,upper?enamel:metal,4.85,black)
  line(c,[37,-r*.81],[w-29,-r*.81],2.53,upper?'#b1e1ce':'#ffffd6')
  rect(c,48,-r*.36,w-94,r*.94,10,upper?'#122e3f':'#87725b',2.2,upper?'#538a89':'#f3d4a3')
  rect(c,64,-r*.257,w-129,r*.397,5,upper?'#78e4d9':'#382f30')
  for(const u of [w-68,68])for(const y of [-r*.588,.754*r])bolt(c,u,y,r*.072,w*.46)
  c.restore()
}
function bearing(c:C,[x,y]:Point,r:number,t:number){
  c.save();c.translate(x,y)
  oval(c,0,8,r,r,'#112335',0,4,black)
  oval(c,0,0,r,r,brass(c,-r,r),0,4.2,black)
  oval(c,0,-2,r*.847,r*.849,tint(c,0,-r,0,r,'#345466','#1d3244','#102031'),0,2.45,'#714e37')
  oval(c,0,-3,r*.574,r*.574,tint(c,-r,-r,r,r,'#59818a','#f7e7b9','#bf965c','#35323a'),0,2.71,black)
  for(let i=0;i<8;i++){
    const a=TAU*i/8+t
    oval(c,r*.702*Math.cos(a),r*.702*Math.sin(a)-2,r*.055,r*.055,'#8ee0d2')
  }
  bolt(c,0,-3,r*.291,t*.5)
  c.restore()
}
function foot(c:C){
  spot(c,264,144,188,43,'#17212adb','#00141e00')
  const enamel=tint(c,170,0,366,0,'#172b36','#3b646e','#9bbfc2','#3d6c78','#142638')
  paint(c,'M175 97V126C175 158 369 158 369 126V97Z',enamel,4.2,black)
  oval(c,272,99,97,24,brass(c,73,122),0,3,black)
  paint(c,'M214 8V93C214 120 335 120 335 93V7Z',enamel,4,black)
  for(let i=0;i<3;i++)rect(c,244,67+i*8,62,5,2,'#152a38')
  oval(c,274,8,60,19,'#355e6c',0,4,black)
}

function dispenser(c:C,tip:Point,t:number){
  c.save();c.translate(...tip)
  const silver=tint(c,-24,0,21,0,'#273441','#5c767e','#ffefcc','#c3c4b3','#476b77','#223750')
  const barrel=tint(c,-32,0,29,0,'#1c3944','#76aba8','#cdf2de','#689799','#253544')
  pen(c,[[-18,-54],[18,-54],[6,-2],[-6,-2]],silver,2.42,black)
  oval(c,0,-3,6,2.45,'#163541')
  rect(c,-24,-128,48,88,13,silver,4,deep)
  rect(c,-37,-195,74,134,18,barrel,4.5,black)
  rect(c,-15,-155,30,78,8,'#102f3c',3,'#b6d5cb')
  const charge=foley.droplets.reduce((s,h)=>s+pulse(t,h-.13,.132),0)
  rect(c,-8,-141+41*charge,16,55-41*charge,6,tint(c,0,-140,0,-86,'#97f4e1','#49b8bf','#f8d970'))
  for(let i=0;i<5;i++)line(c,[13,-142+i*13],[i%2?9:3,-142+i*13],1.8,'#f7ead6')
  for(const i of [-69,-47])rect(c,-29,i,58,10,4,brass(c,i,i+10),2.5,deep)
  c.restore()
}
function vial(c:C,index:number,x:number,y:number,k:number,tilt:number,t:number){
  const j=places.indexOf(index)
  const delta=j===-1?-33:t-foley.droplets[j]
  const strength=ease(-.001,.102,delta),flash=pulse(delta,.056,.123)
  c.save();c.translate(x,y);c.scale(k,k*tilt)
  oval(c,0,1,31,30,'#a3c1be',0,2,'#c1ded3')
  oval(c,0,0,28,28,tint(c,0,-24,0,31,'#142c39','#456473','#122c3a','#9be5e1'),0,3.8,'#233641')
  oval(c,0,4,22,18,tint(c,0,-24,0,27,'#163955','#205668','#42aeae','#adedc7'))
  if(strength>0)dissolve(c,strength,()=>{
    oval(c,0,4,22,19,tint(c,0,-17,0,21,'#b55420','#ed973c','#f9cc56','#fff3a5'))
    oval(c,5,1,6,5,'#fffdcf')
  })
  paint(c,'M-25 2Q-22 -18 -6 -24 M4 -24L9 -23 M8 25L19 19',null,3.77,'#fffee3')
  c.restore()
  if(strength>0){
    halo(c,x,y,k*(32+82*flash),k*(23+53*flash))
    sparkle(c,x,y,k*(4+24*flash),.07)
    for(let i=0;i<8;i++){
      const e=delta-.017*i
      if(e<0||e>.42)continue
      const u=(i-3.5)*14*e
      const v=-(.42-e)*e*(224+360*rand(i*179.42))
      oval(c,x+u,y+v,2.22,3.15,'#fff4aa')
    }
  }
}
function rack(c:C,t:number,grow:number){
  const p=(x:number,z:number,h=0)=>map(x,z,h).p
  dissolve(c,grow,()=>{
    spot(c,0,269,439,92,'#152032c3','#17222b54','#04152000')
    const A=p(-323,-171),B=p(323,-171),C=p(323,178),D=p(-323,178)
    pen(c,[D,C,p(323,178,-42),p(-323,178,-42)],tint(c,0,274,0,328,
      '#517987','#8bafac','#265061','#122d3b','#224252'),4.33,black)
    for(const x of [-268,268])bolt(c,x,301,7,x*.037)
    rect(c,-168,296,336,8,3,'#1b3246',2.4,'#809b9a')
    rect(c,-165,297,330,3.3,2,'#8bfff1')
    pen(c,[A,B,C,D],tint(c,0,83,0,282,'#86afaf','#fff3c2','#72a3a9','#5f8b94'),4.62,black)
    pen(c,[p(-311,-160),p(311,-160),p(311,162),p(-311,162)],tint(c,-291,54,303,278,
      '#1e3941','#427585','#213e53','#264554'),3.14,'#b3d4c7')
  })
  for(let i=0;i<42;i++){
    const v=well(i),col=i%7,row=Math.floor(i/7)
    const x=mix(-303+col*83,v.p[0],grow)
    const y=mix(-104+row*50-col*5.2,v.p[1],grow)
    vial(c,i,x,y,mix(.53,v.s,grow),mix(.964,.476,grow),t)
  }
}

function drops(c:C,t:number){
  foley.droplets.forEach((at,i)=>{
    const delta=t-at
    if(delta<-.213||delta>=0)return
    const {p:[x,y]}=well(places[i])
    const fall=sat((delta+.154)/.154)
    const launch=ease(-.213,-.154,delta)
    const h=y-44+44*fall*fall+6*launch
    c.save();c.translate(x,h)
    c.scale(launch,launch)
    paint(c,'M0 -13C-4 -5 -11 0 -8 7C-6 13 5 14 8 7Q10 0 0 -13Z',
      tint(c,-9,-9,5,7,'#ffe08a','#fff9aa','#ffa32e','#b95718'),1.75,'#63310d')
    oval(c,-3,2,2.47,3.89,'#fff9e6')
    halo(c,0,0,19,19)
    c.restore()
  })
}

export function labCamera(w:number,h:number,t:number){
  const {x,y,k}=focus(w,h)
  const arm=labMotion(t)
  const {sweep}=arm
  // The elbow opens faster than the carriage moves. With little room
  // to the right, pull back early enough to keep both it and the tray.
  const room=ease(436,665,(w-x)/k)
  const pull=sweep*(1.5-.5*sweep)
  const zoom=1+.038*ease(334.32,338.77,t)+mix(-.245*pull,.162*sweep,room)
  const dx=-k*sweep*mix(121,184,room)
  // Size the painting once for the widest view, keeping the back of
  // the worktop on the same line behind the shoulder throughout.
  const widest=Math.min(1,1.038+mix(-.245,.162,room))
  const bottom=y+77*k
  const H=Math.max((y/widest+77*k)/.721,((h-y)/widest-77*k)/.257,w*1.014*9/16)
  const W=H*16/9*(1+.003*(t-333.68))
  return {x,y,k,zoom,dx,arm,W,H,left:(w-W)*.638,top:bottom-.733*H}
}

export function lab(c:C,w:number,h:number,t:number,a:Art){
  const {x,y,k,zoom,dx,arm,W,H,left,top}=labCamera(w,h,t)
  const {joint,wrist,tip}=arm
  const grow=ease(333.69,334.66,t)
  c.save()
  c.translate(x+dx,y)
  c.scale(zoom,zoom)
  c.translate(-x,-y)
  dissolve(c,ease(333.69,334.53,t),()=>c.drawImage(a.lab,left,top,W,H))
  c.translate(x,y);c.scale(k,k)
  dissolve(c,ease(333.85,334.54,t),()=>{
    foot(c)
    // The glass wet bench catches a soft, moving image of the arm.
    spot(c,joint[0],163,211,64,'#17233852','#15253200')
    spot(c,tip[0],tip[1]+37,74,23,'#1723377d','#17233700')
  })
  dissolve(c,ease(333.68,334.23,t),()=>rack(c,t,grow))
  dissolve(c,ease(333.94,334.59,t),()=>{
    beam(c,shoulder,joint,60,true)
    bearing(c,shoulder,72,-joint[0]*.006)
    beam(c,joint,wrist,43,false)
    bearing(c,joint,54,-.5+t*.31)
    dispenser(c,tip,t)
    bearing(c,wrist,42,joint[1]*.017)
    drops(c,t)
  })
  c.restore()
}
