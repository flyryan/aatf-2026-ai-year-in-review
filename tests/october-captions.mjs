import test from 'node:test'
import assert from 'node:assert/strict'
import {captionAt,track,descriptions} from '../src/october/cards.ts'
import {current,start,ids,end} from '../src/october/timing.ts'

test('the two continuations have a caption and an accessible description on the same camera',()=>{
  const extra=track.filter((cue,i)=>cue.shot===track[i-1]?.shot)
  assert.deepEqual(extra.map(cue=>ids[cue.shot]),['strip','eth'])
  const words=descriptions.filter(([when])=>when>=start)
  assert.equal(track.length,words.length)
  for(const [i,{shot,hold,at,card}] of track.entries()){
    assert.equal(captionAt(at),i)
    assert.equal(captionAt(hold),i)
    assert.equal(current(at),shot)
    assert.equal(current(hold),shot)
    assert.equal(words[i][0],start+at)
    if(card.creditLine)assert.ok(words[i][1].includes(card.creditLine))
    if(card.detailAt)assert.ok(card.detailAt>at&&card.detailAt+2<(track[i+1]?.at??end),ids[shot])
  }
  assert.match(words[captionAt(94)][1],/full Riemann hypothesis was still open/)
  assert.match(words[captionAt(250)][1],/Lokshtanov.*50/)
})
