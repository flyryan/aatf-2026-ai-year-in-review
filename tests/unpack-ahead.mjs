import test from 'node:test'
import assert from 'node:assert/strict'

// Safari, on the hosted page. Every decode() of a picture is written down.
const names=['room','skunky','city','late','wall','wall-2'],manifest={};for(const n of names)manifest['month/'+n+'.webp']=['v',100]
const asked=[],slow=[],drawn=[]
let clock=1000
Object.defineProperty(globalThis,'performance',{value:{now:()=>clock},configurable:true})
const file=image=>image.src.split('/').pop().split('.')[0]
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Apple Computer, Inc.'},configurable:true})
Object.assign(globalThis,{window:globalThis,location:{search:''},document:{createElement:()=>({getContext:()=>({drawImage:(image,...at)=>{assert.deepEqual(at,[0,0,1,1]);drawn.push(file(image))}})}),querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s.includes('film-cels')?{content:JSON.stringify(manifest)}:null},
  Image:class{complete=false;src='';naturalWidth=0;naturalHeight=0;async decode(){asked.push(file(this));if(this.src.includes('late'))await new Promise(r=>slow.push(r));this.complete=true;this.naturalWidth=this.naturalHeight=this.src.includes('wall')?5000:8}}})
globalThis.HTMLImageElement=Image
const {loadCels,prefetch,scene}=await import('../src/overture/stream.ts')
const settled=async()=>{for(let i=0;i<9;i++)await new Promise(r=>setImmediate(r))}
const at=async t=>{asked.length=drawn.length=0;clock+=16;prefetch(t);await settled();return [...asked]}

test('Safari unpacks the pictures of a scene once more, shortly before it',async()=>{
  const art=await loadCels('month',names)
  scene(20,[art.room,art.skunky]);scene(30,[art.skunky,art.city]);scene(40,[art.late,art.room])
  // Loaded long before, each file once.
  assert.deepEqual(await at(6.1),['room','skunky'])
  assert.deepEqual(await at(16.1),['city'])
  assert.deepEqual(await at(18.3),[])
  assert.deepEqual(await at(18.5),['room','skunky'])
  // Once is enough. Then each is drawn into a dot with every picture until the cut,
  // because Safari drops what has not been drawn for a second.
  assert.deepEqual(await at(18.6),[]);assert.deepEqual(drawn,['room','skunky'])
  assert.deepEqual(await at(19.9),[]);assert.deepEqual(drawn,['room','skunky'])
  assert.deepEqual(await at(20.1),[]);assert.deepEqual(drawn,[])
  // A viewer who goes back gets it again.
  assert.deepEqual(await at(10),[])
  assert.deepEqual(await at(18.5),['room','skunky'])
})

test('Pictures that are still on their way are left alone, and nothing is unpacked once the scene runs',async()=>{
  assert.deepEqual(await at(26.1),['late'])
  assert.deepEqual(await at(38.5),[])
  slow.shift()();await settled()
  // The first picture takes until after the cut, so the second one is not asked for.
  assert.deepEqual(await at(39),['late'])
  await at(40.1);slow.shift()();await settled()
  assert.deepEqual(asked,[])
})

test('After a pause just before a cut the pictures are unpacked afresh, never by the dot',async()=>{
  assert.deepEqual(await at(18.5),['room','skunky'])
  assert.deepEqual(await at(18.6),[]);assert.deepEqual(drawn,['room','skunky'])
  clock+=5000
  assert.deepEqual(await at(18.6),['room','skunky']);assert.deepEqual(drawn,[])
  assert.deepEqual(await at(18.7),[]);assert.deepEqual(drawn,['room','skunky'])
})

test('A scene whose pictures would need too much memory is left alone',async()=>{
  const art=await loadCels('month',names)
  scene(60,[art.wall,art['wall-2']]);scene(70,[art.wall])
  assert.deepEqual(await at(46.1),['wall','wall-2'])
  await at(56.1)
  assert.deepEqual(await at(58.5),[]);assert.deepEqual(drawn,[])
  // One of them alone is not too much.
  assert.deepEqual(await at(68.5),['wall'])
})
