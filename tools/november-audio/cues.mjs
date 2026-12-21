// Sample the player directly so a different width, duration or easing
// doesn't leave old sound effects behind on the previous positions.
import {pathToFileURL} from 'node:url'
import {ease} from '../../src/overture/paint.ts'
import {stageTime,shots,end} from '../../src/november/timing.ts'
import {hits, elapsed, pending} from '../../src/november/workshop/timing.ts'
import {pose, trace} from '../../src/november/workshop/speaker.ts'
import {falling} from '../../src/november/workshop/review.ts'
import {chase} from '../../src/november/workshop/prototypes.ts'
import {autograph} from '../../src/november/workshop/pledge.ts'
import {practice} from '../../src/november/workshop/laboratory.ts'
import {beltX,packing,release} from '../../src/november/workshop/conveyor.ts'
import {paperwork,opening} from '../../src/november/workshop/brief.ts'
import {flight as aircraft} from '../../src/november/workshop/routes.ts'
import {hit} from '../../src/november/crossing/timing.ts'
import {lensOfGlass, sailPhase} from '../../src/november/crossing/mill.ts'
import {tilePose} from '../../src/november/crossing/elements.ts'
import {plateMotion} from '../../src/november/crossing/office.ts'
import {hammer,ticket} from '../../src/november/crossing/exchange.ts'
import {span} from '../../src/november/finale/horizon.ts'
import {flux} from '../../src/november/finale/star.ts'
import {orbitPoint,satellite} from '../../src/november/finale/orbit.ts'
import {compact} from '../../src/november/finale/proof.ts'
import {consumption,rpm} from '../../src/november/finale/instrument.ts'
import {lampPoint,linkHits} from '../../src/november/finale/link.ts'
import {viewOfCourse} from '../../src/november/finale/course.ts'
import {landing} from '../../src/november/finale/delivery.ts'
import {turnAt,turnRows} from '../../src/november/finale/calendar.ts'
import {labMotion} from '../../src/november/finale/lab.ts'
import flight from '../../art/november/flight.json' with {type:'json'}

// Find the instant the moving counter reaches an integer, including
// numbers crossed between frames at the fastest point of the sweep.
function reaches([left,right], fn, n) {
  if (!(fn(left)<=n && fn(right)>=n)) {
    throw Error('No crossing of '+n+' from '+left+' to '+right)
  }
  for (let i=0;i<32;i++) {
    const mid=(left+right)/2
    if (fn(mid)<n) left=mid
    else right=mid
  }
  return right
}
const collect=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function samples(a,b,fn) {
  const count=Math.ceil((b-a)*120)
  return collect(count+1,i=>fn(a+i*(b-a)/count))
}

export function picture() {
  const hands=Object.fromEntries(['september','november'].map(which=>{
    const range=hits[which], hours=t=>elapsed(t)[which]
    const step=which==='september'?24:1
    return [which,collect(Math.round(hours(range[1])/step),i=>reaches(range,hours,(i+1)*step))]
  }))
  return {
    // Keep the original motion, contact times and per-shot audio seeds.
    // The mixer adds both desks, the city extension and the link later.
    stage:{
      duration:stageTime(end),
      shots:Object.fromEntries(shots.map(s=>[s.id,stageTime(s.start)]))
    },
    work:{
      ...hits, hands,
      tray:collect(13,i=>reaches([7,14],t=>falling(t,i).u,.976)),
      proposal:collect(pending(hits.queue[1]),i=>reaches(hits.queue,pending,i+1)),
      case:samples(...hits.flip,t=>pose(t).spin),
      copper:samples(...hits.trace,t=>trace(ease(...hits.trace,t))),
      leaps:hits.chase.map(at=>samples(at+.04,at+.29,t=>chase(t).point)),
      ink:samples(...hits.pen,t=>{
        const {x,y,contact}=autograph(t)
        if(!contact) throw Error('Pen lifted during a stroke')
        return [x,y]
      }),
      lifts:hits.examples.map(at=>samples(at,at+.424,t=>practice(t).wrist)),
      release,
      belt:samples(hits.match,hits.match+4.92,beltX),
      carry:samples(hits.match,release,t=>packing(t).wrist),
      open:samples(release,release+.216,t=>[packing(t).gap]),
      retractEnd:46.38,
      retract:samples(release,46.38,t=>{
        const {wrist,space}=packing(t)
        return space(wrist)
      }),
      plans:collect(3,i=>reaches([46.9,48.5],t=>paperwork(t,i).u,1)),
      cover:samples(51.77,hits.fold,t=>opening(t).lift),
      plane:samples(54,hits.flyby+.61,t=>aircraft(t).pos)
    },
    crossing:{
      ...hit,
      rack:[hit.hydrogen,hit.neon].map((stop,i)=>samples(stop-1.41,stop,t=>{
        const {x,y,lift}=tilePose(t,2+i,1920,1080)
        return [x,y,lift]
      })),
      reach:samples(hit.unlatch-.98,hit.unlatch-.062,t=>[plateMotion(t).reach]),
      retreat:samples(hit.reseat+.15,hit.reseat+.88,t=>[plateMotion(t).reach]),
      lift:samples(hit.unlatch,hit.clear,t=>plateMotion(t).lift),
      lower:samples(hit.lowerAt,hit.reseat,t=>plateMotion(t).lift),
      marble:samples(hit.roll,hit.land,t=>{
        const {x,y}=lensOfGlass(1920,1080,t)
        return [x/1920,y/1080]
      }),
      sails:samples(0,5.89,sailPhase),
      turn:hit.land+reaches([0,5.89],sailPhase,sailPhase(0)+Math.PI*2),
      spindle:hit.land+5.099,
      ticket:samples(hit.ticker-.34,hit.ticker+2,t=>ticket(t).feed),
      hammer:samples(hit.bell-.58,hit.bell,hammer)
    },
    link:{...linkHits,x:linkHits.lamps.map((_,i)=>lampPoint(i)[0])},
    flight:{
      ...flight,
      pages:samples(...flight.compact,compact),
      gauge:samples(flight.requests[0]-.18,flight.rest,consumption),
      turntable:samples(flight.spin-.39,314.17,rpm),
      order:flight.pizzas.map((at,i)=>landing(i,at).x),
      dates:flight.months.map(at=>samples(at-.584,at,t=>{
        // The old leaf is invisible on the arrival frame. Keep its
        // last position, before turnAt switches to the new leaf.
        const {u}=turnAt(Math.min(t,at-1e-6))
        const {y,z}=turnRows(u).at(-1)
        return [y,z]
      })),
      arm:samples(333.88,340.74,t=>{
        const {joint,wrist}=labMotion(t)
        return [...wrist,...joint]
      }),
      wells:flight.droplets.map(t=>labMotion(t).tip[0]),
      green:samples(flight.strike,flight.cup,t=>{
        const {b,project}=viewOfCourse(t)
        const {p,s}=project(b.x,b.y,b.z)
        return [b.rolling,p[0],s]
      }),
      flux:samples(flight.star,flight.together,flux),
      antenna:flight.haiku.map(at=>satellite(at).x),
      // Follow one point on each of the nine orbits as the moving
      // dots straighten into rows. The closest passes are the loudest.
      bands:collect(9,ring=>{
        const a=flight.orbits[0]+ring*.319
        return {a,points:samples(a,flight.lines,t=>{
          const {x,z,depth}=orbitPoint(t,ring,0)
          return [x,z,depth]
        })}
      }),
      carriage:flight.doubles.map((stop,i)=>{
        const start=stop-.8, initial=2**i
        const teeth=(span(stop)-span(start))*78.5/55*18/(2*Math.PI)
        return {
          scale:samples(start,stop,span),
          pins:collect(Math.floor(teeth),k=>reaches([start,stop],span,initial*(1+(k+1)/teeth)))
        }
      })
    }
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  process.stdout.write(JSON.stringify(picture()))
}
