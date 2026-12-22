import {plates as strips,spares} from '../astra/plates.ts'
import {assets} from '../overture/paint.ts'
import {type Id,at} from './timing.ts'

export const paintings=['archive','hearing','universe','coast','cafe','study','torus',
  'robotaxi','robotaxi-nose','robotaxi-wheel'] as const
export {strips,spares}
export const listens=['Music.flac','Places.flac'] as const

export const groups={
  'november/finale':['lab'],
  'november/workshop':['drafting-table','diode-mat'],
  august:['earth'],
  december:paintings,
  riemann:['sidereal'],
  overture:assets,
  astra:strips,
  february:['stage','case','postcard'],
  june:['chip','engine','coach','concourse']
} as const
const insert=[...assets,...strips]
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
  ['pretraining',['engine','coach','concourse']],
  ['voyager',['concourse','universe']],
  ['cosmos',['universe']]
]
export const stock=exposures.flatMap(([id,names,margin=.275],i)=>{
  const t=at[id]
  if(!i)return [{start:0,names}]
  return [{start:t-margin,names:[...new Set([...exposures[i-1][1],...names])]},
    {start:t+margin,names}]
})
