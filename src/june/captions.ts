import {type C,ease,tint,type} from '../overture/paint.ts'
import {cues as earlier,caption as mayCaption} from '../may/captions.ts'
import {may} from '../may/timing.ts'
import {news,narration,exposure,trainingTimes} from './copy.ts'
import {events,june} from './timing.ts'

export const descriptions:[number,string][]=[...earlier,...narration]
const clamp=(x:number)=>Math.max(0,Math.min(1,x))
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
  const {from,visible,until,hidden}=exposure(at,next)
  const opacity=low?1:ease(from,visible,t)*(1-ease(until,hidden,t))
  c.save()
  // The window has no caption. Let the whole skyline come into view.
  if(!low)c.globalAlpha*=ease(.42,1,t)*(1-ease(june.silicon-2.94,june.silicon-2.21,t)+ease(june.silicon-.12,june.silicon+.62,t))
  if(small){
    // The scanner's white housing rises behind this story's last lines.
    // Carry the solid part of the backing past them.
    const scanner=low?Number(at===june.signals):ease(june.signals-.3,june.signals+.4,t)
    const end=y+size*(9.67+2.05*scanner)
    c.fillStyle=tint(c,0,0,0,end,ink,ink+'fc',ink+'f0',ink+'db',ink+'81',ink+'00')
    c.fillRect(0,0,w,end)
    if(scanner){c.save();c.globalAlpha*=scanner;c.fillRect(0,0,w,end);c.restore()}
  }else{
    c.save();c.scale(.642*w,Math.max(.89*h,size*17))
    const g=c.createRadialGradient(.18,.221,.137,.205,.254,.737)
    for(const [u,a] of [[0,'ff'],[.34,'ec'],[.61,'9a'],[.83,'39'],[1,'00']] as const)g.addColorStop(u,ink+a)
    c.fillStyle=g;c.fillRect(0,0,1,1.3);c.restore()
  }
  c.translate(x,y)
  const label=quiet?'#eedcc8':gold
  const sony=at>=june.ace&&at<june.stop
  c.save();c.globalAlpha*=!low&&sony?ease(june.ace,june.ace+.5,t)*(1-ease(june.stop-.5,june.stop-.05,t)):opacity
  type(c,day,0,0,size*(small?.665:.615),label,'600 Jet','left',area)
  c.restore()
  c.globalAlpha*=opacity
  let top=.29*size
  for(const line of lines){
    const accent=typeof line!=='string',f=accent?size*line[1]:size
    top+=1.125*f
    type(c,accent?line[0]:line,0,top,f,accent?gold:paper,accent?'900 Gotham':'700 Gotham','left',area)
  }
  if(at===june.fleet||at===june.debug){
    const paired=at===june.fleet
    const rows=paired?trainingTimes:
      [[3.05,'normally','2–3 days',0],[4.90,'Claude','~2 hours',0]] as const
    if(!paired){
      c.save()
      if(!low)c.globalAlpha*=ease(at+2.3,at+2.74,t)
      top+=size*1.42
      type(c,'Debugging time:',0,top,.68*size,'#e2cfa6','600 Work');c.restore()
    }
    for(const [i,[delay,key,value,minutes]] of rows.entries()){
      c.save()
      if(!low)c.globalAlpha*=ease(at+delay,at+delay+.44,t)
      top+=size*(paired?(i===0?1.61:1.66):i===0?1.18:1.22)
      const span=Math.min(area*.966,size*(paired?12.7:10.2))
      type(c,key,0,top,(paired?.7:.765)*size,paper,'600 Work','left',span*.66)
      type(c,value,span,top,.817*size,i===0?paper:gold,'700 Gotham','right',span*(paired?.33:.62))
      if(paired){
        // Both times on one scale. Each line fills while its robots train.
        const [from,to]=i===0?[at+1.9,events.pull+.6]:[events.seat(0)-.3,events.seat(7)]
        // The first one runs on past its 90 minutes and fades.
        const y=top+.32*size,r=.085*size,full=span*.93/90,k=low?1:clamp((t-from)/(to-from))
        const l=k*(i===0?span:full*minutes),color=i===0?'#cfd8da':gold
        const g=c.createLinearGradient(0,0,span,0)
        g.addColorStop(0,color);g.addColorStop(.92,color);g.addColorStop(1,color+'00')
        c.fillStyle='#ffffff1c';c.beginPath();c.roundRect(0,y,span,2*r,r);c.fill()
        c.fillStyle=g;c.beginPath();c.roundRect(0,y,Math.max(2*r,l),2*r,r);c.fill()
      }
      c.restore()
    }
  }else if(follow){
    const [delay,...extra]=follow
    if(!low)c.globalAlpha*=ease(at+delay,at+delay+.43,t)
    top+=.39*size
    for(const line of extra){
      const accent=line==='from 16.6% to 25.2%.'||line.startsWith('61%')||line.startsWith('Design took')
      const f=size*(accent?.818:small?.735:.728)
      top+=f*1.28
      type(c,line,0,top,f,accent?gold:paper,accent?'700 Gotham':'600 Work','left',area)
    }
  }
  c.restore()
}
