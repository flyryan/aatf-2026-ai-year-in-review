// Seconds from May's first exposure. The two wire stories share a single
// camera, as do both stories on the computer and both proofs on the chart.
const compass=71
export const may={
  start:238,paper:0,fold:9,colossus:19,wire:27,range:38,boot:49,winter:60,compass,
  overhead:compass+5,tilt:compass+9.2,lock:compass+11.45,field:compass+14,pattern:compass+18.3,
  nexus:96,hall:106,funding:116,book:123,end:136
} as const
export const starts=[may.paper,may.fold,may.colossus,may.wire,may.range,may.boot,may.winter,
  may.compass,may.nexus,may.hall,may.funding,may.book]
export const length=may.start+may.end
export const steps=[60,30,10,5,1]
export const stepAt=(index:number)=>2.5+.55*index
// Relative to each shot. The same contact frames drive the cloth,
// the jaws and the sound of the fold.
export const fold={reach:1.64,pinch:3,lift:3.34,land:6.94,release:7.23,clear:7.48,rest:8.78} as const
export const trials=[6.1,6.77,7.44] as const
export const powerOn=7.4
export const command='Make it snow.'
export const strikes=[1.58,1.75,1.90,2.04,2.24,2.42,2.56,2.72,2.95,3.09,3.25,3.39,3.66] as const
export const enter=4.15
export const typedAt=(t:number)=>strikes.filter(at=>t+1e-7>=at).length
export const rowsAt=(index:number)=>.75+1.5*index
export const linkAt=(index:number)=>index<7?6.4+.26*index:11.50+.32*(index-7)
export const proofs=[2.65,3.22,3.72,4.15,4.52,4.84,5.12,5.37,5.6] as const
