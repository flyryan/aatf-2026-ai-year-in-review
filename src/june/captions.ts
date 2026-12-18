import {type C,ease,tint,type} from '../overture/paint.ts'
import {cues as earlier,caption as mayCaption} from '../may/captions.ts'
import {may} from '../may/timing.ts'
import {news,narration} from './copy.ts'
import {june} from './timing.ts'

export const descriptions:[number,string][]=[...earlier,...narration]
const gold='#ffd17a',paper='#fff7e3',ink='#081929'

export function caption(c:C,w:number,h:number,t:number,low:boolean){
  if(!low&&t<.59){
    c.save();c.globalAlpha=1-ease(.02,.55,t)
    mayCaption(c,w,h,may.end,false);c.restore()
  }
  const i=news.findLastIndex(n=>n.at<=t)
  const {at,day,lines,follow,quiet}=news[i],next=news[i+1]?.at??june.end+2
  const small=w/h<1.12,x=w*.058,y=h*(small?.057:.10)
  const size=small?Math.min(.0575*w,.033*h):Math.min(w*.0292,h*.052)
  const area=w*(small?.884:.366)
  const appear=at===0?.89:at===june.silicon?.47:.04
  const out=next===june.silicon?3.06:.49
  const opacity=low?1:ease(at+appear,at+appear+.44,t)*(1-ease(next-out,next-out+.41,t))
  c.save()
  // The window has no caption. Let the whole skyline come into view.
  if(!low)c.globalAlpha*=ease(.53,1.19,t)*(1-ease(79.06,79.79,t)+ease(81.88,82.62,t))
  if(small){
    const end=y+size*9.67
    c.fillStyle=tint(c,0,0,0,end,ink,ink+'fc',ink+'f0',ink+'db',ink+'81',ink+'00')
    c.fillRect(0,0,w,end)
  }else{
    c.save();c.scale(.642*w,Math.max(.89*h,size*17))
    const g=c.createRadialGradient(.18,.221,.137,.205,.254,.737)
    for(const [u,a] of [[0,'ff'],[.34,'ec'],[.61,'9a'],[.83,'39'],[1,'00']] as const)g.addColorStop(u,ink+a)
    c.fillStyle=g;c.fillRect(0,0,1,1.3);c.restore()
  }
  c.translate(x,y)
  const label=quiet?'#eedcc8':gold
  const sony=at===june.ace||i===2
  c.save();c.globalAlpha*=!low&&sony?ease(11,11.5,t)*(1-ease(23.5,23.95,t)):opacity
  type(c,day,0,0,size*(small?.665:.615),label,'600 Jet','left',area)
  c.restore()
  c.globalAlpha*=opacity
  let top=.29*size
  for(const line of lines){
    const accent=typeof line!=='string',f=accent?size*line[1]:size
    top+=1.125*f
    type(c,accent?line[0]:line,0,top,f,accent?gold:paper,accent?'900 Gotham':'700 Gotham','left',area)
  }
  if(follow){
    const [delay,...extra]=follow
    if(!low)c.globalAlpha*=ease(at+delay,at+delay+.43,t)
    top+=.39*size
    for(const line of extra){
      const accent=line==='under eight hours.'||line==='from 16.6% to 25.2%.'
      const f=size*(accent?.818:small?.735:.728)
      top+=f*1.28
      type(c,line,0,top,f,accent?gold:paper,accent?'700 Gotham':'600 Work','left',area)
    }
  }
  c.restore()
}
