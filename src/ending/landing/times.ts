import cues from '../../../art/ending/landing/cues.json' with {type:'json'}
import {ease,mix} from '../../overture/paint.ts'
import {rand} from '../../stage/math.ts'
import eve from './eve.json' with {type:'json'}

export {cues}
export type Tone='green'|'gold'|'rose'
export type Flash={at:number,color:Tone,size:number,x:number,hold?:number}
export const flashes=cues.flashes as Flash[]
export const taps=cues.wood
export const [firstDot,secondDot,thirdDot]=cues.dots
// Light in linear, relative to the page's own cream.
export const tones:Record<Tone,readonly [number,number,number]>={green:[.36,1,.62],gold:[1,.74,.3],rose:[1,.38,.46]}

// A willow hangs in the sky and burns: its age waits. As it lets go it is as old as in the
// picture where the camera finds him at the window, however long it hung before.
const grown=1.15,falls=1.864
export const burns=(f:Flash,t:number)=>{
  const age=t-f.at,after=age-(f.hold??0)
  return !f.hold||age<grown?age:after<0?mix(grown,falls,(age-grown)/(f.hold-grown)):Math.max(falls+after*.28,after+.35)
}
// Its smoke has spread as far by then, and he has had as long to look at it.
export const seen=(f:Flash,t:number)=>t-f.at+(f.hold?3.7-f.hold:0)
// How bright one burst stands over the room, from its flash to the last ember.
export function brightness(f:Flash,t:number){
  // A willow hangs in the sky for a while and burns on before it falls.
  const hold=f.hold??0,since=t-f.at,hangs=since>.3&&since<.3+hold,age=since<=.3?since:Math.max(.3,since-hold)
  if(age<0||age>6)return 0
  // Light and bang are in the same picture.
  const rise=hold?1:.45+.55*ease(0,.06,age),long=(f.color==='gold'?1.25:.85)*(.62+.42*f.size)*(hold?.55:1)
  const fall=Math.exp(-Math.max(0,age-.22)/long)*(1-ease(2.6*long,4.2*long,age))
  const spit=1-.07*ease(.35,.9,age)*flicker(age*3+(f.at+hold)*7)
  return Math.min(1.35,f.size)*rise*fall*spit*(hangs?1-.03*flicker(since*2.5)*ease(.3,.6,since)*(1-ease(hold,hold+.3,since)):1)
}
// The brightest three at this moment as light on the desk, and how bright each is. Right
// after the bang it is nearly white; the willow has a warm light of its own. That one goes
// off while one looks at the dark page: whiter still, and then it sinks to embers there.
const hue=(f:Flash)=>f.hold?[1.42,1.04,.47]:tones[f.color],warmth=(f:Flash,t:number)=>f.hold?.04+.80*Math.exp(-(t-f.at)*5):.10+.45*Math.exp(-(t-f.at)*4.5)
const sunk=(f:Flash,t:number)=>f.hold?ease(.3,f.hold+.9,t-f.at):0,embers=(f:Flash,t:number)=>f.hold?1+.35*Math.exp(-(t-f.at)/.12)-.62*sunk(f,t):1
export const outside=(t:number)=>flashes.map(f=>({f,v:brightness(f,t)*embers(f,t)})).filter(s=>s.v>.002).sort((a,b)=>b.v-a.v).slice(0,3).map(({f,v})=>[...hue(f).map((c,i)=>mix(c,1,warmth(f,t))*(1+[.16,-.04,-.34][i]*sunk(f,t))*v),v])
// All of it in one colour, for the breath it is while the lamp is on. There it arrives over
// some five pictures: a bright page that changes all at once looks like a cut.
export const together=(t:number)=>flashes.reduce((sum,f)=>{
  const v=t>f.at?brightness(f,t)*ease(0,.09,t-f.at):0,hot=warmth(f,t)
  return v>.002?sum.map((c,i)=>c+mix(hue(f)[i],1,hot)*v):sum
},[0,0,0] as number[])
export function flicker(x:number){
  const i=Math.floor(x),u=x-i
  return mix(rand(i),rand(i+1),u*u*(3-2*u))
}
// The desk lamp. Once he has flipped its lever (lever.ts) it stays off.
export const lamp=(t:number)=>t<cues.lampOff?1:Math.exp(-(t-cues.lampOff)/.07)
// How much of the dark room one sees: right after the click the eye still has the lamp in
// it, and then the night comes up. A shadow by the lamp is never darker than that moment,
// for it only keeps the lamp's own light away.
export const sees=(t:number)=>mix(.55,1,ease(cues.lampOff,cues.lampOff+1.3,t))
// The tube lights the room, cool while the old year stands there and golden from the
// moment the 7 lands. Light in linear, one at the middle of the pad.
export const golden=(t:number)=>ease(cues.digit.lands-.14,cues.digit.lands+.16,t)
export function screen(t:number){
  const on=ease(cues.keys,cues.keys+.6,t),g=golden(t),d=t-cues.digit.lands,full=on*(1+.55*g*Math.exp(-Math.max(0,d)/.7)+.03*Math.sin(t*2.1))
  return ([[.17,1.02],[.33,.66],[.52,.27]] as const).map(([cool,gold])=>mix(cool,gold,g)*full)
}
// The day's front page stands on the tube until the lamp goes off. Then it goes to sleep as well:
// the picture falls into a line, the line into a point. How bright, how wide, how high, and
// how bright line and point are.
export function asleep(t:number){
  const u=t-cues.lampOff
  if(u<=0||u>.42)return
  return [1+.5*ease(0,.10,u),1-.985*ease(.12,.25,u)**1.3,1-.985*ease(0,.12,u)**1.4,ease(.03,.11,u)*(1-ease(.25,.42,u))] as const
}
// Close to the last dot the paper has its own colour again, as the credits begin.
export const own=(t:number)=>ease(cues.page.over-1.2,cues.page.dot+.3,t)
// What a screen reader hears.
export const says=[
  [.6,'The last news shrinks into an old monitor on Skunky’s desk. He sits at the keyboard, watches it and taps with a red pencil. He presses a key, and it shows AI News Daily, '+eve.date+': “'+eve.headline.replace(/[^.?!]$/,'$&.')+'”'],
  [5.2,'He looks at the pad beside him and slides over to it on his stool.'],
  [8.8,'On the top sheet stands last year’s line, “2026 will be faster.”, its last word in red pencil. He turns the leaf over to the left and rubs it flat. Below it is a new one: “2027 will be”, and after it faint dents, where the pencil went through last year.'],
  [12.2,'With his left paw he sets the pencil on the paper, and writes nothing.'],
  [15.4,'He draws three red dots instead.'],
  [18.8,'He lays the pencil on the open leaf. A rocket goes off outside.'],
  [22.4,'He switches the lamp off, hears the next one coming, and turns round to the window. Fireworks burst over the city and light the room.'],
  [25.8,'The page lies in the dark.'],
  [28,'A burst outside lights it, and one can read what the dents say: “faster.”'],
  [31.2,'Skunky sits at the window and looks up at the fireworks. Snow falls.'],
  [38.4,'He turns back to the keyboard. His paws come down on the keys, the old monitor lights up, and the year turns from 2026 to 2027.'],
  [44.2,'The view moves down to the pad: “2027 will be”, and his three red dots. Then it goes closer to the last one.']
] as const
// How much snow falls behind the window: first none, and by the time he turns back all of it.
export const snowing=(t:number)=>ease(cues.back-3.8,cues.back-.4,t)
