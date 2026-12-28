import {type C,ease,mix,sheet,TAU} from '../overture/paint.ts'
import {type Art,Plates,loadArt} from './art.ts'
import {view,vignette,dissolve,flash} from './light.ts'
import {rosette,windowGlass,clearGlass} from './rosette.ts'
import {aisle,Lights} from './lightfield.ts'
import {verdict,afterimage,headingShade,clearTitle} from './verdict.ts'
import {Crossing} from './city.ts'
import {clouds} from './mist.ts'
import {passenger} from './prow.ts'
import {coronation} from './crown.ts'
import {flotilla} from './fleet.ts'
import {riders} from './flight.ts'
import {passThrough,illumination,parting} from './conduct.ts'
import {flyby} from './causeway.ts'
import {glass,crystalCentre} from './crystal.ts'
import {River,riverTime as approachTime} from './river.ts'
import {Tavern} from './tavern.ts'
import {television} from './switch.ts'
import {stageTime,rise,settle,recollection} from './interview.ts'
import {clock,dialCamera,clearDials} from './ephemeris.ts'
import {highair,horizonPlate,clearHorizon} from './highair.ts'
import {journey} from './duet.ts'
import {clearSmear} from './smear.ts'
import {universe,sunburst,sparks} from './space.ts'
import {observatory,focus} from './observatory.ts'
import {letter,preparePaper,stepPaper,releasePaper,settled} from './letter.ts'
import {captions,stillTime,cuts} from './story.ts'
import type {PaintBreak} from '../overture/stream.ts'
import {again,emptied} from '../overture/kept.ts'

export class Riemann{
  private city:Crossing
  private c:C
  private lights=new Lights()
  private river=new River()
  private pub=new Tavern()
  private still?:number
  private anew=()=>{this.still=undefined}
  private next=0
  private plates:Plates
  private art:Art
  private frame:HTMLCanvasElement
  private fromBell:boolean
  static async load(frame:HTMLCanvasElement){
    return new Riemann(frame,await loadArt())
  }
  constructor(frame:HTMLCanvasElement,art:Art,fromBell=false){
    this.frame=frame
    this.fromBell=fromBell
    this.city=new Crossing(art)
    this.plates=new Plates(art)
    this.art=this.plates.art
    this.c=frame.getContext('2d',{alpha:false})!
    emptied(me=>{me.still=undefined},this)
  }
  resize(w:number,h:number){
    if(this.frame.width!==w)this.frame.width=w
    if(this.frame.height!==h)this.frame.height=h
    this.still=undefined
  }
  // Before each step, the painting it is about to draw for the first time.
  private *steps():Generator<Art[string]|void>{
    yield this.art.oak
    yield* this.pub.prepare(this.art)
    for(const name of ['snug','dial','pints']){
      yield this.art[name]
      this.plates.retain(16,name)
    }
    yield
    yield* this.lights.steps()
  }
  // While the film plays another scene, one step a picture, and each painting is
  // unpacked outside the page's own thread first. A jump gets it all at once.
  async prepare(pause?:PaintBreak){
    for(const painting of this.steps()){
      if(!pause)continue
      await pause()
      if(painting instanceof HTMLImageElement)await painting.decode().catch(()=>{})
    }
  }
  prepareCity(left?:number){this.city.prepare(true,left)}
  // From the blackout until the letter is all light, a step a picture.
  prepareLetter(t:number){
    if(t<cuts.black||t>=settled)return false
    stepPaper(view(this.frame.width,this.frame.height).portrait)
    return true
  }
  // The blackout is two seconds on the audio clock. Use its otherwise
  // empty frames to prime the expensive backgrounds, one shot at a time.
  // All draws also work cold on a direct seek, resize or reduced playback.
  prepareNext(t:number){
    if(t<=cuts.black+.08||t>=cuts.black+1.66||this.next>=8)return
    switch(this.next++){
      case 0:case 1:this.city.prepare();break
      case 2:
        this.plates.retain(35,'vault','gallery')
        this.plates.retain(53,'orbits')
        break
      case 3:{
        const c=sheet(160,90),v=view(160,90)
        c.scale(v.q,v.q)
        universe(c,this.art,v,v.w/2,v.h/2,40,.36,.57)
        clock(c,v,40,this.art)
        clock(c,v,46,this.art)
        break
      }
      case 4:
        horizonPlate(this.art)
        this.plates.retain(69,'astrolabes','luna')
        break
      case 5:this.plates.retain(69,'joy','cloister');break
      case 6:windowGlass(this.art.rosette);break
      case 7:preparePaper(view(this.frame.width,this.frame.height).portrait);break
    }
  }
  dispose(){
    clearDials();clearHorizon();clearGlass(this.art.rosette);clearSmear();releasePaper()
    this.plates.release(Infinity)
    this.river.dispose()
    this.pub.dispose()
    this.city.dispose()
    this.lights.dispose()
  }
  // When the camera leaves for the tip, `part` moves the city and says how far
  // Skunky has gone. He stays out of that move.
  frameAt(seconds:number,reduced=false,part?:()=>number){
    const c=this.c,v=view(this.frame.width,this.frame.height)
    const poster=seconds<0
    // Start at the same end of the bridge as the first frame. A closer
    // crop of the pub makes the camera jump backwards on Play.
    const elapsed=poster?0:reduced?stillTime(seconds):seconds
    const t=stageTime(elapsed),sky=t
    if((reduced||poster)&&this.still===elapsed)return
    this.still=reduced||poster?elapsed:undefined
    c.save()
    c.scale(v.q,v.q)
    c.fillStyle='#000';c.fillRect(0,0,v.w+1,v.h+1)
    this.plates.release(t)
    releasePaper(elapsed)
    if(t<33||t>=34.84&&t<59||t>=69&&t<146)clearSmear()
    if(elapsed<cuts.black){
      // Seeking past the blackout can release these images without
      // ever running prepareNext. Reuse them on the way back in.
      this.next=0
      if(elapsed<settle)this.plates.retain(16,'snug','dial','pints')
      // On reduced motion the opening caption is already legible on
      // Play. Keep the same camera position under it in both modes.
      const riverTime=reduced&&t===stillTime(0)?0:t
      television(c,v,elapsed,()=>{
        if(elapsed<settle){
          const camera=this.fromBell&&!reduced?approachTime(t):riverTime
          this.river.draw(c,v,riverTime,this.art,()=>this.pub.draw(c,v,t,this.art),camera)
          vignette(c,v,.55)
        }
        if(elapsed>rise)recollection(c,v,this.art,elapsed,reduced)
        if(!poster)captions(c,v,elapsed,this.fromBell)
      })
    }
    if(t>=29.6&&t<34.84)observatory(c,v,t,this.art)
    if(elapsed>=cuts.later&&t<30.72)letter(c,v,elapsed)
    if(t>=34.05&&t<69){
      c.save()
      if(t<34.84){
        const f=focus(v,t)
        const r=f.r*ease(34.05,34.52,t)
        c.beginPath();c.ellipse(f.x,f.y,r,r*.9696,0,0,TAU);c.clip()
      }
      const {x,y,k}=dialCamera(v,t),s=dialCamera(v,Math.min(50.66,t))
      if(t<53.22)universe(c,this.art,v,s.x,s.y,sky,.27*ease(34,37.9,t)+.018*(sky-37),.45*ease(34.2,37.24,t)+.022*(sky-37))
      if(t>50.63)highair(c,v,t,this.art)
      if(t<52.85){
        sparks(c,x,y,405*k,sky,.03*sky,.23,ease(35,36.5,t)*(1-ease(51.15,52.8,t)))
        clock(c,v,t,this.art)
      }
      vignette(c,v,.49)
      flash(c,v,.54*(1-ease(34.46,35.37,t)),'#ffb746')
      c.restore()
    }
    if(t>33.69&&t<36.64){
      const f=focus(v,t),cam=dialCamera(v,t),u=ease(34,34.68,t)
      sunburst(c,v,mix(f.x,cam.x,u),mix(f.y,cam.y,u),t-34)
    }
    if(t>=50.49&&t<69)journey(c,v,t,this.art)
    if(t>68.34&&t<105.88){
      const cam=aisle(v,t)
      const {x,y}=t>72?cam:crystalCentre(v,t)
      dissolve(c,ease(68.38,68.985,t),()=>universe(c,this.art,v,x,y,t,(t-68.5)*.039,.165-.032*(t-69)))
      if(t>72.22){
        flash(c,v,.74*ease(72.57,76.5,t),'#050b1c')
        rosette(c,v,t,this.art,cam,this.lights)
        if(t>97.17)afterimage(c,v,t)
        this.lights.draw(c,v,t,cam)
        if(t>headingShade&&t<clearTitle)verdict(c,v,t,this.lights.lettering(),{glass:this.art.rosette,radius:cam.r})
      }
      if(t<77.1)glass(c,v,t)
      vignette(c,v,.48)
    }else this.lights.rest()
    if(!reduced&&!poster)this.lights.rehearse(v,t)
    if(t>parting-3&&t<=parting&&!reduced)this.city.widen(v,parting)
    if(t>parting){
      const g=flyby(t,v)
      passThrough(c,v,t,g,()=>{
        this.city.draw(c,v,t,g,reduced)
        // A picture that stands still would keep the flat town.
        again(this.anew)
        illumination(c,v,t,g)
        flotilla(c,v,t,g)
        riders(c,g,t)
        c.save()
        const gone=part?.()??0
        if(part)c.setTransform(v.q,0,0,v.q,0,0)
        passenger(c,v,t,g,this.art,gone)
        c.restore()
        coronation(c,v,t,g)
        clouds(c,v,t,g,this.art,true)
      })
    }
    if(!poster&&elapsed>=cuts.black)captions(c,v,elapsed)
    c.restore()
  }
}
