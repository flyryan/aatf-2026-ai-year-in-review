import {ease,mix,pulse} from '../overture/paint.ts'

// Hand coordinates in ball radii. +x is the thumb, +y runs down the
// forearm and +z comes out of the palm. Nothing changes handedness.
export type Vec=[number,number,number]
export const pocket:Vec=[0,-.675,1.476]
export const enter=3.681,exit=5.56
export function catchPose(w:number,h:number,t:number){
  const small=w/h<1.12
  const rise=1-ease(enter,4.047,t),give=pulse(t,4.148,.087),lower=ease(4.959,exit,t)
  const turn=ease(4.126,4.924,t),lift=ease(4.163,5.064,t)
  const yaw=-2.537+2.531*turn+.06*give-.213*rise
  const pitch=-.158+.194*turn+.083*give
  const roll=-.269-.401*lift-.099*give-.119*lower
  const r=Math.min(w*.163,h*.118)*(.917+.152*lift+.043*give-.12*rise)
  const cx=(small?.602:.639)*w+r*(rise*6.82+.095*give+lower*5.83+.176*pulse(t,3.962,.042)+.28*Math.sin(turn*Math.PI)+.24*lift)
  const cy=(small?.648:.671)*h+r*(rise*7.68+.241*give+lower*6.28-.276*lift)
  const s=Math.sin(yaw),c=Math.cos(yaw),i=Math.sin(pitch),j=Math.cos(pitch)
  const a=Math.cos(roll),b=Math.sin(roll)
  const rotate=(x:number,y:number,z:number):Vec=>{
    const u=x*c+z*s,d=-x*s+z*c,v=y*j-d*i
    return [a*u-b*v,b*u+a*v,y*i+d*j]
  }
  const [bx,by,bz]=rotate(...pocket)
  return {cx,cy,r,rotate,yaw,x:cx+r*bx,y:cy+r*by,bx,by,bz}
}

type Section=[number,number,number,number] // x y z radius
// Three fingers and a thumb, as on every paw he has.
export const fingers=[
  [-.838,.4,1.46],[.028,.398,1.7],[.862,.41,1.85]
] as const
// Work out the closed arc on the sphere first, then open each joint
// without changing the length of the digit. The little finger closes first.
export function finger(index:number,t:number):Section[]{
  const [x,r,arc]=fingers[index],[,y,z]=pocket
  const curl=.09+.91*ease(3.956+.012*index,4.172+.019*index,t)-.024*ease(4.523,4.989,t)
  const spread=.397*x*(1-curl)
  const orbit=Math.sqrt((1+r)**2-x*x)
  const n=12,step=arc/n,length=2*orbit*Math.sin(step/2)
  let u=x,v=y,d=mix(-.088,z-orbit,curl)
  const track:Section[]=[[x*.83,.092,.015,r*1.25],[x*.96,-.303,d*.32-.045,r*1.26],[x*.99,-.51,d*.79,r*1.19]]
  track.push([u,v,d,r*1.1])
  for(let k=0;k<n;k++){
    const f=(k+.5)/n
    const angle=mix(.064+.286*f*f,step*(k+.5),curl)
    u+=length*Math.sin(spread)
    v-=length*Math.cos(spread)*Math.cos(angle)
    d+=length*Math.cos(spread)*Math.sin(angle)
    track.push([u,v,d,r*(1.056-.122*f+.044*Math.cos(12*f))])
  }
  return track
}

export function thumb(t:number):Section[]{
  const k=ease(3.99,4.209,t),pad=ease(4.29,4.838,t)
  return [
    [.514,.675,.044,.603],
    [.832,.519,.284,.56],
    [mix(1.178,1.072,k),.44,mix(.434,.58,k),.486],
    [mix(1.385,1.17,k)-.09*pad,mix(.302,.477,k),mix(.682,1.026,k),.449],
    [mix(1.615,1.182,k)-.179*pad,mix(.195,.413,k)+.069*pad,mix(.961,1.421,k),.453],
    [mix(1.906,1.07,k)-.194*pad,mix(.154,.405,k)+.105*pad,mix(1.191,1.794,k)+.026*pad,.41],
    [mix(2.09,.878,k)-.174*pad,mix(.05,.366,k)+.02*pad,mix(1.479,2.097,k)+.06*pad,.382],
    [mix(2.163,.733,k)-.19*pad,mix(-.107,.248,k)-.161*pad,mix(1.716,2.304,k)+.208*pad,.354],
    [mix(2.108,.636,k)-.226*pad,mix(-.308,.043,k)-.336*pad,mix(1.937,2.448,k)+.244*pad,.33]
  ]
}
