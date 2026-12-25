import test from 'node:test'
import assert from 'node:assert/strict'
import {sideOf,taps} from '../src/overture/taps.ts'

// A film of a hundred seconds, and a clock that moves when we say so.
function phone({playing=true,time=50,free=true}={}){
  let now=0,id=0
  const timers=new Map(),log=[]
  const clock={setTimeout(f,ms){timers.set(++id,[now+ms,f]);return id},clearTimeout(key){timers.delete(key)}}
  const film={
    on:playing,time,shown:undefined,held:false,
    playing:()=>film.on,free:()=>free,
    toggle(){film.held=false;film.on=!film.on;log.push(film.on?'play':'pause')},
    hold(){film.held=true;log.push('hold')},
    skip(seconds,on){
      // As the player does it: back from the end the film goes on.
      const ended=film.time===100
      film.held=false;film.time=Math.max(0,Math.min(100,film.time+seconds));film.on=(on||ended)&&film.time<100
      log.push(seconds)
      return film.time===0?'start':film.time===100?'end':undefined
    },
    mark(side,text){film.shown=side?[side,text]:undefined}
  }
  const tap=taps(film,clock)
  const wait=ms=>{
    const until=now+ms
    for(;;){
      const next=[...timers].filter(([,[at]])=>at<=until).sort(([,[a]],[,[b]])=>a-b)[0]
      if(!next)break
      timers.delete(next[0]);now=next[1][0];next[1][1]()
    }
    now=until
  }
  return {film,log,wait,timers,tap:(side,late=0)=>tap(side,now-late)}
}

test('The picture has a left, a middle and a right third',()=>{
  assert.deepEqual([0,129,131,195,259,261,389].map(x=>sideOf(x,390)),[-1,-1,0,0,0,1,1])
})
test('A tap in the middle pauses and plays at once, also twice in a row',()=>{
  const {film,log,tap,wait,timers}=phone()
  tap(0);assert.equal(film.on,false)
  wait(120);tap(0);assert.equal(film.on,true)
  assert.deepEqual(log,['pause','play']);assert.equal(timers.size,0)
})
test('One tap on a side stops the picture at once and becomes a pause',()=>{
  const {film,log,tap,wait}=phone()
  tap(-1);assert.equal(film.held,true);assert.equal(film.on,true)
  wait(299);assert.deepEqual(log,['hold'])
  wait(1);assert.deepEqual(log,['hold','pause']);assert.equal(film.time,50)
  assert.equal(film.shown,undefined)
})
test('Two taps on a side jump ten seconds, and the film never shows a pause',()=>{
  for(const [side,time,text] of [[-1,40,'−10 s'],[1,60,'+10 s']]){
    const {film,log,tap,wait}=phone()
    tap(side);wait(180);tap(side)
    assert.equal(film.time,time);assert.deepEqual(film.shown,[side,text])
    wait(699);assert.deepEqual(film.shown,[side,text])
    wait(1);assert.equal(film.shown,undefined)
    assert.deepEqual(log,['hold',side*10]);assert.equal(film.on,true)
  }
})
test('More taps go on in tens, and later ones start anew',()=>{
  const {film,tap,wait}=phone()
  tap(1);wait(150);tap(1);wait(400);tap(1);wait(650);tap(1)
  assert.equal(film.time,80);assert.deepEqual(film.shown,[1,'+30 s'])
  wait(800);tap(1);assert.equal(film.held,true);assert.equal(film.time,80)
  wait(300);assert.equal(film.on,false);assert.equal(film.time,80)
})
test('A film that stands still stays still and lets no sound out',()=>{
  const {film,log,tap,wait}=phone({playing:false})
  tap(-1);wait(200);tap(-1);wait(200);tap(-1);wait(1000)
  assert.deepEqual(log,[-10,-10]);assert.equal(film.on,false);assert.equal(film.time,30)
  tap(1);wait(299);assert.equal(film.on,false);wait(1);assert.equal(film.on,true)
})
test('Before any sound has played, the tap itself starts it, and a second one jumps and stands',()=>{
  const {film,log,tap,wait}=phone({playing:false,free:false})
  tap(1);assert.equal(film.on,true)
  wait(200);tap(1);assert.deepEqual(log,['play',10]);assert.equal(film.on,false)
  wait(1000);assert.equal(film.on,false)
})
test('At either end the mark says so',()=>{
  const back=phone({time:4})
  back.tap(-1);back.wait(100);back.tap(-1);assert.deepEqual(back.film.shown,[-1,'Start']);assert.equal(back.film.on,true)
  back.tap(-1);assert.deepEqual(back.film.shown,[-1,'Start']);assert.equal(back.film.time,0)
  const on=phone({time:85})
  on.tap(1);on.wait(100);on.tap(1);assert.deepEqual(on.film.shown,[1,'+10 s'])
  on.wait(100);on.tap(1);assert.deepEqual(on.film.shown,[1,'End']);assert.equal(on.film.on,false)
})
test('Taps on different sides are taps of their own',()=>{
  const {film,log,tap,wait}=phone()
  tap(-1);wait(150);tap(1);wait(400)
  assert.deepEqual(log,['hold','pause','play']);assert.equal(film.time,50)
  // The middle interrupts a jump, and pauses at once.
  tap(1);wait(100);tap(1);wait(100);tap(0)
  assert.equal(film.on,false);assert.equal(film.shown,undefined);assert.equal(film.time,60)
  // Left and then the middle: a pause and a play.
  wait(1000);tap(0);log.length=0
  tap(-1);wait(100);tap(0);assert.deepEqual(log,['hold','pause','play'])
})
test('The second tap counts by when the finger was there',()=>{
  const {film,log,tap,wait}=phone()
  tap(1)
  // The page was busy, and the first tap has become a pause by then.
  wait(420);assert.equal(film.on,false)
  tap(1,170)
  assert.deepEqual(log,['hold','pause',10]);assert.equal(film.on,true)
})
test('Whoever pauses or plays in between has the last word',()=>{
  const {film,log,tap,wait}=phone()
  tap(-1);film.toggle();wait(400);assert.deepEqual(log,['hold','pause'])
  tap(-1);film.toggle();wait(400);assert.equal(film.on,true)
})
test('A pause between two taps stays a pause, and the jump still counts',()=>{
  // After the first tap, by a key or a button.
  const one=phone()
  one.tap(1);one.wait(100);one.film.toggle();one.wait(100);one.tap(1)
  assert.equal(one.film.on,false);assert.equal(one.film.time,60)
  one.wait(1000);assert.equal(one.film.on,false)
  // While the mark still shows.
  const two=phone()
  two.tap(1);two.wait(100);two.tap(1);two.wait(300);two.film.toggle();two.wait(300);two.tap(1)
  assert.equal(two.film.on,false);assert.equal(two.film.time,70);assert.deepEqual(two.film.shown,[1,'+20 s'])
  // The other way round, a film that somebody starts there plays on.
  const three=phone({playing:false})
  three.tap(1);three.wait(100);three.tap(1);three.wait(300);three.film.toggle();three.wait(300);three.tap(1)
  assert.equal(three.film.on,true);assert.equal(three.film.time,70)
  // The first tap had to start the sound itself, and somebody has stopped it since.
  const four=phone({playing:false,free:false})
  four.tap(1);four.wait(100);four.film.toggle();four.tap(1);assert.equal(four.film.on,false);assert.equal(four.film.time,60)
})
test('Three taps back from the end play on, like two',()=>{
  const {film,tap,wait}=phone({playing:false,time:100})
  tap(-1);wait(100);tap(-1);assert.equal(film.on,true)
  wait(100);tap(-1);assert.equal(film.on,true);assert.equal(film.time,80)
})
