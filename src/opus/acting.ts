import {type Pose,type Cel} from './room.ts'
import {bump,ramp,sat,track} from './clock.ts'

// What Skunky does with all this. He watches, mostly.
const blinks=[5.1,13.2,21.2,27.1,31.2,38.4,45.4,51.2,55.8,63.9,70.4,74.6,119.2,125.8,129.4,133.4,137.2]
export function acting(b:number,low:boolean):Pose{
  const t=b*.4,still=low?0:1
  const start=bump(14.2,.5,b)+.7*bump(26.4,.5,b)+.8*bump(30.4,.45,b)+bump(48.5,.6,b)
  const look=track(b,[[0,-.95],[2.4,-.7],[4,-.62],[7.6,-.72],[10.2,-.5],[15,-.42],[23.6,-.45],[25.6,-.5],[26.6,-.2],[29.6,-.55],[31.4,-.72],[33,-.4],[39,-.8],[42,-.95],[43.6,-.4],[47.6,-.42],[50,-.34],[55.4,-.4],[57,-.8],[63,-.82],[67,-.5],[76,-.62],[116,-.6],[124,-.66],[128.6,-.6],[130.2,.1],[140,.12]])
  const down=track(b,[[0,-.35],[2.6,.45],[4.4,.82],[9.4,.86],[11,.6],[13,-.1],[14.2,.55],[24.4,.6],[25.7,-.5],[27.2,-.36],[29.8,.1],[31,-.1],[33.4,.74],[43,.62],[47.8,.66],[50,.1],[54,-.72],[56,-.6],[58,-.3],[63,-.05],[65.8,-.55],[69,-.1],[74,.55],[116,.7],[124,.82],[128.6,.78],[130.2,.02],[140,.02]])
  const smile=track(b,[[0,.12],[2.4,.32],[7,.2],[10.4,.62],[13,.1],[14.5,.7],[17,.35],[17.8,.8],[21.6,.86],[22.6,1],[24.8,.7],[26.6,.2],[29.6,.12],[30.6,0],[32.2,.5],[40,.7],[47,.86],[49.4,.2],[54.4,.34],[58,.46],[66,.6],[72,.92],[116,.8],[122,1],[128,.72],[131,.98],[140,1]])
  const wide=.3+.55*bump(11,1.1,b)+.6*bump(17.6,1.3,b)+.5*bump(30.8,1.2,b)+.75*ramp(48.6,53.6,b)*(1-ramp(55.6,57.5,b))+.4*ramp(65.6,67,b)*(1-ramp(71,75,b))+.25*ramp(129,130.6,b)
  const blink=low?0:Math.max(...blinks.map(a=>Math.exp(-(((b-a)/.17)**2))))
  return {
    x:-6*ramp(16,22,b)*(1-ramp(23,24,b))+3*Math.sin(t*.7)*still,y:-7*start-5*ramp(49,54,b)*(1-ramp(56,58,b)),
    turn:.012+.05*ramp(49,54,b)*(1-ramp(56,58.5,b))-.045*bump(31.2,1.3,b)+.05*bump(22.4,1.4,b)-.03*ramp(57,60,b)*(1-ramp(64,67,b))+.05*ramp(129,131.4,b)+.006*Math.sin(t*1.1)*still,
    breath:Math.sin(t*2.28)*still,tail:.02+.05*Math.sin(t*1.35)*still-.12*start,
    gaze:{look,down,blink,wide,glint:.35+.5*ramp(17,18,b),smile,snap:start*.8,quirk:.3+.9*bump(31.3,1.4,b)+.5*ramp(49,53,b)*(1-ramp(55,57,b))},
    warm:.42*ramp(17,17.8,b)*(1-ramp(24,26,b))+.55*ramp(57,61,b),cool:.16*ramp(58,62,b)
  }
}
// The held drawings move as one piece, so they get weight instead of gestures.
const lashes=[53.1,57.9,62.2,126.6,131.9,136.6]
// The one that looks up goes by the tree's clock, see follow.ts.
export function posing(cel:Cel,b:number,low:boolean,tree=b):Partial<Pose>{
  const still=low?0:1,t=b*.4
  const lids=still*Math.max(...lashes.map(a=>Math.min(sat((b-a)/.18),1-sat((b-a-.34)/.34))))
  if(cel==='awe')return {lids,x:2*Math.sin(t*.8)*still,y:10*(1-ramp(49.6,53,tree)),turn:.05-.075*ramp(49.6,53.4,tree)+.004*Math.sin(t*1.3)*still}
  // His arm gives a little as he lets the thread out.
  if(cel==='string')return {lids,x:-4+3*Math.sin(t*.6)*still,y:9*ramp(56.6,60.6,b)+1.6*Math.sin(b*2.6)*bump(58.6,1.4,b)*still,turn:.035-.055*ramp(56.4,60.8,b)}
  // The reach begins in his shoulder: a little back, then forward with the arm.
  const lean=(bump(128.55,.72,b)-.6*bump(127.1,.45,b))*still
  return {lids,x:0,y:16*(1-ramp(124,127.5,b))+2.6*lean,turn:.02*(1-ramp(126,130.4,b))-.02*ramp(129.4,131,b)+.007*lean+.004*Math.sin(t*1.2)*still}
}
