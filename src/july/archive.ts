
import {type C,type Point,ease,oval,paint,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {dust} from '../june/camera.ts'
import {amber,at,cubic,filament,flare,lens,mint,panorama,shot,stage} from './frame.ts'
import {dimmer} from './timing.ts'
import {fracture,hole,impact} from './fracture.ts'
import {lockAt,requestStart,returnStart,returnEnd} from './signals.ts'
import type {JulyArt} from './art.ts'

const cell:Point=[370,250],lock:Point=[731,230],alarm='#ff5942'
export function vaultView(w:number,h:number,t:number){
  const small=w/h<1.12,x=small?.5:.677,y=small?.621:.514
  const from=shot(w,h,...cell,small?122:137,small?.5:.638,small?.59:.488)
  const first=stage(w,h,...cell,464,304)
  const room=stage(w,h,564,256,858,584,.666,.486)
  const chase=dolly(first,room,...cell,ease(29.17,33.92,t))
  const door=stage(w,h,...lock,621,378)
  const read=dolly(chase,door,...lock,ease(34.84,39.72,t))
  const near=shot(w,h,...lock,small?122:178,x,y)
  const push=dolly(read,near,...lock,ease(41.18,44.73,t))
  return dolly(from,push,...cell,ease(27.21,29.49,t))
}

// A tiny constellation moves freely inside a glass laboratory. Draw its
// back, the points and the reflective front as separate depth planes.
function enclosure(c:C,t:number){
  const trigger=ease(29.16,30.56,t)*(1-ease(36.62,38.02,t))
  const cold=ease(27.3,29.3,t)
  const abandon=ease(30.63,31.54,t)*(1-ease(36.96,38.1,t))
  c.save()
  spot(c,360,337,108,15,'#020409ce','#0204098f','#05081200')
  spot(c,370,343,108,20,'#8ed4e5a4','#a3effe28','#74becc00')
  paint(c,'M313 339L313 351L346 407L463 401L438 337Z',tint(c,0,339,0,405,'#9ed2ed42','#6f98b900'))
  paint(c,'M304 324L402 319L437 324L437 336L340 342L304 335Z',
    tint(c,304,310,433,321,'#1d2933','#2c414d','#0f1820','#2d4550'),1.5)
  paint(c,'M306 324L341 331L435 324L435 331L341 338L306 332Z','#2e3845',.72,'#050a0e')
  paint(c,'M306 324L398 318L435 324L341 331Z','#152631',.87,'#a4d1de')
  paint(c,'M308 324L308 193L341 182L433 188V324L341 330Z',
    tint(c,321,193,423,328,'#24507b83','#abcde33d','#87b9c448','#5686931a'),1.77,'#10222c')
  paint(c,'M308 193L397 201L433 188M397 201V318L309 324M397 318L433 324',null,.8,'#a7e2f584')
  const glow=trigger>.32?alarm:cold>.58?mint:'#ffcf79'
  c.save();c.globalCompositeOperation='screen'
  c.globalAlpha*=1-.76*abandon
  spot(c,...cell,109,126,glow+'cf',glow+'29',glow+'00')
  const pos:Point[]=[]
  for(let i=0;i<32;i++){
    const a=i*2.39996+t*.824
    const z=Math.cos(a)
    const y=i/16-1,d=39*Math.sqrt(1-y*y)*(.15+.85*cold)
    const x=370+Math.sin(a)*d*(.9+.21*z)
    const v=250+y*46*cold+Math.sin(t*1.52+i)*3+z*8*cold
    const r=1.16+.61*z
    pos.push([x,v])
    oval(c,x,v,r,r,i%3===1?'#ffffe9':glow)
    if(i>=5)paint(c,'M'+pos[i-5].join(' ')+'L'+x+' '+v,null,.49,glow+'9e')
  }
  c.restore()
  c.save()
  if(t>=impact){
    const glass=hole(strike)
    glass.rect(305,179,132,155)
    c.clip(glass,'evenodd')
  }
  paint(c,'M308 193L341 182L433 188V324L341 330L308 324Z',tint(c,303,270,435,222,
    '#edfdf74a','#53889909','#97ccda48','#fbfffe10','#93d0de15','#d3f2fd67'),.9,'#e8feffca')
  paint(c,'M341 182V330M308 193L397 201L433 188',null,1.57,'#a9cdd4ca')
  paint(c,'M345 185L429 191V320L345 327Z',null,.44,'#f3ffffa3')
  paint(c,'M307 193L341 182L433 188L398 201Z','#d9f9ff32')
  paint(c,'M312 194L336 187L337 197L312 228ZM345 186L391 190L345 245ZM345 257L403 191L416 192L345 271Z',
    tint(c,360,184,390,241,'#d7fcff38','#ccfaff00'))
  c.restore()
  for(const [x,y,z] of [[308,192,324],[341,183,330],[433,188,324]]){
    paint(c,'M'+x+' '+y+'v'+(z-y),null,3.87,'#132431')
    paint(c,'M'+(x+.72)+' '+y+'v'+(z-y),null,1.17,'#95b8c1')
    oval(c,x,y,2.69,2.39,'#a1b8c0',0,1)
  }
  flare(c,...cell,29-16*cold,glow,1-abandon)
  c.restore()
}

// Keep a continuous direction as the spark crosses the front glass,
// lights the marble, reaches the lock and then gets traced back.
const track:Point[][]=[
  [[370,250],[398,271],[390,320],[412,347]],
  [[412,347],[432,365],[531,338],[523,357]],
  [[523,357],[516,379],[622,376],[682,362]],
  [[682,362],[709,355],[747,365],[756,349]],
  [[756,349],[768,333],[787,298],[731,230]]
]
const spans=[0,.222,.417,.662,.795,1]
function trail(u:number):Point{
  const i=Math.max(0,spans.findIndex(x=>x>=u)-1)
  const [a,b,d,e]=track[i]
  const q=sat((u-spans[i])/(spans[i+1]-spans[i]))
  const [x,y]=cubic(a,b,d,e,q)
  const k=Math.sin(Math.PI*u)**.415
  return [x+k*(1.1*Math.sin(86*u)+.6*Math.sin(183*u)),y+k*(Math.cos(93*u)+.6*Math.cos(171*u))]
}
export const breachTip=(t:number)=>ease(30.46,33.46,t)
export const strike=trail(breachTip(impact))
export const backtrack=(t:number)=>1-ease(35.97,38.28,t)
function breach(c:C,t:number){
  const end=breachTip(t),back=backtrack(t),reset=ease(37.42,39.16,t)
  const reach=Math.min(back,end)
  if(t<29.66||reset===1)return
  const [x,y]=trail(reach)
  c.save();c.globalAlpha*=1-reset
  c.save();c.globalAlpha*=.76
  filament(c,trail,0,reach,alarm,1.25,175)
  filament(c,trail,back,end,amber,.86,177)
  c.restore()
  const tone=back<1?amber:alarm
  const approach=windowed(reach,.14,.22,.8,.93)
  if(approach>0){
    c.save();c.globalCompositeOperation='screen'
    c.globalAlpha*=approach
    spot(c,x,y+3,82,13,tone+'c7',tone+'50',tone+'00')
    spot(c,x+1,y+13,3,33,tone+'c8',tone+'16',tone+'00')
    c.restore()
  }
  const lit=windowed(t,33.17,33.48,35.87,36.59)
  if(lit>0){
    c.save();c.globalAlpha*=lit;c.globalCompositeOperation='screen'
    spot(c,...lock,152,159,'#ff6c4090','#ff1c0f41','#ee240000')
    spot(c,750,351,149,69,'#ff932787','#dc321001')
    for(let i=0;i<3;i++){
      const r=(t-33.46-.105*i)
      if(r<0||r>1.33)continue
      oval(c,...lock,8+72*r,9+78*r,'#0000',0,1.6*(1-r/1.34),'#ff7b47')
    }
    c.restore()
  }
  flare(c,x,y,24+12*pulse(t,33.52,.3),tone,ease(29.72,30.48,t)*(.86-.62*lit))
  c.restore()
}

// Opposed locking bars slide into a red lens in the centre of the
// wheel. Their meeting point stays closed until the camera moves on.
function interlock(c:C,t:number){
  const light=ease(lockAt-.88,lockAt-.35,t),bolt=ease(lockAt-.59,lockAt,t)
  if(!light)return
  const latch=pulse(t,lockAt,.23)
  c.save();c.globalAlpha*=light
  spot(c,0,0,84,84,'#ff4d16cf','#ff270a57','#ff230000')
  const rim=tint(c,-16,-24,9,24,'#8f4928','#ffe4ac','#9b5e3f','#482c22','#f4c376')
  oval(c,0,0,25.6,25.6,rim,0,1.4,'#281519')
  oval(c,0,0,22.2,22.2,'#521b15',0,.91,'#2d1615')
  oval(c,0,0,20.3,20.3,tint(c,0,-21,4,21,'#ac1611','#f13918','#872220'),0,.92,'#ff9265')
  spot(c,0,1,20,20,'#ffba48','#ff62167e','#ff3b0200')
  paint(c,'M-15 -9Q-5 -23 11 -13Q-2 -16 -15 -9','#fff2a47f')
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    c.translate((1-bolt)*21,0)
    paint(c,'M0 -4H12Q15 -4 15 0Q15 4 12 4H0Z',rim,1.14,'#53201b')
    paint(c,'M0 -2.85H12Q14 -2.85 14 0Q14 2.85 12 2.85H0Z','#fff1c3')
    c.restore()
  }
  flare(c,0,0,21,amber,latch)
  c.restore()
}
// One request travels from the log cabinet to the lock. Its leading
// edge meets the glass just as the two bolts close, then turns back.
const stopX=lock[0]-.928*25.6
const box:Point=[561,247]
export const requestAt=(t:number)=>ease(requestStart,lockAt,t)*(1-ease(returnStart,returnEnd,t))
const reach=(u:number)=>cubic(box,[598,246],[637,167],[stopX,lock[1]],u)

function blockedRequest(c:C,t:number){
  if(t<requestStart)return
  const u=requestAt(t),returning=t>=lockAt
  const signal=returning?alarm:amber
  const [x,y]=reach(u)
  if(u>0){
    c.save();c.globalAlpha*=ease(0,.08,u)
    filament(c,reach,0,u,signal,.76)
    filament(c,reach,Math.max(0,u-.24),u,returning?'#ffae79':'#fff2b8',1.47,16)
    // The slip bows in flight and flattens against the lens.
    const scale=.28+.72*ease(0,.47,u)
    const bend=2.6*Math.sin(4.2*u)*(returning?-1:1)*Math.sin(Math.PI*u)
    c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(-.14*Math.sin(u*Math.PI))
    spot(c,-28,1,52,46,signal+'7e',signal+'34',signal+'00')
    const slip=new Path2D()
    slip.moveTo(0,0);slip.lineTo(-1,-11);slip.lineTo(-11,-21)
    slip.quadraticCurveTo(-34,-25+bend,-57,-18+bend)
    slip.lineTo(-53,21+bend);slip.quadraticCurveTo(-32,15+bend,-2,21)
    slip.closePath()
    c.save();c.translate(1.2,2.1);paint(c,slip,'#170d0b78');c.restore()
    paint(c,slip,tint(c,-57,3,0,-2,'#c9ae84','#fff7db','#f8e0b6','#fff1ca'),1.27,'#38231e')
    c.save();c.clip(slip)
    paint(c,'M-12 -21L-14 -8L-1 -10Z','#894b2e69')
    paint(c,'M-11 -21L-11 -11L-1 -11Z','#fffbdf',.9,'#70462c')
    for(let i=0;i<6;i++){
      const y=-13+5*i
      const ink=i===0?'#a53e2e':'#584637'
      paint(c,'M-49 '+(y+bend)+'l4 -.65',null,1.48,ink)
      const row=new Path2D()
      row.moveTo(-42,y+bend-.88);row.quadraticCurveTo(-33,y-2+bend,-12-(i===0?10:i%3*4),y+.29)
      paint(c,row,null,1.14,ink)
    }
    if(returning){
      const ink=ease(lockAt,lockAt+.085,t)
      c.translate(-24,bend*.5);c.scale(1.26-.26*ink,1.26-.26*ink);c.globalAlpha*=ink
      const cross='M-12 -11Q-2 -1 12 12M-11 12Q2 -2 12 -12'
      paint(c,cross,null,7.5,'#fff1cc')
      paint(c,cross,null,4.8,'#b4231c')
    }
    c.restore();c.restore()
    flare(c,x,y,12+13*pulse(t,lockAt,.18),signal)
    c.restore()
  }
  c.save();c.translate(...lock);c.scale(.928,1)
  interlock(c,t)
  flare(c,0,0,64,amber,pulse(t,42.36,.24))
  c.restore()
}

export function archive(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?(t<36?33.85:returnStart+.37):t
  const f=vaultView(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.locker,f)
  c.save()
  c.globalAlpha*=.185*dimmer(q)
  c.fillStyle='#001020';c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  c.restore()
  if(f.left<464){
    enclosure(c,q)
  }
  // Loose glass can still be in view after the case goes off the left
  // edge of a narrow frame. Clip the fragments to the camera instead.
  fracture(c,strike,q)
  breach(c,q)
  blockedRequest(c,q)
  dust(c,f,q,26)
  c.restore()
}
export const archCentre=(w:number,h:number,t:number)=>at(vaultView(w,h,t),...lock)
