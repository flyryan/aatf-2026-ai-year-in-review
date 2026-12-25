import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// The release check watches the page from inside it. Here it watches a page that
// is only a clock: a hundred pictures a second, a sound, and what each test does to them.
const code=readFileSync('tools/ending/join/play.mjs','utf8')
const inside=code.match(/addInitScript\((rate=>\{[\s\S]*?\n\}),rate\)/)[1],judged=code.match(/const begun=[\s\S]*?(?=\nwrong\.push)/)[0]
function watched(scene,seconds=5){
  let now=1000,next
  const page={document:{body:{dataset:{state:'paused'}},addEventListener(){},getElementById:id=>({position:rail,screen,status})[id]},
    requestAnimationFrame:f=>{next=f},PerformanceObserver:class{observe(){}},MutationObserver:class{observe(){}},Audio:class{currentTime=0;ended=false}}
  const rail={value:0},status={textContent:''},screen={busy:false,hasAttribute:()=>screen.busy}
  page.window=page
  new Function(...Object.keys(page),'return '+inside)(...Object.values(page))(60)
  const sound=new page.Audio()
  const run=()=>{const f=next;next=undefined;f(now)}
  run();run()
  for(const end=now+seconds*1000;now<end;){
    const at=(now-1000)/1000,{wait=10,state='playing',stands=false,busy=false,says=''}=scene(at)
    now+=wait
    if(!stands)sound.currentTime+=wait/1000
    rail.value=sound.currentTime;screen.busy=busy;status.textContent=says;page.document.body.dataset.state=state
    run()
  }
  return new Function('seen',judged+';return halts')(page.seen)
}

test('the release check lets a film through that never stands still',()=>{
  assert.deepEqual(watched(()=>({})),[])
  // The sound may take a moment to start, and the page may load before it does.
  assert.deepEqual(watched(at=>({stands:at<.6})),[])
  assert.deepEqual(watched(at=>({stands:at<2.6,busy:at<2})),[])
})

test('the release check notices a last picture that stands before the end',()=>{
  const halts=watched(at=>at>4?{state:'end',wait:at<4.02?400:10}:{})
  assert.match(halts.join(),/one picture stands for 400 ms/)
})

test('the release check notices a sound that never comes back',()=>{
  assert.match(watched(at=>({stands:at>3})).join(),/^the sound stands still for \d{4} ms/)
})

test('the release check notices a sound that starts late or never',()=>{
  assert.match(watched(at=>({stands:at<1.5})).join(),/^the sound stands still for \d{4} ms/)
  assert.deepEqual(watched(()=>({stands:true})),['the sound never started'])
  // The player gives up, says so for two seconds and plays on without it.
  const line='Sound unavailable. Playback will continue silently.'
  assert.deepEqual(watched(at=>({stands:true,says:at>2&&at<4?line:'Buffering audio'})),['the sound never started','the page says: '+line])
})

test('the release check notices a picture of 200 ms while the sound goes on',()=>{
  let long=200
  assert.match(watched(at=>{const wait=at>3?long:10;if(at>3)long=10;return {wait}}).join(),/one picture stands for 200 ms/)
})
