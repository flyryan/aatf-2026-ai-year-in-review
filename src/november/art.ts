// November's three movements share one clock, even in overlapping shots.
import type {C} from '../overture/paint.ts'
export type Art=Record<string,HTMLImageElement>
export type Shot=(c:C,w:number,h:number,t:number,a:Art,low:boolean)=>void
