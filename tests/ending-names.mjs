import test from 'node:test'
import assert from 'node:assert/strict'
import {cards,plan,sizes,turn,title,company} from '../src/ending/names/cards.ts'
import {editions,film} from '../src/ending/year/numbers.ts'
import {lasts} from '../src/ending/timing.ts'

const shown=(c,t)=>{const {show,gone}=turn(c,t);return show*(1-gone)}

test('The cards fill their time, and never two at once',()=>{
  assert.ok(Math.abs(plan.reduce((a,[,s])=>a+s,0)-lasts.names)<.01)
  for(let t=0;t<lasts.names;t+=.01)assert.ok(cards.filter(c=>shown(c,t)>.02).length<2,'two cards at '+t.toFixed(2))
})

test('Every card can be read for most of its time',()=>{
  for(const [i,c] of cards.entries()){
    let whole=0
    for(let t=0;t<lasts.names;t+=.01)if(shown(c,t)>.95)whole+=.01
    assert.ok(whole>plan[i][1]*.8,`${c.id}: ${whole.toFixed(2)} of ${plan[i][1]} s`)
  }
})

test('The credits name the maker and both AIs, and count the editions',()=>{
  assert.deepEqual(cards.slice(0,3).map(c=>c.head.name),['Ryan Duff','GPT-6.3 Astra','Claude Opus 5.6'])
  assert.ok(title&&company.name==='TrendAI')
  assert.ok(editions>=355)
  assert.equal(film.when,'on the eighth day')
})

test('Ryan’s own card is no louder than those of the two models, and still readable',()=>{
  for(const shape of ['wide','phone']){
    const own=sizes.ryan[shape],model=sizes.model[shape]
    assert.ok(own.name<=model.name,`${shape}: his name ${own.name}, theirs ${model.name}`)
    assert.ok(own.name>=own.title*2,shape+': the name leads its own card')
    assert.ok(Math.min(own.role,own.title)>=(shape==='phone'?14:17),shape+': type too small')
  }
})
