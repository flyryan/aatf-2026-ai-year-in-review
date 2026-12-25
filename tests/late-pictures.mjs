import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'

const late=JSON.parse(readFileSync(new URL('../src/overture/late.json',import.meta.url),'utf8'))
// January's coast. It is first seen ten seconds after its scene has begun.
const [time,...names]=late.find(([,...names])=>names.includes('january/coast'))

// Safari, on the hosted page. Every decode() of a picture is written down.
const files=names.map(name=>name+'.webp'),manifest={}
for(const file of ['month/room.webp',...files])manifest[file]=['v',100]
const asked=[],drawn=[]
let clock=1000
Object.defineProperty(globalThis,'performance',{value:{now:()=>clock},configurable:true})
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
const file=image=>image.src.replace(/^\.\//,'').split('?')[0]
Object.assign(globalThis,{window:globalThis,location:{search:''},document:{createElement:()=>({getContext:()=>({drawImage:image=>{drawn.push(file(image))}})}),querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s.includes('film-cels')?{content:JSON.stringify(manifest)}:null},
  Image:class{complete=false;src='';naturalWidth=0;naturalHeight=0;async decode(){asked.push(file(this));this.complete=true;this.naturalWidth=this.naturalHeight=8}}})
globalThis.HTMLImageElement=Image
const {loadCels,prefetch,prependScenes,scene}=await import('../src/overture/stream.ts')
const {at:shots,length,start}=await import('../src/december/timing.ts')

test('The list of late paintings runs through the film in order, and leaves out the films of Astra and Claude',()=>{
  assert.ok(late.length>10)
  let before=0
  for(const [time,...names] of late){
    assert.ok(time>before&&time<length);before=time
    assert.ok(names.length&&new Set(names).size===names.length)
    for(const name of names)assert.ok(existsSync(new URL('../public/'+name+'.webp',import.meta.url)),name)
    for(const [from,to] of [['astra','scanner'],['opus','pretraining']])assert.ok(time<start+shots[from]||time>=start+shots[to],'at '+time)
  }
})

test('Safari unpacks such a painting once more just before it is seen, on the clock of the whole film',async()=>{
  const lead=32,{room}=await loadCels('month',['room']),paintings=[]
  for(const name of names){const [month,key]=name.split('/');paintings.push((await loadCels(month,[key]))[key])}
  scene(time-9,[room,...paintings]);prependScenes(lead)
  const at=async t=>{asked.length=drawn.length=0;clock+=16;prefetch(t+lead);for(let i=0;i<9;i++)await new Promise(r=>setImmediate(r));return [...asked]}
  // The files come with their scene, as ever.
  assert.deepEqual(await at(time-24),[])
  assert.deepEqual(await at(time-22),['month/room.webp',...files])
  assert.deepEqual(await at(time-10),['month/room.webp',...files])
  assert.deepEqual(await at(time-8.9),[])
  assert.deepEqual(await at(time-1.7),[]);assert.deepEqual(drawn,[])
  // Then once more those that are still to be seen, held by the dot until they are.
  assert.deepEqual(await at(time-1.5),files)
  assert.deepEqual(await at(time-1.4),[]);assert.deepEqual(drawn,files)
  assert.deepEqual(await at(time-.01),[]);assert.deepEqual(drawn,files)
  assert.deepEqual(await at(time+.01),[]);assert.deepEqual(drawn,[])
})
