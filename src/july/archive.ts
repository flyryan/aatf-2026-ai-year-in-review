import {type C,type Point,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {dust} from '../june/camera.ts'
import {at,cubic,filament,flare,lens,lowerEdge,mint,panorama,shot,sky,stage} from './frame.ts'
import {dimmer} from './timing.ts'
import {fracture,hole,impact} from './fracture.ts'
import {entry} from './signals.ts'
import {vault,wheel} from './vault.ts'
import {source} from '../overture/plates.ts'
import {monitor,investigation} from './investigation.ts'
import type {JulyArt} from './art.ts'

const cell:Point=[370,250],safe:Point=[775,234],alarm='#ff5942'
// The same camera tracks right past the breached archive to the
// investigator's desk. The closer terminal crosses the frame faster.
export const pan=(t:number)=>ease(entry.pan,entry.desk,t)
export function vaultView(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const from=shot(w,h,...cell,small?122:137,small?.5:.638,small?.59:.488)
  const first=stage(w,h,...cell,429,304,.635,.485)
  const room=stage(w,h,small?672:648,256,802,508,.612,.49)
  const chase=dolly(first,room,...cell,ease(29.28,32.11,t))
  const door=shot(w,h,731,232,small?Math.max(474,481*a):Math.max(588,338*a),
    small?.555:.665,small?.61:.497)
  const look=dolly(chase,door,...safe,ease(31.7,33.98,t))
  const back=shot(w,h,783,241,small?664:Math.max(810,493*a),small?.08:.171,small?.48:.457)
  const settle=dolly(look,back,...safe,pan(t))
  return dolly(from,settle,...cell,ease(27.21,29.49,t))
}
export function archiveView(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const close=small?shot(w,h,...monitor,Math.max(418,495*a),.5,.632):
    shot(w,h,...monitor,Math.max(676,380*a),.686,.483)
  const near=shot(w,h,...monitor,close.width*.811,small?1.743:1.508,small?.873:.821)
  const focus=dolly(near,close,...monitor,pan(t))
  const push=shot(w,h,...monitor,close.width*(small?.934:.958),small?.5:.694,small?.625:.491)
  const read=dolly(focus,push,...monitor,ease(entry.desk,49.07,t))
  const leave=shot(w,h,...monitor,small?171:245,small?.5:.68,small?.622:.509)
  return dolly(read,leave,...monitor,ease(49.48,51.4,t))
}

const blend=(a:string,b:string,u:number)=>u<=0?a:u>=1?b:'#'+[1,3,5].map(i=>
  Math.round(mix(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),u)).toString(16).padStart(2,'0')).join('')

// The gold cools to mint while the camera arrives. The alarm is a switch.
export const glowAt=(t:number)=>ease(29.12,30.08,t)>.32?alarm:blend('#ffcf79',mint,ease(28.26,28.56,t))

// A tiny constellation moves freely inside a glass laboratory. Draw its
// back, the points and the reflective front as separate depth planes.
function enclosure(c:C,t:number){
  const cold=ease(27.3,29.3,t)
  const abandon=ease(impact-.37,impact+.54,t)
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
  const glow=glowAt(t)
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

// Clear the broken pane, run along the marble, then climb the
// door. The spark terminates at the spindle, before the door moves.
const track:Point[][]=[
  [[370,250],[398,271],[390,320],[412,347]],
  [[412,347],[435,374],[539,339],[559,350]],
  [[559,350],[590,365],[662,366],[722,353]],
  [[722,353],[748,344],[757,316],[745,292]],
  [[745,292],[738,276],[wheel[0]+1,wheel[1]+15],wheel]
]
const spans=[0,.222,.518,.765,.91,1]
export function trail(u:number):Point{
  if(u>=1)return wheel
  const i=Math.max(0,spans.findIndex(x=>x>=u)-1)
  const [a,b,d,e]=track[i]
  const q=sat((u-spans[i])/(spans[i+1]-spans[i]))
  const [x,y]=cubic(a,b,d,e,q)
  const k=Math.sin(Math.PI*u)**.415
  return [x+k*(1.1*Math.sin(86*u)+.6*Math.sin(183*u)),y+k*(Math.cos(93*u)+.6*Math.cos(171*u))]
}
export const breachTip=(t:number)=>ease(30.07,entry.contact,t)
export const strike=trail(breachTip(impact))
function breach(c:C,t:number){
  if(t<29.42||t>=entry.swing)return
  const end=breachTip(t),[x,y]=trail(end)
  c.save();c.globalAlpha*=1-ease(entry.contact+.063,entry.swing,t)
  filament(c,trail,ease(entry.contact-.12,entry.swing,t)*end,end,alarm,1.25,132)
  const approach=windowed(end,.14,.22,.71,.86)
  if(approach>0){
    c.save();c.globalCompositeOperation='screen'
    c.globalAlpha*=approach
    spot(c,x,y+3,82,13,alarm+'c7',alarm+'50',alarm+'00')
    spot(c,x+1,y+13,3,33,alarm+'c8',alarm+'16',alarm+'00')
    c.restore()
  }
  flare(c,x,y,23+11*pulse(t,entry.contact,.24),alarm,windowed(t,29.48,30.11,entry.contact,entry.swing))
  c.restore()
}

export function archive(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?(t<36?entry.open+.1:t<43?41.64:48.73):t
  const room=vaultView(w,h,q)
  c.save();lens(c,room)
  panorama(c,a.locker,room,sky,null)
  if(room.left<464)enclosure(c,q)
  fracture(c,strike,q)
  if(room.left+room.width>620)vault(c,q,a)
  lowerEdge(c,room,'#0a1522')
  c.save()
  c.globalAlpha*=.167*dimmer(q)+.38*pan(q)
  c.fillStyle='#001020';c.fillRect(room.left-1,room.top-1,room.width+2,room.width*h/w+2)
  c.restore()
  breach(c,q)
  dust(c,room,q,26)
  c.restore()
  if(q<=entry.pan)return
  const f=archiveView(w,h,q)
  c.save();lens(c,f)
  c.drawImage(source(a.console),0,0,1000,3000/7)
  investigation(c,q,low)
  const edge=3000/7,base=f.top+f.width*h/w
  if(base>edge-55){
    // Carry the vignette through the whole camera move on tall screens.
    // Restrict it to the shell until the keyboard actually reaches the frame.
    c.save()
    c.clip(new Path2D('M545 373H974Q975 388 984 400L1003 429V'+Math.max(base+2,430)+'H504V450L534 400Q543 387 545 373Z'))
    c.fillStyle=tint(c,0,edge-55,0,edge,'#09162500','#09162574','#091625')
    c.fillRect(504,edge-55,500,Math.max(58,base-edge+59))
    c.restore()
  }
  c.restore()
}
export const archCentre=(w:number,h:number,t:number)=>at(archiveView(w,h,t),...monitor)
