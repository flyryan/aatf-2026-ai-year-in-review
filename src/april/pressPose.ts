import {shot,dolly,tallY} from '../march/camera.ts'
import {keys,ease,pulse,windowed} from '../overture/paint.ts'

export function pressCamera(w:number,h:number,t:number,low:boolean){
  const a=w/h,mobile=a<1.12,count=ease(1,6.15,t)
  const follow=low?0:windowed(t,5.59,6.943,7.77,9.33)
  const width=(mobile?Math.max(680,a*854):Math.max(1014,585*a))/(1+.066*count)
  const full=shot(w,h,670+4*count,305,width,mobile?.5:.657,mobile?tallY(a):.526)
  full.left=Math.max(1015-width,Math.min(full.left,1032-width))
  const target=shot(w,h,724,325,mobile?Math.max(495,a*560):Math.max(797,457*a),mobile?.5:.705,mobile?.613:.51)
  return dolly(full,target,677,435,follow)
}

// All points in the desk camera. The shoulder moves with the chest.
// The wrist is measured from the rubber sole in the grip's local frame.
export function pressPose(t:number,lean:number,raise:number){
  const reach=ease(5.866,6.864,t)-ease(7.535,8.645,t)
  const lift=keys(t,[[0,0],[5.776,0],[6.033,12],[6.243,19],[6.666,46],[6.945,57],[7.14,0],[7.258,0],[7.561,54],[8.025,30],[8.318,16],[8.685,0]])
  const x=839-147*reach
  const y=439-2.12*reach-lift+1.83*pulse(t,7.14,.073)
  const angle=.036-.196*reach-.042*Math.sin(reach*Math.PI)
  const sx=881+lean*.729,sy=319+raise*.729
  const wx=x+31*Math.cos(angle)+55*Math.sin(angle)
  const wy=y+31*Math.sin(angle)-55*Math.cos(angle)
  const dx=wx-sx,dy=wy-sy,d=Math.hypot(dx,dy)
  // Rotation toward the lens shortens each projected bone in turn.
  const upper=94-3*reach-24*Math.sin(Math.PI*reach),lower=75+17*reach
  const along=(d*d+upper**2-lower**2)/(2*d),height=Math.sqrt(Math.max(0,upper**2-along**2))
  const ex=sx+(dx*along+dy*height)/d,ey=sy+(dy*along-dx*height)/d
  return {x,y,angle,sx,sy,wx,wy,ex,ey,reach,lift,upper,lower}
}
