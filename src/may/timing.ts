// Seconds from the first May frame. No timers or simulation state are
// needed to replay a stroke of the compass or a change of weather.
export const may={
  start:238,paper:0,ledger:9,colossus:19,winter:27,compass:38,
  overhead:43,tilt:47.2,lock:49.45,field:52,hall:59,funding:69,book:76,end:89
} as const
export const starts=[may.paper,may.ledger,may.colossus,may.winter,may.compass,may.hall,may.funding,may.book]
export const length=may.start+may.end
export const steps=[60,30,10,5,1]
export const stepAt=(index:number)=>2.5+.55*index
export const stampAt=(index:number)=>4+.46*index
export const rowsAt=(index:number)=>.75+1.5*index
export const linkAt=(index:number)=>index<7?44.4+.26*index:49.50+.32*(index-7)
