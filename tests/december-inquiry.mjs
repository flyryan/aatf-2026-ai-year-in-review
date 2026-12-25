import assert from 'node:assert/strict'
import test from 'node:test'
import {readFile} from 'node:fs/promises'
globalThis.Path2D??=class{moveTo(){}lineTo(){}ellipse(){}roundRect(){}rect(){}}
const {focus}=await import('../src/december/stage.ts')
const {arrival,landing,drop,order,job,dropped,square}=await import('../src/december/inquiry.ts')
const {tiles,falls,cards,lands,lit,basket,pencil,arm,shot,climb,along,gapAt,down,steps,gone}=await import('../src/december/oversight.ts')
const {drawn}=await import('../src/december/genome.ts')
const {at}=await import('../src/december/timing.ts')
const frames=[[1920,1080],[1440,1080],[1280,800],[1080,1920]]
// Where a point of the study is in the frame, before the camera climbs.
const seen=(w,h,t,px,py)=>{
  const {x,y,k,tall}=focus(w,h),q=shot(t,tall)
  assert.ok(q.u===0&&!q.angle)
  return [x+k*q.z*(px-q.x),y+k*q.z*(py-q.y)]
}
test('each find is drawn in full before it becomes a card, and all are filed before the test',()=>{
  const length=at.oversight-at.grants
  for(const [i,[from,to]] of drawn.entries()){
    if(i)assert.ok(from>drawn[i-1][1])
    assert.ok(to-from>=1&&to<arrival(order[i]))
  }
  const landed=order.map(i=>arrival(i)+landing)
  assert.ok(Math.max(...landed)<drop&&drop+1<length)
})
test('all pictures, film and sound fall out, and only then does Codex report that it is done',()=>{
  const lost=tiles.filter(q=>q.kind!=='words')
  assert.equal(lost.length,12)
  for(const kind of ['picture','film','sound'])assert.equal(lost.filter(q=>q.kind===kind).length,4)
  // The sound has six voices, one for each column.
  assert.deepEqual([...dropped].sort(),[...new Set(lost.map(q=>Math.min(...lost.filter(p=>p.col===q.col).map(p=>p.at))))].sort())
  assert.ok(lost.every(q=>q.at>job.scan[0]&&q.at<job.scan[1]))
  assert.ok(job.scan[1]<job.done&&job.done<job.form)
  // The basket is full before the question arrives, and she comes after that.
  assert.ok(Math.max(...lost.map(q=>q.at))+falls<job.form)
})
test('she writes a question mark, and one of five cards is right',()=>{
  assert.deepEqual(cards.map(q=>q.mark),['unsure','unsure','wrong','wrong','right'])
  assert.ok(cards.slice(1).every((q,i)=>q.at>=(i?cards[i].at:job.mark)&&q.at+lands<lit))
  assert.ok(Math.min(...Array.from({length:100},(_,i)=>square(i).u))>job.mark+.3)
  // The point touches the paper on the taps and while it writes.
  for(const t of [3,3.32,3.62,job.mark,job.mark+.1,job.mark+.2])assert.ok(pencil(t).lift<1.6,t+': '+pencil(t).lift)
  for(const t of [3.16,3.47])assert.ok(pencil(t).lift>6)
  // Her arm is long enough for all of it.
  for(let t=3;t<8.44;t+=.02)assert.ok(Math.abs(arm(t).slide)<7,t+': '+arm(t).slide)
})
test('the cards and the full basket are in every frame, clear of its edge',()=>{
  for(const [w,h] of frames)for(const t of [5.9,6.45,7.5,8.6]){
    for(const q of cards)for(const side of [-82,82]){
      const [x,y]=seen(w,h,t,q.x+side,q.y)
      assert.ok(x>0&&x<w&&y>0&&y<h,[w,h,t,x,y].join())
    }
    const [x,y]=seen(w,h,t,basket.x+103,basket.y+100)
    assert.ok(x<w&&y<h,[w,h,t,x,y].join())
  }
})
test('the camera is over the letter where it has always been, and the cards have left',()=>{
  assert.ok(climb[0]<along[0]&&climb[1]<along[1])
  for(const [w,h] of frames){
    const {x,k,tall}=focus(w,h),gap=gapAt(tall)
    for(let t=along[1];t<at.bsd-at.oversight+.2;t+=.1){
      const q=shot(t,tall),z=q.z/2.8
      assert.equal(q.u,1)
      // The desk used to turn about its own middle, `gap` to the left of the letter.
      const old=23-gap+z*gap*Math.cos(q.angle)
      assert.ok(Math.abs(q.ox-old)<1e-9)
      const right=x+k*(q.ox+q.z*(Math.max(...cards.map(p=>p.x))+90-q.x))
      assert.ok(right<.058*w,[w,h,t,right].join())
    }
  }
})
test('his shadow walks in time with the footsteps and has left before the next story',async()=>{
  const [,first,every]=(await readFile('tools/december-audio/places.py','utf8')).match(/s\.put\(([\d.]+)\+j\*([\d.]+),part\('steps'/)
  assert.deepEqual([+first,+every],[...steps])
  assert.ok(steps[0]+4*steps[1]<gone&&gone<at.bsd-at.resignation-.3)
})
test('the way down from the laboratory is over before the first picture falls',()=>{
  assert.ok(down[0]>-.5&&down[1]<job.scan[0])
})
