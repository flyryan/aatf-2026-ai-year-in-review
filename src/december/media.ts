import {plates as strips,spares} from '../astra/plates.ts'
import {plates as pages} from '../opus/plates.ts'
import {assets} from '../overture/paint.ts'
import {ahead} from '../overture/plates.ts'
import {guard} from '../overture/kept.ts'
import {discard,lose,recover} from './layers.ts'
import type {Art} from './stage.ts'
import {hidden,shown} from './rollcall.ts'
import {outside} from './locks.ts'
import {seen} from './lineside.ts'
import {cues as story} from './strait.ts'
import {type Id,at,near,fade,slicing,end} from './timing.ts'

export const paintings=['archive','hearing','universe','coast','cafe','study','torus',
  'robotaxi','robotaxi-nose','robotaxi-wheel'] as const
export {strips,spares,pages}
// These stories came later and keep their art in a folder of their own. A name
// added here is loaded, waited for and shipped like every other plate.
export const late={oversight:['night-desk','wastebasket','researcher'],locks:['lock-pins','lock-front','lock-close','lock-old','lock-roof','lock-barrel','lock-rail'],vote:['chamber','chamber-light','quay','quay-light','bezel'],metr:['watchman','guard-desk','archway','paving','riser'],thousands:[],slowdown:['cab-night','cab-right','cab-middle','cab-left','cab-ember','strait-desk','strait','strait-ink','strait-checker']} as const satisfies Record<string,readonly string[]>
export const latest=Object.entries<readonly string[]>(late).flatMap(([id,names])=>names.map(n=>'december/'+id+'/'+n))
export const listens=['Music.flac','Places.flac'] as const
// Claude's film borrows Skunky from the opening and his resting paw from
// May. Its two typefaces appear nowhere else, so they load with its art.
// Its credit is set in Work.
export const folio=[...assets,'cheek',...pages] as const
export const faces=['700 40px Caveat','500 40px Newsreader','600 40px Work'] as const
// Whether these pictures are there for his film, alone or with the station's.
export const typeset=(names:readonly string[])=>folio.every(k=>names.includes(k))

export const groups={
  'november/finale':['lab'],
  'november/workshop':['drafting-table','diode-mat'],
  august:['earth'],
  december:paintings,
  'december/oversight':late.oversight,
  'december/locks':late.locks,
  'december/vote':late.vote,
  'december/metr':late.metr,
  'december/thousands':late.thousands,
  'december/slowdown':late.slowdown,
  riemann:['sidereal'],
  overture:assets,
  astra:strips,
  opus:pages,
  may:['cheek'],
  february:['stage','case','postcard'],
  june:['chip','engine','coach','concourse']
} as const
const insert=[...assets,...strips]
const station=['engine','coach','concourse'] as const
// The incoming picture starts ahead of its caption. A seek into that
// overlap needs BOTH sets, including the lamp coming out of Waymo.
const exposures:[Id,readonly string[],number?][]=[
  ['memory',['lab']],
  ['orbit',['earth']],
  ['hearing',['hearing','drafting-table']],
  ['grids',['drafting-table']],
  ['qwen',['study','earth',...assets]],
  ['locks',[...late.locks,...assets]],
  ['edit',['study',...assets]],
  ['planet',['sidereal','universe']],
  ['waymo',['coast','robotaxi','robotaxi-nose','robotaxi-wheel']],
  ['astra',insert,.5],
  ['scanner',[...insert,'archive']],
  ['constants',['diode-mat']],
  ['jalapeno',['diode-mat','chip']],
  ['lyria',['stage','case','postcard']],
  ['agents',['sidereal']],
  ['espresso',['cafe']],
  ['grants',['lab','sidereal']],
  // One move of the camera goes from the laboratory into the study.
  ['oversight',['drafting-table',...late.oversight],.5],
  ['bsd',['archive','torus']],
  ['wedding',['diode-mat','sidereal','chip']],
  ['opus',folio,0],
  ['pretraining',station,0],
  ['voyager',['concourse','universe']],
  ['cosmos',['universe']],
  ['vote',['universe',...late.vote]],
  ['metr',['sidereal',...late.metr]],
  ['thousands',['sidereal',...late.thousands]],
  ['slowdown',['torus','lock-old','lock-pins',...late.slowdown]]
]
// The station folds up at the end of Claude's film, out of its own art.
export const folds=1.6
export const stock=exposures.flatMap(([id,names,margin=.275],i)=>{
  const t=at[id]
  if(!i)return [{start:0,names}]
  // Claude's film has a hard cut on either side. A jump to one shot
  // never waits for the other's plates.
  if(!margin)return [...id==='pretraining'?[{start:t-folds,names:[...folio,...station]}]:[],{start:t-near,names}]
  return [{start:t-margin,names:[...new Set([...exposures[i-1][1],...names])]},
    {start:t+margin,names}]
})

// An iPad needs the time of several frames to unpack a large picture. These
// are unpacked before the frame that needs them: at most those of the scene on
// screen and the next. The browser would hold the same ones, only later.
export function unpack(a:Art){
  // The layers are not files: after a loss Skunky is cut again, as soon as he can be.
  guard(lose,recover)
  const update=ahead([
    // When Skunky is cut, the locks are next. Their sheets are painted from the first two.
    [at.locks-1.1,at.locks-1,a['lock-pins'],a['lock-roof']],
    [at.locks-.4,at.locks+outside,a['lock-old'],a['lock-close'],a['lock-barrel']],
    [at.locks-.1,at.edit+.16,a['lock-front'],a['lock-rail']],
    [at.locks+8.7,at.edit+.16,a['lock-close'],a['lock-old']],
    [at.qwen+slicing,at.qwen+slicing+.8,a.studio,a.tail,a.torso,a.head,a.arm],
    [at.planet-fade.planet,at.waymo+fade.waymo,a.sidereal,a.universe],
    [at.lyria-fade.lyria,at.agents+fade.agents,a.stage,a.case,a.postcard],
    [at.oversight-.3,at.resignation+.8,...late.oversight.map(n=>a[n])],
    [at.oversight-.3,at.bsd+.19,a['drafting-table']],
    // The third arch keeps the glass to the end of its scene.
    [at.bsd-.19,at.wedding+fade.wedding,a.archive,a.torus],
    [at.wedding-fade.wedding,at.opus,a.sidereal,a.chip],
    // The House, then the quay: neither is there for longer than it is seen.
    [at.vote,at.vote+hidden+.05,a.bezel,a.chamber,a['chamber-light']],
    [at.vote+shown,at.metr,a.quay,a['quay-light']],
    // The street waits until the chamber is gone. Its stones come first: they are cut before it begins.
    [at.vote+hidden+3.1,at.thousands+.2,a.paving,a.riser,a['guard-desk'],a.watchman,a.archway],
    [at.vote+hidden+4.55,at.slowdown+.2,a.sidereal],
    // What stands by the track is there only while we come towards it.
    [at.slowdown+seen.glass[0],at.slowdown+seen.glass[1],a.torus],
    [at.slowdown+seen.gate[0],at.slowdown+seen.gate[1],a['lock-old'],a['lock-pins']],
    // The desk goes when the strait is there, and the strait when the train is back.
    [at.slowdown+story.fills-.2,at.slowdown+story.sinks[1]+.3,a['strait-desk'],a['strait-ink']],
    [at.slowdown+story.sinks[0],at.slowdown+story.back,a.strait,a['strait-checker']],
    [at.slowdown-.2,end+12,...late.slowdown.filter(n=>n.startsWith('cab')).map(n=>a[n])]
  ])
  return (t:number)=>{
    if(t<at.qwen||t>=at.planet+fade.planet)discard()
    update(t)
  }
}
