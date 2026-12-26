// Seconds in this station. One light goes through all of it.
export const cues={
  // What he writes, and until when it can be read. Each leaf opens where the note before it stood.
  ask1:[.7,2.5,7.42],ask2:[7.9,9.3,13.02],ask3:[13.55,15.6,19.9],
  study:1.6,figure:7.5,painting:13.2,film:20.1,
  widen:[19.9,21.0],near:[20.9,21.7],back:[21.85,23.98],click:24.0,
  sets:24.6,rows:[25.9,26.55,27.2],row:.75,
  ask4:[24.55,26.95,33.25],circle:[33.25,34.05],ask5:[33.55,34.65,37.85],
  page:[36.9,39.1],ask6:[38.15,44.1,53.65],blender:[44.6,45.2],film2:[51.6,52.2],
  up:[46.0,48.0],down:[49.2,51.4],goes:[52.3,53.4],
  ask7:[53.7,55.65,62.8],rocket:56.0,burst:57.6,window:60.0,leaves:62.2
} as const
export const sat=(x:number)=>Math.max(0,Math.min(1,x))
export const ease=(a:number,b:number,t:number)=>{const s=sat((t-a)/(b-a));return s*s*(3-2*s)}
export const mix=(a:number,b:number,u:number)=>a+(b-a)*u
type Keys=readonly (readonly [t:number,v:number])[]
const run=(keys:Keys,t:number)=>{
  if(t<=keys[0][0])return keys[0][1]
  for(let i=1;i<keys.length;i++)if(t<=keys[i][0])return mix(keys[i-1][1],keys[i][1],ease(keys[i-1][0],keys[i][0],t))
  return keys[keys.length-1][1]
}
// One gesture on all leaves, as a second of the closing: at 21.4 his paw lies on the desk, at
// 21.98 it holds the lever, at 22.08 the light goes out, at 22.78 it is home.
const gesture:Keys=[[1.8,21.4],[3.6,21.80],[4.8,21.62],[5.7,21.62],[7.2,21.95],[8.6,21.96],[9.7,21.64],[10.0,21.64],[11.1,21.95],[12.6,21.96],[13.7,21.64],[14.2,21.64],[15.7,21.95],[16.8,21.96],[17.7,21.64],[18.0,21.64],[19.1,21.95],[19.4,21.95],[20.1,21.40],[20.9,21.41],[21.75,21.98],[21.95,21.99],[23.75,22.06],[24,22.08],[24.14,22.22],[25.5,22.78]]
export const second=(t:number)=>run(gesture,t)
// The painting starts with another gesture: there he pushes the lever away from him. As a number of its pictures.
const push:Keys=[[14.0,0],[15.4,13],[15.6,14],[15.95,19],[16.3,21],[16.8,22.6],[17.85,8],[18.1,8],[18.95,14],[19.27,19],[19.5,21],[19.55,21],[20.1,0]]
export const pushed=(t:number)=>run(push,t)
// The study only changes on the beat: single pictures, each held.
const beatOf=(t:number)=>Math.floor(t/.4+1e-4)*.4
// Only the light doesn't wait for the beat: it goes out with the others.
export const held=(t:number)=>t>=cues.click+.07&&t<cues.click+.4?22.13:second(beatOf(t))
