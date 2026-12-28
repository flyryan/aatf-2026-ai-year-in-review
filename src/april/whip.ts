import {type C,sheet} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {emptied} from '../overture/kept.ts'

// One fast turn to the right carries us from Skunky's desk to the table
// tennis hall. A dark door frame stands between the two rooms, so neither
// picture has to end in mid-air. Both rooms streak with the camera's speed.
export const before=.36,after=.34
export const frame=.14
const span=1+frame
// Smootherstep: no jolt as the camera leaves one room or settles in the next.
const ramp=(u:number)=>u*u*u*(u*(6*u-15)+10)
const rate=(u:number)=>30*u*u*(1-u)*(1-u)
const phase=(age:number)=>sat((age+before)/(before+after))
// How far the camera has turned, in picture widths, and how fast.
export const turn=(age:number)=>span*ramp(phase(age))
export const speed=(age:number)=>span*rate(phase(age))/(before+after)
export const turning=(age:number)=>age>-before&&age<after

// The blur reads past both sides of the picture. Paint that much extra.
const shutter=.068
const margin=(w:number)=>Math.ceil(w*(span*30/16/(before+after)*shutter/2+.004))

export class Whip{
  private room?:C
  private sheets?:[C,C]
  constructor(){emptied(me=>me.clear(),this,'april')}
  // Three sheets as large as the picture, one a picture before the camera turns. They go after it.
  ready(w:number,h:number){
    const W=w+2*margin(w),fits=this.room?.canvas.width===w&&this.room.canvas.height===h
    if(fits)return
    const [a,b]=this.sheets?.[0].canvas.width===W&&this.sheets[0].canvas.height===h?this.sheets:[]
    // Safari only sees to its memory when something is asked of it.
    const wake=(c:C)=>{c.clearRect(0,0,1,1);return c}
    if(!a)this.sheets=[wake(sheet(W,h)),undefined!]
    else if(!b)this.sheets=[a,wake(sheet(W,h))]
    else this.room=wake(sheet(w,h))
  }
  clear(){
    for(const c of [this.room,...this.sheets??[]])if(c)c.canvas.width=c.canvas.height=0
    this.room=this.sheets=undefined
  }
  draw(c:C,w:number,h:number,age:number,desk:(c:C)=>void,court:(c:C)=>void){
    const m=margin(w),W=w+2*m
    if(this.room?.canvas.width!==w||this.room.canvas.height!==h){
      this.sheets=[sheet(W,h),sheet(W,h)]
      this.room=sheet(w,h)
    }
    const room=this.room
    let [a,b]=this.sheets!
    const x=turn(age)*w
    const place=(at:number,draw:(c:C)=>void,edge:number)=>{
      if(at>=w+m||at<=-w-m)return
      room.save();draw(room);room.restore()
      // Carry the last column of the picture on past its outer edge.
      a.drawImage(room.canvas,edge,0,1,h,at+m+(edge?w-1:-m),0,m+1,h)
      a.drawImage(room.canvas,at+m,0)
    }
    a.fillStyle='#07131f';a.fillRect(0,0,W,h)
    place(-x,desk,0)
    place(span*w-x,court,w-1)
    // Lit edges on the door frame give the blur something to pull.
    const post=m+w-x
    const wood=a.createLinearGradient(post,0,post+frame*w,0)
    for(const [at,color] of [[0,'#2a1a12'],[.12,'#5b3b25'],[.24,'#1a1210'],[.76,'#120e10'],[.9,'#6b4a2c'],[1,'#23160f']] as const)wood.addColorStop(at,color)
    a.fillStyle=wood;a.fillRect(post,0,frame*w,h)
    // Average the picture with itself at doubling offsets: five passes make
    // 32 evenly spaced samples along the direction of travel.
    const reach=speed(age)*shutter*w
    for(let i=0;i<5;i++){
      const d=reach*2**i/31
      if(d<.2)continue
      b.globalAlpha=1;b.drawImage(a.canvas,-d/2,0)
      b.globalAlpha=.5;b.drawImage(a.canvas,d/2,0)
      ;[a,b]=[b,a]
    }
    a.globalAlpha=b.globalAlpha=1
    c.drawImage(a.canvas,-m,0)
  }
}
