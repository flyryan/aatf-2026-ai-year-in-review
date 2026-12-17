import {keys,ease,pulse} from '../overture/paint.ts'

// All points in the desk camera. The pad rests by Skunky's elbow
// throughout. Swing it onto the last printed fold, press, then replace.
export function pressPose(t:number,lean:number,raise:number){
  const reach=ease(5.866,6.864,t)-ease(7.535,8.645,t)
  const lift=keys(t,[[0,0],[5.776,0],[6.033,12],[6.243,19],[6.666,46],[6.945,57],[7.14,0],[7.258,0],[7.561,54],[8.025,30],[8.318,16],[8.685,0]])
  const x=828-136*reach
  const y=465-28.12*reach-lift+1.83*pulse(t,7.14,.073)
  const angle=-.045-reach*.114-.063*Math.sin(reach*Math.PI)
  const k=.324
  const sx=876+lean*.729,sy=333+raise*.729
  const wx=x+k*(174*Math.cos(angle)+193*Math.sin(angle))
  const wy=y+k*(174*Math.sin(angle)-193*Math.cos(angle))
  const dx=wx-sx,dy=wy-sy,d=Math.hypot(dx,dy)
  // The elbow comes toward the lens as the paw crosses the chest.
  // Shorten the projected upper arm to keep the wrist in front of it.
  const upper=53+27*ease(37,128,d)
  const along=(d*d+upper**2-92**2)/(2*d),height=Math.sqrt(Math.max(0,upper**2-along**2))
  const ex=sx+(dx*along+dy*height)/d,ey=sy+(dy*along-dx*height)/d
  return {x,y,angle,k,sx,sy,wx,wy,ex,ey,reach,lift,upper}
}
