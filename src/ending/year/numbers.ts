import book from '../../../art/ending/year/windows.json' with {type:'json'}
import past from '../../previously/times.json' with {type:'json'}
import {length} from '../timing.ts'

// Every number that `year` and `names` show, in one place.
//
// The eight days: 24 hours each, from the first message on. How long the film was
// at the end of each of them, in seconds, up to the first full cut with its
// ending. This is history and stays as it is when stories are added later. The
// same goes for the city: it is built from the film of that cut, `film` seconds
// long, and from the ending that followed. Do not take the length of today's film.
export const made={
  film:1868,
  from:{day:16,minutes:13*60+57},
  until:{day:24,minutes:6*60+36},
  lengths:[169,498,673,1118,1204,1572,1868,2164]
} as const
// Work went on after that cut, until the release: it is announced on December 31, before
// 1:57 PM, and so inside the fifteenth day. If that date moves, this is the one place for it.
export const released={day:15,says:'Fifteen days'} as const
// How long the film is today, with the look back it begins with. Never typed in.
export const today=length+past.lead
export const days=made.lengths.length
export const minutes=Math.floor(made.lengths[days-1]/60)
export const long=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds)%60).padStart(2,'0')
// Minutes since the first midnight, `k` of the way through all eight days.
export const span=(made.until.day-made.from.day)*1440+made.until.minutes-made.from.minutes

// The windows of the city, counted: public/days/ has the covers, one window is
// one second of the film. To renew them, after tools/archive.mjs has fetched the
// new days:
//   node art/ending/year/windows.mjs   packs the covers again and counts them
// How many covers December has is counted here and nowhere else, from `days` in
// art/ending/year/windows.json. The score reads the same list.
// The six large covers in the first street are chosen by hand in city.ts (near),
// and cut by art/ending/year/near.mjs. There is room for 375 covers and for
// 1950 pictures of film and ending.
export const seconds:number=made.film
export const december=book.days.filter(d=>d.startsWith('12')).length
// After the film comes its ending, as it was in the first full cut: a picture for
// every four seconds. A tower has one window for every eight seconds.
export const each=8,apart=4
export const ending=Math.max(0,made.lengths[days-1]-seconds),pictures=Math.ceil(ending/apart),all=seconds+ending
// Which of these pictures a window shows. Those of a tower come in order. In the
// river four windows would show the same one, so the other three take pictures from
// elsewhere. A few hold sentences that the ending no longer has: their neighbours
// stand in for them.
const outdated=(k:number)=>k>=55&&k<=58?60:k>=67&&k<=69?66:k
export const picture=(second:number)=>{
  if(second<seconds)return second
  const j=second-seconds
  return seconds+outdated((Math.floor(j/apart)+j%apart*19)%pictures)
}
export const replaced=/* glsl */`
float current(float i){float k=i-${seconds}.;return k>54.5&&k<58.5?${seconds+60}.:k>66.5&&k<69.5?${seconds+66}.:i;}`
