import {length as start} from '../december/timing.ts'

// The film's last news is over. Everything here follows one clock with
// December: 150 beats a minute. The credits breathe in half time.
export {start}
export const beat=.4,bar=3.2
export const landing=52.8
export const stations=[
  ['open',5],['snow',10],['pool',10],['swirl',8],['music',9],['films',9],['year',9],['names',12],['dawn',4]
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
export const alone=56
export const ends={december:0,landing:alone,credits:duration} as const
export type Ends=keyof typeof ends
