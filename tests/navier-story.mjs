import test from 'node:test'
import assert from 'node:assert/strict'
import {beats,length,cues,words,stillTime,captions} from '../src/september/story.ts'
import {chamber,draw} from '../src/september/chamber.ts'
import {core} from '../src/september/streamlines.ts'
import sheet from '../art/september/cues.json' with {type:'json'}

test('the proof tells the same story at both widths and leaves room to read each cue',()=>{
  let end=0
  for(const b of beats){
    assert.ok(b.from>=end)
    assert.equal(words(b.wide),words(b.short))
    const text=words(b.wide)
    const seconds=Math.min(length,b.until)-b.from
    assert.ok(seconds>=text.split(' ').length/3.1,text)
    assert.ok(cues.some(([t,line])=>t===b.from&&line.endsWith(text)))
    assert.ok(b.still>=b.from&&b.still<=b.until)
    end=b.until
  }
  assert.ok(end>=length)
  assert.deepEqual(cues.map(([t])=>t),cues.map(([t])=>t).sort((a,b)=>a-b))
})

test('reduced motion never flashes an intermediate composition between captions',()=>{
  const snapshots=new Set()
  for(let frame=0;frame<length*60;frame++)snapshots.add(stillTime(frame/60))
  assert.deepEqual([...snapshots].sort((a,b)=>a-b),[...beats.map(b=>b.still),39.52].sort((a,b)=>a-b))
})

test('the vortex draws in during the turn without words, right after they called it shrinking',()=>{
  const i=beats.findIndex(b=>words(b.wide).includes('shrinking')),{until}=beats[i],next=beats[i+1].from
  assert.ok(next-until>2.6)
  assert.ok(Math.abs(draw.from-(until-.338))<.05,'it waits for the words to go')
  for(const aspect of [9/16,4/3,16/9,2.165]){
    const width=t=>{const q=chamber(aspect,1,t);return q.size*core(q.pose.tau).width}
    assert.ok(width(next)<.86*width(until),'no change to see: '+(width(next)/width(until)).toFixed(3))
    for(let t=draw.from+.5;t<46.3;t+=1/30)assert.ok(width(t+1/30)<width(t),'grows again at '+t)
  }
})

// Record what is actually painted, including frames with no words.
function frame(t,w,h,low=false){
  const stack=[],gradient={addColorStop(){}}
  let ink=0,shade=0,depth=0
  const c={
    globalAlpha:1,
    save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
    translate(){},scale(){},createRadialGradient(){return gradient},
    createLinearGradient(x0,y0,x1,y1){depth=y1;return gradient},
    fillRect(){shade+=this.globalAlpha*(1-shade)},
    measureText(line){return {width:line.length*.53*parseFloat(this.font.split(' ')[1])}},
    fillText(){ink=Math.max(ink,this.globalAlpha)}
  }
  captions(c,w,h,t,low)
  assert.equal(stack.length,0)
  return {ink,shade,depth}
}

test('short caption changes leave one beat for the eye without flashing the library or pool',()=>{
  for(const [w,h] of [[1280,720],[390,844],[1024,915]]){
    for(let i=1;i<beats.length;i++){
      const start=beats[i-1].until,end=beats[i].from
      if(end-start>=1)continue
      const mid=(start+end)/2
      let last
      for(let step=-36;step<=36;step++){
        const t=mid+step/60
        const {ink,shade,depth}=frame(t,w,h)
        assert.equal(shade,1,'flash at '+t)
        if(Math.abs(t-mid)<30/sheet.bpm)assert.equal(ink,0,'no pause at '+t)
        if(last!==undefined)assert.ok(Math.abs(depth-last)<.006*h,'moving shade jumped at '+t)
        last=depth
      }
      assert.equal(frame(mid,w,h,true).ink,1)
    }
    for(let t=38.23;t<40.83;t+=1/60){
      const {ink,shade}=frame(t,w,h)
      assert.equal(ink+shade,0)
    }
  }
})
