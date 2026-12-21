import {type C,type Point,ease,mix,tint,paint,oval,TAU} from '../overture/paint.ts'
import {alpha,at,star,rand,rem} from '../september/stage.ts'
import {bezier,polygon} from './studio.ts'
import {arcticFrame,curtainEdge} from './sky/aurora.ts'
import {doorway,instruments} from './comparison.ts'
import {at as cue,stageAt} from './timing.ts'

// Extend the last point on the science dial into the glow over Svalbard.
// The origin follows the camera right up until it leaves the glass.
const offset=stageAt.aurora-stageAt.carbon-(cue.aurora-cue.carbon)
export function fabric(w:number,h:number,t:number,u:number):Point{
  const f=doorway(w,h,Math.min(t-offset,194.79)).frame
  const v=Math.min(1,Math.max(0,u))
  const theta=TAU*(instruments[1].score/100-.25)
  const [x,y]=bezier([655+119*Math.cos(theta),357+119*Math.sin(theta)],
    [224,608],[301,231],[814,164],v)
  const sway=Math.sin(v*Math.PI)
  return at(f,x-12*sway*Math.sin(22*v-4*t),y+sway*(37*Math.sin(14*v-3.97*t)))
}
// Keep the moving hem in world coordinates. The free end catches the
// light first, then the trailing edge leaves the glass to meet it.
export function hem(w:number,h:number,t:number){
  const frame=arcticFrame(w,h,t).f
  return (p:number):Point=>{
    const [x,y]=fabric(w,h,t,p)
    const a=mix(514,937,p)
    const [tx,ty]=at(frame,a,curtainEdge(a,t)-11)
    const rise=ease(204.44-.17*p,205.89-.34*p,t)
    const loft=Math.min(.8*w,h)*ease(.15,.56,p)*(1-ease(.6,.96,p))*(1-ease(205.2,205.85,t))
    return [mix(x,tx,rise)-.074*loft,mix(y,ty,rise)-.199*loft]
  }
}

export function auroralSilk(c:C,w:number,h:number,t:number){
  const length=ease(203.91,205.81,t)
  if(!length||t>206.76)return
  const begin=ease(204.43,206.64,t)
  const scale=Math.min(w*.00092,h*.00152)
  const sky=ease(204.68,205.68,t)
  const path=hem(w,h,t)
  const point=(u:number,r:number):Point=>{
    const p=mix(begin,length,u)
    const [x,y]=path(p)
    const width=(8+5*Math.cos(17*p-3*t))*(1-sky)+sky*(24+14*Math.sin(25*p-3*t))
    const edge=r*scale*width*Math.max(0,Math.sin(Math.PI*u))**.69*Math.min(1,length*6)
    return [x+edge*(.52-.37*sky),y-edge]
  }
  const edgeColor=tint(c,0,h*.83,0,.16*h,'#d84f18','#ffd574','#f8ffd2','#93ffde','#71fde1')
  alpha(c,(1-ease(205.48,206.55,t))*.96,()=>{
    c.globalCompositeOperation='screen'
    // Separate strands of silk soften into vertical rays of the aurora.
    for(const [r,tone] of [[-.31,'#08759197'],[.11,'#ffab5470'],[.44,'#ffc4649f'],[1,'#fff4c33d']] as const){
      const upper=r+.56+sky*.27
      const line:Point[]=[]
      for(let j=0;j<=112;j++)line.push(point(j/112,r))
      for(let j=112;j>=0;j--)line.push(point(j/112,upper))
      const colour=tint(c,0,h*.83,0,h*.28,tone,'#ffc77560','#65ffd853',r>.35?'#6973d81b':'#4ffbda5a')
      polygon(c,line,colour)
    }
    const line=new Path2D()
    for(let i=0;i<=112;i++)line.lineTo(...point(i/112,0))
    paint(c,line,null,2.36*scale,edgeColor)
    const [X,Y]=path(length)
    star(c,X,Y,scale*(7+6*(1-sky))*ease(.04,.27,length))
    for(let j=1;j<=62;j++){
      const phase=rem(t*.48+rand(j))
      const [x,y]=point(phase,rand(j*83)*1.85-.34)
      const r=scale*Math.sin(phase*Math.PI)*(.78+.8*rand(j+7))*ease(0,.18,length)
      oval(c,x,y,r,r,'#fffeedbe')
    }
  })
}
