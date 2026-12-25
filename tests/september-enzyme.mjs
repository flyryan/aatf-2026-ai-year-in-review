import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import test from 'node:test'
import {agents,found,lightAt,nucleus,rung,slide,step} from '../src/september/glass.ts'
import {skylight} from '../src/september/emissary.ts'
import {at,bar,start} from '../src/september/timing.ts'
import {titles,words} from '../src/september/copy.ts'

test('950 lights search and the find lands on a downbeat with the strand almost at rest',()=>{
  const story=words(titles.find(s=>s.id==='enzyme'))
  assert.ok(story.includes(agents+' Claude agents'))
  assert.equal(found,bar(89))
  assert.ok(Math.abs(slide(found+.1)-slide(found-.1))<.2*rung)
})

test('the strand never moves half a rung between frames, where it would seem to turn backward',()=>{
  for(let t=at.enzyme-1;t<at.council+1;t+=1/60)
    assert.ok(Math.abs(slide(t+1/60)-slide(t))<rung/2,'strobes at '+t)
})

test('the repeats light outward from the find at an even pace, on both sides',()=>{
  assert.equal(lightAt(0),found)
  for(let i=1;i<6;i++){
    assert.ok(Math.abs(lightAt(i)-lightAt(i-1)-step)<1e-9)
    assert.equal(lightAt(i),lightAt(-i))
  }
})

test('the enzyme’s pocket stays in the picture until the lens enters it',()=>{
  for(const [w,h] of [[1920,1080],[1080,1920],[390,844],[1024,768]])
    for(let t=found+.8;t<at.council;t+=.05){
      const [x,y]=nucleus(w,h,t)
      assert.ok(x>.3*w&&x<w&&y>.35*h&&y<h,`${w}x${h} at ${t}: ${x},${y}`)
    }
})

test('the sound cues come from the drawing',()=>{
  const cues=JSON.parse(execFileSync('node',['tools/september-cues.mjs'],{encoding:'utf8'}))
  assert.equal(cues.found,found)
  assert.deepEqual(cues.repeats.map(r=>r.at),cues.repeats.map(r=>r.at).toSorted((a,b)=>a-b))
  for(const r of cues.repeats)assert.ok(Math.abs(r.at-lightAt(r.step))<1e-3)
  // The passing bases slow down as the search narrows.
  const gaps=cues.bases.slice(1).map((b,i)=>b.at-cues.bases[i].at)
  for(let i=gaps.length-5;i<gaps.length;i++)assert.ok(gaps[i]>gaps[i-1])
  assert.ok(gaps.at(-1)>3*gaps[20])
  const film=JSON.parse(execFileSync('node',['tools/handoff-cues.mjs'],{encoding:'utf8'}))
  for(const [a,b] of [film.push,film.whip].map(x=>[x[0][0],x.at(-1)[0]]))assert.ok(b<start&&b-a<1.4)
})

test('light falls into the dome from its opening in every format',()=>{
  for(const [w,h] of [[1920,1080],[1080,1920],[390,844]])
    for(let t=14.7;t<23;t+=.1){
      const sky=skylight(w,h,t)
      if(!sky.ahead)continue
      assert.ok(Number.isFinite(sky.x)&&sky.y<h,`${w}x${h} at ${t}`)
    }
})
