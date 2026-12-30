import test from 'node:test'
import assert from 'node:assert/strict'
import {again} from '../src/overture/again.ts'

// The cover's row of months, as the site has it, and what the device kept.
function cover(t,{kept,hash='',ending=true,row=true,dress=()=>{}}={}){
  const made=[],classes=[],months=[['84','January'],['1204','November'],['1318','December'],...ending?[['1941.6','Ending']]:[]]
  const buttons=months.map(([jump,textContent])=>({dataset:{jump,...textContent==='Ending'?{ending:''}:{}},textContent}))
  const el={chapters:row?{querySelectorAll:()=>buttons}:null,start:{after:b=>made.push(b)}}
  Object.assign(globalThis,{location:{hash},document:{body:{classList:{add:c=>classes.push(c)}},getElementById:id=>el[id],
    createElement:()=>({dataset:{},said:{},setAttribute(k,v){this.said[k]=v}})}})
  const storage=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){if(kept===undefined)throw Error('No storage');return {getItem:()=>kept}}})
  t.after(()=>{delete globalThis.location;delete globalThis.document;if(storage)Object.defineProperty(globalThis,'localStorage',storage);else delete globalThis.localStorage})
  again(dress)
  return {made,classes}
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
