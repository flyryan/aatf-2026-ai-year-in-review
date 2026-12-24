import cues from '../../../art/ending/landing/cues.json' with {type:'json'}
import {ease,mix} from '../../overture/paint.ts'
import {rand,sat} from '../../stage/math.ts'

export {cues}
export type Tone='green'|'gold'|'rose'
export type Flash={at:number,color:Tone,size:number,x:number,hold?:number}
export const flashes=cues.flashes as Flash[]
export const taps=cues.wood
export const [firstDot,secondDot,thirdDot]=cues.dots
// Light in linear, relative to the page's own cream.
export const tones:Record<Tone,readonly [number,number,number]>={green:[.36,1,.62],gold:[1,.74,.3],rose:[1,.38,.46]}

// How bright one burst stands over the room, from its flash to the last ember.
export function brightness(f:Flash,t:number){
  // A willow hangs in the sky for a while and burns on before it falls.
  const hold=f.hold??0,since=t-f.at,hangs=since>.3&&since<.3+hold,age=since<=.3?since:Math.max(.3,since-hold)
  if(age<0||age>6)return 0
  const rise=ease(0,.13,age),long=(f.color==='gold'?1.25:.85)*(.62+.42*f.size)*(hold?.55:1)
  const fall=Math.exp(-Math.max(0,age-.22)/long)*(1-ease(2.6*long,4.2*long,age))
  const spit=1-.17*ease(.35,.9,age)*flicker(age*15+f.at*7)
  return Math.min(1.35,f.size)*rise*fall*spit*(hangs?1-.035*flicker(since*11)*ease(.3,.6,since)*(1-ease(hold,hold+.3,since)):1)
}
export function flicker(x:number){
  const i=Math.floor(x),u=x-i
  return mix(rand(i),rand(i+1),u*u*(3-2*u))
}
// The desk lamp: a push button, a filament that needs a moment.
export function lamp(t:number){
  if(t<cues.lampOff)return 1
  if(t<cues.lampOn)return .0+Math.exp(-(t-cues.lampOff)/.07)
  const u=sat((t-cues.lampOn)/.42)
  return u*u*(3-2*u)
}
// What a screen reader hears.
export const says=[
  [.6,'The last news shrinks into an old monitor on Skunky’s desk. He watches it, a red pencil in his paw.'],
  [8.8,'Beside him lies a page of AATF’s 2026 AI Year in Review. On it stands “2027 will be”, and below that there is empty paper.'],
  [13.6,'He sets the pencil on the paper, lifts it again, and writes nothing.'],
  [21.6,'Three taps on the paper leave three red dots.'],
  [26,'The lamp goes out. Midnight. The light of fireworks falls through the window onto the page. For a moment last year’s word shows in it, pressed into the paper: “faster.”'],
  [35.2,'Skunky leans at the window and looks up at the fireworks over the city. Snow falls.'],
  [42.4,'The lamp is on again. On the old monitor the year turns from 2026 to 2027.'],
  [47.8,'He looks down at the page: “2027 will be”, and his three red dots. The last one glows, and a red line runs on from it.']
] as const
