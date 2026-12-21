import {smooth,sat} from '../../stage/math.ts'

// Seconds on November's clock. Sound can sample these same marks without
// instantiating a canvas. The stop in Paris is deliberately never pressed.
export const hits = {
  signal: .22,
  speaker: [1.45,2.25,3.05],
  flip: [4.05,5.45],
  trace: [6.3,7.5],
  queue: [8.3,11],
  boot: [14.55,15.38,16.2],
  chase: [17.25,17.8,18.35],
  september: [20,23.3],
  november: [24.5,26.7],
  pen: [30.7,32],
  grasp: 36.7,
  examples: [37.5,38.3,39.1,39.9,40.7],
  match: 42,
  landing: 45.5,
  paper: [47.35,48.25],
  fold: 52.9,
  accept: 56.88,
  flyby: 59.5
} as const

export const pending=(t:number)=>Math.round(948*smooth(...hits.queue,t))

// The dial's twelve divisions are days. Both hands share the same scale.
// Leave the old hand at 11 days while the new one travels to 1¼ days.
export function elapsed(t:number){
  return {
    september:264*sat((t-hits.september[0])/(hits.september[1]-hits.september[0])),
    november:30*sat((t-hits.november[0])/(hits.november[1]-hits.november[0]))
  }
}
