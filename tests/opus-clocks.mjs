import test from 'node:test'
import assert from 'node:assert/strict'
import {Clocks,home} from '../src/breakdown/clocks.ts'

const words=['hill','house','light','road','bridge','school','shop','tree','moon','rain','stop','snow']
// Any clock before the first drop is a dry sky.
const dry=25.2
const folds=['hill','light','road','bridge','school','shop','tree','moon']

test('an untouched town is the finished film: nothing has a clock of its own',()=>{
  const c=new Clocks()
  c.parts(home,0)
  const parts=c.parts(home,300)
  for(const w of folds)assert.ok(!(w in parts),w+' should go along with the poem')
  assert.ok(!('tuck' in parts))
  assert.ok(parts.rain<0,'the rain has been told to stop')
})
test('a word that is taken away goes smoothly, and only that word',()=>{
  for(const w of folds){
    const c=new Clocks();c.parts(home,0);c.toggle(w,false,10)
    let last=Infinity
    for(let now=10;now<16;now+=.1){
      const parts=c.parts(home,now)
      assert.ok(parts[w]<=last+1e-9,w+' came back while it was leaving');last=parts[w]
      for(const other of folds)if(other!==w)assert.ok(!(other in parts),other+' moved with '+w)
    }
    const gone=c.parts(home,40)[w];assert.equal(c.parts(home,400)[w],gone,w+' never settled')
  }
})
test('a word that comes back runs its own fold, then hands itself back to the poem',()=>{
  for(const w of folds){
    const c=new Clocks();c.parts(home,0);c.toggle(w,false,10);c.parts(home,30);c.toggle(w,true,30)
    const from=c.parts(home,30)[w];assert.ok(c.parts(home,31)[w]>from)
    c.parts(home,30+60);assert.ok(!(w in c.parts(home,30+61)),w)
  }
})
test('a word turned round halfway carries on from where it is',()=>{
  for(const w of folds){
    const c=new Clocks();c.parts(home,0);c.toggle(w,false,10);c.parts(home,60);c.toggle(w,true,60)
    // Before the light is fully on: it is the shortest fold of all.
    const at=c.parts(home,60.4)[w];c.toggle(w,false,60.4)
    assert.ok(Math.abs(c.parts(home,60.4)[w]-at)<1e-9,w+' jumped')
  }
})
test('the house leaves by its own tuck, and drops in again from the top',()=>{
  const c=new Clocks();c.parts(home,0);c.toggle('house',false,5)
  assert.ok(c.parts(home,5.6).tuck>0);assert.equal(c.parts(home,20).tuck,1)
  c.toggle('house',true,20);const parts=c.parts(home,20);assert.ok(!('tuck' in parts));assert.ok(parts.house<13)
})
test('rain falls until it is told to stop',()=>{
  const c=new Clocks();c.parts(home,0)
  c.toggle('stop',false,10);assert.equal(c.parts(home,20).stop,Infinity);assert.equal(c.parts(home,500).stop,Infinity)
  c.toggle('stop',true,500);const told=c.parts(home,500);assert.ok(Number.isFinite(told.stop)&&told.rain>=told.stop)
  c.parts(home,520);assert.ok(c.parts(home,521).rain<0,'the last drops are down')
  c.toggle('rain',false,530);assert.ok(c.parts(home,540).rain<dry)
})
test('rain that is already down falls back up when it is taken away',()=>{
  const c=new Clocks();c.parts(home,0);c.toggle('rain',false,10)
  const {stop,rain:from}=c.parts(home,10);assert.ok(from>stop,'it starts on the page')
  let last=Infinity,up=0
  for(let now=10;now<14;now+=.1){const {rain}=c.parts(home,now);assert.ok(rain<dry||rain<=last);if(rain>dry&&rain<stop)up++;last=rain}
  assert.ok(up>3,'nobody saw it go');assert.ok(c.parts(home,14).rain<dry)
  c.toggle('rain',true,14);const again=c.parts(home,14.5);assert.ok(again.rain>25&&again.rain<again.stop,'and it can rain again')
  const still=new Clocks();still.still=true;still.parts(home,0);still.toggle('rain',false,1);assert.ok(still.parts(home,1).rain<0)
})
test('played without "stop", the rain ends before the snow begins',()=>{
  const c=new Clocks();c.toggle('stop',false,0);c.play(0)
  for(let b=0;b<=64;b+=.5)assert.ok(c.parts(b,b).stop>=64,'stopped early at '+b)
  assert.equal(c.parts(70,70).stop,64)
})
test('snow melts away and falls again',()=>{
  const c=new Clocks();c.parts(home,0);c.toggle('snow',false,10)
  const half=c.parts(home,11.5);assert.ok(half.melt>0&&half.melt<1)
  const gone=c.parts(home,20);assert.equal(gone.melt,0);assert.equal(gone.snow,0)
  c.toggle('snow',true,20);const back=c.parts(home,20);assert.ok(!('melt' in back)&&back.snow<84)
  assert.ok(c.parts(home,60).snow>=84,'it should lie deep again')
})
test('played from the start, a kept word follows the poem and a left out word never stands',()=>{
  const c=new Clocks();c.toggle('tree',false,0);c.play(0)
  for(let b=0;b<=140;b+=1){const parts=c.parts(b,b);assert.ok(parts.tree<=47.7,'the tree stood at '+b);assert.ok(!('hill' in parts))}
})
test('in reduced motion every change is there at once',()=>{
  const c=new Clocks();c.still=true;c.parts(home,0)
  for(const w of words){
    // Snow that has come to rest keeps counting, and nothing is drawn from it.
    const shape=({rain,snow,...rest})=>rest
    c.toggle(w,false,5);assert.deepEqual(shape(c.parts(home,5)),shape(c.parts(home,50)),w+' still moves')
    c.toggle(w,true,60);c.parts(home,60)
  }
})
test('everything taken away and brought back is the finished town again',()=>{
  const c=new Clocks();c.parts(home,0)
  words.forEach((w,i)=>c.toggle(w,false,1+i));c.parts(home,40)
  words.forEach((w,i)=>c.toggle(w,true,40+i))
  for(let now=52;now<200;now+=.5)c.parts(home,now)
  const parts=c.parts(home,200);for(const w of folds)assert.ok(!(w in parts),w);assert.ok(!('tuck' in parts)&&!('melt' in parts))
  assert.ok(words.every(w=>c.has(w)))
})
