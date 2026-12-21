import {type C,type Point,type as text,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {room,enter} from '../../october/studio.ts'
import {at} from '../../august/stage.ts'
import {dissolve,halo,line,metal,motes,outline,pen,rand,rule,screw,shine,track} from './stage.ts'
import type {Shot} from '../art.ts'
import {hit} from './timing.ts'

// Follow the slant of the desk in October's library. Positive z comes
// towards the lens. The clamp, brass slip and hole all share this origin.
const foot:Point=[548,532],unit=.54,slope=.127
const plank=(x:number,y:number,z:number):Point=>[x-.71*z,y+.362*z]
export function plateMotion(t:number,span=560){
  const returning=t>200
  const move=returning?1-ease(285.175,hit.reseat,t):ease(hit.unlatch+.04,hit.clear,t)
  const bounce=returning&&t>hit.reseat?4.74*Math.exp(-17*(t-hit.reseat))*Math.abs(Math.sin(31*(t-hit.reseat))):0
  // Keep the first few inches of travel identical. Only accelerate the
  // hoist once the slip is clear, so a phone also sees the plate leave.
  const lift=560*move+bounce+(span-560)*ease(.29,1,move)
  const grip=returning?1-ease(hit.reseat+.092,hit.reseat+.239,t):ease(hit.unlatch-.138,hit.unlatch,t)
  const reach=returning?1-ease(hit.reseat+.15,hit.reseat+.88,t):ease(hit.unlatch-.98,hit.unlatch-.062,t)
  return {returning,lift,grip,reach}
}

function deskView(w:number,h:number,time:number){
  const {returning}=plateMotion(time)
  const t=returning?mix(66.47,63.58,ease(284.65,288.43,time)):time
  const z=track(t,[[62.51,1.114],[63.54,1.018,-.105],[64.77,.935],[65.57,.983,.154],[66.5,1.088,.168],[67.64,2.59]])
  const x=track(t,[[62.51,570,-27],[64.31,548,-6],[65.71,541],[67.59,552,10]])
  const y=track(t,[[62.51,471,5],[64.31,478],[65.12,453],[66.27,512,15],[67.55,523]])
  return room(w,h,x*1.25,y*1.25,366*1.25,270*1.25,z,.711,.503,.618)
}

function toScreen(w:number,h:number,t:number,x:number,y:number):Point{
  return at(deskView(w,h,t),1.25*(foot[0]+unit*x),1.25*(foot[1]+unit*(y+x*slope)))
}
export const groove=(w:number,h:number,t:number)=>toScreen(w,h,t,0,-28)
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

// Two jaws pinch the lip. Only the slim chain travels beyond the upper
// edge of the set. The same assembly comes back on the twenty-third.
function clamp(c:C,x:number,lift:number,grip:number,reach:number,span:number){
  const gap=10*(1-grip)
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
    c.rotate(-d*(.21*(1-grip)+.14))
    paint(c,'M-5 -1Q-9 17 -6 40Q-3 46 4 45H7V31L5 -2Z',gold,2.1)
    line(c,[-4,5],[-4,31],1.25,'#ffeca0')
    c.restore()
    rule(c,d*(8+gap)-8,5,16,18,3,tint(c,-4,2,5,22,'#e3a45e','#70401c','#473432'),1.87)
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
  for(const d of [1,0]){
    const ink=d?'#fff5ab':'#231919'
    text(c,'Jensen Huang',0,-93+1.93*d,51,ink,'900 Gotham','center',391)
    text(c,'NVIDIA  ·  CEO',0,-52+1.48*d,25,ink,'700 Gotham','center',318)
  }
  const slide=t<200?ease(62.68,64.95,t):ease(286.53,287.66,t)
  const x=mix(-408,298,slide)
  const beam=tint(c,x-95,-91,x+89,-46,'#fff1b300','#fffadb50','#fff4ae00')
  c.globalCompositeOperation='screen'
  c.fillStyle=beam;c.fillRect(-250,-159,501,129)
  c.restore()
  shine(c,223,-148-lift,67,windowed(t,287.39,hit.glint,hit.glint+.1,288.36),-.19)
}

export const office:Shot=(c,w,h,time,a,low)=>{
  const t=low?(time>200?287.35:66.14):time
  const f=deskView(w,h,t)
  const span=Math.max(560,h/w*696)
  const {lift,reach,grip}=plateMotion(t,span)
  enter(c,f,a.desk)
  c.scale(1.25,1.25)
  // The lamp and the patch of light on the desk have separate falloffs.
  dissolve(c,.47+.04*Math.sin(t*2.7),()=>{
    c.globalCompositeOperation='screen'
    halo(c,305,302,145,100)
    spot(c,352,457,282,247,'#ffcb742f','#e78b0000')
  })
  c.save()
  c.translate(...foot);c.scale(unit,unit);c.transform(1,slope,0,1,0,0)
  shadow(c,lift)
  stand(c)
  plate(c,lift,t)
  for(const sign of [-1,1])clamp(c,sign*195,lift,grip,reach,span)
  const u=ease(65.92,67.37,t)
  if(u>0&&u<1){
    const x=mix(-226,232,u)
    line(c,[-226,-27.8],[x,-27.8],1.55,'#fff5c8')
    shine(c,x,-28,46,Math.sin(Math.PI*u),-.12)
  }
  c.restore()
  c.restore()
  motes(c,w,h,t,groove(w,h,t),Math.min(w,h)*.78)
}
