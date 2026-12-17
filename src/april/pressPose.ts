import {shot,dolly,tallY} from '../march/camera.ts'
import {sat} from '../stage/math.ts'
import {ease,pulse,windowed} from '../overture/paint.ts'

// Seconds from the start of the press shot. The paper, wrist and sound
// meet on the same downbeat, after the counter has come to a stop.
export const contact=8.1
export const release=contact+.185
export const compression=(t:number)=>1.83*windowed(t,contact,contact+.041,contact+.055,contact+.16)

export function pressCamera(w:number,h:number,t:number,low:boolean){
  const a=w/h,mobile=a<1.12,count=ease(1,6.15,t)
  const width=(mobile?Math.max(680,a*854):Math.max(1014,585*a))/(1+.066*count)
  // Hold the right edge of the room in frame. All extra width opens
  // onto the wall and the long side of the workbench, behind the words.
  const full=shot(w,h,1000,305,width,1,mobile?tallY(a):.526)
  if(low)return full
  const close=shot(w,h,1000,324,mobile?Math.max(594,a*665):Math.max(861,473*a),1,mobile?.613:.51)
  return dolly(full,close,1000,437,windowed(t,4.95,7.65,8.58,9.97))
}

// Skunky pivots around the waist, below the edge of the desk. The hand
// braces at one spot while the shoulders follow the torso across the desk.
export function pressPose(t:number){
  const watch=windowed(t,1.15,4.92,5.26,6.04)
  const nod=pulse(t,5.79,.24)
  const lean=windowed(t,6.38,7.53,8.5,9.53)
  const settle=pulse(t,contact+.072,.116)
  const turn=-.309*lean-.035*settle
  const tx=23-17*watch+4*nod-4*ease(1,6.15,t)-26*lean
  const ty=-8*nod+3.6*watch-1.8*Math.cos(2.53*t)-4*lean+4.1*settle
  const hipX=908,hipY=417
  const cos=Math.cos(turn),sin=Math.sin(turn)
  const dx=hipX+tx-cos*hipX+sin*hipY,dy=hipY+ty-sin*hipX-cos*hipY
  const project=(x:number,y:number)=>[dx+cos*x-sin*y,dy+sin*x+cos*y] as const
  const [neckX,neckY]=project(813-28*lean,329+1.5*lean)
  const [farX,farY]=project(787,327)
  const [nearX,nearY]=project(881,319)
  // He gets his weight over the stack before his paw arrives. Turn
  // the wrist through the arc and square the rubber to the page on impact.
  const reach=.845*windowed(t,6.83,7.85,8.43,9.47)
    +.155*windowed(t,7.65,contact,8.43,9.47)
  const drive=windowed(t,6.77,7.8,8.5,9.53)
  const sx=nearX-14*drive,sy=nearY+4*drive+2*settle
  const swing=windowed(t,6.89,7.76,7.825,contact-.032)
  // Accelerate into the paper. The small give in the stack absorbs
  // the last part of the stroke while the shoulders follow through.
  const drop=sat((t-7.84)/(contact-7.84))
  const lift=45*ease(6.83,7.84,t)*(1-drop*drop)
    +32*windowed(t,release,8.605,8.605,9.54)
  const angle=.036-.196*reach+.333*swing+.15*windowed(t,8.35,8.65,8.65,9.43)
  const x=839-147*reach,y=439-2.12*reach-lift+compression(t)
  const wx=x+31*Math.cos(angle)+50*Math.sin(angle)
  const wy=y+31*Math.sin(angle)-50*Math.cos(angle)
  const ax=wx-sx,ay=wy-sy,d=Math.hypot(ax,ay)
  // The upper arm turns toward the lens and foreshortens. Solve for
  // the low elbow, keeping the near forearm in front of the kerchief.
  const upper=90+7*windowed(t,6.56,6.99,7,7.23)
    -28*windowed(t,7.04,7.59,8.6,9.44)
    -15*windowed(t,7.37,7.8,7.84,contact)
    -10*windowed(t,release,8.62,8.65,9.05)
  const lower=75+13*reach
  const along=(d*d+upper**2-lower**2)/(2*d),height=Math.sqrt(Math.max(0,upper**2-along**2))
  const ex=sx+(ax*along+ay*height)/d,ey=sy+(ay*along-ax*height)/d
  return {x,y,angle,sx,sy,wx,wy,ex,ey,reach,lift,upper,lower,
    watch,nod,lean,settle,turn,dx,dy,tx,neckX,neckY,farX,farY}
}
