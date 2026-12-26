import test from 'node:test'
import assert from 'node:assert/strict'

// An answer falls silent without an error, and somebody presses Play or jumps while the film
// waits. Without a browser: pictures and files that arrive when we say so.
const settled=async()=>{for(let i=0;i<12;i++)await new Promise(go=>setImmediate(go))}
const asked=[],chrome=!!globalThis.navigator?.vendor?.startsWith('Google')
let unpacked=0
globalThis.fetch=(url,{method='GET',signal,...how}={})=>new Promise((come,fail)=>{
  const file={url,method,...how,stopped:false,answer(...pieces){come(new Response(pieces.length?new ReadableStream({start(c){file.piece=p=>c.enqueue(new TextEncoder().encode(p));file.end=()=>c.close();for(const p of pieces)file.piece(p);signal?.addEventListener('abort',()=>c.error(signal.reason))}}):null))},fail:()=>fail(Error('gone'))}
  asked.push(file)
  signal?.addEventListener('abort',()=>{file.stopped=true;fail(signal.reason)})
})
class Picture{
  naturalWidth=0;complete=false;waits=[]
  get src(){return this.at??''}
  set src(at){this.at=at;this.naturalWidth=0;if(!chrome)for(const [,fail] of this.waits.splice(0))fail(Error('another address'))}
  // Chrome only hears that it has loaded, and never unpacks it here (insist-chrome.mjs).
  addEventListener(kind,tell){if(kind==='load')this.waits.push([tell,()=>{}])}
  decode(){unpacked++;return this.complete?Promise.resolve():new Promise((...both)=>this.waits.push(both))}
  begin(){this.naturalWidth=9}
  come(){this.begin();this.complete=true;for(const [done] of this.waits.splice(0))done()}
}
let knows='prefetch',state='playing',busy='true',position=100
const metas={'film-audio':'./score.m4a','film-months':'./months-1.js','film-cels':JSON.stringify({'july/one.webp':['1',9],'july/two.webp':['2',9]})}
Object.assign(globalThis,{window:{},HTMLImageElement:Picture,Image:Picture,location:{search:'',hash:'#t=100',href:'https://film.test/'},
  document:{fonts:[],styleSheets:[],querySelector:s=>{const name=/name="([^"]+)"/.exec(s)?.[1];return metas[name]?{content:metas[name]}:null},body:{dataset:{get state(){return state}}},
    getElementById:id=>id==='screen'?{getAttribute:()=>busy}:{value:String(position)},createElement:()=>({relList:{supports:way=>way===knows},remove(){this.stopped=true}}),
    head:{append(link){asked.push(Object.assign(link,{method:link.rel,url:link.href,answer(){link.onload()},fail(){link.onerror(Error('gone'))}}))}}}})
const {scene,need,decode,loadCels,insist,fetched}=await import('../src/overture/stream.ts')
// A scene would go on in Chrome to unpack them for the canvas (near.mjs).
const come=(at,...pictures)=>chrome?Promise.all(pictures.map(decode)):(scene(at,pictures),need(at,()=>{}))

const seen=()=>asked.map(a=>[a.method,a.url])
// Each press has the question asked anew, because only that makes Chrome test a dead connection.
// What has been stopped for the next one is no longer on the line.
async function tenPresses(){
  for(let i=0;i<10;i++){void insist();await settled()}
  for(let i=asked.length;i--;)if(asked[i].stopped)asked.splice(i,1)
}

test('A picture that never begins to come is asked for a second time, and the first answer counts',async()=>{
  const {one,two}=await loadCels('july',['one','two'])
  let there=false
  come(0,one,two).then(()=>{there=true})
  assert.deepEqual([one.src,two.src],['./july/one.webp?v=1','./july/two.webp?v=2']);assert.equal(asked.length,0)
  // Ten times, and there is one short question on the line.
  await tenPresses();assert.deepEqual(seen(),[['HEAD','./july/one.webp?v=1&there']])
  asked[0].answer();await settled()
  assert.deepEqual(seen().slice(1),[['prefetch','./july/one.webp?v=1&retry=1']])
  await tenPresses();assert.equal(asked.length,2)
  asked[1].answer();await settled()
  assert.equal(one.src,asked[1].url);one.come();await settled();assert.equal(there,false)
  // The other one wakes up while its second request is on its way. That one stops.
  asked[2].answer();await settled()
  assert.deepEqual(seen().slice(2),[['HEAD','./july/two.webp?v=2&there'],['prefetch','./july/two.webp?v=2&retry=2']])
  two.come();await settled()
  assert.equal(two.src,'./july/two.webp?v=2');assert.equal(asked[3].stopped,true);assert.equal(there,true)
  void insist();await settled();assert.equal(asked.length,4);assert.equal(unpacked>0,!chrome)
})

test('On a slow line nothing is fetched twice, and a second request that fails does no harm',async()=>{
  asked.length=0
  const {three,four}=await loadCels('july',['three','four'])
  let there=false
  come(5,three,four).then(()=>{there=true})
  // One is coming already, the other begins before the question is answered.
  three.begin();void insist();await settled();asked[0].answer();await settled();four.begin();asked[1].answer();await settled()
  assert.deepEqual(seen(),[['HEAD','./july/three.webp?there'],['HEAD','./july/four.webp?there']]);asked.length=0
  three.come();four.naturalWidth=0
  void insist();await settled();asked[0].answer();await settled();asked[1].fail();await settled()
  assert.equal(four.src,'./july/four.webp');assert.equal(there,false)
  void insist();await settled();assert.equal(asked.length,3)
  // Safari has no request that goes behind all the others.
  knows='';asked[2].answer();await settled();assert.equal(asked.length,3);knows='prefetch'
  four.come();await settled();assert.equal(there,true)
})

test('A script that has fallen silent is asked for anew, and nothing of it is lost while it comes',async()=>{
  asked.length=0
  const {unseen}=await import('../src/previously/ahead.ts')
  let there=false
  unseen().then(()=>{there=true});await settled()
  assert.deepEqual(asked.map(a=>[a.method,a.url,a.priority,a.cache]),[['GET','https://film.test/months-1.js','high','default']])
  asked[0].answer('first');await settled()
  // It comes: the question is answered behind another piece, and all goes on.
  await tenPresses()
  assert.deepEqual(seen().slice(1),[['HEAD','https://film.test/months-1.js?there']])
  asked[0].piece('second');await settled();asked[1].answer();await settled()
  assert.equal(asked[0].stopped,false);assert.equal(asked.length,2)
  // Now it is silent.
  void insist();asked[2].answer();await settled()
  assert.equal(asked[0].stopped,true);for(let i=0;asked.length<4&&i<2000;i++)await new Promise(go=>setTimeout(go,5))
  assert.deepEqual(asked.slice(3).map(a=>[a.method,a.url,a.cache]),[['GET','https://film.test/months-1.js','reload']])
  // As long as nothing of the new one is here, it isn't replaced again.
  const second=asked.at(-1);await tenPresses();asked.at(-1).answer();await settled()
  assert.deepEqual(asked.slice(-2).map(a=>a.method),['GET','HEAD']);assert.equal(second.stopped,false);assert.equal(there,false)
  second.answer('all');await settled();second.end();await settled();assert.equal(there,true)
  const all=asked.length;void insist();assert.equal(asked.length,all)
})

test('Nobody is asked while the film doesn’t wait, and an error is told as before',async()=>{
  asked.length=0
  let waits=false,failed
  const got=fetched('https://film.test/ending.js?retry=3',()=>waits).catch(e=>{failed=e})
  void insist();assert.equal(asked.length,1);assert.equal(asked[0].priority,'low')
  waits=true;void insist();assert.deepEqual(seen()[1],['HEAD','https://film.test/ending.js?retry=3&there'])
  asked[1].fail();asked[0].fail();await got;assert.equal(failed.message,'gone')
})
