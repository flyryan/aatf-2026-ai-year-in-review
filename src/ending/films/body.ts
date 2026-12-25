import {BufferAttribute,BufferGeometry,type Mesh} from 'three'
import art from '../../../art/astra/humpback.json' with {type:'json'}
import {singer} from '../../astra/body.ts'
import {constellations} from '../../astra/constellation.ts'
import {release} from '../../astra/spray.ts'
import type {Step} from '../../overture/shaders.ts'

// Astra's whale, the stars on it and the water it throws up. Its own code makes each
// of them in one go, and the three together take longer than four frames. Here the
// same code gets a part of the work at a time. What it makes is joined up again and is
// the same to the last number.
interface Figure{forms:unknown[],marks:unknown[]}
const figure=art as unknown as Figure,{forms,marks}=figure
// Whoever asks for the whale in here gets only these parts of it.
export function only<T>(some:Partial<Figure>,run:()=>T):T{
  Object.assign(figure,{forms:[],marks:[]},some)
  try{return run()}finally{Object.assign(figure,{forms,marks})}
}
const list=(a:BufferAttribute)=>a.array as Float32Array
// The lists of several shapes, one after the other.
function join(all:BufferGeometry[]){
  const into=new BufferGeometry()
  for(const name of Object.keys(all[0].attributes)){
    const parts=all.map(g=>g.attributes[name] as BufferAttribute),to=new Float32Array(parts.reduce((n,a)=>n+a.array.length,0))
    let at=0;for(const a of parts){to.set(list(a),at);at+=a.array.length}
    into.setAttribute(name,new BufferAttribute(to,parts[0].itemSize))
  }
  return into
}
// Its normals take as long as its corners, so they have a step of their own.
const shape=BufferGeometry.prototype,{computeVertexNormals,computeBoundingSphere}=shape
function bare(some:Partial<Figure>){
  shape.computeVertexNormals=shape.computeBoundingSphere=()=>{}
  try{return only(some,singer)}finally{Object.assign(shape,{computeVertexNormals,computeBoundingSphere})}
}
export function* skin():Generator<Step,BufferGeometry>{
  // No form shares a corner with another, so each can have its normals by itself.
  const all:BufferGeometry[]=[]
  for(const some of [...forms.map(f=>({forms:[f]})),{marks}]){
    const g=bare(some);all.push(g);yield 'work'
    g.computeVertexNormals();yield 'work'
  }
  const g=join(all),of=all.map(p=>p.index!.array),index=new (g.attributes.position.count>65535?Uint32Array:Uint16Array)(of.reduce((n,a)=>n+a.length,0));let at=0,first=0
  of.forEach((a,i)=>{for(let k=0;k<a.length;k++)index[at++]=a[k]+first;first+=all[i].attributes.position.count})
  g.setIndex(new BufferAttribute(index,1));g.computeBoundingSphere();yield 'work'
  return g
}
// Each star is drawn by lot from the number of its triangle. So a part begins at the
// first one too, with triangles that have no area up to its own.
const cut=(from:number,to:number,parts:number)=>Array.from({length:parts},(_,i)=>[i,i+1].map(k=>from+Math.round((to-from)*k/parts)) as [number,number])
export function* stars(whale:BufferGeometry,parts=6):Generator<Step,BufferGeometry[]>{
  const {index,attributes}=whale,all=index!.array,made:BufferGeometry[]=[]
  let end=0;while(end<all.length&&attributes.guide.getX(all[end])<5)end+=3
  yield 'work'
  for(const [a,b] of cut(0,end/3,parts)){
    const some=all.slice(0,b*3);some.fill(0,0,a*3)
    made.push(constellations({attributes,index:{array:some}} as unknown as BufferGeometry));yield 'work'
  }
  return made
}
// A drop knows its number as well. The ones before a part are on the tail, which
// throws up no spray.
export function* drops(stars:BufferGeometry,parts=9):Generator<Step,BufferGeometry[]>{
  const {position,normal,guide,seed}=stars.attributes as Record<string,BufferAttribute>,made:BufferGeometry[]=[]
  for(const [a,b] of cut(0,position.count,parts)){
    const some=(from:BufferAttribute,first?:number)=>{
      const n=from.itemSize,to=list(from).slice(0,b*n);if(first!==undefined)for(let i=0;i<a;i++)to[i*n]=first
      return new BufferAttribute(to,n)
    }
    made.push(release({attributes:{position:some(position,-1),normal:some(normal),guide:some(guide,1),seed:some(seed,0)}} as unknown as BufferGeometry));yield 'work'
  }
  return made
}
interface Dressed{mesh:Mesh,spray:{effect:Mesh}}
// `next` is the next step of Astra's own code, first the one that makes the whale, and
// `whale` is where it puts it. Each step makes its part without a corner in it, and
// gets the corners here.
export function* dress(next:()=>unknown,whale:()=>unknown):Generator<Step,BufferGeometry>{
  const body=yield* skin()
  only({},next);yield 'work'
  const own=whale() as Dressed
  const give=(to:BufferGeometry,from:BufferGeometry)=>{for(const [name,a] of Object.entries(from.attributes))to.setAttribute(name,a)}
  const sky=join(yield* stars(body));yield 'work'
  next();const coat=(own.mesh.children[0] as Mesh).geometry;yield 'work'
  const water=join(yield* drops(sky));yield 'work'
  next();give(coat,sky);give(own.spray.effect.geometry,water);own.mesh.geometry=body;yield 'work'
  return body
}
