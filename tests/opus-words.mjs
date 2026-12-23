import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {caption,next} from '../src/opus/words.ts'
import {lines} from '../src/opus/cues.ts'

const cues=JSON.parse(readFileSync(new URL('../art/opus/foley.json',import.meta.url)))
const beatsOf=name=>cues.filter(e=>e.name===name).map(e=>e.beat)
// The words a frame shows, with how solid each of them is.
function shown(b){
  const words=[],stack=[]
  const c=new Proxy({canvas:{width:1920,height:1080},globalAlpha:1,font:''},{
    get(o,k){
      if(k==='save')return()=>stack.push(o.globalAlpha)
      if(k==='restore')return()=>{o.globalAlpha=stack.pop()}
      if(k==='measureText')return s=>({width:s.length*20})
      if(k==='fillText')return s=>words.push([s,o.globalAlpha])
      if(k==='createRadialGradient')return()=>({addColorStop(){}})
      return k in o?o[k]:()=>{}
    },
    set(o,k,v){o[k]=v;return true}
  })
  caption(c,b)
  return words
}

test('Every letter of the next line has a key, and the cursor blinks in time',()=>{
  assert.equal(next.beats.length,next.text.length)
  const letters=next.beats.filter((_,i)=>next.text[i]!==' ')
  assert.deepEqual(beatsOf('key'),letters)
  assert.deepEqual(beatsOf('caret'),[128,130,132])
  // Three blinks after the last word, then someone starts to type.
  const last=lines.at(-1).rows.flat().at(-1).beats.at(-1)
  assert.ok((next.beats[0]-last)*.4>=1.5)
})
test('The last word of every line stays for at least half a second',()=>{
  for(const [i,l] of lines.entries()){
    const word=l.rows.flat().at(-1),start=word.beats[0]
    let end=start+.3
    while(shown(end).some(([s,a])=>s===word.text&&a>.9))end+=.02
    assert.ok((end-start)*.4>=.5,`line ${i+1}, “${word.text}” has ${((end-start)*.4).toFixed(2)} s`)
  }
})
test('One line leaves before the next arrives',()=>{
  for(let b=8;b<134;b+=.05){
    const texts=shown(b).map(([s])=>s)
    // Every word drawn belongs to one line.
    const fits=lines.some(l=>{const own=l.rows.flat().map(w=>w.text);return texts.every(s=>own.includes(s))})
    assert.ok(fits,`beat ${b.toFixed(2)}: ${texts.join(' ')}`)
  }
})
