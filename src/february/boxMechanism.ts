import {type C, type Ink, type Point, TAU, ease, tint, paint, oval, spot} from '../overture/paint.ts'
import {rand} from '../stage/math.ts'

// [onset, MIDI key, length] in the eight seconds of Lyria playback.
export const score=[
  [0,62,.73],[.75,64,.25],[1,66,.445],[1.5,69,.375],[1.875,74,.615],
  [2.5,71,.36],[2.875,69,.345],[3.25,66,.215],[3.5,71,.34],[3.875,76,.81],
  [4.75,73,.23],[5,69,.34],[5.375,66,.31],[5.75,64,.24],[6,62,.665],
  [6.75,64,.25],[7,67,.34],[7.375,66,.34],[7.75,64,.245],
  [0,38,2],[2,31,2],[4,37,2],[6,40,1],[7,33,1]
]
const ink='#3d2016', pitch=12, length=pitch*16, rate=TAU/8
const white=[31,33,35,36,38,40,60,62,64,65,67,69,71,72,74,76]
const black=[32,34,37,39,61,63,66,68,70,73,75]
// Paint the ivory from right to left, then the shorter accidentals. The
// left edge of each lever faces the viewer and sits behind its neighbour.
const {sin,cos}=Math
const rimAngle=Math.atan2(1,.62), touch=.314

// Drill a second cylinder from a different arrangement. The teeth and
// levers must follow the same notes even when the tune is repeated.
export function cylinder(events:number[][]){
  const keys=[...white.slice().reverse(),...black.slice().reverse()].map((midi,i)=>{
    const dark=i>=white.length
    const u=pitch*(dark?white.indexOf(midi+1):white.indexOf(midi)+.5)
    return {midi,u,dark,notes:events.filter(n=>n[1]===midi)}
  })
  const pinRows=keys.flatMap(key=>key.notes.map(([on])=>({u:key.u,angle:touch-on*rate})))
  return {keys,pinRows}
}
const original=cylinder(score)

function polygon(c:C,points:Point[],color:Ink,width=.85,line=ink){
  const p=new Path2D()
  for(const pt of points)p.lineTo(...pt)
  p.closePath()
  return paint(c,p,color,width,line)
}

// Cross section of the brass barrel. Depth is foreshortened across the
// keyboard. The same projection places the two cogs and every pin.
function rim(u:number,r:number,a:number):Point{
  return [u+r*(.685*cos(a)+.063*sin(a)),r*(.62*cos(a)+sin(a))]
}
function ring(u:number,r:number,from=0,arc=TAU){
  return Array.from({length:31},(_,i)=>rim(u,r,from+i*arc/30))
}
function cog(c:C,u:number,r:number,n:number,spin:number){
  const pts:Point[]=[]
  for(let j=0;j<n;j++){
    const tooth=(offset:number,outer:boolean)=>rim(u,r+(outer?2:0),spin+TAU*(j+offset)/n)
    pts.push(tooth(0,false),tooth(.08,true),tooth(.52,true),tooth(.58,false))
  }
  const shift=([a,b]:Point):Point=>[a+5,b]
  polygon(c,pts.map(shift),'#704325',1.16)
  for(let j=0;j<pts.length;j++){
    const a=pts[j],b=pts[(j+1)%pts.length]
    if(a[1]>b[1])continue
    polygon(c,[a,b,shift(b),shift(a)],j%4===1?(a[1]<0?'#f2c969':'#b67839'):'#774023',.57)
  }
  polygon(c,pts,tint(c,u,-r,u,r,'#f4ce71','#b27839','#684021'),1.05)
  polygon(c,ring(u-1,r-2.1),tint(c,u,-r,u,r,'#884322','#d8a04d','#885632'),.61)
  for(let j=0;j<5;j++){
    const a=spin+TAU*j/5
    oval(c,...rim(u-1,r*.619,a),1.81,2.98,'#663618',-.26,.55,'#d39947')
  }
  polygon(c,ring(u-3,7),'#cf9043')
  polygon(c,ring(u-3.5,5),'#8a5124')
}

function barrel(c:C,t:number,{pinRows}:typeof original){
  const top=rimAngle-Math.PI, r=15.85
  // The far retaining collar sits behind the curved surface of the drum.
  polygon(c,ring(length+12,5),'#eebd5f',1.1)
  polygon(c,ring(length+6,19.5),tint(c,0,-20,0,18,'#ffeda3','#ae7035','#6a3819'),1.03)
  polygon(c,ring(length+3,18.6),'#865224',.82)
  polygon(c,ring(length+1.2,17.5),'#ebbd69',.79)
  const body=[...ring(length,r,top,Math.PI),...ring(0,r,top,Math.PI).reverse()]
  const skin=tint(c,0,-18.5,0,18.5,'#754627','#d9a04e','#f6cc78','#ffeb9f','#d59d4e','#b27632','#895526','#492512')
  const mask=polygon(c,body,skin,1.13)
  c.save();c.clip(mask)
  c.fillStyle=tint(c,0,0,length,0,'#56281070','#78462309','#feffaf29','#ffeec600','#8245235c')
  c.fillRect(-19,-20,length+40,40)
  // Brush marks travel with the shaft. The reflected lamp stays in place.
  for(let j=0;j<94;j++){
    const a=rate*t+TAU*rand(j+.15)
    if(sin(rimAngle-a)<0)continue
    const [x,y]=rim(rand(j+.71)*length,r,a)
    c.fillStyle=j%2?'#ffe7a358':'#50230d23'
    c.fillRect(x,y,2+rand(j+.49)*19,.37)
  }
  c.fillStyle=tint(c,0,-7,0,-1,'#ffdd6100','#fff5b3b8','#ffffbb00')
  c.fillRect(-9,-7,length+21,6)
  // Staggered, flush sockets reveal the speed of the drum between raised
  // pins. At the silhouette their visible area falls to zero.
  for(let j=0;j<15;j++)for(let n=0;n<4;n++){
    const a=t*rate+(j%4)*.172+n*TAU/4+(j%3)*.315
    const surface=sin(rimAngle-a)
    if(surface<.12)continue
    const [x,y]=rim(12+j*12,r,a)
    oval(c,x,y+.33,1.06,surface*1.14,'#f0c579')
    oval(c,x,y-.2,.87,surface*.85,'#663813')
  }
  for(const u of [5.2,7.3,length-5.2,length-7.3]){
    const p=new Path2D()
    for(const pt of ring(u,r,top,Math.PI))p.lineTo(...pt)
    paint(c,p,null,.54,'#632e2091')
    c.save();c.translate(.65,0);paint(c,p,null,.51,'#fff5abce');c.restore()
  }
  c.restore()
  for(const pin of pinRows){
    const a=pin.angle+rate*t
    if(sin(rimAngle-a)<0)continue
    const base=rim(pin.u,r,a), tip=rim(pin.u,r+4.22,a)
    const shadow=new Path2D()
    shadow.moveTo(...base);shadow.lineTo(base[0]-2.13,base[1]+1.15)
    paint(c,shadow,null,1.64,'#5b2c1258')
    const rod=new Path2D()
    rod.moveTo(...base);rod.lineTo(...tip)
    paint(c,rod,null,2.59,'#48240f');paint(c,rod,null,1.17,'#f0c66a')
    oval(c,...tip,.79,.68,'#fff1b1')
  }
  cog(c,-.9,20,29,t*rate)
  polygon(c,[...ring(-21,5,top,Math.PI).reverse(),...ring(-3,5,top,Math.PI)],
    tint(c,0,-5,0,5,'#6d381f','#eebe64','#a9752e'),.82)
  cog(c,-20,16.7,26,rate*t+.6)
  paint(c,'M-25 18 Q-25 -2 -32 1 Q-39 0 -33 17 L-30 29 L-12 29 Q-22 23 -25 18Z',
    tint(c,-35,0,-22,0,'#744222','#ffe39a','#a66929'),1,ink)
  polygon(c,ring(-28,4.31),'#f4c075')
  polygon(c,ring(-29,2.62),'#965728')
  paint(c,'M204 4 Q204 -6 209 -4 C215 -3 209 8 217 13 L227 21 L215 22 L208 16 Q203 13 204 4Z',
    tint(c,204,0,218,0,'#93511b','#ffdf89','#956129'),.92,ink)
}
function keyBed(c:C,t:number,{keys}:typeof original){
  // Projection of the levers from the comb towards the front of the case.
  const pt=(u:number,v:number,z=0):Point=>[u+11+44*v,14+42*v-z]
  const slab=(lo:number,hi:number,v:number,s:number,z:number,dip:number,color:Ink,face:Ink)=>{
    const a=pt(lo,v,z),b=pt(hi,v,z),p=pt(hi,s,z-dip),q=pt(lo,s,z-dip)
    const underside=z>0?-.7:-6
    polygon(c,[pt(lo,v,underside),a,q,pt(lo,s,underside)],z>0?'#3e322d':'#b08355',.69)
    polygon(c,[q,p,pt(hi,s,underside),pt(lo,s,underside)],face,.73)
    polygon(c,[a,b,p,q],color,.74)
  }
  slab(-11,length+11,.26,1.02,-5,0,'#38251d','#261614')
  const rail=(u:number)=>{
    slab(u,u+11,.23,1,.15,0,tint(c,u+18,23,u+31,57,'#a46527','#ffdf89','#ac6b2b','#f5cd72'),'#96622b')
    for(const v of [.44,.83]){
      const [x,y]=pt(u+5.5,v)
      oval(c,x,y,2.4,1.48,'#c18b3c',.33,.78,ink)
      c.fillStyle='#654022';c.fillRect(x-1.6,y-.3,3.2,.56)
    }
  }
  rail(length)
  const strike=(key:typeof keys[number])=>{
    let down=0, glow=0
    for(const [on,,hold] of key.notes){
      const a=t-on
      down=Math.max(down,ease(-.033,.043,a)*(1-ease(hold-.06,hold+.087,a)))
      glow=Math.max(glow,ease(-.035,.006,a)*(1-ease(.024,.213,a)))
    }
    return {down,glow}
  }
  const ivory=tint(c,0,26,0,56,'#b69068','#edce98','#fff1cf','#fffdef','#fff1c7')
  const ebony=tint(c,0,22,0,47,'#211a17','#55483c','#28201e','#171415')
  for(const key of keys){
    const {down}=strike(key)
    const half=key.dark?2.81:5.94
    const top=key.dark?4.1:0, end=key.dark?.749:1
    const d=down*(key.dark?3.7:4.6)
    slab(key.u-half,key.u+half,.285,end,top,d,key.dark?ebony:ivory,key.dark?'#2f2119':'#d4b183')
    if(key.dark){
      const p=new Path2D()
      p.moveTo(...pt(key.u-half+1,.336,top));p.lineTo(...pt(key.u-half+1,end-.03,top-d))
      paint(c,p,null,.62,'#ffe2a88f')
    }
  }
  rail(-11)
  for(const key of keys){
    const {down,glow}=strike(key)
    const u=key.u
    const back=20.1-4.9*down
    const lip=key.dark?25.5:29.6
    const tip=lip+down*1.85
    const material=tint(c,u,back,u,tip,'#756050','#e7d1a1','#ae9f8d','#685441')
    polygon(c,[[u+11.5,back],[u+15.2,back],[u+28.4,tip],[u+24.7,tip]],material,.72)
    const seam=new Path2D()
    seam.moveTo(u+12.3,back+.4);seam.lineTo(u+25.1,tip-.2)
    paint(c,seam,null,.57,'#fff6ce')
    if(down>.02){
      c.save();c.globalAlpha*=down
      polygon(c,[[u+11.9,back],[u+14.8,back],[u+28,tip],[u+25.1,tip]],'#fff1b2',0)
      const center=pt(u,key.dark?.694:.874,key.dark?3:0)
      spot(c,...center,10,8,'#ffaf46df','#ffc66300')
      c.restore()
    }
    if(glow>.01){
      c.save();c.translate(u+13.4,back-.9)
      c.globalCompositeOperation='screen';c.globalAlpha*=glow
      if(key.midi<56)c.scale(.56,.56)
      spot(c,0,0,25,23,'#fffec2','#ffbd4158','#ffb75700')
      spot(c,0,0,29,3,'#fffad9','#ffd86900')
      c.scale(.63+.37*glow,.63+.37*glow)
      paint(c,'M-18 0 Q-1.1 -.78 -10 -10 Q-.52 -1.05 0 -17 Q.55 -1 10 -10 Q1.1 -.58 18 0 Q1.1 .58 10 10 Q.52 1 0 14 Q-.55 1 -10 10 Q-1 .76 -18 0Z','#fffdcf')
      c.restore()
    }
  }
}

export function mechanism(c:C,t:number,arrangement=original){
  c.save()
  c.transform(1,-.188,0,1,577,370)
  spot(c,109,32,148,31,'#1a0a08da','#24110b00')
  paint(c,'M-63 -18 L173 -18 L208 9 L-49 9 L-63 -6Z',
    tint(c,0,-19,0,12,'#8f7b5e','#433933','#211c1d'),1.2,ink)
  oval(c,-57,-13,3.2,2.3,'#e8b96f',0,.95,ink)
  paint(c,'M-59 -14 L-55 -12',null,.7,ink)
  paint(c,'M-46 -17L173 -17L269 56L45 63L-36 8Z',
    tint(c,0,-15,0,61,'#241719','#554536','#49341f','#8f6942'),1.35,ink)
  paint(c,'M-43 -12L45 59 M51 61H253',null,2.53,'#cca974')
  barrel(c,t,arrangement)
  keyBed(c,t,arrangement)
  c.restore()
}
