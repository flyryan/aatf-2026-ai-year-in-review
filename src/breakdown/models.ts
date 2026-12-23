import {Group,Mesh,type BufferGeometry,type IUniform,type Material,type ShaderMaterial} from 'three'
import {type Inks} from '../opus/town.ts'
import {type Colour,type Fold,type Made} from './models/card.ts'
import {boat,fish,whale} from './models/water.ts'
import {cat,dog,bird} from './models/animals.ts'
import {lighthouse,windmill,castle,tent} from './models/places.ts'
import {snowman,flower,bench,umbrella,book,car} from './models/things.ts'
import {star,balloon,rocket,kite} from './models/sky.ts'

export type ModelId='boat'|'lighthouse'|'snowman'|'star'|'bird'|'fish'|'cat'|'dog'|'windmill'|'balloon'|'rocket'|'castle'|'flower'|'tent'|'bench'|
  'kite'|'umbrella'|'book'|'car'|'whale'
// Where it belongs. 'river' is happiest on the water and also stands on the
// page. 'air' and 'thread' start on the page too, and rise by themselves.
export type Stands='land'|'river'|'air'|'thread'
export type Spec={
  stands:Stands
  // Before scale, measured: how far it reaches from its middle, the lighthouse's
  // beam left out, and its highest point above the page.
  foot:number,height:number
  // How high something in the air goes, before scale.
  lift:number
  scale:number
  // Beats that a fold from 0 to 1 likes to take.
  long:number
}
const spec=(stands:Stands,foot:number,height:number,scale:number,long:number,lift=0):Spec=>({stands,foot,height,scale,long,lift})
export const specs:Record<ModelId,Spec>={
  boat:spec('river',1.15,1.16,1,3.2),
  lighthouse:spec('land',1.15,3.1,.95,4),
  snowman:spec('land',1,2.13,1,4),
  star:spec('thread',1.45,8.15,1,3.6,6.6),
  bird:spec('air',1.05,3.75,1.3,3.6,2.8),
  fish:spec('river',1.16,1.55,.95,3.4),
  cat:spec('land',.82,1.63,1.1,3.6),
  dog:spec('land',.9,1.32,1.2,3.4),
  windmill:spec('land',.95,2.4,1,4),
  balloon:spec('air',.78,5.5,1.15,4.6,4.1),
  rocket:spec('land',.62,2.55,1,4.6,.92),
  castle:spec('land',1.12,2.7,1,4.6),
  flower:spec('land',1,2.03,1.1,4),
  tent:spec('land',1.33,1.17,1,3.8),
  bench:spec('land',.9,2.27,1,4),
  kite:spec('land',1,2.85,1.05,4,2.12),
  umbrella:spec('land',1.15,1.83,1.1,3.4),
  book:spec('land',1.15,.9,1.1,4),
  car:spec('land',1.3,1.3,1.1,4),
  whale:spec('river',1.55,1.7,.95,4)
}
export const ids=Object.keys(specs) as ModelId[]
const makers:Record<ModelId,(ink:Inks,lift:()=>number,colour?:Colour)=>Made>={boat,lighthouse,snowman,star,bird,fish,cat,dog,windmill,balloon,rocket,castle,flower,tent,bench,kite,umbrella,book,car,whale}

// The houses are lit from inside when it gets dark. These are not, so their
// paper keeps a little more of the lamp. By day it makes no difference.
const dusk:Partial<Record<ModelId,number>>={cat:.42,car:.38,windmill:.34,bench:.36,dog:.26,snowman:.26,book:.18,star:0}
// Cut from another paper, it goes by the paper. Moonlight is blue, so the warm
// ones need the most.
const share:Record<Colour,number>={red:.3,orange:.44,yellow:.44,gold:.46,green:.32,blue:.3,purple:.34,pink:.34,brown:.28,black:.2,white:.36,grey:.28,silver:.32}
function keep(paint:Material,more:number){
  const u=(paint as ShaderMaterial).uniforms,own=u?.own?.value
  if(typeof own==='number')u.own={get value(){return own+more*Math.max(0,u.lantern.value*2-1)}} as IUniform
}

// One new thing for the town. Its foot is on the page at y 0 and it faces +z.
// Nothing is remembered between poses: k runs from 0, flat, to 1, up, and
// may be driven at a steady pace, because the springs are inside.
export class Model{
  readonly root=new Group()
  readonly spec:Spec
  // Can be changed at any time, for a lower sky on a phone.
  lift:number
  private fold:Fold
  // colour is the paper somebody asked for. Without one it has its own.
  constructor(ink:Inks,readonly id:ModelId,readonly colour?:Colour){
    this.spec=specs[id];this.lift=this.spec.lift
    const made=makers[id](ink,()=>this.lift,colour)
    this.root.add(...made.parts);this.root.scale.setScalar(this.spec.scale);this.fold=made.pose
    const paints=new Set<Material>();this.root.traverse(o=>{if(o instanceof Mesh)paints.add(o.material as Material)})
    paints.forEach(p=>keep(p,colour&&id!=='star'?share[colour]:dusk[id]??.24))
    this.pose(0,0,0)
  }
  pose(k:number,b:number,wind:number){
    this.root.visible=k>.002
    if(this.root.visible)this.fold(Math.min(1,k),b,wind)
  }
  get triangles(){
    let n=0;this.root.traverse(o=>{if(o instanceof Mesh)n+=(o.geometry as BufferGeometry).getAttribute('position').count/3});return n
  }
  // The scans belong to the stage. Only what was cut here is thrown away.
  dispose(){
    const all=new Set<BufferGeometry|Material>()
    this.root.traverse(o=>{if(o instanceof Mesh){all.add(o.geometry);all.add(o.material as Material)}})
    all.forEach(o=>o.dispose());this.root.removeFromParent()
  }
}
