// Send actual positions and times to the October recording session. The
// shutters, manuscript count and ribbons each play once per performance.
import {prompt,replies,transit} from '../src/october/sky/aurora.ts'
import {scan,charges} from '../src/october/sky/payload.ts'
import {papers} from '../src/october/catalogue.ts'
import {ignition} from '../src/october/light.ts'
import {bindings,annotated,axis,release,pull,leave} from '../src/october/bindings.ts'
import {change,landing,coverRest,leaves} from '../src/october/folio.ts'
import {departure,edgeOn} from '../src/october/leaf.ts'
import {ignite,linked} from '../src/october/resonance.ts'
import {answer,timeFor,pennant} from '../src/october/ribbons.ts'
import {coverTurn,recall,returnCue} from '../src/october/recall.ts'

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
process.stdout.write(JSON.stringify({
  returns,coverTurn,scan,charges,prompt,replies,transit,
  manuscript:times(papers.filter(p=>p.hero).map(p=>[p.release,p.burst.x])),
  lift:times(papers.filter(p=>!p.hero).map(p=>[p.release,p.start.x])),
  count:times(papers.map(p=>[ignition(p),p.slot.x])),
  flares:times(bindings.filter(linked)
    .map(v=>[ignite(v),v.x-axis])),
  release,answer,pull,departure,edgeOn,leave,change,landing,coverRest,leaves,
  wave:times(bindings.filter(v=>v.range>88&&v.range<1598).map(v=>[v.arrival,v.x-axis])),
  silk:times(silk)
}))
