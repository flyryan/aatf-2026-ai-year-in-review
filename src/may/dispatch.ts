import {type C,TAU,ease,mix,oval,pulse,spot,tint,windowed} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import {lens,shot,plate,type Frame} from '../march/camera.ts'
import {rig} from '../april/glassMotion.ts'
import {airborne} from '../april/butterfly.ts'
import {wire} from './wire.ts'
import {trials} from './timing.ts'
import type {Art} from './art.ts'

const start=11
export const trialCount=(t:number)=>trials.filter(at=>t+1e-7>=at).length
export function deskFrame(w:number,h:number,t:number){
  const a=w/h,small=a<1.12
  const report=ease(4.68,7.87,t)
  const crossing=ease(9.3,12.84,t)
  const advance=ease(13.15,19.96,t)
  const close=1+.045*ease(-.8,4.8,t)+.017*report+.061*advance
  const wide=Math.max(691,409*a)
  const portrait=Math.max(390,590*a)
  const width=(small?portrait:wide)/close
  const x=mix(454-(small?4:6)*report,817+16*advance,crossing)
  const y=mix(211+5*report,210+7*advance,crossing)-9*Math.sin(crossing*Math.PI)
  return shot(w,h,x,y,width,small?.5:mix(.709+.065*ease(2.07,2.77,a),.69,crossing),small?.614:.49)
}
function desk(c:C,a:Art,f:Frame,t:number){
  // The plate is painted at 21:9. Reuse the camera's ceiling and floor
  // extension in its own space, without rescaling the props or the rain.
  const ratio=429/562.5
  c.save();c.scale(1,ratio)
  plate(c,a.nightdesk,{...f,top:f.top/ratio,h:f.h/ratio},14,539)
  c.restore()
  // A second window continues the room on very wide displays.
  // Hide the join behind an upright. Keep the desk edge continuous.
  const limit=f.left+f.width
  for(let x=986;x<limit;x+=394){
    const im=a.nightdesk,u=im.width*.001,v=im.height/429
    c.drawImage(im,457*u,0,394*u,429*v,x,0,394,429)
    const beam=tint(c,x-12,0,x+19,0,'#150f13','#342323','#221820','#0d1119')
    c.fillStyle=beam;c.fillRect(x-12,0,31,296)
    c.fillStyle='#bc845f40';c.fillRect(x-9,0,1,296)
    c.fillStyle=tint(c,x-18,0,x+20,0,'#38241500','#4528149e','#311f1800')
    c.fillRect(x-18,296,38,132)
  }
  if(limit>935){
    c.fillStyle=tint(c,935,0,1170,0,'#07182900','#081728af','#081728')
    c.fillRect(935,-700,limit-934,1130)
  }
  if(f.left<100){
    c.fillStyle=tint(c,105,0,-154,0,'#07182900','#081728ac','#081728')
    c.fillRect(f.left-2,-700,107-f.left,1130)
  }
  const windows=[[86,51,121,214],[246,0,332,245],[490,0,597,247],
    [676,0,759,239],[887,43,941,214]]
  c.save()
  for(const [n,[l,u,r,d]] of windows.entries()){
    c.save();c.beginPath();c.rect(l,u,r-l,d-u);c.clip()
    for(let j=1;j<=19;j++){
      const index=n*33+j
      const y=mod(rand(index)*285+t*(162+87*rand(index+31)),303)-16
      const x=mix(l-4,r+74,rand(742+index))-y*.28
      const length=6+rand(500+index)*19
      c.globalAlpha=.06+.19*rand(index+724)
      c.strokeStyle='#daeeff';c.lineWidth=.41+.5*rand(j*.715)
      c.beginPath();c.moveTo(x,y);c.lineTo(x-.28*length,y+length);c.stroke()
    }
    c.restore()
  }
  c.globalCompositeOperation='screen'
  spot(c,391,271,188,200,'#fbd17242','#ffbb5f00')
  spot(c,377,137,80,70,'#ffeaab55','#f3bd5f00')
  c.restore()
  c.fillStyle=tint(c,0,371,0,449,'#080f1f00','#0e10236b','#071524')
  c.fillRect(-800,371,2550,79)
  c.fillStyle='#071524';c.fillRect(-800,449,2550,1300)
}

function plant(c:C,t:number,a:Art){
  c.save()
  c.translate(658,25);c.scale(.478,.478)
  spot(c,396,655,455,128,'#ffd58457','#ffc98300')
  spot(c,424,665,408,106,'#1e0a09e7','#24140abb','#1c0f0b00')
  oval(c,412,646,281,78,'#1f120cde')
  c.drawImage(a.bell,0,0,820,820)
  const on=trialCount(t),active=ease(6.08,6.31,t)
  if(active){
    c.save()
    c.globalAlpha*=active
    spot(c,314,510,175,146,'#ffc13949','#ffcb7b00')
    c.transform(1,.216,0,1,251,498)
    for(let row=0;row<2;row++)for(let i=0;i<12;i++){
      const k=ease(6.09+.024*i,6.21+.024*i,t)
      c.globalAlpha=k
      c.fillStyle=i%5===4?'#ffd478':'#fff4b3';c.fillRect(i*6.24,9.8*row,4.72,8.02)
    }
    c.restore()
  }
  // Counters are grouped, not the lab's attempt order. Brass bezels
  // stay mechanically fixed to the face of the wooden base.
  for(let i=0;i<10;i++){
    const x=206+45*i,y=684-.00072*(x-412)**2
    const bright=i<on,flash=i<3?pulse(t,trials[i],.136):0
    c.save();c.translate(x,y);c.rotate(-.00144*(x-412))
    oval(c,0,1.4,16.5,15.8,'#271311')
    oval(c,0,0,15.1,14.3,tint(c,0,-15,0,15,'#fff3bd','#bf8235','#52301d','#db9a49'),0,1.13,'#321810')
    oval(c,0,0,11.52,11.06,bright?'#ffdf7a':'#192732',0,2.1,'#33201a')
    if(bright){
      spot(c,0,0,42+flash*33,40+flash*26,'#ffffbe','#ffb33284','#ffb33600')
      oval(c,0,0,7.1,7.05,'#fffde7')
      const r=63*flash
      if(r>.05)c.drawImage(a.specimen.flare,-r,-r,2*r,2*r)
    }else oval(c,-3.5,-4,5,2.72,'#d1eaff66',-.46)
    c.restore()
  }
  const glint=windowed(t,-1.32,.14,.75,2.83)
  c.save();c.globalAlpha*=glint
  const x=225+48*ease(-1.25,2.95,t)
  spot(c,x,277,39,79,'#fffdda79','#ffdfaa00')
  c.restore()
  c.restore()
}

// The same six-axis rig as the April Glasswing flight. Drift into
// the shot just ahead of the pan, and brake at the curved glass.
function glasswing(c:C,t:number,a:Art){
  if(t< -2.83)return
  const u=ease(-2.83,1.42,t)
  const x=372+358*u+8*Math.sin(1.31*t)
  const y=185-46*u-39*Math.sin(TAU*u)+9*Math.cos(t*2.15)+21*ease(3,8,t)-307*(1-ease(-2.83,-1.32,t))
  const stroke=(q:number)=>.15+.963*(.5+.5*Math.cos(4.23*q+.46*Math.sin(1.3*q)))**1.23
  const pose=rig({x,y,size:.133+.036*u,heading:1.53-.47*u+.28*Math.sin(1.32*t),
    pitch:-.85+1.08*ease(-2.21,-.91,t)+.61*u+.135*Math.sin(2.15*t),bank:.25-.14*Math.sin(t*2.06),
    angle:stroke(t),lag:stroke(t-.095),twist:.086*Math.sin(t*3.7),
    hover:1,display:.75,perched:0,scoop:0})
  c.save();c.globalAlpha*=ease(-2.83,-2,t)
  for(let i=0;i<21;i++){
    const p=mod(.69*t+rand(i*107),1)
    const r=1.52+2.18*Math.sin(p*Math.PI)
    c.save();c.globalAlpha*=.86*(1-p)*ease(0,.24,p)
    c.drawImage(a.specimen.flare,x-56*p-36*rand(i*5),y-24+70*p+35*rand(i*52),r*2,r*2)
    c.restore()
  }
  airborne(c,a.specimen,pose,14.73+Math.sin(.8*t)*.38)
  c.restore()
}

export function dispatch(c:C,w:number,h:number,age:number,low:boolean,a:Art){
  const t=low?(age<4.92?3.12:age<start?8.6:age<start+3.67?13.3:19.85):age
  const f=deskFrame(w,h,t)
  c.save();lens(c,f)
  desk(c,a,f,t)
  if(f.left<640)wire(c,t,a)
  const cross=ease(9.54,12.94,t)
  if(cross){
    c.save();c.globalAlpha*=cross
    c.fillStyle=tint(c,428,0,744,0,'#081826c5','#0917238c','#08152400')
    c.fillRect(f.left,f.top,746-f.left,f.width*f.h/f.w)
    c.restore()
  }
  if(f.left+f.width>650)plant(c,t-start,a)
  glasswing(c,t-start,a)
  c.restore()
}
