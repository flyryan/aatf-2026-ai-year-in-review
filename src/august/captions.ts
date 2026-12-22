import {type C,ease,tint,type} from '../overture/paint.ts'
import {descriptions as before} from '../july/captions.ts'
import {august,display} from './timing.ts'
import {news,narration} from './copy.ts'
import {amber,sky} from './stage.ts'

export const descriptions:[number,string][]=[...before,...narration]

// The same London panorama crosses the August / September edit.
export function shade(c:C,w:number,h:number,t:number,low:boolean){
  const small=w/h<1.12,y=h*(small?.057:.1)
  const size=small?Math.min(.0565*w,.032*h):Math.min(.0288*w,.052*h)
  // Let the leftmost star and the example's title shine through,
  // then restore the usual falloff as the cyclone covers the sky.
  const inSky=1-ease(4.94,5.56,t)
  c.save()
  if(!low){
    const leave=display(august.editor,august.sign)
    c.globalAlpha*=1-ease(leave.until,leave.hidden,t)+ease(31.87,32.48,t)
  }
  if(small){
    const end=y+size*(10.54-inSky*3.97)
    c.fillStyle=tint(c,0,y,0,end,sky,sky+'ff',sky+'f9',sky+'ed',sky+'cd',sky+'6a',sky+'00')
    c.fillRect(0,0,w,end)
  }else{
    c.save();c.scale((.634-.104*inSky)*w,Math.max(.98*h,size*18.7))
    const g=c.createRadialGradient(.155,.24,.146,.131,.248,.723)
    for(const [s,a] of [[0,'ff'],[.27,'fa'],[.55,'d4'],[.79,'64'],[1,'00']] as const)g.addColorStop(s,sky+a)
    c.fillStyle=g;c.fillRect(0,0,1,1.35);c.restore()
  }
  c.restore()
}

export function caption(c:C,w:number,h:number,t:number,low:boolean,withShade=true){
  const i=news.findLastIndex(s=>s.at<=t)
  const {at,day,subject,lines,follow,quiet}=news[i]
  const {from,full,until,hidden}=display(at,news[i+1]?.at??august.end)
  const opacity=low?1:ease(from,full,t)*(1-ease(until,hidden,t))
  const small=w/h<1.12,area=w*(small?.884:.36)
  const size=small?Math.min(.0565*w,.032*h):Math.min(.0288*w,.052*h)
  const x=.058*w,y=h*(small?.057:.1)
  c.save()
  // The editor's glass opens onto a clear sky. Bring the shaded area
  // back as the cabin enters, before the Pixel caption needs it.
  if(!low)c.globalAlpha*=ease(.15,.78,t)
  if(withShade)shade(c,w,h,t,low)
  c.translate(x,y)
  c.globalAlpha*=opacity
  let dy=size*.29
  if(subject){
    dy+=size*.54
    type(c,subject,0,dy,size*.625,amber,'700 Gotham','left',area)
  }
  const rows=lines.map(line=>{
    const accent=typeof line!=='string',em=size*(accent?line[1]:1)
    dy+=1.125*em
    return {text:accent?line[0]:line,em,accent,baseline:dy}
  })
  type(c,day,0,0,size*(small?.665:.615),quiet?'#ecd9c4':amber,'600 Jet','left',area)
  for(const {text,em,accent,baseline} of rows){
    type(c,text,0,baseline,em,accent?amber:'#fff7e3',accent?'900 Gotham':'700 Gotham','left',area)
  }
  if(follow){
    const [delay,...extra]=follow
    if(!low)c.globalAlpha*=ease(at+delay,at+delay+.43,t)
    for(const [n,line] of extra.entries())
      type(c,line,0,dy+size*(.39+.94*(n+1)),size*.735,'#fff7e3','600 Work','left',area)
  }
  c.restore()
}
