import test from 'node:test'
import assert from 'node:assert/strict'
import {screenKeeper} from '../src/overture/awake.ts'

function phone({refuse=false}={}){
  const page=Object.assign(new EventTarget(),{hidden:false})
  const locks=[],said={asked:0,refuse}
  const wakeLock={async request(kind){
    assert.equal(kind,'screen')
    said.asked++
    if(said.refuse)throw new DOMException('Low Power Mode','NotAllowedError')
    const lock=Object.assign(new EventTarget(),{held:true,async release(){
      if(!lock.held)return
      lock.held=false
      lock.dispatchEvent(new Event('release'))
    }})
    locks.push(lock)
    return lock
  }}
  const hide=hidden=>{
    page.hidden=hidden
    // The system lets go of the screen whenever the page is out of sight.
    if(hidden)for(const lock of locks)void lock.release()
    page.dispatchEvent(new Event('visibilitychange'))
  }
  return {page,wakeLock,said,hide,held:()=>locks.filter(l=>l.held).length,take:()=>locks.at(-1).release()}
}
const settle=()=>new Promise(resolve=>setImmediate(resolve))

test('the screen stays awake while the film plays, and only then',async()=>{
  const p=phone(),keep=screenKeeper(p.wakeLock,p.page)
  await settle();assert.equal(p.said.asked,0)
  keep(true);await settle();assert.equal(p.held(),1)
  // The player reports its state more often than it changes.
  keep(true);await settle();assert.equal(p.said.asked,1)
  keep(false);await settle();assert.equal(p.held(),0)
  for(let i=0;i<10;i++){keep(true);await settle();assert.equal(p.held(),1);keep(false);await settle();assert.equal(p.held(),0)}
})
test('a pause that overtakes the request leaves nothing behind',async()=>{
  const p=phone(),keep=screenKeeper(p.wakeLock,p.page)
  keep(true);keep(false);await settle()
  assert.equal(p.held(),0)
  keep(true);keep(false);keep(true);await settle()
  assert.equal(p.held(),1)
})
test('it is taken again when the film goes on after the page was hidden',async()=>{
  const p=phone(),keep=screenKeeper(p.wakeLock,p.page)
  keep(true);await settle()
  p.hide(true);keep(false);await settle();assert.equal(p.held(),0)
  // Coming back alone changes nothing. The film waits for Play.
  p.hide(false);await settle();assert.equal(p.held(),0)
  keep(true);await settle();assert.equal(p.held(),1)
  // A player that never stopped gets it back without being asked.
  p.hide(true);await settle();assert.equal(p.held(),0)
  p.hide(false);await settle();assert.equal(p.held(),1)
})
test('it is taken again after the system lets go, once, without a rush',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const p=phone(),keep=screenKeeper(p.wakeLock,p.page)
  keep(true);await settle()
  p.take();await settle()
  assert.equal(p.said.asked,1)
  t.mock.timers.tick(1000);await settle()
  assert.equal(p.said.asked,2);assert.equal(p.held(),1)
  p.take();keep(false);t.mock.timers.tick(5000);await settle()
  assert.equal(p.said.asked,2)
})
test('a refusal is silent and is not repeated until the next play',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const p=phone({refuse:true}),keep=screenKeeper(p.wakeLock,p.page)
  keep(true);await settle();t.mock.timers.tick(60000);await settle()
  assert.equal(p.said.asked,1)
  keep(false);p.said.refuse=false
  keep(true);await settle();assert.equal(p.held(),1)
  // Older browsers have nothing to ask.
  const none=screenKeeper(undefined,p.page)
  none(true);none(false)
})
