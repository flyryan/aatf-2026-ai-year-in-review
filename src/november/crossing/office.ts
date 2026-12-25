import {type C,type Point,type as text,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {room,enter} from '../../october/studio.ts'
import {at} from '../../august/stage.ts'
import {dissolve,halo,line,metal,motes,outline,pen,rand,rule,screw,shine,track} from './stage.ts'
import type {Shot} from '../art.ts'
import {hit} from './timing.ts'
import {deskInserts} from '../timing.ts'
import {telephone,phone,receiverLift} from '../telephone.ts'

// Follow the slant of the desk in October's library. Positive z comes
// towards the lens. The clamp, brass slip and hole all share this origin.
const foot:Point=[735,665],unit=.54
export const slope=.127
const plank=(x:number,y:number,z:number):Point=>[x-.71*z,y+.362*z]
// The camera and the hoist keep moving while the surrounding scenes
// wait for their cutaway. Count backwards from the end of that insert.
export function deskTime(time:number,visit:0|1){
  const {at,start,seconds}=deskInserts[visit]
  return time-(start+seconds-at)
}
export function plateMotion(t:number,span=560){
  const returning=t>200
  const move=returning?track(t,[[hit.lowerAt,1],[hit.reseat,0,-.274]]):ease(hit.unlatch+.04,hit.clear,t)
  const bounce=returning&&t>hit.reseat?4.74*Math.exp(-17*(t-hit.reseat))*Math.abs(Math.sin(31*(t-hit.reseat))):0
  // Keep the first few inches of travel identical. Only accelerate the
  // hoist once the slip is clear, so a phone also sees the plate leave.
  const lift=560*move+bounce+(span-560)*ease(.29,1,move)
  const grip=returning?1-ease(hit.reseat+.092,hit.reseat+.239,t):ease(hit.unlatch-.138,hit.unlatch,t)
  const reach=returning?1-ease(hit.reseat+.15,hit.reseat+.88,t):ease(hit.unlatch-.98,hit.unlatch-.062,t)
  return {returning,visible:!returning||t>=hit.lowerAt,lift,grip,reach}
}

// The telephone and holder stay on the same plank throughout both
// visits. Only the lens moves. On the return, stay with the receiver
// until it has settled, then follow the desk to the empty slot.
const calledAt=deskInserts[1].at-deskInserts[1].seconds
export function deskView(w:number,h:number,time:number){
  const returning=time>200
  const t=returning?mix(66.17,63.58,ease(284.65,288.43,time)):time
  const z=track(t,[[60.42,.943,.022],[63.54,1.018,.008],[64.77,.96],[65.57,.983,.124],[66.5,1.088,.168],[67.64,2.59]])
  const dx=track(t,[[60.42,24,-6],[64.31,0,-6],[65.71,-7],[67.59,4,10]])
  const dy=track(t,[[60.42,-67,6],[64.31,-54],[65.12,-79],[66.27,-20,15],[67.55,-9]])
  const seconds=time-calledAt
  const across=returning?ease(5.12,7.6,seconds):1
  const scale=phone.k/.395
  const close=track(seconds,[[-1.5,.944,.032],[3.74,1.084,.009],[4.75,1.091],[7.55,.966]])
  const u=mix(phone.x+(-21+3.83*seconds)*scale,foot[0]+dx,across)
  const v=mix(phone.y-(144+.129*receiverLift(seconds))*scale,foot[1]+dy,across)
  const sway=.08*Math.sin(Math.PI*across)
  const sx=mix(365*scale/close,366/z,across)
  const sy=mix(327*scale/close,270/z,across)
  return room(w,h,u,v,sx,sy,1-sway,.711,mix(.515,.503,across),mix(.64,.618,across))
}
// Park the jaws above the top of the picture on both journeys. Near
// square aspect ratios expose more of the shelf than a 16:9 export.
export function hoistSpan(w:number,h:number){
  const top=Math.min(...[hit.unlatch-.98,hit.lowerAt,hit.reseat+.88].map(t=>deskView(w,h,t).top))
  return Math.max(560,h/w*696,Math.ceil((foot[1]-top)/unit+63))
}
export function receiverEdge(w:number,h:number,time:number){
  return at(deskView(w,h,time),phone.x,phone.y+(281-862)*phone.k)
}

function toScreen(w:number,h:number,t:number,x:number,y:number):Point{
  return at(deskView(w,h,t),foot[0]+unit*x,foot[1]+unit*(y+x*slope))
}
export const groove=(w:number,h:number,t:number,x=0)=>toScreen(w,h,t,x,-28)
export const glintPoint=(w:number,h:number,t:number)=>toScreen(w,h,t,223,-148)

function shadow(c:C,lift:number){
  const r=1-ease(9,413,lift)
  c.save()
  c.beginPath()
  c.rect(-700,-147,1400,258)
  c.clip()
  spot(c,36,20,402,89,'#211013db','#170d1199','#23110d00')
  spot(c,158,0,214,48,'#38190cb3','#1b0a0e00')
  dissolve(c,r,()=>{
    const haze=2+.032*lift
    for(let j=-3;j<=3;j++){
      const x=lift*.76+haze*j,y=-lift*.35-haze*j*.45
      pen(c,[[-216+x*.41,5+y*.41],[225+x*.41,-4+y*.41],[445+x,-136+y],[11+x,-112+y]],
        tint(c,-150,0,246,-104,'#32141015','#170b130e','#1f121500'))
    }
    spot(c,302+lift*.67,-64-lift*.33,295,55,'#2d140e85','#24101208')
  })
  c.restore()
}

// Each pin has a narrow waist. The jaws close on that waist and the
// upper shoulders take the weight. Both arms retain their full length.
const pin=5.2,eyes=[-195,195],halfPad=6.2
export function jaw(grip:number){
  const gap=pin+(1-grip)*10
  const x=gap+halfPad
  const len=Math.hypot(pin+halfPad,41)
  const y=Math.sqrt(len*len-x*x)
  return {gap,x,y,angle:Math.atan2(x,y)}
}
function clamp(c:C,x:number,lift:number,grip:number,reach:number,span:number){
  const p=jaw(grip)
  c.save()
  c.translate(x,-lift-160-(span-161)*(1-reach))
  line(c,[0,-span-264],[0,-57],8.72,outline)
  line(c,[0,-span-264],[0,-57],5.93,'#764220')
  line(c,[-1,-span-264],[-1,-57],1.67,'#fedb7e')
  for(let j=0;j<span/10.6;j++){
    const y=-68-j*10.6
    line(c,[-2.72,y],[2.7,y-3],1.33,'#ffcf77')
  }
  const gold=tint(c,-21,0,22,0,...metal)
  rule(c,-10,-65,20,46,4,gold,2.6)
  for(const y of [-65,-59,-38,-31])rule(c,-13,y,26,4,1,gold,1)
  for(const d of [-1,1]){
    c.save()
    c.translate(0,-27)
    c.rotate(-d*p.angle)
    paint(c,'M-4 -1Q-7 17 -5 40Q-3 45 4 43H6V32L4 -2Z',gold,2.1)
    line(c,[-3,5],[-3,31],1.25,'#ffeca0')
    c.restore()
    c.save()
    c.translate(d*p.x,p.y-27)
    rule(c,-halfPad,-9,2*halfPad,18,2.45,tint(c,-4,-7,4,8,'#ffe79d','#b2682b','#4c2e23'),1.82)
    line(c,[-halfPad+2,-7],[halfPad-2,-7],1.18,'#fff4ce')
    oval(c,0,-1,2.42,2.42,'#814320',0,.91,'#ffe291')
    c.restore()
  }
  oval(c,0,-27,12,11,gold,0,1.7,outline)
  screw(c,0,-27,6.1)
  c.restore()
}

function stand(c:C){
  const gold=tint(c,-324,0,313,0,'#502413','#d78a3e','#ffe594','#ffbe54','#be632d','#713017','#d4873c')
  const walnut=tint(c,-200,-56,237,38,'#44221b','#964b2a','#652818','#42201a')
  const point=(x:number,y:number,d:number)=>plank(x,y,d)
  // Walnut plinth, brass step and bevel, followed by the sunken channel.
  for(const [hw,top,depth,bottom,b] of [[291,27,45,46,1],[286,9,42,30,0],[284,0,39,11,1],[278,-24,32,2,0],[277,-33,29,-22,1]]){
    const a=point(-hw,top,depth),d=point(hw,top,depth),u=point(hw,bottom,depth),v=point(-hw,bottom,depth)
    const rear=point(hw,top,-depth)
    pen(c,[a,d,rear,point(-hw,top,-depth)],b?gold:walnut,2.3)
    pen(c,[a,d,u,v],b?gold:walnut,1.7)
    pen(c,[d,rear,point(hw,bottom,-depth),u],b?'#844324':'#462219',1.8)
    line(c,a,d,b?2.86:1.82,b?'#ffeeb0':'#cd8151')
    line(c,d,rear,1.74,'#ffb45c')
    line(c,[v[0]+1,v[1]-3],[u[0]-1,u[1]-3],1.31,b?'#a05d29':'#ac6234')
  }
  const a=point(-255,-33,11),b=point(255,-33,11)
  pen(c,[a,b,point(255,-33,-11),point(-255,-33,-11)],'#1a0e12',1.9,'#753719')
  line(c,[a[0],a[1]+1],[b[0],b[1]+1],1.74,'#ffea99')
  for(const x of [-265,265])screw(c,x,-33,5.05)
}

function plate(c:C,lift:number,t:number){
  c.save()
  c.translate(0,-lift)
  // The lower edge disappears *behind* the near rim, even on rebound.
  c.beginPath();c.rect(-272,-235,555,205+lift);c.clip()
  const gold=tint(c,-275,-130,253,-51,'#875027','#edac4e','#ffdb83','#f1aa54','#ce782f','#ffc46d')
  pen(c,[[-252,-159],[252,-159],[260,-164],[-244,-164]],'#ffe99e',2.5)
  pen(c,[[252,-159],[260,-164],[260,-21],[252,-16]],'#8c4722',2.4)
  rule(c,-252,-159,504,143,3,gold,2.82)
  // Hammered rim and horizontal brush marks break the highlight into grain.
  for(let j=1;j<100;j++){
    const y=-156+120*rand(j*3),x=-248+359*rand(j*7)
    line(c,[x,y],[x+31+92*rand(3*j),y],.42+rand(j)*.81,j%2?'#fff3ae25':'#57181724')
  }
  rule(c,-245,-152,490,127,1,null,2.43,'#965123')
  line(c,[-247,-154],[246,-154],2.27,'#fff3b0')
  rule(c,-237,-145,474,118,2,null,1.43,'#874622')
  for(const x of [-222,222])screw(c,x,-97,6.72)
  for(const x of eyes){
    oval(c,x+1,-144,9.6,9.7,'#52271791')
    oval(c,x,-146,8.7,8.61,'#502519',0,1.34,'#ffe391')
    oval(c,x,-146,pin,pin,tint(c,x-3,-152,x+4,-141,...metal),0,1.31,outline)
    oval(c,x-1.35,-148,1.71,1.2,'#fff1aa')
  }
  for(const d of [1,0]){
    const ink=d?'#fff5ab':'#231919'
    text(c,'Jensen Huang',0,-93+1.93*d,51,ink,'900 Gotham','center',391)
    text(c,'NVIDIA  ·  CEO',0,-52+1.48*d,25,ink,'700 Gotham','center',318)
  }
  const slide=t<200?ease(60.84,64.91,t):ease(hit.reseat+.03,287.66,t)
  const x=mix(-408,298,slide)
  const beam=tint(c,x-95,-91,x+89,-46,'#fff1b300','#fffadb50','#fff4ae00')
  c.globalCompositeOperation='screen'
  c.fillStyle=beam;c.fillRect(-250,-159,501,129)
  c.restore()
  shine(c,223,-148-lift,67,windowed(t,287.39,hit.glint,hit.glint+.1,288.36),-.19)
}

export const office:Shot=(c,w,h,t,a)=>{
  const f=deskView(w,h,t)
  const span=hoistSpan(w,h)
  const {returning,visible,lift,reach,grip}=plateMotion(t,span)
  c.save()
  c.imageSmoothingQuality='medium'
  enter(c,f,a.desk)
  // The lamp and the patch of light on the desk have separate falloffs.
  dissolve(c,.47+.04*Math.sin(t*2.7),()=>{
    c.globalCompositeOperation='screen'
    halo(c,381,378,181,125)
    spot(c,440,571,353,309,'#ffcb742f','#e78b0000')
  })
  telephone(c,returning?t-calledAt:-2,a)
  // On a wide screen the phone sits under the headline. Leave that end
  // of the desk unlit once the receiver is down and the camera leaves it.
  const across=returning?ease(5.7,6.9,t-calledAt):1
  if(w/h>=1.12&&across>0){
    c.save();c.globalAlpha*=across
    c.fillStyle=tint(c,f.left,0,592,0,'#081929','#081929fc','#081929f4','#08192900')
    c.fillRect(f.left,f.top,592-f.left,f.width*h/w)
    c.restore()
  }
  c.save()
  c.translate(...foot);c.scale(unit,unit);c.transform(1,slope,0,1,0,0)
  shadow(c,lift)
  stand(c)
  // Nothing hangs over the holder before the hoist actually arrives.
  if(visible){
    plate(c,lift,t)
    if(reach>0)for(const x of eyes){
      clamp(c,x,lift,grip,reach,span)
      shine(c,x-3,-148-lift,22,pulse(t,returning?hit.reseat:hit.unlatch,.087),-.13)
    }
  }
  c.restore()
  c.restore()
  c.restore()
  motes(c,w,h,t,groove(w,h,t),Math.min(w,h)*.78)
}
