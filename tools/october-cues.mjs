// Send actual positions and times to the October recording session. The
// shutters, manuscript count and ribbons each play once per performance.
import {prompt,replies,transit} from '../src/october/sky/aurora.ts'
import {scan,charges} from '../src/october/sky/payload.ts'
import {markTime} from '../src/october/sky/pencil.ts'
import {pulled,seated} from '../src/october/sky/catalog.ts'
import {agent,asked,answered,bounces,domes,drops,folded,hit,loose,passes,passLength,rest,screw,screws,sentry} from '../src/october/sky/watch.ts'
import {specimen} from '../src/october/orbit.ts'
import {catchlight} from '../src/october/glass.ts'
import {toss,agreement} from '../src/october/diorama.ts'
import {papers,manuscript} from '../src/october/catalogue.ts'
import {crane} from '../src/october/cupola.ts'
import {openAt,clearAt} from '../src/october/iris.ts'
import {seals,spark} from '../src/october/august.ts'
import {closing,remaining,span,bound,shutterTime} from '../src/october/observatory.ts'
import {elapsed,hours,turnover} from '../src/october/chronometer.ts'
import {contact,tiles,gauge} from '../src/october/tiling.ts'
import {recognize} from '../src/october/witness.ts'
import {conjunction} from '../src/october/moon.ts'
import {primes,reaches,lamp} from '../src/october/measure.ts'
import {strokes,settle,writingAt} from '../src/october/people/signatures.ts'
import {ignition} from '../src/october/light.ts'
import {bindings,annotated,axis,release,pull,leave} from '../src/october/bindings.ts'
import {change,landing,coverRest,leaves} from '../src/october/folio.ts'
import {departure,edgeOn,delay} from '../src/october/leaf.ts'
import {ignite,linked} from '../src/october/resonance.ts'
import {answer,timeFor,pennant} from '../src/october/ribbons.ts'
import {coverTurn,recall,returnCue,strike,revise} from '../src/october/recall.ts'
import {keystrokes,feeds} from '../src/october/filing.ts'

const returns=[0,1,2].map(i=>{
  const {ink,seal,fall,arrive}=returnCue(i)
  const path=Array.from({length:17},(_,j)=>recall(i,fall+(arrive-fall)*j/16).x)
  return {ink,seal,fall,arrive,path}
})

// Track the free end for a second as the silk unfurls and turns over.
// The tip changes speed a second time on its way back to the leather.
const silk=annotated.map(({x,index})=>{
  const at=timeFor(index)
  const path=Array.from({length:41},(_,j)=>{
    const p=pennant(index,at+j/40,1)
    return [p.x-axis,p.y,p.twist]
  })
  return [at,x-axis,path]
})

const times=rows=>rows.sort((a,b)=>a[0]-b[0])
const follow=(from,to,f)=>Array.from({length:1+Math.round(100*(to-from))},(_,i)=>
  f(Math.min(to,from+i/100)))
const wings=follow(5,11.64,t=>{
  const {x,Z,phase}=specimen(t)
  return [x,Z,phase]
})
// The agent's wings, the falling hardware and the light passing below.
const across=x=>.382+x/407
const monitor={passes,passLength,domes:domes.map(([x])=>across(x)),swing:screws[2].at,loose,hit,rest,
  asked,answered,folded,pulled,seated,bounces:bounces.map(([at,dt])=>at+dt),
  screws:screws.map(({at,x},i)=>({at,x:across(x),clip:drops[i].clip,land:drops[i].land,rest:across(screw(i,60).x)})),
  roll:follow(hit,rest,t=>across(sentry(t).x)),
  wings:follow(53.7,62.5,t=>{
    const {x,scale,fly}=agent(t)
    return [across(x),scale,fly.phase]
  })}
const gleams=[5.26,7.91,9.76].map(t=>[t,catchlight(t)[0]])
const flip=follow(180.8,182.45,t=>{
  const {x,cos,rise}=toss(t)
  return [x,cos,rise]
})
const lights=seals.map(s=>[s.inked,s.rise,s.arrive,follow(s.rise,s.arrive,t=>
  (spark(crane(16,9,t),s,t)[0]-8)/8)])
const pen=strokes.map(({start,end})=>[start,end,follow(start,end,t=>writingAt(t).tip)])
const hoursPath=follow(hours[0],hours.at(-1),elapsed)
const compass=follow(56.77,contact,t=>gauge(t).a)
const wave=Array.from({length:105},(_,i)=>{
  const t=32.64+i*.05,cam=crane(16,9,t)
  return {t,cam,eye:cam.unproject(cam.cx,cam.cy,0)}
})
const crest=times(papers.filter(p=>!p.hero).map(p=>{
  // The nearest pass of each page in the moving breaker.
  let near=Infinity,at=34,x=0
  for(const {eye,t,cam} of wave){
    const q=manuscript(p,t)
    const d=Math.hypot(q.x-eye.x,q.y-eye.y,q.z-eye.z)
    if(d<near){near=d;at=t;x=(cam.project(q.x,q.y,q.z).x-8)/8}
  }
  return [at,x,near]
}))
process.stdout.write(JSON.stringify({
  keystrokes:keystrokes.map(({at,x})=>[at,(x-500)/500]),feeds,
  returns,coverTurn,scan,charges,wings,gleams,lights,closing,remaining,prompt,replies,transit,pen,settle,strike,revise,
  flip,dial:follow(187.57,189.48,agreement),
  monitor,ticks:Array.from({length:50},(_,i)=>markTime(i)),
  primeLights:primes.map(n=>[reaches(n),lamp(reaches(n))[0]/301]),
  bound:follow(84,closing,t=>2*bound(shutterTime(t))/span),
  openAt,clearAt,hours,hoursPath,turnover,contact,compass,recognize,conjunction,crest,
  enamel:times(tiles.map(tile=>[tile.arrival,tile.x])),
  escape:times(papers.map(p=>[p.leave,p.slot.x])),
  manuscript:times(papers.filter(p=>p.hero).map(p=>[p.release,p.start.x])),
  lift:times(papers.filter(p=>!p.hero).map(p=>[p.release,p.start.x])),
  count:times(papers.map(p=>[ignition(p),p.slot.x])),
  flares:times(bindings.filter(linked)
    .map(v=>[ignite(v),v.x-axis])),
  release,answer,pull,departure:departure+delay,edgeOn:edgeOn+delay,leave,change,landing,coverRest,leaves,
  wave:times(bindings.filter(v=>v.range>88&&v.range<1598).map(v=>[v.arrival,v.x-axis])),
  silk:times(silk)
}))
