import {plates as strips,spares} from '../astra/plates.ts'
import {plates as pages} from '../opus/plates.ts'
import {assets} from '../overture/paint.ts'
import {type Id,at,near} from './timing.ts'

export const paintings=['archive','hearing','universe','coast','cafe','study','torus',
  'robotaxi','robotaxi-nose','robotaxi-wheel'] as const
export {strips,spares,pages}
export const listens=['Music.flac','Places.flac'] as const
// Claude's film borrows Skunky from the opening and his resting paw from
// May. Its two typefaces appear nowhere else, so they load with its art.
// Its credit is set in Work.
export const folio=[...assets,'cheek',...pages] as const
export const faces=['700 40px Caveat','500 40px Newsreader','600 40px Work'] as const

export const groups={
  'november/finale':['lab'],
  'november/workshop':['drafting-table','diode-mat'],
  august:['earth'],
  december:paintings,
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
  ['oversight',['drafting-table']],
  ['bsd',['archive','torus']],
  ['wedding',['diode-mat','sidereal','chip']],
  ['opus',folio,0],
  ['pretraining',station,0],
  ['voyager',['concourse','universe']],
  ['cosmos',['universe']]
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
