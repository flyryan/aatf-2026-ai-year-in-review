import test from 'node:test'
import assert from 'node:assert/strict'
import {captionAt,track,descriptions} from '../src/october/cards.ts'
import {current,start,ids,end,cuts} from '../src/october/timing.ts'

test('the three continuations have a caption and an accessible description on the same camera',()=>{
  const extra=track.filter((cue,i)=>cue.shot===track[i-1]?.shot)
  assert.deepEqual(extra.map(cue=>ids[cue.shot]),['witness','strip','eth'])
  const words=descriptions.filter(([when])=>when>=start)
  assert.equal(track.length,words.length)
  for(const [i,{shot,hold,at,card}] of track.entries()){
    assert.equal(captionAt(at),i)
    assert.equal(current(hold),shot)
    // The library is one continuous shot, so its captions may start a little
    // before or after a cut. Its last still shows the dark room.
    if(ids[shot]==='witness')assert.ok(at>cuts[shot]-1.6)
    else{
      assert.equal(captionAt(hold),i)
      assert.ok(at-cuts[shot]>=-.55,ids[shot])
      if(at>=cuts[shot])assert.equal(current(at),shot)
    }
    assert.equal(words[i][0],start+at)
    if(card.creditLine)assert.ok(words[i][1].includes(card.creditLine))
    if(card.detailAt)assert.ok(card.detailAt>at&&card.detailAt+2<(track[i+1]?.at??end),ids[shot])
  }
  // Half of the sentence is on screen. The rest is in the spoken description.
  assert.match(words[captionAt(70)][1],/“I am paralysed,” wrote .*“I am paralysed. Tomorrow, we will find a way forward.”.*lamp comes back on/)
  assert.match(words[captionAt(94)][1],/full Riemann hypothesis was still open/)
  assert.match(words[captionAt(250)][1],/Lokshtanov.*50/)
})
