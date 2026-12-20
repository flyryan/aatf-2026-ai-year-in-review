import {type C} from '../overture/paint.ts'
import {type Art,loadArt} from './art.ts'
import {view,vignette} from './light.ts'
import {River} from './river.ts'
import {Tavern} from './tavern.ts'
import {observatory} from './observatory.ts'
import {letter} from './letter.ts'
import {captions,stillTime} from './story.ts'

export class Riemann{
  private c:C
  private river=new River()
  private pub=new Tavern()
  private still?:number
  static async load(frame:HTMLCanvasElement){
    return new Riemann(frame,await loadArt())
  }
  constructor(private frame:HTMLCanvasElement,private art:Art){
    this.c=frame.getContext('2d',{alpha:false})!
  }
  resize(w:number,h:number){
    if(this.frame.width!==w)this.frame.width=w
    if(this.frame.height!==h)this.frame.height=h
    this.still=undefined
  }
  prepare(){}
  dispose(){this.river.dispose();this.pub.dispose()}
  frameAt(seconds:number,reduced=false){
    const c=this.c,v=view(this.frame.width,this.frame.height)
    const poster=seconds<0
    const t=poster?2.35:reduced?stillTime(seconds):seconds
    if((reduced||poster)&&this.still===t)return
    this.still=reduced||poster?t:undefined
    c.save()
    c.scale(v.q,v.q)
    c.fillStyle='#000';c.fillRect(0,0,v.w+1,v.h+1)
    if(t<16){
      this.river.draw(c,v,t,this.art,()=>this.pub.draw(c,v,t,this.art))
      vignette(c,v,.55)
    }
    if(t>=29.6&&t<34.84)observatory(c,v,t,this.art)
    if(t>=18&&t<30.72)letter(c,v,t)
    if(!poster)captions(c,v,t)
    c.restore()
  }
}
