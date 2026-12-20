// Sound editing list. Read the times and stereo positions directly
// from the same scene functions that drive the two layouts in the player.
import {fileURLToPath} from 'node:url'
import {view} from '../src/riemann/light.ts'
import {dialCamera,days,years,illuminated,beacons,needleY,readStart,readEnd} from '../src/riemann/ephemeris.ts'
import {engage,release,scales,durationDrum,dayEnd,rewindAngle,travel,sparks,trajectory,twinkle} from '../src/riemann/rewind.ts'
import {stageTime} from '../src/riemann/interview.ts'
import {leave,receive} from '../src/riemann/catch.ts'
import {shut} from '../src/riemann/observatory.ts'
import {position,wingCycle} from '../src/riemann/choreography.ts'
import {project} from '../src/riemann/origami.ts'
import {catchLight,releaseLight} from '../src/riemann/orrery.ts'
import {shatter} from '../src/riemann/crystal.ts'
import {lattice,fileCount} from '../src/riemann/tracery.ts'
import {waves} from '../src/riemann/lightfield.ts'
import {lightsAt,primelights,avenues,flyby,road} from '../src/riemann/causeway.ts'
import {ignition,highCrossings,rings,slide,terraceEdge,climb} from '../src/riemann/viaduct.ts'
import {wake,elbowTime,send,cast,landing,reply} from '../src/riemann/filaments.ts'
import {impact,responders} from '../src/riemann/conduct.ts'
import {skimming,cycle} from '../src/riemann/flight.ts'

const v=view(1920,1080)
function first(a,b,test){
  if(!test(b)||test(a))throw new Error(`Missing cue between ${a} and ${b}`)
  for(let i=0;i<23;i++){
    const m=(a+b)/2
    if(test(m))b=m
    else a=m
  }
  return b
}
function wings(id,start,end,cadence,place){
  const phase=t=>cadence(id,t)/(2*Math.PI)
  const downs=[]
  // Fastest downstroke of the outer paper fold, slightly behind the elbow.
  for(let p=Math.ceil(phase(start)-.55)+.55;p<phase(end);p++){
    const t=first(start,end,q=>phase(q)>=p)
    downs.push({id,t,...place(t)})
  }
  return downs
}
function duet(id){
  return wings(id,50.85,id?64.76:63.14,wingCycle,t=>{
    const p=position(id,t)
    return {pan:Math.tanh(project(p)[0]*.71),z:p[2]}
  })
}
function chase(id){
  return wings(id,124.45,138.49,cycle,t=>{
    const p=flyby(t,v).world(skimming(id,t))
    return {pan:Math.tanh(2.31*(p.x/v.w-.5)),z:p.z}
  })
}
function hours(n){
  return Array.from({length:n},(_,j)=>first(35,stageTime(dayEnd),t=>illuminated(t,n)>j))
}
// Each star contributes one grain, at its brightest point clear of the rim.
function starlight(){
  const glow=[]
  for(const p of sparks){
    if(!p.star)continue
    let best=0,at,x
    for(let i=1;i<60*p.life;i++){
      const t=i/60,pos=trajectory(p,t)
      if(Math.hypot(pos.x,pos.y)<410)continue
      const light=twinkle(p,t)*pos.z*(1-t/p.life)
      if(light>best){best=light;at=p.delay+t;x=pos.x}
    }
    if(best)glow.push({at,pan:Math.tanh(x/560),weight:p.radius*best})
  }
  return glow
}
export function soundCues(){
  return {
    shut,leave,receive,catchLight,releaseLight,shatter,impact,wake,elbowTime,send,cast,landing,reply,rings:rings.map(r=>r.on),
    turn:first(42,44,t=>dialCamera(v,t).twist>=Math.PI/2),
    years:hours(years),days:hours(days),
    engage,release,starlight:starlight(),
    rotations:Array.from({length:Math.round((release-engage)*60)+1},(_,i)=>rewindAngle(engage+i/60)),
    rewind:scales.map(({start,end,from,to})=>Array.from({length:from-to},(_,i)=>
      first(start,end,s=>travel((s-start)/(end-start))*(from-to)>=i+1))),
    unitChanges:scales.slice(1).map(({name,start},i)=>first(scales[i].end,start,s=>{
      const {old,next,u}=durationDrum(s)
      return (u<.5?old:next).unit===name
    })),
    meridian:beacons.map(y=>first(readStart,readEnd,t=>needleY(t)>=y)),
    duet:[...duet(0),...duet(1)].sort((a,b)=>a.t-b.t),
    checks:[first(83,85,t=>waves(t).outbound>=0),first(89,90,t=>waves(t).inbound<=0)],
    primes:primelights.map(n=>({n,t:lightsAt(n)})),
    forks:avenues.map(a=>({start:ignition(a.at),end:a.arrival,top:a.arrival+climb,side:a.side})),
    crossings:highCrossings.map(s=>({start:slide(s,0),end:slide(s,terraceEdge)})),
    echoes:responders.map(({point,start})=>({start,side:Math.sign(point[0])})),
    arches:highCrossings.map(s=>first(126,135,t=>{
      const [x,,z]=flyby(t,v).camera
      // The crossbeams are at a slight diagonal to the road.
      return z<=-s-.118*(x-road(s)[0])
    })),
    chase:[...chase(0),...chase(1)].sort((a,b)=>a.t-b.t)
  }
}

// Each point contributes a little attack to one of the panes of glass.
// Seven float64s per light on stdout. Keep this out of the web player.
export function glassScore(){
  const {xyz,order,seed,heat}=lattice()
  const music=new Float64Array(7*fileCount)
  for(let i=0;i<fileCount;i++){
    const o=order[i],d=o+17*seed[i],a=i*7
    music[a]=first(72.16,80.83,t=>waves(t).reveal>=d)
    music[a+1]=first(83,87,t=>waves(t).outbound>=o)
    music[a+2]=first(87,90,t=>waves(t).inbound<=o)
    music[a+3]=xyz[3*i]
    music[a+4]=xyz[3*i+1]
    music[a+5]=heat[i]
    music[a+6]=seed[i]
  }
  return music
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv.includes('--glass'))process.stdout.write(Buffer.from(glassScore().buffer))
  else console.log(JSON.stringify(soundCues()))
}
