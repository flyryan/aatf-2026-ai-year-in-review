import type {Step} from '../../overture/shaders.ts'
import type {Glass,Texture} from '../../glass/glass.ts'
import {hurry} from '../../overture/rate.ts'

// Unpacked, his drawings and the paintings at the window are forty times as large as
// their files, and each is on for a moment. So they come shortly before they are seen
// and go right after, wherever somebody jumps to.
export type Good={
  // From when to when it is seen, and how many seconds before that it starts to come.
  readonly uses:readonly (readonly [number,number])[],readonly lead?:number
  bring():Generator<Step>,drop():void
}
const lead=7
// Unpacking takes as long at every speed, so a faster film begins with it earlier: two
// seconds more at twice the speed. His longest movement needs that. Much more would let it
// begin before a small one that is due sooner and only waits for its file.
const ahead=(g:Good)=>(g.lead??lead)+2*(hurry()-1)
// In how many seconds somebody sees it. It may stay for as long as `after`.
const due=({uses}:Good,t:number,after=0)=>Math.min(Infinity,...uses.filter(([,to])=>t<=to+after).map(([from])=>Math.max(0,from-t)))
export class Supply{
  private there=new Set<Good>()
  private work?:{good:Good,steps:Generator<Step>}
  // Those that have done nothing but wait so far: their file isn't here. They hold no memory
  // yet, so the others go first. Whoever has begun to unpack gets through before the next one.
  private waits=new Map<Good,Generator<Step>>()
  // Those that broke off while they were unpacked: how often, and when they get another try.
  private broke=new Map<Good,{often:number,next:number}>()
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
      if(!this.all)for(const g of this.there)if(wanted(g,.5)>ahead(g)+.5){g.drop();this.there.delete(g)}
      const next=this.goods.filter(g=>!this.there.has(g)&&(this.all||wanted(g)<=ahead(g)))
      if(!this.all)next.sort((a,b)=>wanted(a)-wanted(b))
      for(const good of next){
        if(performance.now()<(this.broke.get(good)?.next??0))continue
        const steps=this.waits.get(good)??good.bring(),{done,value}=this.one(good,steps)
        if(value==='wait'){if(!done)this.waits.set(good,steps);continue}
        this.waits.delete(good)
        if(done){this.broke.delete(good);this.there.add(good)}else this.work={good,steps}
        return 'work'
      }
      return next.length?'wait':undefined
    }
    const {good,steps}=this.work,{done,value}=this.one(good,steps)
    if(!done||value)return value as Step
    this.broke.delete(good);this.there.add(good);this.work=undefined;return 'work'
  }
  // Right after a stop of the graphics a browser may refuse to unpack a picture. What has come of
  // it goes, and it is brought anew after a moment. After the third time the film goes on without it.
  private one(good:Good,steps:Generator<Step>):IteratorResult<Step,Step|void>{
    try{return steps.next()}catch(e){
      this.waits.delete(good);this.work=undefined;good.drop()
      const often=(this.broke.get(good)?.often??0)+1
      if(often>2){this.broke.delete(good);this.there.add(good);throw e}
      this.broke.set(good,{often,next:performance.now()+250*often});return {done:true,value:'wait'}
    }
  }
  // What nobody can do without at t. What comes after it is brought while the film plays,
  // and so is what only waits for its file: somebody may want another moment meanwhile.
  *open(t:number):Generator<Step>{
    for(let s:Step|undefined='work';s&&(this.all||!this.whole(t)&&(s==='work'||this.work));){s=this.step(t);if(s)yield s}
  }
  // Somebody else needs the memory.
  close(){
    if(this.work){this.work.steps.return(undefined);this.work.good.drop();this.work=undefined}
    for(const s of this.waits.values())s.return(undefined)
    this.waits.clear();this.broke.clear()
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
