import {type C,type Point,ease,oval,paint,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {dolly} from '../march/camera.ts'
import {dust} from '../june/camera.ts'
import {at,cubic,filament,flare,lens,mint,panorama,shot,stage} from './frame.ts'
import {dimmer} from './timing.ts'
import {fracture,hole,impact} from './fracture.ts'
import {terminal} from './signals.ts'
import {monitor,investigation,logPort} from './investigation.ts'
import type {JulyArt} from './art.ts'

const cell:Point=[370,250],alarm='#ff5942'
export function archiveView(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const from=shot(w,h,...cell,small?122:137,small?.5:.638,small?.59:.488)
  const first=stage(w,h,...cell,429,304,.635,.485)
  const room=stage(w,h,611,248,728,475,.674,.49)
  const chase=dolly(first,room,...cell,ease(30.09,33.39,t))
  // The screen and all its writing share one lens throughout both attempts.
  const close=small?shot(w,h,...monitor,Math.max(418,495*a),.5,.632):
    shot(w,h,...monitor,Math.max(676,380*a),.686,.483)
  const focus=dolly(chase,close,...monitor,ease(32.94,36.69,t))
  const push=shot(w,h,...monitor,close.width*(small?.934:.958),small?.5:.694,small?.625:.491)
  const read=dolly(focus,push,...monitor,ease(36.75,49.07,t))
  const leave=shot(w,h,...monitor,small?171:245,small?.5:.68,small?.622:.509)
  const end=dolly(read,leave,...monitor,ease(49.48,51.4,t))
  return dolly(from,end,...cell,ease(27.21,29.49,t))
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

// The line comes out of the shattered case, crosses the floor and
// becomes the first highlighted entry in the incident log.
const track:Point[][]=[
  [[370,250],[398,271],[390,320],[412,347]],
  [[412,347],[432,365],[476,345],[493,352]],
  [[493,352],[508,358],[528,360],[540,338]],
  [[540,338],[550,320],[545,287],[582,281]],
  [[582,281],[606,277],[618,282],logPort]
]
const spans=[0,.222,.495,.617,.833,1]
export function trail(u:number):Point{
  if(u>=1)return logPort
  const i=Math.max(0,spans.findIndex(x=>x>=u)-1)
  const [a,b,d,e]=track[i]
  const q=sat((u-spans[i])/(spans[i+1]-spans[i]))
  const [x,y]=cubic(a,b,d,e,q)
  const k=Math.sin(Math.PI*u)**.415
  return [x+k*(1.1*Math.sin(86*u)+.6*Math.sin(183*u)),y+k*(Math.cos(93*u)+.6*Math.cos(171*u))]
}
export const breachTip=(t:number)=>ease(30.46,terminal.alert,t)
export const strike=trail(breachTip(impact))
function breach(c:C,t:number){
  if(t<29.66||t>=35.6)return
  const end=breachTip(t),[x,y]=trail(end)
  c.save();c.globalAlpha*=1-ease(34.07,35.6,t)
  filament(c,trail,ease(33.41,35.15,t)*end,end,alarm,1.25,132)
  const approach=windowed(end,.14,.22,.57,.75)
  if(approach>0){
    c.save();c.globalCompositeOperation='screen'
    c.globalAlpha*=approach
    spot(c,x,y+3,82,13,alarm+'c7',alarm+'50',alarm+'00')
    spot(c,x+1,y+13,3,33,alarm+'c8',alarm+'16',alarm+'00')
    c.restore()
  }
  flare(c,x,y,23+11*pulse(t,terminal.alert,.24),alarm,windowed(t,29.72,30.48,33.44,33.94))
  c.restore()
}

export function archive(c:C,w:number,h:number,t:number,low:boolean,a:JulyArt){
  const q=low?(t<36?34.36:t<43?41.64:48.73):t
  const f=archiveView(w,h,q)
  c.save();lens(c,f)
  panorama(c,a.console,f)
  c.save()
  c.globalAlpha*=.185*dimmer(q)
  c.fillStyle='#001020';c.fillRect(f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  c.restore()
  if(f.left<464)enclosure(c,q)
  fracture(c,strike,q)
  if(f.left+f.width>582)investigation(c,q,low)
  breach(c,q)
  dust(c,f,q,26)
  c.restore()
}
export const archCentre=(w:number,h:number,t:number)=>at(archiveView(w,h,t),...monitor)
