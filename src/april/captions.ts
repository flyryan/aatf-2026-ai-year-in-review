import {type C,ease,mix,type,tint} from '../overture/paint.ts'
import {caption as marchCaption,cues as before} from '../march/captions.ts'
import {shots,descriptions} from './copy.ts'
import {glassCaption} from './glassCaption.ts'
import {april as cut,comparisonOpacity,dissolve} from './timing.ts'
import {flightLabel} from './flightLabel.ts'
import {aceDate} from './aceDate.ts'
import {before as lead,turning} from './whip.ts'

export const cues:[number,string][]=[...before,...descriptions]
const ink='#081929',gold='#ffd17a',ivory='#fff7e3'

// Where each headline sits, and how far the dark behind it must reach.
function plan(w:number,h:number,t:number,low:boolean){
  const index=shots.findLastIndex(s=>s.at<=t)
  const i=index-shots.findIndex(s=>s.at===cut.proof)
  const s=shots[index],a=w/h,small=a<1.12,late=t-s.at
  const size=small?Math.min(.0575*w,h*(i===0?.0302:.0332)):Math.min(w*.0294,h*.052)
  const paper=i===0?(low?1:1-ease(8.81,9.98,late)):0
  // The vignette belongs to the set. Keep it steady while the same
  // scorecard carries the old results into the publication date.
  const court=i===3?(low?Number(t<cut.card):1-ease(dissolve,cut.card,t)):0
  return {index,i,s,small,late,size,paper,court,x:w*.058,y:h*(small?.057:.098)}
}

// The dark behind the words is part of the room. In the turn from the desk
// to the court, each room carries its own.
export function backing(c:C,w:number,h:number,t:number,low:boolean){
  const {i,small,late,size,paper,court,y}=plan(w,h,t,low)
  const edge=[7.6+2.8*paper,7.6,8.12,mix(6.45,6.08,court),6.45][i]
  c.save()
  if(i===0&&!low)c.globalAlpha*=ease(0,.41,late)
  if(small){
    const end=y+(i===0?mix(Math.min(.0575*w,h*.0332),size,paper):size)*edge
    c.fillStyle=tint(c,0,0,0,end,ink,ink+'fc',ink+'ef',ink+'c9',ink+'00')
    c.fillRect(0,0,w,end)
  }else{
    c.save()
    c.scale(w*mix(.665,.74,court),Math.min(h*1.11,size*(i<=1?13.45+10.55*paper:mix(19,11.2,court))))
    const shade=c.createRadialGradient(.21,.238,.195,.19,.237,.725)
    shade.addColorStop(0,ink+'ff')
    shade.addColorStop(.47,ink+Math.round(188+26*paper).toString(16))
    shade.addColorStop(.73,ink+'51')
    shade.addColorStop(1,ink+'00')
    c.fillStyle=shade;c.fillRect(0,0,1.1,1.2)
    c.restore()
  }
  c.restore()
}

export function caption(c:C,w:number,h:number,t:number,low:boolean){
  if(t<cut.proof){
    const age=t-cut.glass,elapsed=t-cut.start
    if(!low&&elapsed<.62){
      c.save()
      c.globalAlpha*=1-ease(0,.62,elapsed)
      marchCaption(c,w,h,cut.start,false)
      c.restore()
    }
    if(age>=0)glassCaption(c,w,h,age,low)
    return
  }
  const {index,i,s,small,late,size,x,y}=plan(w,h,t,low)
  const next=i===0?cut.flight-.62:shots[index+1]?.at??cut.end+3
  // The workroom fades in with its headline. Let the picture carry the text
  // so a second fade cannot darken it twice. The words are off the screen
  // while the camera turns to the court.
  const settle=low||s.at!==cut.rally?1:ease(.13,.41,late)
  const enter=low||s.at===cut.press?1:s.at===cut.rally?settle:
    s.at===cut.results?ease(.47,.84,late):ease(i===0?.23:.05,i===0?.64:.36,late)
  const leave=s.at===cut.flight?comparisonOpacity(t):low?1:s.at===cut.press?1-ease(next-lead-.2,next-lead+.05,t):1-ease(next-.34,next-.05,t)
  const alpha=enter*leave
  const limit=w*(small?.884:i===3?.437:i===4?.335:.367)
  if(low||!turning(t-cut.rally))backing(c,w,h,t,low)
  c.save()
  if(i===0&&!low)c.globalAlpha*=ease(0,.41,late)
  c.translate(x,y)
  // Only the headlines fade. Keep the date on screen across the change
  // of camera and the instant when neither headline is showing.
  const ace=s.at===cut.rally||s.at===cut.results
  if(ace){
    c.save();c.globalAlpha*=settle
    aceDate(c,t,size*(small?.665:.615),w*(small?.884:.37),low)
    c.restore()
  }
  if(alpha<=0){c.restore();return}
  c.globalAlpha*=alpha
  if(i===1){
    flightLabel(c,size,limit,small,late,low)
    c.restore()
    return
  }
  if(!ace)type(c,s.date,0,0,size*(small?.665:.615),gold,'600 Jet','left',limit)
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
