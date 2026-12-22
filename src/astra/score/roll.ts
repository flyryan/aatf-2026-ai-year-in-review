import {duration} from '../cues.ts'
import {bar,contacts,program,type Note} from './program.ts'
import type {Listen} from './transport.ts'

const brass='#ffd27b',ice='#87e4ef'

export class Roll{
  private readonly canvas:HTMLCanvasElement
  private readonly paper:HTMLCanvasElement
  private readonly tune:Note[]
  private head=-1
  private part:Listen='all'
  private section=-1
  private ratio=1
  constructor(canvas:HTMLCanvasElement,tune:Note[]){
    this.tune=tune
    this.canvas=canvas
    this.paper=document.createElement('canvas')
  }
  resize(){
    this.ratio=Math.min(devicePixelRatio,3)
    for(const c of [this.canvas,this.paper]){
      c.width=Math.max(1,Math.round(this.canvas.clientWidth*this.ratio))
      c.height=Math.max(1,Math.round(this.canvas.clientHeight*this.ratio))
    }
    this.engrave()
  }
  private engrave(){
    const {width:w,height:h}=this.paper
    const c=this.paper.getContext('2d')!
    this.head=-1
    c.clearRect(0,0,w,h)
    c.fillStyle='#244457'
    if(this.section>-1){
      const {start,stop}=program[this.section]
      c.fillRect(w*start/duration,0,w*(stop-start)/duration,h)
    }
    c.fillStyle='#56798944'
    for(let i=0;i<=36;i++)c.fillRect(Math.round(i*bar*w/duration),h*.055,1,h*.89)
    for(const {start} of program){
      c.fillStyle='#6281908f'
      c.fillRect(Math.round(start*w/duration),.055*h,1,.89*h)
    }
    c.fillStyle='#63879a54'
    for(let i=0;i<=4;i++){
      c.fillRect(0,Math.round(h*(.09+i*.08)),w,1)
      c.fillRect(0,Math.round(h*(.59+i*.08)),w,1)
    }
    this.print(c,this.tune,false)
    this.print(c,contacts,true)
  }
  private print(c:CanvasRenderingContext2D,notes:Note[],city:boolean,t=-1){
    const {width:w,height:h}=this.paper
    const fill=city?ice:brass,color=city?'#91f3ff':'#ffe098'
    const quiet=this.part===(city?'music':'city')
    if(quiet&&t!==-1)return
    const weight=Math.min(h*.032,w*.00335)
    const r=Math.max(1.24*this.ratio,weight)
    c.fillStyle=c.strokeStyle=fill
    c.lineWidth=Math.max(1,.94*r)
    c.lineCap='round'
    c.save()
    for(const [at,pitch,length] of notes){
      const delta=t-at
      if(t>=0&&(delta<0||delta>Math.max(length,.35)))continue
      const x=at*w/duration
      // The solo line runs from D2 to D6. Keep both extremes on its staff.
      const y=h*((city?.75:.25)-(pitch===null?0:(pitch-(city?67:62))*.0075))
      const size=city?r*.8:r
      c.globalAlpha=quiet?.21:city?.93:.9
      if(t>=0){
        const strength=Math.max(0,1-delta/Math.max(length,.35))
        c.globalAlpha=strength
        c.fillStyle=color
        c.shadowColor=fill
        c.shadowBlur=5.2*r
        c.beginPath()
        c.moveTo(x-size*2.9,y)
        c.quadraticCurveTo(x,y-.23*size,x,y-size*3.5)
        c.quadraticCurveTo(x,y-.23*size,x+2.9*size,y)
        c.quadraticCurveTo(x,y+.23*size,x,y+size*3.5)
        c.quadraticCurveTo(x,y+.23*size,x-size*2.9,y)
        c.fill()
        c.fillStyle='#fffceb'
      }
      if(pitch===null){
        const a=1.08*r
        c.beginPath()
        c.moveTo(x-a,y-a);c.lineTo(x+a,y+a)
        c.moveTo(x-a,y+a);c.lineTo(x+a,y-a)
        c.stroke()
      }else{
        const width=Math.min(t<0?length:delta,length)*w/duration
        if(width>r*1.9){
          c.beginPath()
          c.moveTo(x,y)
          c.lineTo(x+width-.66*size,y)
          c.stroke()
        }
        c.beginPath();c.ellipse(x,y,size*1.17,size,-.42,0,Math.PI*2);c.fill()
      }
    }
    c.restore()
  }
  draw(t:number,part:Listen,section:number,reduced:boolean){
    if(part!==this.part||section!==this.section){
      this.part=part;this.section=section;this.engrave()
    }
    const {width:w,height:h}=this.canvas
    const c=this.canvas.getContext('2d')!
    const x=Math.round(t*w/duration)
    if(reduced&&this.head===x)return
    this.head=x
    c.clearRect(0,0,w,h);c.drawImage(this.paper,0,0)
    c.fillStyle='#d7fffa0a'
    c.fillRect(0,0,x,h)
    c.fillStyle='#fff9d9'
    c.fillRect(Math.max(0,Math.min(w-this.ratio,x)),0,this.ratio,h)
    c.beginPath()
    for(const dir of [-1,1]){
      const y=dir>0?0:h,d=Math.min(7*this.ratio,h*.07)
      c.moveTo(x-d,y);c.lineTo(x,y+dir*d);c.lineTo(x+d,y)
    }
    c.fill()
    if(!reduced){
      this.print(c,this.tune,false,t)
      this.print(c,contacts,true,t)
    }
  }
}
