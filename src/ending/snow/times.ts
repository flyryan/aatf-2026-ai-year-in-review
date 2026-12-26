import {strikes,enter} from '../../may/timing.ts'
import {linger} from '../linger.ts'

// Seconds of this station. The score counts bars of 3.2 s from its first
// moment, and a beat is .4 s.
export const at={
  note:.25,noted:2.3,
  // The note stands, whole and alone, until the line leaves its last word.
  line:3.4,
  circle:4.4,circled:5.75,
  prints:6.4,apart:.64,last:12.16,
  bones:12.8,type:16,
  draw:16.9,drawn:19.0,
  paint:19.2,furred:21.75,painted:22.1,
  play:22.4,enter:25.6,
  out:26.7,floor:28.8,end:32
} as const
// How much of the note is written. The first words come at a pace one can read
// along with, the last ones twice as fast.
export const wrote=(t:number)=>{const x=Math.min(1,Math.max(0,(t-at.note)/(at.noted-at.note)));return x*(.66+.34*x)}
// Twice the camera swings, from his pane to the prints and off after the last one,
// close to paper and gold. Both give less light then, or a part of the picture turns
// light and dark more than five times a second. All is back before the bones stand.
const ramp=(a:number,b:number,t:number)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
export const swung=(t:number)=>Math.max(ramp(5.2,5.6,t)*(1-ramp(6.4,7.1,t)),ramp(10.9,11.4,t)*(1-ramp(12.4,13.1,t)))
// Upright, one print fills the picture: the walk itself is a little calmer there.
// The second swing takes two prints past one spot, so it is calmer than the first.
export const quiet=(t:number,phone:boolean)=>Math.max(swung(t)*(t>9?1.2:1),phone?.4:0)
// Two bars more, for the second note. The first paws type on through them, two whole
// rounds, and the camera hardly moves. `note` and `first` times are the station's own.
export const more=6.4
export const inner=linger(2.4,3.4,more)
export const wished={from:4.45,done:6.9,gone:4.15,over:4.5} as const
export const command='Make it snow.'
// One key every fifth of a second, on the grid of the music.
export const tap=.2
const keep=(a:number,b:number,x:number)=>a+(b-a)*x
// The film's own clock for the hands runs a little uneven, as hands do. Bend it
// so that each contact falls on the grid. Smooth in between: the slope at a key
// is what its two neighbours give.
function bent(from:number[],to:number[]){
  const slope=from.map((_,i)=>{
    const a=Math.max(0,i-1),b=Math.min(from.length-1,i+1)
    return (to[b]-to[a])/(from[b]-from[a])
  })
  return (t:number)=>{
    if(t<=from[0])return to[0]+(t-from[0])*slope[0]
    const n=from.length-1
    if(t>=from[n])return to[n]+(t-from[n])*slope[n]
    let i=0;while(from[i+1]<t)i++
    const h=from[i+1]-from[i],x=(t-from[i])/h,x2=x*x,x3=x2*x
    return (2*x3-3*x2+1)*to[i]+(x3-2*x2+x)*h*slope[i]+(3*x2-2*x3)*to[i+1]+(x3-x2)*h*slope[i+1]
  }
}
const grid=(start:number)=>strikes.map((_,i)=>start+i*tap)
// Hands of light: they come to rest before the first key and after the last.
const first=bent([at.bones,...grid(at.type),at.paint],[.2,...strikes,3.93])
export const drawn=(t:number)=>Math.min(3.93,Math.max(.2,first(t)))
// The finished shot: still, then a breath, the same thirteen keys, and Enter.
const still=.24,wakes=21.6
const second=bent([wakes,at.painted,...grid(at.play),at.enter,at.enter+1.2],[still,.62,...strikes,enter,enter+1.2])
export const played=(t:number)=>t<wakes?still:t>at.enter+1.2?enter+t-at.enter:Math.max(still,second(t))
// Between the two the hands go home, before the fur closes over them. There they
// rest until the shot begins.
const home=at.paint-.7
export const hands=(t:number)=>{
  if(t<home)return drawn(t)
  const u=Math.min(1,(t-home)/.72),s=u*u*(3-2*u)
  return s<1?keep(drawn(home),4.95,s):played(t)
}
// How far the fur has come, in units of the painting from the front fingertip.
// `from` is where the shoulder lies on that way; behind it he is 333 units deep.
export const deep=333
export const fur=(t:number,from:number)=>t<at.paint?0:t>=at.furred?2000:-18+(from+450)*Math.pow((t-at.paint+.05)/(at.furred-at.paint+.05),1.06)
// Real clock beside it, in minutes after 7 PM.
export const clock:readonly (readonly [number,number])[]=[[0,89],[at.prints+.2,89],[at.prints+1.6,90],[at.last,93],[at.type,100],[at.paint,108],[at.play,116],[at.enter-.1,119]]
export function minutes(t:number){
  let i=0;while(i<clock.length-2&&clock[i+1][0]<t)i++
  const [a,x]=clock[i],[b,y]=clock[i+1],u=Math.min(1,Math.max(0,(t-a)/(b-a)))
  return Math.min(119,x+(y-x)*u)
}
