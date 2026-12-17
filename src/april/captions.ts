import {type C,ease,type,tint} from '../overture/paint.ts'
import {cues as before} from '../march/captions.ts'
import {shots,descriptions} from './copy.ts'

export const cues:[number,string][]=[...before,...descriptions]
const ink='#081929',gold='#ffd17a',ivory='#fff7e3'

export function caption(c:C,w:number,h:number,t:number,low:boolean){
  const i=shots.findLastIndex(s=>s.at<=t)
  if(i<0)return
  const s=shots[i],a=w/h,small=a<1.12
  const late=t-s.at
  const next=i===0?178.38:shots[i+1]?.at??211
  const alpha=low?1:ease(.05,.36,late)*(1-ease(next-.34,next-.05,t))
  const size=small?Math.min(.0575*w,h*(i===0?.0302:.0332)):Math.min(w*.0294,h*.052)
  const x=w*.058,y=h*(small?.057:.098),limit=w*(small?.884:i===3?.437:i===4?.335:.367)
  const edge=[10.4,7.6,8.12,6.08,6.45][i]
  c.save()
  if(i===0&&!low)c.globalAlpha*=1-ease(9.36,10,late)
  if(small){
    const end=y+size*edge
    c.fillStyle=tint(c,0,0,0,end,ink,ink+'fc',ink+'ef',ink+'c9',ink+'00')
    c.fillRect(0,0,w,end)
  }else{
    c.save()
    c.scale(w*(i===3?.74:.665),Math.min(h*1.11,size*(i===0?24:i===3?11.2:19)))
    const shade=c.createRadialGradient(.21,.238,.195,.19,.237,.725)
    shade.addColorStop(0,ink+'ff')
    shade.addColorStop(.47,ink+(i===0?'d6':'bc'))
    shade.addColorStop(.73,ink+'51')
    shade.addColorStop(1,ink+'00')
    c.fillStyle=shade;c.fillRect(0,0,1.1,1.2)
    c.restore()
  }
  if(alpha<=0){c.restore();return}
  c.translate(x,y);c.globalAlpha*=alpha
  const january=i===1&&late<2.4
  type(c,january?'January 27, 2026':s.date,0,0,size*(small?.665:.615),gold,'600 Jet','left',limit)
  let top=.29*size
  for(const [j,line] of s.headline.entries()){
    const stress=typeof line!=='string',f=stress?line[1]*size:size
    top+=1.125*f
    const label=january?['Kimi K2.5 could run','up to 100','agents at once.',''][j]:stress?line[0]:line
    if(!label)continue
    c.save()
    if(i===1&&!low&&j===3)c.globalAlpha*=ease(4.46,5.06,late)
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
