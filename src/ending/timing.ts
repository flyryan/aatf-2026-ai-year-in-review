import {length as start} from '../december/timing.ts'

// The film's last news is over. Everything here follows one clock with
// December: 150 beats a minute. The credits breathe in half time.
export {start}
export const beat=.4,bar=3.2
export const landing=49.6
// In the order in which it all happened.
export const stations=[
  ['open',5],['snow',12],
  ['music',9],
  ['swirl',12],
  // Down the whirlpool
  ['pool',9],
  ['films',12],
  // His lamp and the pressed word
  ['lamp',20],
  ['year',11],['names',16],['dawn',6]
] as const
export type StationId=typeof stations[number][0]
export const at={} as Record<StationId,number>
export const lasts={} as Record<StationId,number>
let end=0
for(const [id,bars] of stations){at[id]=end;lasts[id]=bars*bar;end=Math.round((end+bars*bar)*10)/10}
export const credits=end
export const duration=landing+credits
export const length=start+duration
// Where a release may end: src/ending/release.json, docs/releases.md. The landing
// alone keeps its page open instead of following the line, so it needs longer.
export const alone=52.8
export const ends={december:0,landing:alone,credits:duration} as const
export type Ends=keyof typeof ends
