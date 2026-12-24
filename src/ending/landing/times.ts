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
  // Light and bang are in the same picture.
  const rise=.45+.55*ease(0,.06,age),long=(f.color==='gold'?1.25:.85)*(.62+.42*f.size)*(hold?.55:1)
  const fall=Math.exp(-Math.max(0,age-.22)/long)*(1-ease(2.6*long,4.2*long,age))
  const spit=1-.07*ease(.35,.9,age)*flicker(age*3+f.at*7)
  return Math.min(1.35,f.size)*rise*fall*spit*(hangs?1-.03*flicker(since*2.5)*ease(.3,.6,since)*(1-ease(hold,hold+.3,since)):1)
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
  [.6,'The last news shrinks into an old monitor on Skunky’s desk. He sits at the keyboard, watches it and taps with a red pencil.'],
  [6.8,'He looks at a page beside him, hops over to it on his stool, and settles.'],
  [11.2,'The page is from AATF’s 2026 AI Year in Review. On it stands “2027 will be”, and below that there is empty paper. He taps on the wood beside it, sets the pencil on the paper, and writes nothing.'],
  [17.6,'With small circles of the red pencil he draws three dots.'],
  [22.4,'He lays the pencil beside the page. Fireworks begin outside.'],
  [25.6,'He switches the lamp off. The room is dark and blue, and the window’s shadow lies on desk and page.'],
  [28.8,'Fireworks burst in the window and light the room. In their light last year’s word shows for a moment, pressed into the paper: “faster.”'],
  [35.2,'Skunky sits at the window and looks up at the fireworks over the city. Snow falls.'],
  [42.4,'He hops back to the page, switches the lamp on, and hops on to the keyboard.'],
  [47.2,'His paws come down on the keys, the old monitor lights up, and the year turns from 2026 to 2027.'],
  [50.6,'He looks down at the page: “2027 will be”, and his three red dots. We go closer to the last one.']
] as const
