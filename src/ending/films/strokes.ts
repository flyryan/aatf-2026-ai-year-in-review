import {Build} from '../../astra/build.ts'
import type {Step} from '../../overture/shaders.ts'

// Astra's sets are drawn up by one builder, a whole set at a time. The bells or the
// train take as long as a frame has. While `noted` runs, that builder only writes
// down what it is asked to draw. `carry` draws it afterwards, a portion a step, and
// the lists come out the same to the last number.
type Hand=Record<string,(...a:never[])=>unknown>
const hand=Build.prototype as unknown as Hand,strokes=['tri','face','box','taper','beam','rod','wire','bead'] as const
const own=Object.fromEntries([...strokes,'vertex','geometry'].map(k=>[k,hand[k]])) as Hand,corner=Build.prototype.vertex
type Lists=Pick<Build,'xyz'|'indices'>
interface Notes extends Lists{
  // A corner is its five values after 'vertex'. Everything else is its name and a list.
  todo:unknown[],at:number,more:number,blind:boolean,ask:Lists
}
const notes=new WeakMap<Build,Notes>()
let drawing=false

const shut=(b:Build,n:Notes)=>{b.xyz=n.xyz;b.indices=n.indices}
function draw(b:Build,n:Notes,until=Infinity){
  const {todo}=n;drawing=true
  try{
    while(n.at<todo.length&&n.xyz.length/3<until){
      const k=todo[n.at++] as string
      if(k==='vertex')corner.apply(b,[todo[n.at++],todo[n.at++],todo[n.at++],todo[n.at++],todo[n.at++]] as Parameters<typeof corner>)
      else if(k)own[k].apply(b,todo[n.at++] as never[])
      else n.indices.push(...todo[n.at++] as number[])
    }
  }finally{drawing=false}
}
// How many corners a box or a rod has only its own code knows, so those are drawn first.
function corners(b:Build,n:Notes){
  if(n.blind){shut(b,n);draw(b,n);n.todo=[];n.at=n.more=0;n.blind=false;Object.assign(b,n.ask)}
  return n.xyz.length/3+n.more
}
let last:Build|undefined,its:Notes
function of(b:Build){
  if(b===last)return its
  let n=notes.get(b)
  if(!n){
    const {xyz,indices}=b
    // Some sets ask how many corners there are, number their own from there and ask
    // whether there is anything at all. They never look at a corner itself.
    const ask={xyz:{get length(){return corners(b,n!)*3}},indices:{get length(){return indices.length+n!.todo.length},push(...a:number[]){n!.todo.push('',a)}}} as unknown as Lists
    notes.set(b,n={todo:[],at:0,xyz,indices,more:0,blind:false,ask});Object.assign(b,ask)
  }
  last=b;return its=n
}
export function noted<T>(run:()=>T):T{
  for(const k of strokes)hand[k]=function(this:Build,...a:never[]){
    if(drawing)return own[k].apply(this,a)
    const n=of(this);n.todo.push(k,a);n.blind=true
  }
  Build.prototype.vertex=function(p,q,s,u,v){
    if(drawing)return corner.call(this,p,q,s,u,v)
    const n=of(this),i=corners(this,n);n.todo.push('vertex',p,q,s,u,v);n.more++;return i
  }
  Build.prototype.geometry=function(){return own.geometry.call(whole(this)) as ReturnType<Build['geometry']>}
  try{return run()}finally{Object.assign(hand,own);last=undefined}
}
// What is left of it, at once.
export function whole(b:Build){
  const n=notes.get(b)
  if(n){notes.delete(b);if(last===b)last=undefined;shut(b,n);draw(b,n)}
  return b
}
export function* carry(b:Build,most=8000):Generator<Step>{
  for(let n=notes.get(b);n&&n.at<n.todo.length;){shut(b,n);draw(b,n,n.xyz.length/3+most);yield 'work'}
  whole(b)
}
