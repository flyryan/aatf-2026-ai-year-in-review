// What people may want to see again and Sources has no story for: the two films inside
// December, the turn of the year, and the pieces of "How this film was made". Their seconds
// come from the timing that draws them, so they move with the film. A new station has to be
// named here, or the page won't build.
import type {StationId} from '../ending/timing.ts'
import type {Part} from '../overture/places.ts'

const pieces:Record<StationId,string>={
  open:'How this film was made',
  snow:'How Skunky learned to type',
  music:'From synthesized to recorded instruments',
  swirl:'The swirl of city lights',
  pool:'The camera through the pool',
  films:'Two films by two AIs',
  lamp:'The lamp and the pressed word',
  year:'Fifteen days of work',
  names:'Credits',
  dawn:'New Year’s morning'
}
export interface Guests{astra:number,opus:number}
interface Ending{ending:number,landing:number,whole:number,station:Record<StationId,number>}
// `lead` is the rewind before the opening, `extra` what follows December in this release.
export function parts(lead:number,extra:number,{ending,landing,whole,station}:Ending,guests:Guests):Part[]{
  const list:Part[]=[
    {at:lead+guests.astra,film:'Astra’s film, “The City That Answered”',sized:true},
    {at:lead+guests.opus,film:'Claude’s film, “Fourteen Lines”'}
  ]
  if(lead)list.push({at:0,name:'Previously: AATF’s 2025 review'},{at:lead,name:'2026 begins'})
  if(extra)list.push({at:lead+ending,name:'The year turns to 2027'})
  // A release can end with the year.
  if(ending+extra>=whole-1e-6)for(const [id,from] of Object.entries(station))list.push({at:lead+ending+landing+from,name:pieces[id as StationId]})
  return list
}
