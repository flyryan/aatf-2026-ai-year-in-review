import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {LightCard} from '../src/riemann/lightcard.ts'
import {Lights,aisle} from '../src/riemann/lightfield.ts'
import {view} from '../src/riemann/light.ts'

// The first light of the cathedral, at 72.22 of its clock. Its sheets and the card's programs have
// been used once by then, one thing a picture, so that nothing of that is left for that picture.
const log=[],pen=canvas=>new Proxy({canvas},{get:(o,k)=>k in o?o[k]:k==='drawImage'?from=>log.push('copy '+from.width+' to '+canvas.width):()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
globalThis.document={createElement:()=>{const c={width:300,height:150};c.getContext=()=>c.pen??=(log.push('sheet'),pen(c));return c}}
const first=72.22,v=view(1902,1341)
function ready(){
  const calls=[],own=Object.assign(Object.create(LightCard.prototype),{ready:true,lit:true,gl:{isContextLost:()=>own.gone},gone:false,
    passes:function*(...a){calls.push(a);log.push('scatter');yield;log.push('squares');yield;log.push('shine');yield;log.push('print')},dispose(){}})
  const lights=new Lights();lights.card=own;lights.stars={};lights.imprint={};return {lights,own,calls}
}
const play=(lights,from,to,see=v)=>{const all=[];for(let t=from;t<to-1e-6;t+=1/60){log.length=0;lights.rehearse(see,t);if(log.length)all.push([t,[...log]])}return all}

test('one thing a picture, and all of it before the first light',()=>{
  const {lights,calls}=ready(),all=play(lights,first-3,first+1)
  assert.deepEqual(all.map(([,l])=>l.filter(x=>!x.startsWith('copy')).join()),['sheet,sheet,sheet,sheet','scatter','squares','shine','print',''])
  assert.equal(all.at(-1)[1].length,3);assert.ok(all[0][0]>=first-1-1e-6&&all.at(-1)[0]<first-.5)
  // It draws on its own sheet, and never on the film.
  const [on,full]=calls[0];assert.equal(on,full);assert.equal(full,lights.sheets.full)
})
test('the film finds what was laid out, and a turned device gets its own',()=>{
  const {lights}=ready();play(lights,first-1,first-.6);const {sheets}=lights;log.length=0
  assert.equal(lights.room(v),sheets);assert.deepEqual(log,[])
  assert.equal(play(lights,first-.5,first,view(1341,1902)).length,6);assert.notEqual(lights.sheets,sheets)
})
test('nothing without a card, or after it was lost',()=>{
  const {lights,own}=ready();own.gone=true;assert.deepEqual(play(lights,first-2,first),[])
  lights.card=null;lights.swing=new Float64Array(2);assert.deepEqual(play(lights,first-2,first),[])
})
test('whoever jumped into the scene gets the lights a step a picture, too',()=>{
  const {lights,own}=ready();own.ready=false;let n=0
  lights.steps=function*(){for(;n<5;n++)yield;own.ready=true}
  const all=play(lights,first-5,first);assert.equal(n,5);assert.equal(all.length,6)
  assert.equal(play(Object.assign(ready().lights,{steps(){throw Error('too early')},imprint:undefined}),first-20,first-12.1).length,0)
})
test('the passes one after the other are the whole drawing',()=>{
  const text=readFileSync('src/riemann/lightcard.ts','utf8');assert.match(text,/draw\(c:C.*\)\{finish\(this\.passes\(c,full,v,q,cam,m\)\)\}/)
  const {own}=ready(),order=[];own.passes=function*(){order.push(1);yield;order.push(2)};own.draw(0,0,v,1,aisle(v,80),{});assert.deepEqual(order,[1,2])
})
