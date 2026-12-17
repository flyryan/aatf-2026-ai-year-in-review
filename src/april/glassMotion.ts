import {keys,ease,windowed,mix,TAU} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'

export const opus=[8.60,9.02]
export const total=181
// Same inverse tempo curve as glint_time() in the April score. One
// contact per successful trial. This is not a count of distinct bugs.
export const glintTime=(n:number)=>11.5+2.7*(Math.sqrt(.16**2+3.36*(n-1)/(total-1))-.16)/1.68
export function lit(t:number){
  if(t<11.5)return 0
  const u=sat((t-11.5)/2.7)
  return 1+Math.floor((total-1)*(.16*u+.84*u*u)+1e-8)
}
export const deskEnd=24
export const keyContact=20.87
// One stationary mark directly above the key for the entire display.
export const displayX=576
export const firstStroke=.78
export const liftoff=firstStroke+.06
export const turnEnd=3
export const descent=(t:number)=>ease(16.13,keyContact,t)
export function glassTime(t:number,low:boolean){
  if(!low)return t
  if(t<0)return 0
  if(t<6)return 4.26
  if(t<11)return 9.6
  return t<16?14.74:21.83
}

// Long lenses keep the window still as four rigid brass spars hinge
// around the thorax. Rotate in three axes before orthographic projection.
type V=[number,number,number]
// Ease into and out of the bank. Spending most of the turn at a
// steady rate avoids whipping through the side profile halfway round.
function turnProgress(t:number){
  const duration=turnEnd-firstStroke,ramp=.4
  const elapsed=Math.min(duration,Math.max(0,t-firstStroke))
  const d=Math.min(elapsed,duration-elapsed)
  const u=Math.min(d/ramp,1)
  const distance=d>ramp?d-ramp/2:ramp*u**3*(1-u/2)
  const progress=distance/(duration-ramp)
  return elapsed<duration/2?progress:1-progress
}
export function flight(t:number){
  const hover=windowed(t,liftoff,4.16,18.24,keyContact)
  const perched=1-windowed(t,liftoff,1.91,19.9,keyContact)
  const display=windowed(t,4.66,7.89,14.68,18.69)
  // Positive Z is towards the viewer. Heading turns around the vertical
  // axis of the room. Pitch raises the nose. The dorsal normal points
  // up on the key and away from us in the upright, chest-on display.
  const perch=1.1769
  const outbound=mix(perch-TAU,0,turnProgress(t))
  const heading=outbound+keys(t,[[0,0],[14.56,0],[17.38,1.475],[keyContact,perch]])
  const pitch=keys(t,[[0,-.04757],[firstStroke,-.04757],[1.51,.4],[1.89,.29],[2.72,-.65],[4.86,1.34],[5.9,1.271],[7.76,1.437],[11.2,1.38],[14.32,1.436],
    [15.96,1.303],[17.12,.954],[18.78,-.149],[19.51,-.177],[keyContact,-.04757]])
  const bank=keys(t,[[0,.16111],[liftoff,.16111],[1.75,-.254],[2.63,.226],[3.28,.077],
    [3.94,-.087],[4.8,-.113],[7.61,.018],[10.56,-.069],[14.53,.02],
    [16.6,.12],[18.38,.187],[19.68,.167],[keyContact,.16111]])
  const drift=windowed(t,4.66,6,12.61,14.49)
  // The level turn runs straight into the climb. Hold that heading
  // until the butterfly banks for its return.
  const radius=(614-displayX)/(1-Math.cos(perch))
  const x=mix(displayX+radius*(1-Math.cos(outbound)),614,descent(t))
  // Begin the pull-up while still banking. The wings keep coming
  // closer in one continuous glide through the bottom of the arc.
  const y=keys(t,[[0,441],[liftoff,441],[1.82,292],[2.55,357],[4.69,255],[5.93,282],
    [7.99,265],[10.33,278],[11.2,264],[14.66,267],[16.13,263]])
    +drift*(6*Math.sin(2.234*t)+2.28*Math.cos(1.67*t))
    +178*descent(t)-9*windowed(t,17.61,18.36,19.15,20.02)
  const size=keys(t,[[0,.275],[1.05,.275],[1.93,.212],[4.98,.516],[6.17,.494],[8.21,.54],[10.68,.538],
    [14.27,.582],[16.3,.489],[18.27,.337],[keyContact,.275]])
  // Three unhurried strokes on the way up, two strokes to brake.
  // The hindwings follow the leading edges by a fraction of a beat.
  const flap=(lag:number)=>{
    const x=t-lag
    const open=keys(x,[[-4,1.31],[-1.37,1.205],[0,1.26],[.4,1.21],[firstStroke,1.36],[1.52,.023],[2.22,1.13],[2.87,.095],
      [3.74,1.16],[4.48,.093],[5.39,.38],[7.7,.058],[10.47,.11],[11.48,.016],[14.48,.08],
      [15.168,.32],[16.146,.08],[17.62,.996],[18.36,.082],[19.14,1.19],[20.04,.22],
      [20.94,1.27],[21.8,1.12],[23.5,1.27],[25,1.235]])
    return open+(.061-.051*display)*drift*Math.sin(5.04*x)
  }
  const angle=flap(0),lag=flap(.062)
  const twist=.033*hover*Math.sin(3.79*t)
  const scoop=windowed(t,2.94,3.44,3.96,4.47)
  return rig({x,y,size,heading,pitch,bank,angle,lag,twist,hover,display,perched,scoop})
}

type Pose={x:number,y:number,size:number,heading:number,pitch:number,bank:number,
  angle:number,lag:number,twist:number,hover:number,display:number,perched:number,scoop:number}

// The same four articulated wings and their physical front and back
// are used again on the flight down the aisle in May.
export function rig({x,y,size,heading,pitch,bank,angle,lag,twist,hover,display,perched,scoop}:Pose){
  const ch=Math.cos(heading),sh=Math.sin(heading),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const ct=Math.cos(bank),st=Math.sin(bank)
  function rotate(lateral:number,axial:number,high:number):V{
    const span=ct*lateral+st*high,up=ct*high-st*lateral
    const forward=-cp*axial-sp*up
    return [ch*span+sh*forward,sp*axial-cp*up,-sh*span+ch*forward]
  }
  const base=rotate(1,0,0),axis=rotate(0,1,0),normal=rotate(0,0,1)
  const profile=ease(.27,.79,Math.abs(base[2]))
  function plane(sign:number,hind:boolean){
    const fold=(hind?lag:angle)+sign*twist
    // As the wings close, their leading edges rake back over the
    // abdomen. Turn the spars in the folded plane about each socket.
    const rake=mix(.79*profile*ease(.2,1.1,fold),1,perched)
    const sweep=sign*rake*(hind?.092:.504)
    const cs=Math.cos(sweep),ss=Math.sin(sweep),u=Math.cos(fold),v=sign*Math.sin(fold)
    // On the pull-up the forewings catch the air while the hindwings
    // trail. Rotate each panel about its spar, keeping the chord rigid.
    const feather=(hind?.224:-.317)*scoop
    const cf=Math.cos(feather),sf=Math.sin(feather)
    const along=rotate(u*cs,ss,v*cs)
    const chord=rotate(-u*ss*cf-v*sf,cs*cf,-v*ss*cf+u*sf)
    const normal=rotate(u*ss*sf-v*cf,-cs*sf,v*ss*sf+u*cf)
    const hinge=30*sign,j=hind?14:-11
    const seat=(hind?6:-5)*ease(.35,.83,sign*base[2])
    const root=rotate(hinge,j,seat)
    return {along,axis:chord,normal,hinge,j,root,near:base[2]*sign>.12}
  }
  return {x,y,size,base,axis,normal,plane,angle,hover,display,heading,pitch,profile}
}

export type Flight=ReturnType<typeof flight>
export const touchFlash=(t:number)=>windowed(t-keyContact,0,.045,.069,.48)
export function keyPose(t:number){
  const contact=windowed(t-keyContact,0,.036,.038,.17)
  return {x:531,y:456+1.25*contact,angle:.161-.011*contact}
}
