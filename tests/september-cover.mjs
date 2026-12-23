import test from 'node:test'
import assert from 'node:assert/strict'
import {lastLight} from '../src/september/paper.ts'
import {georgia} from '../src/september/georgia.ts'

globalThis.Path2D=class{
  constructor(d=''){this.d=d;this.parts=[]}
  addPath(p,m){this.parts.push([p.d,m])}
  moveTo(){} lineTo(){} arc(){} ellipse(){} rect(){} closePath(){}
}
const canvas=()=>{
  const seen={fonts:[],texts:[]},state={globalAlpha:1,font:'',globalCompositeOperation:'source-over'}
  const gradient={addColorStop(){}}
  return [new Proxy(state,{
    get:(o,k)=>k in o?o[k]:/^create/.test(k)?()=>gradient:k==='fillText'?s=>{seen.texts.push(s);seen.fonts.push(o.font)}:
      k==='measureText'?s=>({width:s.length*10}):()=>{},
    set:(o,k,v)=>{o[k]=v;return true}
  }),seen]
}

// Safari on an iPad held the whole page for 4.7 seconds when the cover asked
// for Georgia by name, so its letters are outlines that come with the film.
test('the paper arrives without asking the device for one of its own fonts',()=>{
  for(const [w,h] of [[1920,1080],[1080,1920]])for(const t of [54.4,54.6,55.3,57,59.5]){
    const [c,seen]=canvas();lastLight(c,w,h,t)
    assert.equal(seen.texts.includes('OpenAI'),t>55)
    for(const font of seen.fonts)assert.match(font,/\b(Gotham|Work|Jet)\b/)
    assert.ok(!seen.texts.some(s=>/Finite|Navier/.test(s)))
  }
})

test('both lines of the title are centred and carry every letter',()=>{
  for(const [line,wide] of [['Finite Time Blowup',363.797],['for Navier–Stokes',336.656]]){
    const {parts}=georgia(line,36,5,-276)
    assert.equal(parts.length,line.length)
    assert.ok(Math.abs(parts[0][1].e-(5-wide/2))<.01)
    parts.forEach(([d,m],i)=>{
      assert.equal(line[i]===' ',!d)
      assert.equal(m.f,-276);assert.equal(m.a,36/2048);assert.equal(m.d,m.a)
      if(i)assert.ok(m.e>parts[i-1][1].e)
    })
  }
})
