import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {length} from '../src/december/timing.ts'

const list=JSON.parse(readFileSync(new URL('../src/overture/drawn.json',import.meta.url),'utf8'))
const again='The film changed. Find out again when each picture is drawn: npm run drawn (docs/releases.md)'

test('The list of when each picture is drawn belongs to this film',()=>{
  assert.equal(list.length,length,again)
  const names=[...Object.keys({...list.ahead,...list.drawn}),...list.fine],gone=names.filter(name=>!existsSync(new URL('../public/'+(/\.jpg$/.test(name)?name:name+'.webp'),import.meta.url)))
  assert.deepEqual(gone,[],again)
  assert.ok(names.length>150)
  for(const [name,spans] of [...Object.entries(list.ahead),...Object.entries(list.drawn)]){
    let before=-33
    for(const [from,to] of spans){assert.ok(from>before&&to>=from&&to<=length,name);before=to}
  }
})

test('What September shows beside the pool is on the list, or Chrome would make it smaller in the first picture there',()=>{
  const shore=673+66.79-.12
  for(const name of ['portrait','coat','paw','witness'])assert.ok(list.drawn['september/'+name]?.some(([from,to])=>from>shore&&from<=shore+.5&&to>shore+15),name+'. '+again)
  // While the film plays, Chrome gets no bitmaps of their own.
  assert.match(readFileSync(new URL('../src/september/feature.ts',import.meta.url),'utf8'),/plates\.witness\]\],google&&streaming\?undefined:turnBitmap\)/)
})

// Chrome, on the hosted page.
const files={'month/room.webp':1,'april/writing.webp':1,'april/stock.webp':1},made=[],later=[]
Object.defineProperty(globalThis,'navigator',{value:{vendor:'Google Inc.'},configurable:true})
globalThis.CanvasRenderingContext2D=class{drawImage(){}}
Object.assign(globalThis,{window:globalThis,location:{search:''},document:{createElement:()=>({addEventListener(){},getContext:()=>new CanvasRenderingContext2D}),querySelector:s=>s.includes('film-audio')?{content:'score.m4a'}:s.includes('film-cels')?{content:JSON.stringify(Object.fromEntries(Object.keys(files).map(k=>[k,['v',100]])))}:null},
  Image:class{complete=false;src='';naturalWidth=0;naturalHeight=0;addEventListener(kind,go){if(kind==='load')later.push(()=>{this.complete=true;this.naturalWidth=this.naturalHeight=8;go()})}decode(){throw Error('Chrome would throw this away')}}})
globalThis.HTMLImageElement=Image
globalThis.fetch=async name=>({ok:true,blob:async()=>name})
globalThis.createImageBitmap=async name=>{made.push(name.replace(/^\.\//,'').split('?')[0]);return {width:8,height:8,close(){}}}
const {drawnWhen,loadCels,need,prefetch,prependScenes,scene}=await import('../src/overture/stream.ts')
const settle=async()=>{for(let i=0;i<30;i++){while(later.length)later.pop()();await new Promise(setImmediate)}}

test('On the hosted page a picture is unpacked just before it is drawn, on the clock of the whole film',async()=>{
  const [[from]]=list.drawn['april/writing'],lead=32,{room}=await loadCels('month',['room']),{writing}=await loadCels('april',['writing'])
  scene(from-9,[room,writing]);prependScenes(lead)
  // The list comes with the months. Before that everything is drawn from its file.
  prefetch(from+lead-2.8);await settle();assert.deepEqual(made,[]);drawnWhen(list)
  await Promise.all([need(from+lead-8.9,()=>{}),settle()]);assert.ok(room.complete&&writing.complete)
  // The room is on the scene's list, but nobody draws it.
  prefetch(from+lead-3.2);await settle();assert.deepEqual(made,[])
  prefetch(from+lead-2.8);await settle();assert.deepEqual(made,['april/writing.webp'])
})
test('After a jump the first frame has its pictures unpacked, those of a chapter that came later too',async()=>{
  const [[from,to]]=list.drawn['april/stock'],{stock}=await loadCels('april',['stock']);made.length=0
  scene(from-.5,[stock],()=>{assert.deepEqual(made,['april/stock.webp'])})
  await Promise.all([need((from+to)/2+32,()=>{}),settle()]);assert.deepEqual(made,['april/stock.webp'])
})
