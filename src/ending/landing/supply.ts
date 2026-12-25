import type {Step} from '../../overture/shaders.ts'
import type {Glass,Texture} from '../../glass/glass.ts'

// Unpacked, his drawings and the paintings at the window are forty times as large as
// their files, and each is on for a moment. So they come shortly before they are seen
// and go right after, wherever somebody jumps to.
export type Good={
  // From when to when it is seen, and how many seconds before that it starts to come.
  readonly uses:readonly (readonly [number,number])[],readonly lead?:number
  bring():Generator<Step>,drop():void
}
const lead=7
// In how many seconds somebody sees it. It may stay for as long as `after`.
const due=({uses}:Good,t:number,after=0)=>Math.min(Infinity,...uses.filter(([,to])=>t<=to+after).map(([from])=>Math.max(0,from-t)))
export class Supply{
  private there=new Set<Good>()
  private work?:{good:Good,steps:Generator<Step>}
  // `all`: nothing goes again. Whoever takes single pictures wants no waiting.
  constructor(private goods:readonly Good[],private all=false){}
  // Everything that this second and the next one show is there.
  whole(t:number,ahead=1){return this.goods.every(g=>this.there.has(g)||due(g,t)>=ahead)}
  // Everything in the picture of this very moment is there.
  shows(t:number){return this.whole(t,1e-6)}
  // One small step towards it. Nothing, once there is nothing to do. `soon` is a second
  // moment to have ready: with less motion the film goes from still to still.
  step(t:number,soon=t):Step|undefined{
    const wanted=(g:Good,after=0)=>Math.min(due(g,t,after),due(g,soon,after))
    if(!this.work){
      if(!this.all)for(const g of this.there)if(wanted(g,.5)>(g.lead??lead)+.5){g.drop();this.there.delete(g)}
      let good:Good|undefined,soon=Infinity
      for(const g of this.goods){
        const d=wanted(g),comes=this.all?0:d<=(g.lead??lead)?d:Infinity
        if(comes<soon&&!this.there.has(g)){soon=comes;good=g}
      }
      if(!good)return
      this.work={good,steps:good.bring()}
    }
    const {good,steps}=this.work,{done,value}=steps.next()
    if(!done)return value
    this.there.add(good);this.work=undefined;return 'work'
  }
  // What nobody can do without at t. What comes after it is brought while the film plays.
  *open(t:number):Generator<Step>{
    for(let s:Step|undefined='work';s&&(this.all||!this.whole(t));){s=this.step(t);if(s)yield s}
  }
  // Somebody else needs the memory.
  close(){
    if(this.work){this.work.steps.return(undefined);this.work.good.drop();this.work=undefined}
    for(const g of this.there)g.drop()
    this.there.clear()
  }
}
// What a shader takes for a painting that isn't there: nothing, and clear.
export function blankOn({gl}:Glass):Texture{
  const texture=gl.createTexture()!
  gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return {texture}
}
