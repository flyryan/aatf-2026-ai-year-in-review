import type {C} from '../overture/paint.ts'

// Times are relative to the start of October. Neighboring scenes share
// the clock for the entire camera move, including a direct seek into it.
export type Art=Record<string,HTMLImageElement>
export type Shot=(c:C,w:number,h:number,t:number,a:Art,low:boolean)=>void
// Change the room behind a solid object, without ghosting its lettering.
export type Foreground=(...args:[...Parameters<Shot>,behind?:()=>void])=>void

// The hosted build ships exactly these WebP plates and their AVIF pairs.
export const cels=[
  'bell','desk','exchange','farm','fox',
  'listener','people-apollo','people-appeal','people-archive','people-bench',
  'people-clinic','people-exchange','people-gym','people-head',
  'people-maker','people-midnight','people-player','people-reader','people-reception',
  'people-station','reader','shelf','sky-bindings','sky-booster',
  'sky-catcher','sky-dome','sky-fjord','sky-gulf','sky-relay',
  'sky-sentry','sky-starlight','sky-study','stacks','vault','worktop'
] as const

// The same moon and concentric brass rings appear again in November.
export const observatory=['orbits','luna']
