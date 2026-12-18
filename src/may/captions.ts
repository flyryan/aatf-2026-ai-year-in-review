import {type C,ease,mix,type,tint,windowed} from '../overture/paint.ts'
import {cues as before} from '../april/captions.ts'
import {news,descriptions} from './copy.ts'
import {may} from './timing.ts'

export const cues:[number,string][]=[...before,...descriptions]
const cream='#fff7e3',gold='#ffd17a',ink='#081929'

export function caption(c:C,w:number,h:number,t:number,low:boolean,angle?:number){
  const i=news.findLastIndex(n=>n.at<=t)
  if(i<0)return
  const {at,day,lines,follow}=news[i],next=news[i+1]?.at??may.end+2
  const portrait=w/h<1.12
  const area=portrait?.884*w:.369*w
  const size=portrait?Math.min(.0575*w,.033*h):Math.min(w*.0292,h*.052)
  const x=.058*w,y=h*(portrait?.057:.098)
  const edge=portrait?y+size*9.15:Math.min(h*1.35,size*15.4)
  c.save()
  if(!low&&t>46.33&&t<50.16){
    c.globalAlpha*=1-windowed(t,46.33,46.94,49.32,50.16)
    if(c.globalAlpha<=.001){c.restore();return}
  }
  if(!low&&t<1)c.globalAlpha*=ease(.06,.75,t)
  if(portrait){
    c.fillStyle=tint(c,0,0,0,edge,ink,ink+'fc',ink+'ec',ink+'d8',ink+'77',ink+'00')
    c.fillRect(0,0,w,edge)
  }else{
    c.save()
    const fold=low?Number(at===may.fold):windowed(t,8.36,10.36,18.29,19.71)
    const winter=low?Number(at===may.winter||at===may.boot):windowed(t,may.boot-.71,may.boot+.71,may.compass-.64,may.compass+.64)
    c.scale(w*mix(mix(.704,.562,fold),.513,winter),edge)
    const blue=(a:number,b:number)=>'rgba(8,25,41,'+mix(a,b,fold)/255+')'
    const shade=c.createRadialGradient(.16,.206,.193,.19,.232,.705)
    shade.addColorStop(0,ink);shade.addColorStop(.42,blue(228,250))
    shade.addColorStop(.69,blue(97,180));shade.addColorStop(1,ink+'00')
    c.fillStyle=shade;c.fillRect(0,0,1,1.05)
    c.restore()
  }
  c.translate(x,y)
  if(!low&&angle===undefined)c.globalAlpha*=ease(at+(at===may.paper?1:.03),at+(at===may.paper?1.49:.46),t)*(1-ease(next-.42,next-.015,t))
  type(c,day,0,0,size*(portrait?.665:.615),gold,'600 Jet','left',area)
  let top=.29*size
  const main=angle===undefined?lines:angle===30
    ?['At 30°, two diagonals','measure an inch too.','That makes nine pairs.']
    :['Each brass rod spans','an inch. Tilt the pins','to find more pairs.']
  for(const line of main){
    const accent=typeof line!=='string'
    const f=accent?line[1]*size:size
    top+=1.125*f
    type(c,accent?line[0]:line,0,top,f,accent?gold:cream,accent?'900 Gotham':'700 Gotham','left',area)
  }
  if(follow){
    const [delay,...tail]=follow
    c.globalAlpha*=low?1:ease(delay,delay+.42,t-at)
    top+=size*.39
    for(const line of tail){
      const f=size*(portrait?.735:.72)
      top+=1.28*f
      const warning=at===may.range&&line==='3 of 10 trials.'
      type(c,line,0,top,warning?f*1.26:f,warning?'#ffab90':cream,warning?'700 Gotham':'600 Work','left',area)
    }
  }
  c.restore()
}
