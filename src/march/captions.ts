import {type C,ease,type,tint} from '../overture/paint.ts'
import {cues as before} from '../february/captions.ts'
import {shots,descriptions} from './copy.ts'
export const cues:[number,string][]=[...before,...descriptions]
const cream='#fff7e3',gold='#ffd17a'
export function caption(c:C,w:number,h:number,t:number,low:boolean){
  const idx=shots.findLastIndex(s=>s.at<=t)
  if(idx<0)return
  const s=shots[idx],mobile=w/h<1.12,night=idx===0,tea=idx===1,mac=idx===2,game=idx>=3
  const at=s.at+(night?.14:idx===3?.14:.02)
  const next=mac?156.68:shots[idx+1]?.at??180
  const show=low?1:ease(at,at+.28,t)*(1-ease(next-.31,next-.06,t))
  const opacity=low?1:mac?1-ease(156.12,157.24,t):game?ease(158,158.59,t):1
  if(opacity<=0)return
  const size=mobile?Math.min(w*.058,h*(night?.0294:game?.0312:.034)):Math.min(w*(game?.0283:.0292),h*.052)
  const max=w*(mobile?.877:tea?.383:mac?.34:game?.334:.363)
  const x=w*.058,y=h*(mobile?.057:.098)
  c.save()
  c.globalAlpha*=opacity
  const ink='#081929'
  if(mobile){
    const end=y+size*(night?10:game?9.36:7.94)
    c.fillStyle=tint(c,0,0,0,end,ink+'ff',ink+'fb',ink+'eb',ink+'c1',ink+'00')
    c.fillRect(0,0,w,end)
  }else{
    c.save()
    c.scale(w*(game?.55:mac?.57:.612),tea?Math.min(h*.564,size*12.2):h)
    const sh=c.createRadialGradient(.184,.275,.202,.176,.217,.734)
    sh.addColorStop(0,ink+(night?'90':game?'9f':'fb'))
    sh.addColorStop(.55,ink+(tea?'e4':night?'6f':mac?'c9':'95'))
    sh.addColorStop(.78,ink+(tea?'a1':'36'))
    sh.addColorStop(1,ink+'00')
    c.fillStyle=sh;c.fillRect(0,0,2,1)
    c.restore()
  }
  // Drawing fully transparent glyphs can poison WebKit's glyph cache.
  const label=game?(low?1:ease(158.14,158.44,t)):show
  if(label<=0){c.restore();return}
  c.translate(x,y)
  // Keep the date and the attribution immobile across the change of copy.
  c.save()
  c.globalAlpha*=label
  type(c,s.date,0,0,size*(mobile?.67:.61),gold,'600 Jet','left',max)
  if(game){
    const by=mobile?h*.829:h*.746
    type(c,'Original game by AATF',0,by-y,Math.min(size*.64,h*.025),cream,'600 Work','left',max)
  }
  c.restore()
  if(show<=0){c.restore();return}
  c.globalAlpha*=show
  let top=.264*size
  for(const line of s.headline){
    const stress=typeof line!=='string',f=stress?line[1]*size:size
    top+=1.135*f
    type(c,stress?line[0]:line,0,top,f,stress?gold:cream,stress?'900 Gotham':'700 Gotham','left',max)
  }
  top+=size*.38
  for(const line of s.detail){
    const f=size*(mobile?.71:.682)
    top+=1.32*f
    type(c,line,0,top,f,cream,'600 Work','left',max)
  }
  c.restore()
}
