import {type C,ease,tint,type} from '../overture/paint.ts'
import {descriptions as earlier} from '../june/captions.ts'
import {exposure,july} from './timing.ts'
import {news,narration} from './copy.ts'
import {amber,sky} from './frame.ts'
export const descriptions:[number,string][]=[...earlier,...narration]

export function caption(c:C,w:number,h:number,t:number,low:boolean){
  const i=news.findLastIndex(s=>s.at<=t)
  const {at,lines,day,quiet}=news[i]
  const next=news[i+1]?.at??july.end
  const {from,full,until,hidden}=exposure(at,next)
  const opacity=low?1:ease(from,full,t)*(1-ease(until,hidden,t))
  const small=w/h<1.12,area=w*(small?.884:.36)
  const size=small?Math.min(.0565*w,.032*h):Math.min(.0288*w,.052*h)
  const x=.058*w,y=h*(small?.057:.1)
  c.save()
  if(!low)c.globalAlpha*=ease(.15,.78,t)
  // Keep a constant backing through headline changes, even on cuts
  // from a dark room to the sunlit hall.
  if(small){
    // Hold the dark sky behind the last line as the bright city rises
    // into frame. Keep the same profile across all eleven headlines.
    const end=y+size*10.54
    c.fillStyle=tint(c,0,y,0,end,sky,sky+'ff',sky+'f9',sky+'ed',sky+'cd',sky+'6a',sky+'00')
    c.fillRect(0,0,w,end)
  }else{
    c.save();c.scale(.657*w,Math.max(.98*h,size*18.7))
    const g=c.createRadialGradient(.155,.24,.146,.131,.248,.723)
    for(const [s,a] of [[0,'ff'],[.27,'fa'],[.55,'d4'],[.79,'64'],[1,'00']] as const)g.addColorStop(s,sky+a)
    c.fillStyle=g;c.fillRect(0,0,1,1.35);c.restore()
  }
  c.translate(x,y)
  c.save()
  if(at===july.weights||at===july.alliance){
    if(!low)c.globalAlpha*=ease(july.alliance,july.alliance+.38,t)*(1-ease(july.letter-.39,july.letter,t))
  }else c.globalAlpha*=opacity
  type(c,day,0,0,size*(small?.665:.615),quiet?'#ecd9c4':amber,'600 Jet','left',area)
  c.restore()
  c.globalAlpha*=opacity
  let dy=size*.29
  for(const line of lines){
    const accent=typeof line!=='string',em=size*(accent?line[1]:1)
    dy+=1.125*em
    type(c,accent?line[0]:line,0,dy,em,accent?amber:'#fff7e3',accent?'900 Gotham':'700 Gotham','left',area)
  }
  c.restore()
}
