import type {Art,Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {alpha,flare,rand,rem,scope,set,source,star} from '../../september/stage.ts'
import {travel} from '../../september/camera.ts'
import {city} from '../../september/city.ts'
import type {Art as September} from '../../september/art.ts'
import {antenna,craft,flyby} from './craft.ts'
import {payload} from './payload.ts'
import {blendSky} from './voyage.ts'
import {liftoff} from './ascent.ts'

// Each puff fades out towards its rim, so no circle shows in the fire.
const plume=['#ff79396a','#ff79394c','#ff793916','#ff793900']
const core=['#ffffde','#ffffdec8','#ffffde3c','#ffffde00']
function flareStack(c:C,t:number){
  const fire=ease(.19,.59,t)
  if(!fire)return
  c.save();c.translate(0,48)
  c.globalCompositeOperation='screen'
  spot(c,0,16,53*fire,98*fire,'#ffef8dce','#ff823997','#ff671721','#ff620000')
  // Different ages and speeds for the expanding outer plume and hot core.
  for(let j=0;j<2;j++)for(let i=0;i<45;i++){
    const u=rem(rand(i*29)+(1.62+j*.7+rand(7*i))*(t-.23))
    const y=fire*u*(j?47:108)
    const x=(rand(i*5+j)-.5)*(5+(j?.24:.58)*y)
    const r=(j?1:2.8)+y*(j?.031:.077)
    alpha(c,fire*(1-u)**1.4,()=>spot(c,x,y,r*1.5,r*1.5*(1.5+rand(i*9)),...(j?core:plume)))
  }
  for(let i=-1;i<=1;i++){
    const h=fire*(42+11*Math.sin(31*t+i))
    const x=2.15*i
    paint(c,`M${x-1.95} 0Q${2*x-1} 9 ${x*2} ${h}Q${2*x+2} 9 ${x+1.95} 0Z`,
      tint(c,0,0,0,h,'#ffffff','#fffcca','#fcbc1200'))
  }
  flare(c,0,2,27*fire,'#ffd486',.85+.13*Math.sin(37*t))
  c.restore()
}

function orbit(c:C,w:number,h:number,t:number,a:Art){
  const drift=ease(3.1,15.5,t)
  const rise=travel(t,[[.55,0],[2.1,.68],[3.24,.92],[6,1]])
  const f=scope(w,h,425+52*rise+81*drift,198-42*rise+19*drift,592+338*rise-93*drift,274+154*rise-43*drift,.688,.458, .598)
  // The camera overtakes the booster. Earth drops clear of the payload.
  f.top-=178*(1-rise)
  set(c,f,a.earth,'#081125')
  for(let i=1;i<=122;i++){
    const x=rand(i*32)*900-297,y=rand(i*93)*492-246
    const blink=.5+.5*Math.sin(i+t*3.1)
    if(y<284-.347*x)oval(c,x,y,.35+.77*blink,.35+.77*blink,'#fbf4ddbb')
    if(i%8===0&&y<241-.347*x)star(c,x,y,.61+blink**4*3.15,.28)
  }
  flare(c,428,181,64+24*Math.sin(t*1.9),'#ffe0a1',.84)
  c.restore()
  if(t<=2.37)return
  const pose=flyby(w,h,t)
  alpha(c,ease(2.37,2.77,t),()=>craft(c,pose,t,a['sky-catcher']))
  payload(c,pose,t)
  flare(c,...antenna(pose),58*pose.scale,'#ffe285',pulse(t,4.77,.19)+pulse(t,12.49,.255))
}

export const satellite:Shot=(c,w,h,t,a)=>{
  const {ward,homeX,homeY,k,x,y,up,tilt,rocketY}=liftoff(w,h,t)
  const climb=ease(1.12,2.06,t)
  if(climb<1){
    c.save();c.translate(x,y);c.scale(k/ward,k/ward);c.translate(-homeX,-homeY)
    city(c,w,h,200+t,a as September,false,tilt)
    c.restore()
  }
  if(t<=0)return
  // Fade the finished night sky once so the edge of the Earth painting
  // cannot darken a moving rectangle across the clouds.
  blendSky(c,w,h,climb,frame=>orbit(frame,w,h,t,a))
  if(t>2.87)return
  const u=travel(t,[[0,0],[.53,.06],[1.31,.13],[1.82,.24],[2.39,1.02],[2.86,1.62]])
  c.save();c.translate(x,rocketY);c.scale(k,k)
  const jitter=pulse(t,1.16,.34)
  c.translate(1.18*Math.sin(t*51)*jitter,Math.sin(t*63)*jitter)
  alpha(c,windowed(t,.03,.4,2.28,2.84),()=>{
    c.save();c.translate(0,41-103*u)
    c.rotate(.013+.063*u)
    c.globalCompositeOperation='screen'
    // Its glow arrives first, over the roof and down the glass.
    const reach=1+2.4*(1-up)
    spot(c,0,13,85*reach,112*reach,'#fff8bca9','#ff9c3561','#f5843100')
    c.restore()
    c.translate(7*u,-u*103);c.rotate(.012+.126*u)
    const size=1-.29*ease(1.66,2.46,t)
    c.scale(size,size)
    flareStack(c,t)
    c.drawImage(source(a['sky-booster']),-28.125,-50,56.25,100)
    flare(c,-3,-32,7.7,'#fff8ce',pulse(t,.94,.23))
  })
  flare(c,0,29,53,'#ffe7a6',.54*pulse(t,1.36,.34))
  c.restore()
}
