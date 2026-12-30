import {cue,lasts} from './time.ts'
import {look,spot} from './moves.ts'
import {gold,paintSign,type Sign} from './letters.ts'
import {upright} from '../shape.ts'
import {released} from './numbers.ts'

// The words over the city, and where they stand in the picture.
const statement='900 Gotham',plain='700 Gotham'
export const address='news.aatf.ai'
export const every='A new edition is generated every morning.'
export const cut='The first full cut',days=released.says,how='from the first message to this release'
export type Name='source'|'made'|'released'
export const names=['source','made','released'] as const
// Far behind the city, so that the lake in its middle mirrors them. Centre and
// width as parts of the picture, seen at this second.
export const places=(phone:boolean):Record<Name,{at:readonly [number,number],wide:number,depth:number,when:number}>=>phone?{
  source:{at:[.5,.222],wide:.86,depth:126,when:9.4},made:{at:[.5,.165],wide:.88,depth:110,when:24},released:{at:[.5,.185],wide:.88,depth:110,when:26.6}
}:{
  source:{at:[.5,.215],wide:.47,depth:128,when:9.4},made:{at:[.5,.150],wide:.80,depth:110,when:24},released:{at:[.5,.182],wide:.80,depth:110,when:26.6}
}
const sub=(text:string,size:number,gap:number)=>({runs:[{text}],size,gap})
export const signs=(phone:boolean,badge?:HTMLImageElement):Record<Name,Sign>=>phone?{
  source:{badge,rows:[{runs:[{text:'',font:plain}],size:.2,gap:.02,badge:.235},
    {runs:[{text:'Every story in this film'}],size:.0755,gap:.035},{runs:[{text:'comes from AI News Daily.'}],size:.0755,gap:.012},
    {runs:[{text:address,font:statement,color:gold}],size:.151,gap:.035},sub('A new edition is generated',.066,.04),sub('every morning.',.066,.010)]},
  // Upright the red line crosses the water where these words would lie.
  made:{mirror:.14,rows:[{runs:[{text:'The first',font:statement,color:gold}],size:.178},{runs:[{text:'full cut',font:statement,color:gold}],size:.178,gap:.002}]},
  released:{mirror:.14,rows:[{runs:[{text:days,font:statement,color:gold}],size:.142},sub('from the first message',.070,.036),sub('to this release',.070,.010)]}
}:{
  source:{badge,rows:[{runs:[{text:'',font:plain}],size:.125,gap:.008,badge:.142},{runs:[{text:'Every story in this film comes from AI News Daily.'}],size:.0405,gap:.016},
    {runs:[{text:address,font:statement,color:gold}],size:.152,gap:.022},{runs:[{text:every}],size:.0405,gap:.026}]},
  made:{rows:[{runs:[{text:cut,font:statement,color:gold}],size:.1}]},
  released:{rows:[{runs:[{text:days,font:statement,color:gold}],size:.118},sub(how,.034,.018)]}
}
// The second of the two over the towers takes the place of the first in one sweep, on the chord:
// wherever a letter of the new one lights up, those of the old one have just gone.
export const times:Record<Name,readonly [number,number,number,number]>={source:[cue.sentence,cue.address,cue.clear,cue.clear+.9],
  made:[cue.made-.3,cue.made+.25,cue.again-.28,cue.again+.22],released:[cue.again-.17,cue.again+.45,cue.madeEnd+.1,cue.madeEnd+.6]}
// Beyond 16:9, and upright on a tablet, a sign keeps its height: there is no
// more room above it.
export const widthOf=(name:Name,ratio:number)=>places(upright(ratio))[name].wide*Math.min(1,(upright(ratio)?.5:16/9)/ratio)
export const stand=(name:Name,ratio:number)=>{const p=places(upright(ratio))[name];return spot(p.when,ratio,p.at,p.depth,widthOf(name,ratio))}

export interface Box{x:number,y:number,width:number,height:number}
const measured=new Map<boolean,{x0:number,x1:number,y0:number,y1:number}>()
// Where the address stands in the picture of `year` at `t`: its middle and its
// size, as parts of the picture. For the link that lies over it.
export function addressOver(t:number,w:number,h:number):Box|undefined{
  if(t<cue.address||t>cue.clear+.2||t>=lasts)return
  const phone=upright(w,h)
  let m=measured.get(phone)
  if(!m)measured.set(phone,m=paintSign(signs(phone).source,600).where(address))
  const s=stand('source',w/h),{position:p,target:q,fov}=look(t,w/h)
  const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=Math.hypot(...d as [number,number,number]),a=d.map(v=>v/n),flat=Math.hypot(a[0],a[2])
  const r=[-a[2]/flat,0,a[0]/flat],u=[r[1]*a[2]-r[2]*a[1],r[2]*a[0]-r[0]*a[2],r[0]*a[1]-r[1]*a[0]],g=Math.tan(fov*Math.PI/360)
  const xs:number[]=[],ys:number[]=[]
  for(const x of [m.x0,m.x1])for(const y of [m.y0,m.y1]){
    const v=[s.at[0]+Math.cos(s.turn)*x*s.size-p[0],s.at[1]+y*s.size-p[1],s.at[2]-Math.sin(s.turn)*x*s.size-p[2]]
    const dot=(b:number[])=>v[0]*b[0]+v[1]*b[1]+v[2]*b[2],z=dot(a)
    xs.push(.5+dot(r)/z/g/(w/h)/2);ys.push(.5-dot(u)/z/g/2)
  }
  const [x0,x1,y0,y1]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]
  return {x:(x0+x1)/2,y:(y0+y1)/2,width:x1-x0,height:y1-y0}
}
