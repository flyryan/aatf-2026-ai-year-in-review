import {type C,sheet,ease,mix,spot,TAU} from '../overture/paint.ts'
import {sat} from '../stage/math.ts'
import {openingFlow,projector,type FlowPose} from './flow-map.ts'
import {core} from './streamlines.ts'
import {count,mote} from './particles.ts'
import {inverseClock} from './optics.ts'
import {CanvasHall,Pool} from './canvas-hall.ts'
import {CanvasAtrium} from './canvas-atrium.ts'
import type {Ascent} from './ascent.ts'
import type {Step} from '../overture/shaders.ts'

// The software path keeps the same world coordinates, birth times and
// shutter as the WebGL particles. Use cached light stamps for the halos.
function tip(color:string){
  const g=sheet(44,44)
  spot(g,22,22,22,22,'#fffbed',color+'cf',color+'3b',color+'0c',color+'00')
  return g.canvas
}
export class CanvasOptics{
  private frame: C=sheet(1,1)
  private scene:CanvasHall
  private atrium:CanvasAtrium
  private water=new Pool()
  private field=openingFlow()
  private clock=inverseClock(this.field)
  private lights=Array.from({length:count},(_,i)=>{
    const m=mote(i)
    return {...m,shine:m.heat**19,flare:m.heat**60}
  })
  private amber=tip('#ff8a31')
  private gold=tip('#ffcf72')
  constructor(books:HTMLImageElement,dome:HTMLImageElement){
    this.scene=new CanvasHall(books)
    this.atrium=new CanvasAtrium(dome)
  }
  resize(w:number,h:number){
    this.frame.canvas.width=w
    this.frame.canvas.height=h
  }
  *warm():Generator<Step>{}
  dispose(){}
  tunnel(){return undefined}
  hall(t:number){return this.scene.draw(this.frame,t,this.water)}
  private clear(){
    const c=this.frame
    c.clearRect(0,0,c.canvas.width,c.canvas.height)
    return c
  }
  ascent(t:number,p:Ascent){return this.atrium.draw(this.frame,t,p,this.water.paint(t))}
  portal(t:number){return this.scene.draw(this.clear(),t,this.water)}
  pool(t:number,x:number,y:number,rx:number,ry:number,turn:number){
    const c=this.clear()
    const water=this.water.paint(t)
    c.save()
    c.translate(x,y);c.scale(rx,ry)
    c.beginPath();c.arc(0,0,1,0,TAU);c.clip()
    c.rotate(-turn)
    c.drawImage(water,-1,-1,2,2)
    c.restore()
    return c.canvas
  }
  private along(n:number,t:number){
    const s=sat(t)*256,i=Math.min(255,Math.floor(s)),index=257*n+i
    return mix(this.clock[index],this.clock[index+1],s-i)
  }
  flow(p:FlowPose,x:number,y:number,size:number){
    const c=this.clear(),project=projector(this.field,p),scale=core(p.tau).width
    const diameter=size*scale
    c.save()
    c.globalCompositeOperation='lighter'
    c.lineCap='round'
    for(const m of this.lights){
      const life=(m.start+p.clock/m.speed)%1
      const k=this.along(m.n,life)
      const wake=ease(0,.319,p.reveal-.79*k-.32*m.seed)
      const show=wake*ease(0,.039,k)*(1-ease(.914,1,k))
      if(show<.006)continue
      const q=project(m.n,k,m.shift)
      const lift=ease(0,.451,p.reveal-.73*k-.32*m.seed)
      const side=Math.max(.093,sat(.5-q.z*1.53/scale))
      const power=show*(.22+.83*side)*p.power
      const X=x+size*q.x*Math.sin(lift*Math.PI/2),Y=y-size*mix(-.432,q.y,lift)
      const hot=q.r/scale+.11*(m.hue-.5)<.243
      const flash=.38+.62*(.5+.5*Math.cos(p.clock*39+m.seed*731))**3
      const r=diameter*(.0027+.0041*m.heat+.0089*m.shine+.009*m.flare*flash)
      const width=Math.max(1.45,r*.66)
      c.globalAlpha=sat(power*Math.min(1,r*.49)*(.36+.73*m.heat))
      c.drawImage(hot?this.gold:this.amber,X-width,Y-width,2*width,2*width)
      if(!m.exposure)continue
      const pen=diameter*(.00092+.00178*m.shine)
      c.strokeStyle=hot?'#ffc369':'#fe8223'
      c.lineWidth=Math.max(.86,pen)
      c.globalAlpha=sat(power*Math.min(1,pen)*(.17+.34*m.shine))
      c.beginPath();c.moveTo(X,Y)
      for(let i=1;i<=12;i++){
        const offset=m.exposure*i/(12*m.speed)
        if(offset>=life)break
        const u=this.along(m.n,life-offset)
        const point=project(m.n,u,m.shift)
        const step=ease(0,.451,p.reveal-.73*u-.32*m.seed-.29*offset)
        const xx=x+size*point.x*Math.sin(Math.PI/2*step),yy=y-size*mix(-.432,point.y,step)
        c.lineTo(xx,yy)
        if(i%4===0){
          c.stroke();c.beginPath();c.moveTo(xx,yy)
          c.globalAlpha*=.56
        }
      }
      c.stroke()
    }
    c.restore()
    return c.canvas
  }
}
