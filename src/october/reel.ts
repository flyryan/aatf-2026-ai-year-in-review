import {type C,type Point,ease,mix,sheet} from '../overture/paint.ts'
import {loadCels,scene,streaming} from '../overture/stream.ts'
import {ahead} from '../overture/plates.ts'
import {falloff} from '../february/desk.ts'
import {reveal} from '../july/frame.ts'
import {alpha,flare,portrait} from '../august/stage.ts'
import {September} from '../september/reel.ts'
import {cels,type Art,type Shot} from './art.ts'
import {start,cuts,ids,current,overlap,still,end,stageTime} from './timing.ts'
import {headline} from './captions.ts'
import {assets as skyArt,satellite,storm,ultraviolet,books,physics,aurora} from './sky/index.ts'
import {assets as peopleArt,tip,printer,letter,scion,cornhole,scam,patient,hiring,php,diagnosis} from './people/index.ts'
import {firefly,jar,throughPage} from './firefly.ts'
import {library} from './library.ts'
import {strip,tao,axis,excerpt} from './observatory.ts'
import {withdrawal,ledger} from './recall.ts'
import {filing,till} from './filing.ts'
import {pandoc,carbon,astrolabe} from './comparison.ts'
import {eth,binding} from './archive.ts'
import {throughLeaf} from './postcard.ts'
import {bookmarks,auroralSilk} from './folio.ts'
import {genie,snow,prepareWeather} from './genie.ts'
import {coin,field} from './diorama.ts'

const takes:Record<string,Shot>={
  satellite,firefly,library,strip,withdrawal,storm,ultraviolet,books,physics,
  tip,printer,letter,scion,cornhole,scam,tao,patient,hiring,php,diagnosis,
  filing,pandoc,eth,genie,coin,carbon,bookmarks,aurora
}
const borrowed:Record<string,string[]>={
  january:['coast','meadow','plaster'],august:['earth','cyclone'],
  september:['city','ward','nightwatch']
}
export const artwork:Record<string,string[]>={
  ...skyArt,...peopleArt,firefly:['bell'],library:['desk','reader','listener','shelf','vault'],
  strip:['vault'],withdrawal:['desk'],tao:['vault','numberphile'],filing:['exchange'],
  pandoc:['vault'],eth:['shelf'],genie:['fox',...borrowed.january],coin:['farm'],
  carbon:['vault'],bookmarks:['shelf','desk','reader','listener']
}
async function plates():Promise<Art>{
  const entries=[...Object.entries(borrowed),['october',cels] as const]
  return Object.assign({},...await Promise.all(entries.map(([m,n])=>loadCels(m,n))))
}

// Frame the action on either side of a join. The lens stays on the object
// until the new camera has it. Quieter stories share a single slow dissolve.
function bridge(c:C,layer:C,w:number,h:number,t:number,next:number,u:number){
  const id=ids[next]
  const narrow=portrait(w,h)
  const subject:Point=narrow?[w*.5,h*.637]:[w*.709,h*.514]
  function through([x,y]:Point,[xx,yy]:Point=subject,glow=0,soft=.231){
    const X=mix(x,xx,u),Y=mix(y,yy,u)
    reveal(c,layer,X,Y,u**1.42,soft)
    if(glow>0)flare(c,X,Y,.197*Math.min(w,h),'#ffe5a9',glow*Math.sin(Math.PI*u)**2)
  }
  switch(id){
    case 'firefly':through([w*(narrow?.404:.64),h*(narrow?.62:.51)],jar(w,h,t),.39);break
    case 'library':throughPage(c,layer,w,h,t);break
    case 'withdrawal':through(axis(w,h,t),subject,0,.32);break
    case 'storm':through(ledger(w,h,stageTime(next-1,t)),subject,0,.341);break
    case 'printer':through(subject,subject,.082,.386);break
    case 'scion':through([subject[0],subject[1]+h*.092],subject,.103);break
    case 'cornhole':through(subject,[subject[0]+w*.11,subject[1]+h*.156],.17);break
    case 'scam':through([subject[0]+w*.147,subject[1]+h*.126],subject,0,.293);break
    case 'filing':through(subject,till(w,h,t),.085);break
    case 'pandoc':through(till(w,h,t),astrolabe(w,h,t),.31);break
    case 'eth':
    case 'bookmarks':{
      // Hold the instrument clear until its reading has faded. Match its
      // gold light to the red spine, then open the whole library behind it.
      const p=ease(id==='eth'?163.58:194.48,id==='eth'?164.49:195.26,t)
      const [x,y]=astrolabe(w,h,t),[xx,yy]=binding(w,h,t)
      const X=mix(x,xx,p),Y=mix(y,yy,p)
      reveal(c,layer,X,Y,p**1.32,.136)
      flare(c,X,Y,.284*Math.min(w,h),'#ffe5a9',.31*Math.sin(Math.PI*p)**2)
      break
    }
    case 'genie':throughLeaf(c,layer,w,h,t);break
    case 'coin':through(snow(w,h,t),field(w,h,t),.031,.297);break
    case 'carbon':through(field(w,h,t),astrolabe(w,h,t),.148);break
    case 'aurora':alpha(c,ease(.214,.874,u),()=>c.drawImage(layer.canvas,0,0));break
    default:alpha(c,u,()=>c.drawImage(layer.canvas,0,0))
  }
}

export class October{
  private c:C
  private second?:C
  private warm:(t:number)=>void
  private joining=false
  static async load(canvas:HTMLCanvasElement){
    const [previous,art]=await Promise.all([September.load(canvas),plates()])
    return new October(canvas,previous,art)
  }
  get playset(){return this.previous.playset}
  constructor(private canvas:HTMLCanvasElement,private previous:September,private a:Art){
    this.c=canvas.getContext('2d',{alpha:false})!
    const entries=ids.map(id=>artwork[id].map(k=>a[k]))
    const interview=()=>excerpt.clip.prepare()
    entries.forEach((images,i)=>{
      const cut=start+cuts[i],v=overlap[i]
      const prepare=ids[i]==='tao'?interview:streaming&&ids[i]==='genie'?()=>{prepareWeather(a)}:undefined
      if(v){
        scene(cut-v-.05,[...entries[i-1],...images],ids[i-1]==='tao'?interview:prepare)
        scene(cut+v+.05,images,prepare)
      }else scene(cut,images,prepare)
    })
    this.warm=ahead(entries.map((images,i):[number,number,...HTMLImageElement[]]=>[
      cuts[i]-overlap[i],(cuts[i+1]??end)+(overlap[i+1]??0),...images]))
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare()}
  prepareNext(time:number){
    this.previous.prepareNext(time)
    this.warm(time-start)
    if(!streaming&&time>start+165&&time<start+172)prepareWeather(this.a)
  }
  private render(c:C,w:number,h:number,t:number,low:boolean){
    const i=current(t)
    if(low){takes[ids[i]](c,w,h,stageTime(i,still[i]),this.a,true);return}
    const next=t<cuts[i]+overlap[i]?i:i+1
    const cut=cuts[next],span=overlap[next]
    if(span&&t>cut-span&&t<cut+span){
      if(this.second?.canvas.width!==w||this.second.canvas.height!==h)this.second=sheet(w,h)
      const layer=this.second
      layer.clearRect(0,0,w,h)
      takes[ids[next-1]](c,w,h,stageTime(next-1,t),this.a,false)
      layer.save()
      takes[ids[next]](layer,w,h,stageTime(next,t),this.a,false)
      layer.restore()
      bridge(c,layer,w,h,t,next,ease(cut-span,cut+span,t))
    }else takes[ids[i]](c,w,h,stageTime(i,t),this.a,false)
    if(t>203.91&&t<206.76)auroralSilk(c,w,h,t)
  }
  frameAt(time:number,low=false){
    const t=time-start
    if(t<0){
      this.joining=t>=-1
      this.previous.frameAt(time,low)
      return
    }
    if(t>1.2)this.joining=false
    const {width:w,height:h}=this.canvas,c=this.c
    c.save()
    this.render(c,w,h,t,low)
    falloff(c,w,h)
    headline(c,w,h,t,low,this.joining&&!low)
    c.restore()
  }
}
