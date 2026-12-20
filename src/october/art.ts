import type {C} from '../overture/paint.ts'

// Times are relative to the start of October. Neighboring scenes share
// the clock for the entire camera move, including a direct seek into it.
export type Art=Record<string,HTMLImageElement>
export type Shot=(c:C,w:number,h:number,t:number,a:Art,low:boolean)=>void
