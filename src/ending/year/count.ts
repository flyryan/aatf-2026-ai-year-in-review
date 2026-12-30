import {Group} from 'three'
import type {Kit,Step} from '../station.ts'
import {moment} from '../world/moment.ts'
import {upright} from '../shape.ts'
import {chartOf,clockAt,counted,heightOf,later,lengthAt,raised,share,whole,type Chart} from './days.ts'
import {days,each,long,made,released,today} from './numbers.ts'
import {cream,gold} from './letters.ts'
import {print,sheet,type Print,type Row,type Sheet} from './glyphs.ts'
import {seen} from './moves.ts'
import {cue,sat,smooth} from './time.ts'

// How much of a running time is to be seen: as long as its tower is lower than the
// name of the day at its foot, it would rise right through that name.
export const above=(time:number,name:number,u:number)=>smooth(2*u,12*u,name-time)

// What is written while the eight days pass: which day it is, its date and time
// running through 24 hours, and how long the film is on the roof of each tower. On the last
// one both go on after the first full cut, up to the day of the release and today's length.
export class Count{
  readonly root=new Group()
  private on?:Sheet
  private type?:Print
  private chart!:Chart
  private w=0
  private h=0
  private u=1
  private clear(){this.type?.dispose();this.on?.dispose();this.root.clear();this.type=this.on=undefined}
  *make(kit:Kit,w:number,h:number,now:boolean):Generator<Step>{
    this.clear()
    const phone=upright(w,h),u=this.u=phone?Math.min(w/390,h/740):Math.min(w/1280,h/720);this.w=w;this.h=h
    this.chart=chartOf(w/h)
    const column=this.chart.column*w
    const roof=Math.min((phone?14:25)*u,column/3.1),foot=phone?Math.min(21*u,column/1.5):Math.min(20*u,column/3.0)
    this.on=yield* sheet(kit,{day:{font:'900 Gotham',size:(phone?64:96),ink:gold},clock:{font:'600 Jet',size:phone?19:27,ink:cream},roof:{font:'700 Jet',size:roof/u,ink:cream},foot:{font:'700 Gotham',size:foot/u,ink:cream}},
      {day:'Day 12345678',clock:'December 0123456789:,APM',roof:'0123456789:',foot:'Day 0123456789'},u,now)
    if(!now)yield 'work'
    this.type=print(kit,this.on,120,w,h);this.root.add(this.type.mesh)
  }
  set(t:number){
    if(!this.type)return
    const show=smooth(cue.streets+.9,cue.days[0]-.1,t)*(1-smooth(cue.pull-.1,cue.pull+.4,t))
    this.type.set(show)
    if(show<=0)return
    const {w,h,u,chart:c}=this,ratio=w/h,phone=upright(ratio),rows:Row[]=[],{day,minutes}=clockAt(t)
    // The heading makes room for the sentence that it was leading to.
    const over=1-smooth(cue.made-.26,cue.made-.12,t)
    if(over>0){
      const y=h*(phone?.155:.175)
      rows.push({text:'Day '+(day+1),style:'day',x:w/2,y,align:'center',alpha:over*(t<cue.days[0]?smooth(cue.days[0]-.3,cue.days[0],t):1)})
      rows.push({text:moment(made.from.day,made.from.minutes+minutes),style:'clock',x:w/2,y:y+(phone?34:46)*u,align:'center',alpha:over})
    }
    const on=counted(t)
    for(let i=0;i<days;i++){
      const last=i===days-1?1:0
      const x=c.first+i*c.step,here=smooth(cue.days[i]-.25,cue.days[i]+.1,t),front=c.z+.05
      const [fx,fy]=seen(t,ratio,[x,c.foot*.5,front]),rise=smooth(cue.streets+.9+i*.05,cue.days[0]-.05,t)
      rows.push({text:(phone?'':'Day ')+(i+1+last*Math.floor((released.day-days)*on+1e-6)),style:'foot',x:fx*w,y:fy*h+this.on!.styles.foot.size*u*.36,align:'center',alpha:rise*(.42+.58*here)})
      if(here<=0)continue
      const old=i?Math.ceil(made.lengths[i-1]/each):0,all=Math.min(whole,Math.ceil(made.lengths[i]/each))
      const full=heightOf(c,old)*here+(heightOf(c,all)-heightOf(c,old))*sat(share(i,t)*1.05)+last*(heightOf(c,later)-heightOf(c,whole))*raised(t)
      const [rx,ry]=seen(t,ratio,[x,full,front]),y=ry*h-(phone?6:9)*u,free=above(y,fy*h-this.on!.styles.foot.size*u*.36,u)
      if(free>0)rows.push({text:long(lengthAt(i,t)+last*(today-made.lengths[i])*on),style:'roof',x:rx*w,y,align:'center',alpha:here*free})
    }
    this.type.put(rows)
  }
  dispose(){this.clear()}
}
