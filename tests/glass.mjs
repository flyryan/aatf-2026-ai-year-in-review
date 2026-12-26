import test from 'node:test'
import assert from 'node:assert/strict'
import {cut,strips,whole} from '../src/glass/cut.ts'
import {Glass} from '../src/glass/glass.ts'

const settle=()=>new Promise(go=>setTimeout(go,5))
const picture=()=>({closed:0,close(){this.closed++}})
const image={decode:async()=>{},naturalWidth:8,naturalHeight:8,width:8,height:8}
for(const [name,begin] of [['whole',()=>whole(image)],['cut',()=>cut(picture(),0,8,4)]]){
  test(name+' hands its picture over open',async()=>{
    const one=picture();globalThis.createImageBitmap=async()=>one
    const steps=begin();assert.equal(steps.next().value,'wait');await settle()
    const last=steps.next()
    assert.equal(last.done,true);assert.equal(last.value,one);assert.equal(one.closed,0)
  })
  test(name+' closes a picture nobody waits for any more, come or still to come',async()=>{
    const come=picture();globalThis.createImageBitmap=async()=>come
    const first=begin();first.next();await settle();first.return()
    assert.equal(come.closed,1)
    const late=picture();let arrive
    globalThis.createImageBitmap=()=>new Promise(go=>arrive=()=>go(late))
    const second=begin();second.next();await settle();second.return();assert.equal(late.closed,0)
    arrive();await settle();assert.equal(late.closed,1)
  })
}
// Each strip used to be asked for only when the one before was on the card. A jump into the landing
// spent most of its time waiting like that.
test('a picture on its way to the card has a few strips cut ahead, and they arrive in order',async()=>{
  const all={...picture(),is:'all'},cuts=[],sent=[];let most=0,refuse=Infinity
  const open=()=>cuts.filter(c=>!c.closed).length
  globalThis.createImageBitmap=async(from,...rest)=>{
    if(from!==all)return all
    if(cuts.length>=refuse)throw Error('refused')
    const strip={...picture(),y:rest[1],n:rest[3]};cuts.push(strip);most=Math.max(most,open());return strip
  }
  let held=0
  const gl=new Proxy({},{get:(_,k)=>k==='createTexture'?()=>{held++;return {}}:k==='deleteTexture'?()=>{held--}:k==='texSubImage2D'?(...a)=>{const s=a.at(-1);assert.equal(s.closed,0);assert.equal(a[3],s.y);sent.push(s.y)}:/^[A-Z]/.test(k)?k:()=>{}})
  const send=()=>Glass.prototype.send.call({gl},{decode:async()=>{},naturalWidth:1000,naturalHeight:1800})
  let steps=send(),last;while(!(last=steps.next()).done)if(last.value==='wait')await settle()
  assert.deepEqual(sent,Array.from({length:10},(_,i)=>i*180));assert.equal(held,1);held=0;assert.equal(open(),0);assert.equal(all.closed,1)
  assert.ok(most>1&&most<=4,most+' strips at once')
  // Somebody jumps on in the middle: nothing stays behind, not even what comes later.
  all.closed=0;cuts.length=sent.length=0;steps=send();while(sent.length<3)if(steps.next().value==='wait')await settle()
  steps.next();steps.return();await settle();assert.equal(open(),0);assert.equal(all.closed,1);assert.equal(held,0,'its texture stays on the card')
  // And one that can't be cut is said to be lost.
  all.closed=0;cuts.length=sent.length=0;refuse=2;steps=send()
  await assert.rejects(async()=>{for(let s;!(s=steps.next()).done;)if(s.value==='wait')await settle()},/refused/)
  assert.equal(open(),0);assert.equal(all.closed,1);assert.equal(held,0)
})
