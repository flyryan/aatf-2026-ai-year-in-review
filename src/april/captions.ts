import {type C,ease,mix,type,tint} from '../overture/paint.ts'
import {caption as marchCaption,cues as before} from '../march/captions.ts'
import {shots,descriptions} from './copy.ts'
import {glassCaption} from './glassCaption.ts'
import {april as cut} from './timing.ts'
import {flightLabel} from './flightLabel.ts'

export const cues:[number,string][]=[...before,...descriptions]
const ink='#081929',gold='#ffd17a',ivory='#fff7e3'

export function caption(c:C,w:number,h:number,t:number,low:boolean){
  if(t<cut.proof){
    const age=t-cut.glass
    if(!low&&age<.39){
      c.save()
      c.translate(0,h*ease(.04,1.16,age))
      c.globalAlpha*=1-ease(0,.39,age)
      marchCaption(c,w,h,cut.glass,false)
      c.restore()
    }
    glassCaption(c,w,h,age,low)
    return
  }
  const index=shots.findLastIndex(s=>s.at<=t)
  const i=index-shots.findIndex(s=>s.at===cut.proof)
  const s=shots[index],a=w/h,small=a<1.12
  const late=t-s.at
  const next=i===0?cut.flight-.62:shots[index+1]?.at??cut.end+3
  const alpha=low?1:ease(i===0?.23:.05,i===0?.64:.36,late)*(1-ease(next-.34,next-.05,t))
  const size=small?Math.min(.0575*w,h*(i===0?.0302:.0332)):Math.min(w*.0294,h*.052)
  const x=w*.058,y=h*(small?.057:.098),limit=w*(small?.884:i===3?.437:i===4?.335:.367)
  const paper=i===0?(low?1:1-ease(8.81,9.98,late)):0
  // The vignette belongs to the set. Keep it steady while the same
  // scorecard carries the old results into the publication date.
  const court=i===3&&t<cut.card
  const edge=[7.6+2.8*paper,7.6,8.12,court?6.08:6.45,6.45][i]
  c.save()
  if(i===0&&!low)c.globalAlpha*=ease(0,.41,late)
  if(small){
    const end=y+(i===0?mix(Math.min(.0575*w,h*.0332),size,paper):size)*edge
    c.fillStyle=tint(c,0,0,0,end,ink,ink+'fc',ink+'ef',ink+'c9',ink+'00')
    c.fillRect(0,0,w,end)
  }else{
    c.save()
    c.scale(w*(court?.74:.665),Math.min(h*1.11,size*(court?11.2:i<=1?13.45+10.55*paper:19)))
    const shade=c.createRadialGradient(.21,.238,.195,.19,.237,.725)
    shade.addColorStop(0,ink+'ff')
    shade.addColorStop(.47,ink+Math.round(188+26*paper).toString(16))
    shade.addColorStop(.73,ink+'51')
    shade.addColorStop(1,ink+'00')
    c.fillStyle=shade;c.fillRect(0,0,1.1,1.2)
    c.restore()
  }
  if(alpha<=0){c.restore();return}
  c.translate(x,y);c.globalAlpha*=alpha
  if(i===1){
    flightLabel(c,size,limit,small,late,low)
    c.restore()
    return
  }
  type(c,s.date,0,0,size*(small?.665:.615),gold,'600 Jet','left',limit)
  let top=.29*size
  for(const [j,line] of s.headline.entries()){
    const stress=typeof line!=='string',f=stress?line[1]*size:size
    top+=1.125*f
    const label=stress?line[0]:line
    c.save()
    if(i===4&&!low&&j>1)c.globalAlpha*=ease(1.06,1.37,late)
    if(c.globalAlpha>0)type(c,label,0,top,f,stress?gold:ivory,stress?'900 Gotham':'700 Gotham','left',limit)
    c.restore()
  }
  if(s.detail.length){
    const k=low?1:ease(3.46,3.86,late)
    if(k>0){
      top+=size*.39;c.globalAlpha*=k
      for(const line of s.detail){
        const f=size*(small?.73:.7)
        top+=1.29*f
        type(c,line,0,top,f,ivory,'600 Work','left',limit)
      }
    }
  }
  c.restore()
}
