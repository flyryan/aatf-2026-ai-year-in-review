// Seconds from the first May frame. No timers or simulation state are
// needed to replay a stroke of the compass or a change of weather.
export const may={
  start:238,paper:0,fold:9,colossus:19,winter:27,compass:38,
  overhead:43,tilt:47.2,lock:49.45,field:52,hall:63,funding:73,book:80,end:93
} as const
export const starts=[may.paper,may.fold,may.colossus,may.winter,may.compass,may.hall,may.funding,may.book]
export const length=may.start+may.end
export const steps=[60,30,10,5,1]
export const stepAt=(index:number)=>2.5+.55*index
// Relative to the two-arm shot. The same contact frames drive the cloth,
// the jaws and the sound of the fold.
export const fold={reach:1.64,pinch:3,lift:3.34,land:6.94,release:7.23,clear:7.48,rest:8.78} as const
export const command='Make it snow.'
export const strikes=[1.58,1.75,1.90,2.04,2.24,2.42,2.56,2.72,2.95,3.09,3.25,3.39,3.66] as const
export const enter=4.15
export const typedAt=(t:number)=>strikes.filter(at=>t+1e-7>=at).length
export const rowsAt=(index:number)=>.75+1.5*index
export const linkAt=(index:number)=>index<7?44.4+.26*index:49.50+.32*(index-7)
