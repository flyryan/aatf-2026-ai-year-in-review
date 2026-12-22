import {type C,ease,type,tint} from '../overture/paint.ts'
import {cues as january} from '../january/captions.ts'
import {shots,descriptions,puzzleScores} from './copy.ts'

export const cues:[number,string][]=[...january,...descriptions]
const cream='#fff7e3', honey='#ffcf74'
function compare(c:C,t:number,low:boolean,top:number,size:number,max:number){
  const width=Math.min(max,size*10.84)
  for(const [i,row] of puzzleScores.entries()){
    const age=t-row.at
    if(age<0)break
    const y=top+(1.4+i*1.92)*size
    const ink=i?honey:cream
    c.save()
    c.globalAlpha*=low?1:ease(0,.26,age)
    type(c,row.model,0,y,.795*size,cream,'600 Work','left',width*.665)
    type(c,row.value+'%',width,y,.825*size,ink,'900 Gotham','right',width*.32)
    // Both measurements start at the same origin and use the same scale.
    const len=width*row.value*.01*(low?1:ease(.04,.69,age))
    c.fillStyle='#f9e1ba38';c.fillRect(0,y+.28*size,width,.088*size)
    c.fillStyle=ink;c.fillRect(0,y+.28*size,len,.088*size)
    c.restore()
  }
}
export function caption(c:C,w:number,h:number,t:number,low:boolean){
  const mobile=w/h<1.12,stripe=t>=105&&t<113,music=t>=113&&t<121,puzzle=t>=121
  const index=Math.max(0,shots.findLastIndex(s=>t>=s.at))
  const shot=shots[index]
  const start=shot.at+(index===0?.46:0)
  const end=shots[index+1]?.at??140
  const visibility=low?1:ease(start,start+.31,t)*(1-ease(end-.27,end-.025,t))
  const mobileSize=Math.min(w*.0585,h*.0357)
  const size=mobile?(puzzle?Math.min(mobileSize,h*.032):mobileSize):Math.min(w*.029,h*.052)
  const max=mobile?w*.885:w*(stripe?.39:music||puzzle?.356:.399)
  const x=w*.059,y=h*(mobile?.059:.106)
  const tone=stripe?'#081925':'#081a29'
  // Keep the music box exposure continuous across the date change.
  const reveal=puzzle?(low?1:ease(121,122.3,t)):0
  c.save()
  if(mobile){
    // At the fastest part of the pullback the tickets run under the
    // credit. Keep the dark field through that line, then taper it off.
    const base=mobileSize*(stripe?11.66:music||puzzle?8.77:8.52)
    const bottom=y+base+(size*10.64-base)*reveal
    c.fillStyle=tint(c,0,0,0,bottom,tone+'fe',tone+'ee',tone+'d7',tone+(stripe?'cf':'bd'),tone+'00')
    c.fillRect(0,0,w,bottom)
  }else{
    c.save()
    c.scale(w*(stripe?.66:.625),h*(stripe?.97:.825+.145*reveal))
    const shadow=c.createRadialGradient(.216,.28,.13,.193,.245,.754)
    shadow.addColorStop(0,tone+(stripe?'f5':'8c'))
    shadow.addColorStop(.54,tone+(stripe?'e5':'67'))
    shadow.addColorStop(.75,tone+(stripe?'9d':'2a'))
    shadow.addColorStop(1,tone+'00')
    c.fillStyle=shadow;c.fillRect(0,0,1.98,1.5)
    c.restore()
  }
  if(visibility<=0){c.restore();return}
  c.globalAlpha*=visibility
  c.translate(x,y+(low?0:(1-visibility)*size*.16))
  let dy=size*.25
  type(c,shot.date,0,0,size*(mobile?.7:.615),honey,'600 Jet','left',max)
  for(const item of shot.headline){
    const gold=typeof item!=='string'
    const f=gold?item[1]*size:size
    dy+=f*1.135
    type(c,gold?item[0]:item,0,dy,f,gold?honey:cream,gold?'900 Gotham':'700 Gotham','left',max)
  }
  if(puzzle)compare(c,t,low,dy,size,max)
  dy+=size*.44
  for(const s of shot.detail){
    const f=size*(stripe?.786:mobile?.715:.646)
    dy+=f*1.32
    type(c,s,0,dy,f,cream,stripe?'700 Gotham':'600 Work','left',max)
  }
  c.restore()
}
