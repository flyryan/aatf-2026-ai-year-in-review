import {type C,type Paints,ease,stops} from './paint.ts'
import {scene,spread,streaming,type PaintBreak} from './stream.ts'
import {Paper,type NotebookTurn} from './paper.ts'
import {Studio} from './studio.ts'
import {Vortex} from './vortex.ts'
import {captions} from './captions.ts'
import {slowly,type Step} from './shaders.ts'
import {again,passed} from './kept.ts'

export const length=52
export {loadArt} from './art.ts'

export class Film {
  private page:Paper
  private room:Studio
  private city?:Vortex
  private bg=document.createElement('canvas')
  private resting=false
  private c:C
  private shade:CanvasGradient|undefined
  constructor(private frame:HTMLCanvasElement,private art:Paints,notebook?:NotebookTurn){
    this.c=frame.getContext('2d',{alpha:false})!
    // Its sheets stay. Many come back to the beginning.
    this.page=new Paper(art,notebook)
    this.room=new Studio(art,this.page)
    // The city keeps its canvas while the rest of the film plays, with one dot.
    passed(me=>{if(me.city&&!me.resting){me.resting=true;me.city.resize(1,1)}},this,'opening')
    if(streaming){
      const desk=[art.desk,art.stock,art.crest,art.trendai]
      const room=[art.head,art.tail,art.torso,art.arm,this.room.backdrop(innerWidth/innerHeight)]
      scene(-1,room)
      scene(0,desk,()=>this.print())
      scene(6.78,[...desk,...room],pause=>spread(this.room.count(frame.width,frame.height),pause))
      // Compile the city shaders during the pause on the last word,
      // before the camera moves back to Skunky.
      const town=(pause?:PaintBreak)=>slowly(this.steps(),pause)
      scene(21,[...desk,...room,art.skyline],town,3.2)
      scene(45,desk)
    }
  }
  resize(w:number,h:number){
    // Even the same size again would empty the picture.
    if(this.frame.width!==w)this.frame.width=w
    if(this.frame.height!==h)this.frame.height=h
    if(!this.resting)this.city?.resize(w,h)
    this.shade=stops(this.c.createRadialGradient(w*.47,h*.46,Math.min(w,h)*.18,w*.5,h*.48,Math.hypot(w,h)*.55),['#130f0800','#100c0b02','#160c0d18','#0a050850'])
  }
  private town(){
    if(!this.city){
      // A canvas keeps its first context for life.
      const over=()=>{if(this.city===city){this.city=undefined;this.bg=document.createElement('canvas')}}
      const city:Vortex=this.city=new Vortex(this.bg,this.art.skyline,over)
      again(over)
    }
    const {city}=this
    this.resting=false
    city.resize(this.frame.width,this.frame.height)
    return city
  }
  prepare(){
    const city=this.town()
    city.draw(21,false)
    city.draw(29,false)
    this.print()
    spread(this.room.count(this.frame.width,this.frame.height))
  }
  private *steps():Generator<Step>{
    const city=this.town()
    yield 'work'
    yield* city.warm()
    for(const t of [21,29]){
      city.draw(t,false)
      yield 'work'
    }
    this.print()
  }
  private print(){
    const phone=this.frame.width/this.frame.height<1.01
    this.page.prepare(phone)
    this.page.deskSheet(phone,false)
    this.page.deskSheet(phone,true)
  }
  frameAt(t:number,reduced=false){
    const {width:w,height:h}=this.frame,c=this.c
    const reveal=reduced?36:35.43
    const city=t>=21.2 && t<reveal
    const cut=this.page.notebook?.cut??12.13
    const room=t<0 || (t>=6.78 && t<cut) || (t>=15.62 && t<21.87) || (t>=reveal && t<44.97)
    const reflect=!reduced && t>=reveal && t<39.47
    c.save()
    if(city||reflect)(this.resting||!this.city?this.town():this.city).draw(t,reduced)
    let tab:[number,number]|undefined
    if(room){
      const key=t<0?-1:t<9?7.99:t<11?10.7:t<13?11.8:t<18.7?17.8:t<20.38?19:t<36?21:t<38?36.1:t<43?39.64:43.98
      tab=this.room.draw(c,w,h,reduced?key:t,reduced,reflect?this.bg:undefined)
    }else if(!city){
      this.page.draw(c,w,h,t,reduced)
    }
    if(city){
      c.globalAlpha=ease(21.2,21.87,t)
      c.drawImage(this.bg,0,0,w,h)
      c.globalAlpha=1
    }
    c.fillStyle=this.shade!;c.fillRect(0,0,w,h)
    if(room||city)captions(c,w,h,t,reduced,tab,cut)
    if(room)this.room.paw.show(c)
    c.restore()
  }
  dispose(){this.city?.dispose()}
}
