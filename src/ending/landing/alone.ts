import {ease,mix} from '../../overture/paint.ts'
import {alone} from '../timing.ts'
import {upright} from '../shape.ts'
import {cues} from './times.ts'
import {above,dots,size} from './page.ts'

// A release may end with the landing (release.json). Then the camera does not go
// down to the third dot. It comes to rest over the whole page, and the sentence
// stays open for as long as somebody looks at it. The dot glows, no line leaves.
// How much room the words below need is a matter of the screen's own points, not
// of the finer ones a phone draws with.
export function over(across:number,down:number){
  const dense=Math.abs(across*innerHeight/(down*innerWidth)-1)<.02?across/innerWidth:1,{k,...at}=rest(across/dense,down/dense)
  return {k:k*dense,...at}
}
const rest=(w:number,h:number)=>{
  const phone=upright(w,h),[W]=size(phone),u=above(w,h),whole=Math.hypot(u.a,u.b)
  if(phone){
    // The page moves up until its sentence is at the top, and the end of the film
    // stands on the desk below it. On a small phone the page is smaller as well.
    const most=whole*1.04,top=.045*h,foot=h-(w<600?190:120),room=(rows:number)=>Math.min(most,(foot-rows-26-top)/(size(phone)[1]-163))
    const all=room(w<600?214:150),k=all>.8*most?all:Math.max(.5*most,room(98))
    return {k,x:W/2+2,y:163+(.5*h-top)/k,roll:-.035}
  }
  // A phone on its side has no room for all of the page. The sentence stays, and
  // the page leaves the corner to the player's buttons.
  const low=1-ease(420,560,h),part=Math.min(.86,1.13-186/w),k=mix(whole,Math.min(whole*1.37,part*w/W),low)
  return {k,x:W/2+3+(.492-part/2)*w/k*low,y:mix(262,165+(.5*h-32)/k,low),roll:-.03}
}
const from=cues.page.over-1.5,rests=from+4.6
export function open(t:number,w:number,h:number,a:{k:number,x:number,y:number,roll:number}){
  const b=over(w,h),s=Math.max(0,Math.min(1,(t-from)/(rests-from))),u=1-(1-s)**2*(1+2*s)
  // It never quite stops while the film lasts.
  const push=1+.016*ease(rests-2,alone,t)
  return {k:a.k*(b.k*push/a.k)**u,x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),roll:mix(a.roll,b.roll,u)}
}
// The dot breathes slowly, as a coal does.
export const glow=(t:number)=>ease(cues.glow,cues.glow+2.4,t)*(.80+.20*Math.cos((t-cues.glow-2.4)*Math.PI/2.6))

// Where the page itself has room, in parts of the picture: beside the dots, with
// its middle on their line, or on the desk under the page.
export function free(w:number,h:number){
  const phone=upright(w,h),[W,H]=size(phone),p=over(w,h),m=new DOMMatrix().translate(w/2,h/2).rotate(p.roll*180/Math.PI).scale(p.k*1.016).translate(-p.x,-p.y)
  const [l,t,r,b]=phone?[8,H+26,W-8,H+420]:[272,250,W-22,H-10]
  const q=[[l,t],[r,t],[l,b],[r,b]].map(([x,y])=>m.transformPoint({x,y})),line=m.transformPoint({x:l,y:dots(phone)[2][1]}).y
  const x=phone?.06*w:Math.max(q[0].x,q[2].x,.035*w),y=Math.max(q[0].y,q[1].y),x1=phone?.94*w:Math.min(q[1].x,q[3].x,.965*w),y1=Math.min(q[2].y,q[3].y,h*.97)
  return [{x:x/w,y:y/h,width:(x1-x)/w,height:(y1-y)/h,middle:phone?undefined:line/h}]
}
