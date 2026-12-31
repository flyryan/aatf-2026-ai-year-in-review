import {type C,type Point,ease,mix,sheet} from '../overture/paint.ts'
import {loadCels,scene,streaming,type PaintBreak} from '../overture/stream.ts'
import {ahead,keep} from '../overture/plates.ts'
import {falloff} from '../february/desk.ts'
import {reveal} from '../july/frame.ts'
import {alpha,flare,portrait} from '../august/stage.ts'
import {September} from '../september/reel.ts'
import {cels,observatory,type Art,type Shot} from './art.ts'
import {start,cuts,ids,current,overlap,end,at,stageTime} from './timing.ts'
import {headline} from './captions.ts'
import {track,captionAt} from './cards.ts'
import {antenna,flyby} from './sky/craft.ts'
import {assets as skyArt,satellite,storm,ultraviolet,monitor,physics,aurora} from './sky/index.ts'
import {assets as peopleArt,tip,printer,letter,scion,cornhole,patient,hiring,php,diagnosis} from './people/index.ts'
import {afternoon} from './people/stage.ts'
import {hub} from './people/printer.ts'
import {firefly,jar,throughPage} from './firefly.ts'
import {library} from './library.ts'
import {prepareDesks,typefaces} from './desks.ts'
import {prepareGallery} from './stacks.ts'
import {strip,axis} from './observatory.ts'
import {withdrawal,ledger} from './recall.ts'
import {filing,cover,crown} from './filing.ts'
import {pandoc,carbon,astrolabe,throughGlass} from './comparison.ts'
import {eth} from './folio.ts'
import {there} from '../overture/early.ts'
import {skins} from './cases.ts'
import {bound} from './monograph.ts'
import {auroralSilk} from './polar.ts'
import {throughLeaf} from './postcard.ts'
import {genie,snow,prepareWeather} from './genie.ts'
import {coin,field,reading} from './diorama.ts'
import {emptied,gone} from '../overture/kept.ts'

const takes:Record<string,Shot>={
  satellite,firefly,library,deluge:library,hours:library,colors:library,witness:library,moonrise:library,strip,withdrawal,storm,ultraviolet,monitor,physics,
  tip,printer,letter,scion,cornhole,patient,hiring,php,diagnosis,
  filing,pandoc,eth,genie,coin,carbon,aurora
}
const borrowed:Record<string,string[]>={
  january:['coast','meadow','plaster'],august:['earth','cyclone'],
  september:['city','ward','nightwatch'],riemann:observatory
}
const rotunda=['shelf','vault']
const instruments=[...rotunda,'orbits']
export const artwork:Record<string,string[]>={
  ...skyArt,...peopleArt,firefly:['bell'],library:[...rotunda,'desk','reader','listener'],deluge:instruments,hours:instruments,
  colors:[...instruments,'worktop'],witness:[...instruments,'worktop'],moonrise:[...instruments,'worktop','luna'],
  strip:['vault','luna'],withdrawal:['desk'],filing:['exchange'],
  pandoc:['vault'],eth:['shelf','desk','reader','listener'],genie:['fox',...borrowed.january],coin:['farm'],
  carbon:['vault']
}
async function plates():Promise<Art>{
  const entries=[...Object.entries(borrowed),['october',cels] as const]
  return Object.assign({},...await Promise.all(entries.map(([m,n])=>loadCels(m,n))))
}

// Frame the action on either side of a join. The lens stays on the object
// until the new camera has it. Quieter stories share a single slow dissolve.
function bridge(c:C,layer:C,w:number,h:number,time:number,next:number,u:number){
  const id=ids[next],t=stageTime(next,time)
  const narrow=portrait(w,h)
  const subject:Point=narrow?[w*.5,h*.637]:[w*.709,h*.514]
  function through([x,y]:Point,[xx,yy]:Point=subject,glow=0,soft=.231){
    const X=mix(x,xx,u),Y=mix(y,yy,u)
    reveal(c,layer,X,Y,u**1.42,soft)
    if(glow>0)flare(c,X,Y,.197*Math.min(w,h),'#ffe5a9',glow*Math.sin(Math.PI*u)**2)
  }
  switch(id){
    case 'firefly':{
      const launch=stageTime(next-1,time)
      through(antenna(flyby(w,h,launch)),jar(w,h,t),.39)
      break
    }
    case 'library':throughPage(c,layer,w,h,stageTime(next-1,time));break
    case 'withdrawal':through(axis(w,h,stageTime(next-1,time)),subject,0,.32);break
    case 'storm':through(ledger(w,h,stageTime(next-1,time)),subject,0,.341);break
    case 'printer':through(subject,subject,.082,.386);break
    case 'letter':{
      const [x,y]=hub(w,h,stageTime(next-1,time))
      reveal(c,layer,x,y,ease(.218,.85,u)**1.42,.146)
      flare(c,x,y,.14*Math.min(w,h),'#ffdda0',.47*Math.sin(Math.PI*ease(.1,.64,u))**2)
      break
    }
    case 'scion':through([subject[0],subject[1]+h*.092],subject,.103);break
    case 'cornhole':through(subject,[subject[0]+w*.11,subject[1]+h*.156],.17);break
    case 'patient':afternoon(c,layer,w,h,u);break
    case 'filing':through(subject,cover(w,h,t),.085);break
    case 'pandoc':through(crown(w,h,stageTime(next-1,time)),astrolabe(w,h,t),.31);break
    case 'eth':throughGlass(c,layer,w,h,t);break
    case 'genie':throughLeaf(c,layer,w,h,t);break
    case 'coin':through(snow(w,h,t),field(w,h,t),.031,.297);break
    case 'carbon':through(reading(w,h,stageTime(next-1,time)),astrolabe(w,h,t),.27,.142);break
    case 'aurora':
      throughGlass(c,layer,w,h,stageTime(next-1,time))
      auroralSilk(c,w,h,t)
      break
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
    emptied(me=>{gone(me.second);me.second=undefined},this,'october')
    this.c=canvas.getContext('2d',{alpha:false})!
    const entries=ids.map(id=>artwork[id].map(k=>a[k]))
    entries.forEach((images,i)=>{
      const cut=start+cuts[i],v=overlap[i]
      const prepare=streaming&&ids[i]==='genie'?(pause?:PaintBreak)=>prepareWeather(a,pause):['colors','witness','moonrise'].includes(ids[i])?async(pause?:PaintBreak)=>{
        prepareGallery(a.shelf);await pause?.();await typefaces();prepareDesks(a)
      }:undefined
      if(v){
        scene(cut-v-.05,[...entries[i-1],...images],prepare)
        scene(cut+v+.05,images,prepare)
      }else scene(cut,images,prepare)
    })
    for(const k of ['sky-gulf','sky-dome','sky-starlight','cyclone'] as const)keep(a[k])
    this.warm=ahead(entries.map((images,i):[number,number,...HTMLImageElement[]]=>[
      cuts[i]-overlap[i],(cuts[i+1]??end)+(overlap[i+1]??0),...images]))
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare()}
  prepareNext(time:number){
    this.previous.prepareNext(time)
    this.warm(time-start)
    const wall=time-start-cuts[ids.indexOf('eth')]
    if(wall>-1.5-overlap[ids.indexOf('eth')]&&wall<3&&there(this.a.shelf)){skins.step('',this.a.shelf);bound.step('')}
    if(!streaming&&time>start+at.genie-8&&time<start+at.genie-1)void prepareWeather(this.a)
  }
  private render(c:C,w:number,h:number,t:number,low:boolean){
    const i=current(t)
    if(low){takes[ids[i]](c,w,h,stageTime(i,track[captionAt(t)].hold),this.a,true);return}
    const next=t<cuts[i]+overlap[i]?i:i+1
    const cut=cuts[next],span=overlap[next]
    if(span&&t>cut-span&&t<cut+span){
      if(this.second?.canvas.width!==w||this.second.canvas.height!==h)this.second=sheet(w,h)
      const layer=this.second
      layer.clearRect(0,0,w,h)
      const id=ids[next]
      if(id==='tip'||id==='hiring'||id==='php'||id==='diagnosis'){
        // Let the notebook close and the hanging signs rise above their
        // next rooms. The other direction brings a sign or folder in.
        const leaving=id==='tip'||id==='php'
        const back=leaving?next:next-1,front=leaving?next-1:next
        layer.save()
        takes[ids[back]](layer,w,h,stageTime(back,t),this.a,false)
        layer.restore()
        const action=id==='tip'?physics:id==='diagnosis'?diagnosis:hiring
        const amount=id==='tip'?ease(cut-.56,cut+.036,t):ease(cut-.67,cut+.33,t)
        action(c,w,h,stageTime(front,t),this.a,false,()=>{
          alpha(c,leaving?amount:1-amount,()=>{
            c.resetTransform()
            c.drawImage(layer.canvas,0,0)
          })
        })
        return
      }
      takes[ids[next-1]](c,w,h,stageTime(next-1,t),this.a,false)
      layer.save()
      takes[ids[next]](layer,w,h,stageTime(next,t),this.a,false)
      layer.restore()
      bridge(c,layer,w,h,t,next,ease(cut-span,cut+span,t))
    }else takes[ids[i]](c,w,h,stageTime(i,t),this.a,false)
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
