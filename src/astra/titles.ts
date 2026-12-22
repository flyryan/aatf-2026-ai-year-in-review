import {type C,ease,type as word} from '../overture/paint.ts'
import {credit} from './cues.ts'

export const bylineOpacity=(t:number)=>ease(.54,1.18,t)*(1-ease(7.72,8.42,t))
export function titles(c:C,t:number,print=true){
  const {width:w,height:h}=c.canvas
  const phone=w/h<1.2
  const alpha=1-ease(5.46,6.28,t)
  if(alpha>0){
    const x=w*.057,em=Math.min(w*(phone?.054:.0296),h*(phone?.042:.054))
    const y=h*(phone?.061:.102)
    const lines=phone?['GPT-6.3 Astra could','follow sound and','motion together','in a video.']:
      ['GPT-6.3 Astra','could follow','sound and motion','together in a video.']
    const bottom=y+em*5.2
    const grad=phone?c.createLinearGradient(0,0,0,bottom+em*1.5):c.createLinearGradient(0,0,w*.439,0)
    grad.addColorStop(0,'#06192afb')
    grad.addColorStop(.58,'#061929f0')
    grad.addColorStop(.78,phone?'#071827ae':'#071827aa')
    grad.addColorStop(1,'#07192700')
    c.save();c.globalAlpha*=alpha
    c.fillStyle=grad;c.fillRect(0,0,w,h)
    c.globalAlpha*=ease(.05,.42,t)
    word(c,'December 11, 2026',x,y,em*(phone?.68:.61),'#ffd27a','600 Jet')
    for(const [i,line] of lines.entries()){
      const lit=line.includes('sound')||phone&&i===2
      word(c,line,x,y+em*(1.29+i*1.13),em,lit?'#ffd47f':'#fff7e4',lit?'900 Gotham':'700 Gotham','left',w*(phone?.89:.375))
    }
    c.restore()
  }
  // A single production credit at the foot of the frame. Keep it clear of
  // the glass and out of the city once the camera passes the drop.
  const show=bylineOpacity(t)
  if(show>0){
    c.save();c.globalAlpha*=show
    const g=c.createLinearGradient(0,h*.765,0,h)
    g.addColorStop(0,'#06131e00');g.addColorStop(.6,'#06131ec4');g.addColorStop(1,'#06131ef3')
    c.fillStyle=g;c.fillRect(0,h*.765,w,h*.235)
    if(!print){c.restore();return}
    const size=Math.min(w*(phone?.039:.0188),h*(phone?.029:.031))
    const lines=phone?credit.replace(' to make','\nto make').split('\n'):[credit]
    c.shadowColor='#030e17'
    c.shadowBlur=size*.24;c.shadowOffsetY=size*.058
    lines.forEach((s,i)=>word(c,s,w/2,h*.929-(lines.length-1-i)*1.23*size,size,'#fff6e4','600 Work','center',.9*w))
    c.restore()
  }
}
