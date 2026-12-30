import test from 'node:test'
import assert from 'node:assert/strict'
import {recall,remember,shared} from '../src/overture/left.ts'
import {leadsTo} from '../src/overture/link.ts'

// A device with a store and a jar of cookies. `refuses`: what it won't keep.
function device(t,hostname,refuses=''){
  const kept=new Map(),jar=[],no=what=>{if(refuses===what)throw Error('No '+what)}
  const all={location:{hostname,hash:''},document:{getElementById:()=>null,get cookie(){no('cookies');return jar.map(c=>c.split(';')[0]).join('; ')},set cookie(c){no('cookies');jar.push(c)}},
    localStorage:{getItem:k=>kept.get(k)??null,setItem(k,v){no('store');kept.set(k,v)},removeItem(k){no('store');kept.delete(k)}}}
  for(const [name,value] of Object.entries(all)){
    const before=Object.getOwnPropertyDescriptor(globalThis,name);Object.defineProperty(globalThis,name,{configurable:true,value})
    t.after(()=>{if(before)Object.defineProperty(globalThis,name,before);else delete globalThis[name]})
  }
  return jar
}
const rules='; Domain=aatf.ai; Path=/; Max-Age=2592000; Secure; SameSite=Lax'

test('on our own domain the place is told to the sites beside it, in whole seconds',t=>{
  for(const host of ['aatf.ai','2026.aatf.ai']){
    const jar=device(t,host);assert.equal(shared(),false)
    remember(1213.72,2349.6,11);assert.deepEqual(jar,['yir2026=1213.2349.11'+rules]);assert.equal(recall(),'1213.72');assert.equal(shared(),true)
    // The end is no place, and the next one takes its turn again.
    remember(0,2349.6,0);assert.equal(jar.at(-1),'yir2026=done'+rules);assert.equal(recall(),null)
    remember(84,2349.6,1);assert.equal(jar.at(-1),'yir2026=84.2349.1'+rules)
    // What is kept and what is told are the same second, also just before a full one.
    remember(1230.996,2349.6,11);assert.equal(recall(),'1231.00');assert.equal(jar.at(-1),'yir2026=1231.2349.11'+rules)
  }
})
test('anywhere else, and in the film in one file, no cookie is left or wanted',t=>{
  for(const host of ['localhost','127.0.0.1','','preview.example.com','notaatf.ai','aatf.ai.example.com']){
    const jar=device(t,host);remember(1213,2349.6,11);assert.deepEqual(jar,[],host);assert.equal(shared(),true);assert.equal(recall(),'1213.00')
  }
})
test('a browser that keeps nothing changes nothing, and never tells the banner more than the film knows',t=>{
  device(t,'2026.aatf.ai','cookies');remember(1213,2349.6,11);assert.equal(recall(),'1213.00')
  const jar=device(t,'2026.aatf.ai','store');remember(1213,2349.6,11);assert.deepEqual(jar,[])
})
test('a link leads to its second, also after the address has forgotten it',t=>{
  device(t,'2026.aatf.ai');assert.equal(leadsTo(),null);location.hash='#t=905';assert.equal(leadsTo(),'905')
  location.hash='';document.getElementById=()=>({dataset:{at:'1213'}});assert.equal(leadsTo(),'1213')
})
