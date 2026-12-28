import {type C,TAU,ease,mix,oval,pulse,spot,tint} from '../overture/paint.ts'
import {mod,rand} from '../stage/math.ts'
import {lens,shot,plate,type Frame} from '../march/camera.ts'
import {rig} from '../april/glassMotion.ts'
import {airborne} from '../april/butterfly.ts'
import {printer,wire} from './wire.ts'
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
  // Keep the full lamp and the printer handle in the first framing.
  // The glass dome starts at x=716, just outside the initial shot.
  const width=(small?mix(Math.max(520,portrait),portrait,crossing):wide)/close
  const lead=small?.5:.709+.065*ease(2.07,2.77,a)
  const x=mix(710-4*report-(1-lead)*width,817+16*advance,crossing)
  const y=mix(211+5*report,210+7*advance,crossing)-9*Math.sin(crossing*Math.PI)
  return shot(w,h,x,y,width,small?.5:mix(lead,.69,crossing),small?.614:.49)
}
function desk(c:C,a:Art,f:Frame,t:number){
  // The plate is painted at 21:9. Reuse the camera's ceiling and floor
  // extension in its own space, without rescaling the props or the rain.
  const ratio=429/562.5
  c.save();c.scale(1,ratio)
  plate(c,a.nightdesk,{...f,top:f.top/ratio,h:f.h/ratio},14,539)
  c.restore()
  // A second window continues the room on very wide displays.
  // Hide the join behind an upright. The desk goes on as its own mirror image,
  // so its light and its edge have no join at all.
  const limit=f.left+f.width
  for(let x=986;x<limit;x+=394){
    const im=a.nightdesk,u=im.width*.001,v=im.height/429
    c.drawImage(im,457*u,0,394*u,296*v,x,0,394,296)
    const beam=tint(c,x-12,0,x+19,0,'#150f13','#342323','#221820','#0d1119')
    c.fillStyle=beam;c.fillRect(x-12,0,31,296)
    c.fillStyle='#bc845f40';c.fillRect(x-9,0,1,296)
  }
  if(limit>986){
    const im=a.nightdesk,u=im.width*.001,v=im.height/429
    c.save();c.translate(2*986,0);c.scale(-1,1)
    c.drawImage(im,(986-394)*u,296*v,394*u,133*v,986-394,296,394,133)
    c.restore()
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
  const on=trialCount(t)
  // The windows lose power in sections, on the same frames as the
  // breaker sounds. This is an illustration of disruption in the lab.
  const loss=trials.reduce<number>((n,at)=>n+ease(at,at+.132,t),0)/3
  c.save()
  c.globalAlpha*=loss
  c.clip(new Path2D('M157 547L157 340C157 52 663 52 663 339L663 548Q659 639 408 642Q183 639 157 547Z'))
  c.fillStyle=tint(c,0,208,0,648,'#10223821','#08192b9c','#071524cf')
  c.fillRect(134,162,582,521)
  c.restore()

  for(const [x,y,dx,cols,rows,pitch,height,bank] of [
    [250,498,.215,12,2,6.24,9.8,0],[343.7,513,-.352,7,1,5.67,9.1,0],
    [351,547,.214,5,1,5.98,6.27,1],[517.6,604,-.474,3,1,12.89,10.24,2]
  ]){
    c.save()
    c.translate(x,y);c.transform(1,dx,0,1,0,0)
    for(let i=0;i<cols;i++){
      const circuit=cols===12?Math.floor(i/4):bank
      const at=trials[circuit]
      const light=1-ease(at,at+.077,t)
      c.globalAlpha=light*(1-.45*pulse(t,at-.141,.053))
      if(light>0){
        spot(c,(i+.5)*pitch,height*rows*.5,pitch*2.8,26,'#ffc97634','#ffaa4400')
        c.fillStyle=i%5===4?'#ffe5a2':'#fff3c3'
        for(let j=0;j<rows;j++)c.fillRect(i*pitch,j*height,pitch*.76,height*.809)
      }
    }
    c.restore()
  }
  // Group results by outcome, not by the order of the lab's runs.
  // Red slashes remain distinguishable when seen without colour.
  for(let i=0;i<10;i++){
    const x=206+45*i,y=684-.00072*(x-412)**2
    const tripped=i<on,drop=i<3?ease(trials[i],trials[i]+.103,t):0
    c.save();c.translate(x,y);c.rotate(-.00144*(x-412))
    oval(c,0,1.4,16.5,15.8,'#271311')
    oval(c,0,0,15.1,14.3,tint(c,0,-15,0,15,'#c8b997','#786347','#392d2b','#977f54'),0,1.13,'#321810')
    oval(c,0,0,11.52,11.06,tripped?'#7d251f':'#192732',0,2.1,'#33201a')
    c.rotate(drop*1.48)
    c.lineCap='round'
    c.strokeStyle=tripped?'#ff9476':'#a1aeb0'
    c.lineWidth=tripped?5:3.1
    c.beginPath();c.moveTo(0,-6.87);c.lineTo(0,6.87);c.stroke()
    c.restore()
  }
  // A steady warning beacon replaces the warm light of the main building.
  if(loss>0){
    c.save();c.globalAlpha*=Math.min(loss*2.1,1)
    for(const [x,y] of [[263,410],[287,405]]){
      oval(c,x,y,5.1,5.2,'#741f17')
      oval(c,x,y-.5,3,3.23,'#ff8971')
      spot(c,x,y,27,21,'#ff491979','#ff361600')
    }
    c.restore()
  }
  c.restore()
}

// The same six-axis rig as the April Glasswing flight. Drift into
// the shot just ahead of the pan, and brake at the curved glass.
export function departure(t:number){
  const u=ease(-2.83,1.42,t)
  const recoil=ease(6.1,6.86,t)
  const x=372+358*u+8*Math.sin(1.31*t)-59*recoil
  const y=185-46*u-39*Math.sin(TAU*u)+9*Math.cos(t*2.15)+21*ease(3,8,t)-42*recoil-307*(1-ease(-2.83,-1.32,t))
  const stroke=(q:number)=>.15+.963*(.5+.5*Math.cos(4.23*q+.46*Math.sin(1.3*q)))**1.23
  return {x,y,size:.133+.036*u,heading:1.53-.47*u-1.16*recoil+.28*Math.sin(1.32*t),
    pitch:-.85+1.08*ease(-2.21,-.91,t)+.61*u+.135*Math.sin(2.15*t),bank:.25-.14*Math.sin(t*2.06),
    angle:stroke(t),lag:stroke(t-.095),twist:.086*Math.sin(t*3.7),
    hover:1,display:.75,perched:0,scoop:0}
}

function glasswing(c:C,t:number,a:Art){
  if(t< -2.83)return
  const pose=rig(departure(t))
  c.save();c.globalAlpha*=ease(-2.83,-2,t)
  // April’s glass wings reflect the work lamp. No celebratory sparks
  // or lab-test counter accompany the power plant exercise.
  airborne(c,a.specimen,pose,6.05,undefined,.14)
  c.restore()
}

// Each failed trial dims the whole plant, and the butterfly in it.
const dimmed=(t:number)=>.101*trials.reduce<number>((v,at)=>v+ease(at,at+.19,t-start),0)
const veil=(c:C,k:number,x:number,y:number,w:number,h:number)=>{if(k>0){c.fillStyle='rgba(6,21,39,'+k+')';c.fillRect(x,y,w,h)}}
// While the camera leaves, the next scene draws the butterfly. A share of the dark then has
// to lie over it, `over`, and only the rest under it. Together they are always as dark.
export function leaving(c:C,w:number,h:number,age:number,a:Art,share:number){
  const all=dimmed(age),over=all*share
  dispatch(c,w,h,age,false,a,true,1-(1-all)/(1-over))
  return ()=>veil(c,over,0,0,w,h)
}
export function dispatch(c:C,w:number,h:number,age:number,low:boolean,a:Art,pan=false,dark?:number){
  const t=low?(age<4.92?3.12:age<start?8.6:age<start+3.67?13.3:19.85):age
  const f=deskFrame(w,h,t)
  if(pan)f.left+=f.width*.43*ease(19.23,21.76,t)
  c.save();lens(c,f)
  desk(c,a,f,t)
  if(f.left<printer.x+940*printer.k)wire(c,t,a)
  const cross=ease(9.54,12.94,t)
  if(cross){
    c.save();c.globalAlpha*=cross
    // Take the lamp's light off the printed page. Its headline is over,
    // and the paper now sits behind the next one.
    c.fillStyle=tint(c,428,0,744,0,'#081826f7','#081725f2','#091723c4','#08152400')
    c.fillRect(f.left,f.top,746-f.left,f.width*f.h/f.w)
    c.restore()
  }
  if(f.left+f.width>650)plant(c,t-start,a)
  if(!pan)glasswing(c,t-start,a)
  veil(c,dark??dimmed(t),f.left-1,f.top-1,f.width+2,f.width*h/w+2)
  c.restore()
}
