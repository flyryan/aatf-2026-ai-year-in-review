import {Euler,Group,Vector3} from 'three'
import {paper} from '../opus/paper.ts'
import {river} from '../opus/land.ts'
import {Glider} from '../opus/glider.ts'
import {cue} from '../opus/opening.ts'
import type {Stage} from '../opus/stage.ts'
import {Model,specs,type ModelId} from './models.ts'
import type {Colour,Known} from './known.ts'

// Everything that folds up because somebody wrote it on the empty line.
// Free patches of the page, the ones in plain sight first. Then two half behind
// the schoolhouse and a tree, and the last few are where the train runs.
const land=[[-3.8,6.9],[-.8,-.1],[11.1,-2.4],[4.2,-1.1],[14.6,-6.2],[9.4,-5.2],[16.1,3.3],[16.1,-.3],[-3.9,-6],[12.4,-7.8],[-.6,9.3],[13.3,9.6],[8.7,9.7]] as const
const plain=8,dry=10
// Clear of the bridge and of the rails.
const water=[18,21.6,25,9,28.2,5.6]
export const most=12
const beat=134

type Wanted={id:ModelId,colour?:Colour}
type Grown={id:ModelId,model:Model,spot:string,since:number,leaving?:number}
export class Garden{
  readonly root=new Group()
  private grown:Grown[]=[]
  private wanted:Wanted[]=[]
  private plane?:Glider
  private flying?:{since:number,leaving?:number}
  // Beats since the train was asked for.
  train?:number
  constructor(private stage:Stage){stage.scene.add(this.root)}
  get models(){return this.grown.map(g=>g.model.root)}
  get busy(){return this.grown.some(g=>g.leaving!==undefined)||this.wanted.length>0||!!this.flying||this.train!==undefined}
  // What should be standing. Things that stay on the line stay where they are.
  want(known:Known[],now:number,keep=false){
    const all=known.flatMap(({id,count,colour})=>id in specs?Array<Wanted>(count).fill({id:id as ModelId,colour}):[]).slice(0,most),left=[...all]
    for(const g of this.grown){
      const i=left.findIndex(w=>w.id===g.id&&w.colour===g.model.colour)
      if(i<0){if(!keep)g.leaving??=now}
      else{
        left.splice(i,1)
        if(g.leaving!==undefined){g.since=now-Math.max(0,g.model.spec.long-(now-g.leaving)*1.7);g.leaving=undefined}
      }
    }
    this.wanted=left
    if(known.some(k=>k.id==='train'))this.train??=now
    else if(!keep)this.train=undefined
    // Nothing may stand on the rails.
    if(this.train!==undefined)for(const g of this.grown)if(g.spot[0]==='l'&&+g.spot.slice(1)>=dry)g.leaving??=now
    if(known.some(k=>k.id==='plane')){this.flying??={since:now};this.flying.leaving=undefined}
    else if(this.flying&&!keep)this.flying.leaving??=now
  }
  private spot(id:ModelId){
    const used=new Set(this.grown.map(g=>g.spot)),wet=specs[id].stands==='river'
    const free=(kind:string,n:number)=>{for(let i=0;i<n;i++)if(!used.has(kind+i))return kind+i}
    return (wet?free('w',water.length):undefined)??free('l',this.train===undefined?land.length:dry)
  }
  // One fold at a time, so that a long line never holds up the picture.
  private plant(now:number){
    if(!this.wanted.length)return
    const {id,colour}=this.wanted[0],spot=this.spot(id),leaving=this.grown.some(g=>g.leaving!==undefined)
    // No room, or none in plain sight. Something folding away may leave some.
    if(!spot){if(!leaving)this.wanted.length=0;return}
    if(leaving&&spot[0]==='l'&&+spot.slice(1)>=plain)return
    this.wanted.shift()
    const model=new Model(this.stage.inks,id,colour)
    this.root.add(model.root);this.grown.push({id,model,spot,since:now})
  }
  pose(plot:number,now:number,free:boolean,still:boolean){
    if(still)this.grown=this.grown.filter(g=>g.leaving===undefined||void g.model.dispose())
    this.plant(now)
    if(still)for(let i=this.wanted.length;i>0;i--)this.plant(now)
    const wind=still?0:1
    this.grown=this.grown.filter((g,i)=>{
      const {model:m,spot}=g,long=m.spec.long
      const up=still?1:free?(now-g.since)/long:(plot-beat-i*.5)/long,down=g.leaving===undefined?0:still?1:(now-g.leaving)*1.7/long
      const k=Math.max(0,Math.min(1,up)-down)
      if(down>=1||down>0&&k<=0){m.dispose();return false}
      const n=+spot.slice(1)
      if(spot[0]==='w'){
        const p=river.at(water[n])
        m.root.position.set(p.x,.035,p.z);m.root.rotation.y=Math.atan2(-p.dz,p.dx)*.55
      }else{
        const [x,z]=land[n],r=.5*m.spec.scale
        // On a slope it stands on the lowest corner of its foot.
        const y=Math.min(...[[0,0],[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>this.stage.height(x+a,z+b)))
        m.root.position.set(x,y+.01,z);m.root.rotation.y=(x>8?-.34:.3)+.18*Math.sin(n*2.3)
      }
      m.pose(k,now,wind)
      return true
    })
    this.fly(now,still)
  }
  // The red plane from the start of the film, small enough to go round the moon.
  private fly(now:number,still:boolean){
    const f=this.flying
    if(!f){if(this.plane)this.plane.root.visible=false;return}
    if(!this.plane){this.plane=new Glider(paper(this.stage.u,{back:0xe0452c}));this.root.add(this.plane.root);this.plane.pose(cue.unfold,false)}
    const age=still?9:now-f.since,away=f.leaving===undefined?0:still?1:Math.min(1,(now-f.leaving)/3),r=this.plane.root
    if(away>=1){this.flying=undefined;r.visible=false;return}
    const at=(t:number)=>new Vector3(4.6+13.4*Math.sin(t),10.6+2.2*Math.sin(t*2+.7),-1.5+8.6*Math.cos(t))
    const t=age*.2+.4,here=at(t),d=at(t+.02).sub(here).normalize(),size=.125*Math.min(1,age/1.6)*(1-away)
    r.visible=true;r.position.copy(here);r.scale.setScalar(Math.max(.001,size))
    // It leans into the turn, and the nose follows the path.
    r.quaternion.setFromEuler(new Euler(.42,Math.atan2(-d.z,d.x),Math.asin(d.y),'YZX'))
  }
  clear(){for(const g of this.grown)g.model.dispose();this.grown=[];this.wanted=[];this.train=undefined;this.flying=undefined}
}
