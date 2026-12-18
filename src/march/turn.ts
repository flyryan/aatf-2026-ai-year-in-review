import {type Performance,approachAt,bridgeTurn,crossingAt,crossingSeconds,distance,stop} from './route.ts'

export type Action='turn'|'release'
export type Move={action:Action,at:number}
// The same two moves can be made in either order. Waiting never counts as
// a move. Years and time zones do not enter the replay, just elapsed seconds.
export const solvedAt=(moves:Move[])=>{
  const release=moves.find(m=>m.action==='release')
  const turn=moves.find(m=>m.action==='turn')
  if(!release||!turn)return Infinity
  return Math.max(release.at+1.68,turn.at+1.08)+crossingSeconds
}
export function fromMoves(moves:Move[],t:number,low=false):Performance{
  const release=moves.find(m=>m.action==='release'&&m.at<=t)
  const rotate=moves.find(m=>m.action==='turn'&&m.at<=t)
  const finish=release&&rotate?solvedAt(moves):Infinity
  const turn=rotate?low?1:bridgeTurn(t-rotate.at):0
  const start=finish-crossingSeconds
  const travel=low?rotate&&release?distance:release?stop:0:
    t>=start?crossingAt(t-start):release?approachAt(t-release.at):0
  return {t:low?1.41:t,travel,turn,finish:low?(release&&rotate?1.62:0):Math.max(0,t-finish)}
}
// July can pick up this exact sequence in the full, continuous film.
// Never persist interaction data to disk or send it over the network.
let recorded:Move[]=[]
export function remember(moves:Move[]){
  if(moves.length===2&&moves[0].action!==moves[1].action)recorded=moves.map(m=>({...m}))
}
export function lastTurn(){return recorded.map(m=>({...m}))}
