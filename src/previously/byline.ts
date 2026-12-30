import {type C,ease,type} from '../overture/paint.ts'

// How the film is made, in the small print of the two guest films (astra/titles.ts, opus/words.ts):
// the same type at the same place, for as long as Astra's. The ground under it is there before the
// white page comes and still there when the words have gone, so nothing changes behind them.
export const says=['Code draws this film live as you watch.','Pause anywhere to see how.'] as const
export const bylineOpacity=(t:number,low=false)=>low?+(t>=.86&&t<8.07):ease(.54,1.18,t)*(1-ease(7.72,8.42,t))
export function byline(c:C,w:number,h:number,t:number,low:boolean){
  const show=bylineOpacity(t,low)
  if(show<=0)return
  const phone=w/h<1.2,size=Math.min(w*(phone?.039:.0188),h*(phone?.029:.031)),lines=phone?says:[says.join(' ')]
  c.save();c.globalAlpha*=show
  const g=c.createLinearGradient(0,h*.765,0,h)
  g.addColorStop(0,'#06131e00');g.addColorStop(.6,'#06131ec4');g.addColorStop(1,'#06131ef3')
  c.fillStyle=g;c.fillRect(0,h*.765,w,h*.235)
  // On white, words that fade together with their ground would turn grey first.
  if(!low)c.globalAlpha*=1-ease(7.56,8.02,t)
  c.shadowColor='#030e17';c.shadowBlur=size*.24;c.shadowOffsetY=size*.058
  lines.forEach((s,i)=>type(c,s,w/2,h*.929-(lines.length-1-i)*1.23*size,size,'#fff6e4','600 Work','center',.9*w))
  c.restore()
}
