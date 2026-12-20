import type {Art,Shot} from '../art.ts'
import {type C,ease,mix,oval,paint,pulse,spot,tint,windowed} from '../../overture/paint.ts'
import {alpha,edge,flare,portrait,rand,rem,scope,set,source,star} from '../../september/stage.ts'
import {travel} from '../../september/camera.ts'
import {city} from '../../september/city.ts'
import {onWatch} from '../../september/deck.ts'
import type {Art as September} from '../../september/art.ts'
import {antenna,craft} from './craft.ts'
import {blendSky} from './voyage.ts'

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
    alpha(c,fire*(1-u)**1.4,()=>oval(c,x,y,r,r*(1.5+rand(i*9)),j?'#ffffde':'#ff793958'))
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
  const phone=portrait(w,h)
  const rise=travel(t,[[.55,0],[2.1,.68],[3.24,.92],[6,1]])
  const f=scope(w,h,425+52*rise,198-42*rise,592+338*rise,274+154*rise,.688,.458, .598)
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
  const u=ease(2.37,4.32,t)
  if(t<=2.37)return
  const size=Math.min(w*(phone?1.083:.656),h*(phone?.745:1.09))
  const scale=size*travel(t,[[2.37,.013],[2.79,.30],[3.42,.82],[4.18,.945],[6,1.19]])/1000
  const x=w*((phone?.5:.679)+.06*(1-u)+.021*(t-4))
  const y=h*((phone?.624:.492)+.161*(1-u)-.036*(t-4))
  const angle=travel(t,[[2.37,-1.41],[3.18,-.66],[4.12,-.079],[5.85,.176]])
  const pose={x,y,scale,angle}
  alpha(c,ease(2.37,2.77,t),()=>craft(c,pose,t,a['sky-catcher']))
  flare(c,...antenna(pose),58*scale,'#ffe285',pulse(t,4.77,.19))
}

// Start on the same curved facade as September's last drawing. The moving
// reflection and its mullions share the ward's original coordinates.
export const satellite:Shot=(c,w,h,t,a)=>{
  const phone=portrait(w,h)
  const climb=ease(.69,2.02,t)
  const cy=phone?mix(.562,.598,ease(.48,.99,w/h)):.371
  const ward=h*(1.058-cy)/285*1.068
  const homeX=w*(phone?.43:.641)+ward*42
  const homeY=h*cy+ward*47
  const k=ward*travel(t,[[0,1],[.46,1.16],[1.32,1.84],[1.94,phone?3.34:2.45]])
  const x=mix(homeX,w*(phone?.5:.701),ease(.14,1.56,t))
  const y=mix(homeY,h*(phone?.63:.568),ease(.14,1.56,t))
  if(climb<1){
    c.save();c.translate(x,y);c.scale(k/ward,k/ward);c.translate(-homeX,-homeY)
    city(c,w,h,200+t,a as September,false)
    c.restore()
  }
  if(t<=0)return
  // Fade the finished night sky once so the edge of the Earth painting
  // cannot darken a moving rectangle across the hospital windows.
  blendSky(c,w,h,climb,frame=>orbit(frame,w,h,t,a))
  if(t>2.87)return
  const u=travel(t,[[0,0],[.53,.06],[1.31,.13],[1.82,.24],[2.39,1.02],[2.86,1.62]])
  c.save();c.translate(x,y);c.scale(k,k)
  const jitter=pulse(t,1.16,.34)
  c.translate(1.18*Math.sin(t*51)*jitter,Math.sin(t*63)*jitter)
  alpha(c,windowed(t,.03,.56,2.28,2.84),()=>{
    c.save();c.translate(0,41-103*u)
    c.rotate(.013+.063*u)
    c.globalCompositeOperation='screen'
    spot(c,0,13,85,112,'#fff8bca9','#ff9c3561','#f5843100')
    c.restore()
    c.translate(7*u,-u*103);c.rotate(.012+.126*u)
    const size=1-.29*ease(1.66,2.46,t)
    c.scale(size,size)
    flareStack(c,t)
    c.drawImage(source(a['sky-booster']),-28.125,-50,56.25,100)
    flare(c,-3,-32,7.7,'#fff8ce',pulse(t,.94,.23))
  })
  alpha(c,windowed(t,.08,.44,.65,1.25)*.58,()=>{
    c.clip(new Path2D('M-60 -103H58V81H-60Z'))
    c.globalAlpha*=.85
    for(const xx of [-26,-14,-1,12,24,35]){
      edge(c,[xx,-76],[xx,64],1.38,'#152639')
      edge(c,[xx+.91,-76],[xx+.91,64],.56,'#edc582')
    }
    for(const yy of [-33,24,59]){
      const path=`M-41 ${yy-5} Q6 ${yy-4} 52 ${yy+13}`
      paint(c,path,null,2.1,'#102234')
      paint(c,path,null,.69,'#ffdba6')
    }
  })
  flare(c,0,29,53,'#ffe7a6',.54*pulse(t,1.36,.34))
  c.restore()
  // Catch the reflected light behind Skunky and the rail, not over his face.
  alpha(c,windowed(t,0,.25,.7,1.29),()=>{
    c.translate(x,y);c.scale(k/ward,k/ward);c.translate(-homeX,-homeY)
    onWatch(c,w,h,200+t,a.nightwatch,phone)
  })
}
