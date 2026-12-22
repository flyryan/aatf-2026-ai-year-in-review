import assert from 'node:assert/strict'
import test from 'node:test'
import {active,cut,from,near,to} from '../src/february/handoff.ts'
import {lever} from '../src/february/press.ts'
import {pinHead} from '../src/january/mars.ts'
import {flights} from '../src/overture/shadow.ts'
import times from '../src/previously/times.json' with {type:'json'}

const formats=[[1920,1080],[1080,1920],[390,844],[1024,768]]

test('the red pin and the red knob both fill the picture at the cut from Mars to the press',()=>{
  assert.ok(Math.abs(near(cut-1e-7)-1)<1e-4)
  assert.equal(near(cut),1)
  assert.ok(near(from-.1)===0&&near(to)===0)
  for(let t=from;t<cut-.01;t+=.01)assert.ok(near(t+.01)>near(t))
  for(let t=cut;t<to-.02;t+=.01)assert.ok(near(t+.01)<near(t))
  assert.ok(!active(from-.11)&&!active(to))
})

test('the camera starts and ends on the ball where each scene draws it',()=>{
  for(const [w,h] of formats){
    const pin=pinHead(w,h,cut-82-.6),knob=lever(w,h,to-cut)
    for(const {x,y,r} of [pin,knob]){
      assert.ok(x-r>0&&x+r<w&&y-r>0&&y+r<h,`${w}x${h}`)
      assert.ok(r>.004*Math.min(w,h)&&r<.05*Math.max(w,h))
    }
  }
})

test('the plane’s shadow crosses a settled page, clear of every turn',()=>{
  // Page turns in film time: title, first January page, second page.
  const turns=[[45.08,46.74],[52.16,53.12],[57.32,58.74]]
  for(const {at,run} of flights){
    for(const [a,b] of turns)assert.ok(at>b||at+run<a)
    assert.ok(at+run<63)
  }
})

test('Skunky writes with his left paw and hands the page back before the opening starts',async()=>{
  globalThis.document??={createElement:()=>({getContext:()=>({})}),querySelector:()=>null}
  const {Writing}=await import('../src/previously/inscription.ts')
  const writing=new Writing()
  for(let t=times.write;t<times.ink;t+=.1){
    const {hold,steady}=writing.frame(t,false,1)
    assert.ok(hold>.99&&steady===0,'right paw braces at '+t)
  }
  // Never both supports at once: one paw is always free to write or point.
  for(let t=times.overhead-.3;t<times.lead;t+=.02){
    const {hold,steady}=writing.frame(t,false,1)
    assert.ok(hold===0||steady===0)
  }
  const last=writing.frame(times.lead,false,1)
  assert.equal(last.hold,0);assert.equal(last.steady,1);assert.equal(last.follow,1)
})
