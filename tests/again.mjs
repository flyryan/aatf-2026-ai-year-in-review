import test from 'node:test'
import assert from 'node:assert/strict'
import {again} from '../src/overture/again.ts'

// The cover's row of months, as the site has it, and what the device kept.
function cover(t,{kept,hash='',host='localhost',jar=[],at,ending=true,row=true,dress=()=>{}}={}){
  const made=[],classes=[],names=['February','March','April','May','June','July','August','September','October'],months=[['84','January'],...names.map((n,i)=>[String(190+i*100),n]),['1204','November'],['1318','December'],...ending?[['1941.6','Ending']]:[]]
  const buttons=months.map(([jump,textContent])=>({dataset:{jump,...textContent==='Ending'?{ending:''}:{}},textContent}))
  const el={chapters:row?{querySelectorAll:()=>buttons}:null,start:{after:b=>made.push(b),dataset:{at}},position:{max:'2349.6'}}
  Object.assign(globalThis,{location:{hash,hostname:host},document:{get cookie(){return jar.join('; ')},set cookie(c){jar.push(c.split(';')[0])},body:{classList:{add:c=>classes.push(c)}},getElementById:id=>el[id],
    createElement:()=>({dataset:{},said:{},setAttribute(k,v){this.said[k]=v}})}})
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){if(kept===undefined)throw Error('No storage');return {getItem:()=>kept}}})
  t.after(()=>{delete globalThis.location;delete globalThis.document;if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage})
  again(dress)
  return {made,classes,jar}
}

test('the cover offers to go on where somebody left the film',t=>{
  const {made:[b],made,classes}=cover(t,{kept:'1300.4'})
  assert.equal(made.length,1);assert.deepEqual(classes,['returning'])
  assert.equal(b.said['aria-label'],'Continue from 21:40 · November')
  assert.equal(b.innerHTML.replace(/<[^>]+>/g,''),'Continue from 21:40 · November')
  assert.equal(b.dataset.jump,'1300.4');assert.equal(b.disabled,true,'until the film can start, like the months')
})
test('everybody else has the cover as it is',t=>{
  for(const o of [{kept:null},{},{kept:'20'},{kept:'1950'},{kept:'<b>'},{kept:'1300.4',hash:'#t=20'},{kept:'1300.4',row:false},{kept:'1300.4',dress(){throw Error('No sheet')}}]){
    const {made,classes}=cover(t,o);assert.deepEqual([made,classes],[[],[]],JSON.stringify(o))
  }
})
test('a place from before there was a cookie is told once, when the page opens',t=>{
  const host='2026.aatf.ai'
  for(const hash of ['','#t=20'])assert.deepEqual(cover(t,{kept:'1300.4',host,hash}).jar,['yir2026=1300.2349.11'])
  // The cover says the same, and nobody else is told anything.
  for(const o of [{kept:null},{kept:'20'},{kept:'1950'},{kept:'<b>'},{}])assert.deepEqual(cover(t,{...o,host}).jar,[],JSON.stringify(o))
  assert.deepEqual(cover(t,{kept:'1300.4'}).jar,[])
  for(const there of ['yir2026=done','yir2026=90.2349.1'])assert.deepEqual(cover(t,{kept:'1300.4',host,jar:['a=b',there]}).jar,['a=b',there])
})
test('a film that starts by itself at a second has no way on beside Play',t=>{
  assert.deepEqual(cover(t,{kept:'1300.4',at:'1213'}).made,[])
})
