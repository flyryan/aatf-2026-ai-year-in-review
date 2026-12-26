// In September the illuminated trajectories emerged from the pool. Here
// the whole field is already turning when the spire comes into focus.
// This is a visual reprise of the earlier illustration, not a numerical
// model of the unforced case.
import {diameter,openingFlow,projector,type FlowPose} from '../../september/flow-map.ts'
import {inverseClock} from '../../september/optics.ts'
import {mote} from '../../september/particles.ts'
import {view} from '../../riemann/light.ts'
import {flyby} from '../../riemann/causeway.ts'
import {beacon} from '../../riemann/crown.ts'
import {stageTime} from '../../riemann/interview.ts'
import {at,presentation} from '../timing.ts'
import {whole} from '../../stage/whole.ts'
import {type C,type Art,focus,rand,sat,mix,ease,sheet,spot,halo,pulse,sparkle,track,cover,foley} from './stage.ts'
import {core as size} from '../../september/streamlines.ts'
import {again,emptied} from '../../overture/kept.ts'
import {WhirlCard} from './whirlcard.ts'

// The hottest lamps flash as small stars. They are always drawn here.
const shining=.942
function lamps(){
  const m=openingFlow(),inverse=inverseClock(m)
  const stamp=(color:string)=>{
    const g=sheet(42,42)
    spot(g,21,21,21,21,'#fffceb',color+'d8',color+'5c',color+'16',color+'00')
    return g.canvas
  }
  const seeds=Array.from({length:7200},(_,i)=>{
    const p=mote(i)
    // Where on the ruler it goes: one of 193 lines, every twelfth of them longer.
    const line=Math.round(rand(i*711+25)*192)
    return {...p,shine:p.heat**19,fire:p.heat**57,stagger:rand(i*301+132),px:(line/192-.5)*744,py:(p.seed-.5)*(line%12===0?77:15)}
  })
  function travel(n:number,t:number){
    const s=sat(t)*256,i=Math.min(255,Math.floor(s)),k=n*257+i
    return mix(inverse[k],inverse[k+1],s-i)
  }
  return {m,inverse,seeds,stars:seeds.filter(s=>s.fire>shining),travel,gold:stamp('#ffd678'),amber:stamp('#ff963e')}
}
let field:ReturnType<typeof lamps>|undefined
// By the graphics card where there is one, otherwise by the code below, which also draws until
// the card has everything. That is prepared in small steps, one a picture.
let card:WhirlCard|null|undefined,building:Generator<void>|undefined
export function prepareWhirl(){
  if(!field){field=lamps();return}
  if(card===undefined){
    card=WhirlCard.make()??null
    // Right after a stop the browser may refuse.
    if(!card)again(()=>{card=undefined})
    building=card?.build(field.m,field.inverse,field.seeds,[field.gold,field.amber])
  }else if(building?.next().done)building=undefined
}
export function releaseWhirl(){card?.dispose();field=card=building=undefined}
emptied(releaseWhirl)

// Use the same 3D camera and position as the spire in the film. Pull
// forward along this ray, allowing the tip to move down into the shot.
export function flight(w:number,h:number,t:number){
  // The camera and skiff kept moving over the city during the coda.
  // Project the beacon at the feature's actual exposure, including it.
  const v=view(w,h),time=stageTime(presentation(t)-at.riemann)
  const [u,b]=flyby(time,v).pixel(beacon)
  const fx=u*v.q,fy=b*v.q
  const {x,y,k}=focus(w,h),intro=ease(271.06,273.62,t)
  const cx=mix(fx,x,intro),cy=mix(fy,y,intro)
  const zoom=Math.max(1,cy/fy,cx/fx,5.58**intro)
  return {x:cx,y:cy,dx:cx-fx*zoom,dy:cy-fy*zoom,k,zoom}
}

export function night(c:C,w:number,h:number,t:number,a:Art){
  const {x,y,k}=focus(w,h)
  c.save()
  const s=1.11+.0047*(t-273.6)
  c.translate(x,y);c.scale(s,s);c.translate(-x,-y)
  cover(c,a.sidereal,w,h,.74,.41)
  c.fillStyle='#020e21a6';c.fillRect(0,0,w,h)
  c.restore()
  // Keep depth and direction as the dense galaxy yields to the ruler.
  c.save()
  c.globalCompositeOperation='screen'
  const depth=c.globalAlpha
  for(let i=0;i<214;i++){
    const d=rand(i*23+2),e=rand(i*17+9)
    const r=(.48+.63*d+e*e*2.1)*k
    const x1=w*rand(i*33+3)+(t-278)*d*5*k,y1=rand(i*7+5)*h-(t-278)*d*d*6*k
    c.globalAlpha=depth*(.4+.32*Math.sin(i+t*(.32+d)))*(.46+.54*d)
    if(i%5===0)halo(c,x1,y1,r*6,r*6,i%3===0?'gold':'white')
    sparkle(c,x1,y1,r*1.26,.14*i)
  }
  c.restore()
}

export function whirl(c:C,w:number,h:number,t:number){
  const {x,y,k}=flight(w,h,t)
  const age=t-foley.spire
  const turns=t-274.34
  const core=ease(275.39,277.56,t)
  const tau=Math.max(.003,1-.996*core**1.72)
  const pose:FlowPose={
    clock:6+.39*turns+.024*turns*turns+.44*core**2,
    tilt:.351+.127*(1-ease(272,274.68,t))-.08*Math.sin(turns*1.47),
    azimuth:.32+turns*.551+turns*turns*.052,perspective:.17,
    reveal:1.5,tau,power:1
  }
  const radius=k*track(t,[[272,0],[272.37,46,351],[273.4,709,415],[274.7,846,30],[275.73,870,60],[277.1,1012,25],[278.45,1030]])
  const diam=radius*Math.sqrt(tau)
  const heat=pulse(t,foley.throat+.66,.24)
  const flare=pulse(t,foley.spire,.186)+heat*.53
  const exit=ease(277.14,278.4,t)
  c.save()
  c.globalCompositeOperation='lighter'
  c.lineCap='round'
  const gain=c.globalAlpha
  c.globalAlpha=flare*.7*gain
  halo(c,x,y,k*300,k*299)
  halo(c,x,y,k*588,k*27)
  sparkle(c,x,y,k*96,-age*.388)
  const coverage=gain*ease(272.168,272.57,t)
  if(coverage===0){c.restore();return}
  c.globalAlpha=gain*(.118+.073*core)
  halo(c,x,y,diam*.53,diam*.45)
  // While the whirl comes up, thousands of its lamps are too faint to change a
  // single tone. They cost the same as the others.
  const faint=coverage<gain?.5/255:0
  const {m,seeds,stars,travel,gold,amber}=field??=lamps()
  const project=projector(m,pose)
  const own=card?.ready&&!card.lost?card:undefined
  if(own){
    const {width,height,angle}=size(tau)
    own.draw(c,{...pose,wide:width/diameter,high:height/diameter,angle,x,y,radius,k,diam,coverage,core,exit,faint,since:t-277.08,until:foley.ruler+.49-277.08})
  }
  // Light adds up in any order. Safari is quicker with all the lamps first
  // and all the trails after them than with the two by turns.
  const trails:(()=>void)[]=[]
  // Chrome takes thousands of lamps in several passes and does not say where one ends.
  let many=0
  const often=()=>{if(++many%200===0)whole(c)}
  for(const s of own?stars:seeds){
    const life=(s.start+pose.clock/s.speed)%1
    const pos=travel(s.n,life)
    const q=project(s.n,pos,s.shift)
    const spread=ease(277.08+s.stagger*.26,foley.ruler+.49+s.stagger*.22,t)
    const lit=mix(ease(0,.032,pos)*(1-ease(.91,1,pos)),.56,spread)
    if(lit<.015)continue
    // The swirling motes separate into the exact future graduations.
    // The near particles travel farther than the far ones.
    const X=x+mix(radius*q.x,s.px*k,spread),Y=y+mix(-radius*q.y,s.py*k,spread)
    const front=sat(.5-q.z*1.53/Math.sqrt(tau))
    const pow=coverage*lit*(.24+.77*front)*(1.07+.18*core)*(1-.86*exit)
    const hot=q.r/Math.sqrt(tau)+.1*(s.hue-.5)<.232
    const flash=.39+.61*(.5+.5*Math.cos(pose.clock*34+s.seed*730))**3
    const r=diam*(.00163+.00245*s.heat+.005*s.shine+.0089*s.fire*flash)+spread*k*3
    const width=Math.max(.85,r*.767)
    const lamp=sat(pow*Math.min(1,r*.49)*(.26+.55*s.heat))
    c.globalAlpha=lamp
    if(!own&&lamp>=faint)c.drawImage(hot?gold:amber,X-width,Y-width,2*width,2*width)
    often()
    if(s.fire>shining&&flash>.6)sparkle(c,X,Y,r*flash*.76,.21*t+s.shift)
    if(own||!s.exposure||spread>.87||diam<18)continue
    const pen=diam*(.00085+.00188*s.shine)
    const trail=sat(pow*(1-spread)*Math.min(1,pen)*(.306+.439*s.shine))
    trails.push(()=>{
      if(trail<faint)return
      c.strokeStyle=hot?'#ffd382':'#ff9a42'
      c.lineWidth=Math.max(.64,pen)
      c.globalAlpha=trail
      c.beginPath();c.moveTo(X,Y)
      for(let j=1;j<=12;j++){
        const shift=s.exposure*j/(10*s.speed)
        if(shift>=life)break
        const u=travel(s.n,life-shift)
        const q=project(s.n,u,s.shift)
        const X2=x+mix(radius*q.x,s.px*k,spread),Y2=y+mix(-radius*q.y,s.py*k,spread)
        c.lineTo(X2,Y2)
        if(j%4===0){
          c.stroke();c.beginPath();c.moveTo(X2,Y2)
          if(c.globalAlpha*.53<faint)break
          c.globalAlpha*=.53
        }
      }
      c.stroke()
    })
  }
  for(const draw of trails){draw();often()}
  c.restore()
  whole(c)
}
