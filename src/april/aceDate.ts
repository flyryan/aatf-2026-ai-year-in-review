import {type C,ease} from '../overture/paint.ts'
import {aceDates} from './copy.ts'
import {april} from './timing.ts'

// Let the first scorecard land, then roll the year as its page turns.
// The date is the publication date. The card dates each set of wins.
export function aceCalendar(t:number,low=false){
  const u=t-april.results
  const phase=(a:number,b:number)=>low?Number(u>=0):ease(a,b,u)
  return {year:phase(.27,1.21),when:phase(.46,1.24),day:phase(1.15,1.68)}
}

export function aceDate(c:C,t:number,size:number,limit:number,low:boolean){
  const {year,when,day}=aceCalendar(t,low)
  c.save()
  c.font='600 '+size+'px Jet,monospace'
  c.fillStyle='#ffd17a'
  c.textAlign='left';c.textBaseline='alphabetic'
  const step=c.measureText('0').width
  const width=step*Math.max(...aceDates.map(s=>s.length))
  if(width>limit)c.scale(limit/width,1)
  c.fillText('April',0,0)
  c.translate(step*6,0)
  if(day){
    c.save()
    c.globalAlpha*=day
    c.beginPath();c.rect(0,-size,4*step*day,1.3*size);c.clip()
    c.fillText('22,',4*step*(day-1),0)
    c.restore()
    c.translate(4*day*step,0)
  }
  function roll(progress:number,from:string,to:string){
    // A clipped drum keeps both edges visible at the halfway mark.
    c.save()
    const pitch=size*1.09
    c.beginPath();c.rect(-step*.13,-size*.908,8*step,pitch);c.clip()
    c.fillText(from,0,-progress*pitch)
    c.fillText(to,0,(1-progress)*pitch)
    c.restore()
  }
  roll(year,'2025','2026')
  const middle='  ·  One year '
  c.fillText(middle,4*step,0)
  c.translate((middle.length+4)*step,0)
  roll(when,'earlier','later')
  c.restore()
}
