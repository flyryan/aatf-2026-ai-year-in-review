import {type C,ease,sheet} from '../overture/paint.ts'
import {type PaintBreak,scene,spread,streaming} from '../overture/stream.ts'
import {lay} from '../overture/near.ts'
import {falloff} from '../february/desk.ts'
import {April,length as start} from '../april/reel.ts'
import {caption as previousCaption} from '../april/captions.ts'
import {may,starts} from './timing.ts'
import {type Art,mayArt} from './art.ts'
import {documents,workshop} from './desk.ts'
import {colossus,funding} from './colossus.ts'
import {prepareWinter,winter} from './winter.ts'
import {firstPixel} from './boot.ts'
import {compass,compassCounts} from './compass.ts'
import {prepareRosette} from './rosette.ts'
import {hall,lamps,light} from './hall.ts'
import {workflows} from './workflows.ts'
import {caption} from './captions.ts'
import {instrument} from './instrument.ts'
import {dispatch} from './dispatch.ts'
import {bridge,inFlight,roomEnters} from './recovery.ts'
import {atlas} from './atlas.ts'
import {emptied,gone} from '../overture/kept.ts'

export {length} from './timing.ts'
// A zero indicates a move on the same set, including the pull back
// from the boot sequence into the locked Gemini shot.
const cuts=[0,.46,.71,.72,0,0,0,.64,0,.81,.65,.59]

export class May{
  private c:C
  private composite?:C
  private manual?:number
  private board?:ReturnType<typeof instrument>
  static async load(canvas:HTMLCanvasElement){
    const [april,plates]=await Promise.all([April.load(canvas),mayArt()])
    return new May(canvas,april,{...april.newsroom,...plates})
  }
  constructor(private canvas:HTMLCanvasElement,private previous:April,private a:Art){
    emptied(me=>{gone(me.composite);me.composite=undefined},this,'may')
    this.c=canvas.getContext('2d',{alpha:false})!
    this.board=instrument(canvas,(t,low)=>this.frameAt(start+may.compass+t,low))
    if(streaming){
      const {stock,walnut,memphis,nightdesk,bell,teleprinter,wingPlate,study,character:p}=a
      const workshop=[a.workbench,a['portrait-bench']]
      const printer=[nightdesk,bell,teleprinter,stock]
      const wire=[...printer,wingPlate]
      const terminal=[a['typing-room'],a['empty-keys']]
      const monitor=[...terminal,a.plaster,a.meadow,a.coast]
      const drawing=[p.head,p.tail,p.torso,study,a.cheek,a.grasp,walnut,a.board]
      // April has cut the wings out by now, but not for somebody who came in after it.
      const wings=async(pause?:PaintBreak)=>{
        if(!pause){void a.specimen.wings;return}
        if(a.specimen.ready)return
        const done=await lay([wingPlate])
        try{await spread(a.specimen.prepare(),pause)}finally{done()}
      }
      const banks=(pause?:PaintBreak)=>{
        if(!pause){void a.specimen.wings;lamps(a);return}
        return wings(pause).then(()=>spread(light(a),pause))
      }
      // Include both sides of every moving cut. A direct link to the
      // middle of a dissolve renders the same pixels as continuous play.
      scene(start,[stock,walnut])
      scene(start+may.fold-cuts[1],[stock,walnut,...workshop])
      scene(start+may.fold+cuts[1],workshop)
      scene(start+may.colossus-cuts[2],[...workshop,memphis])
      scene(start+may.colossus+cuts[2],[memphis])
      scene(start+may.wire-cuts[3],[memphis,...printer])
      scene(start+may.wire+cuts[3],printer)
      // The butterfly first enters at 4.92s in the reduced-motion cut.
      scene(start+may.wire+4.9,wire,wings)
      // The camera crosses the window post before the CRT lights up.
      // The postcard is first visible at boot in reduced motion.
      scene(start+roomEnters,[...wire,...terminal],wings)
      scene(start+may.boot,[...terminal,wingPlate],wings)
      scene(start+51,terminal)
      scene(start+may.boot+firstPixel,monitor,pause=>prepareWinter(a,pause),start+may.boot-14,start+may.boot)
      scene(start+may.compass-cuts[7],[...monitor,...drawing],pause=>prepareWinter(a,pause))
      scene(start+may.compass+cuts[7],drawing)
      scene(start+may.compass+5.62,[walnut,a.board],prepareRosette)
      scene(start+may.compass+15.17,[],prepareRosette) // The lattice is entirely procedural.
      scene(start+may.nexus,[a.astronomy])
      scene(start+may.hall-cuts[9],[a.astronomy,wingPlate,a.hall],banks)
      scene(start+may.hall+cuts[9],[wingPlate,a.hall],banks)
      scene(start+may.funding-cuts[10],[a.hall,wingPlate,stock,walnut,a.print],banks)
      scene(start+may.book-cuts[11],[stock,walnut,a.print,study,p.head,p.tail,a.rest])
    }
  }
  resize(w:number,h:number){this.previous.resize(w,h)}
  prepare(){this.previous.prepare();prepareWinter(this.a);lamps(this.a)}
  prepareNext(time:number){this.previous.prepareNext(time)}
  get playset(){return this.previous.playset}
  get newsroom(){return this.a}
  leaveInstrument(low:boolean){this.board?.(may.end,low)}
  private paint(c:C,w:number,h:number,t:number,low:boolean,i:number){
    const age=t-starts[i],a=this.a
    c.fillStyle='#081929';c.fillRect(0,0,w,h)
    const at=starts[i]
    if(at===may.paper)documents(c,w,h,t,low,a)
    else if(at===may.fold)workshop(c,w,h,t,low,a)
    else if(at===may.colossus)colossus(c,w,h,age,low,a)
    else if(at<=may.range)dispatch(c,w,h,t-may.wire,low,a)
    else if(at<=may.winter)winter(c,w,h,t-may.winter,low,a)
    else if(at===may.compass)compass(c,w,h,age,low,a,this.manual)
    else if(at===may.nexus)atlas(c,w,h,age,low,a)
    else if(at===may.hall)hall(c,w,h,age,low,a)
    else if(at===may.funding)funding(c,w,h,age,low,a)
    else workflows(c,w,h,Math.max(0,age),low,a)
  }
  frameAt(time:number,low=false){
    const t=time-start
    this.manual=this.board?.(t,low)
    if(t<0){this.previous.frameAt(time,low);return}
    const {width:w,height:h}=this.canvas,c=this.c
    const i=starts.findLastIndex(at=>at<=t)
    // At cuts between different locations composite
    // two fully opaque frames, then add the single live caption layer.
    const b=t<starts[i]+cuts[i]?i:t>starts[i+1]-cuts[i+1]?i+1:0
    c.save()
    if(!low&&inFlight(t))bridge(c,w,h,t,this.a)
    else if(!low&&b){
      const k=ease(starts[b]-cuts[b],starts[b]+cuts[b],t)
      this.paint(c,w,h,t,low,b-1)
      if(this.composite?.canvas.width!==w||this.composite.canvas.height!==h)this.composite=sheet(w,h)
      const next=this.composite
      next.save()
      this.paint(next,w,h,t,low,b)
      next.restore()
      c.save();c.globalAlpha=k;c.drawImage(next.canvas,0,0);c.restore()
    }else this.paint(c,w,h,t,low,i)
    falloff(c,w,h)
    if(!low&&t<.58){
      c.save();c.globalAlpha=1-ease(0,.58,t)
      previousCaption(c,w,h,start,false);c.restore()
    }
    caption(c,w,h,t,low,this.manual)
    if(starts[i]===may.compass&&this.manual===undefined)compassCounts(c,w,h,t-may.compass,low)
    c.restore()
  }
}
