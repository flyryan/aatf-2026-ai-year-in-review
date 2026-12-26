import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {setMaxListeners} from 'node:events'

// The companion's sound: the poem taken apart, and put back together for the
// words that are kept. The audio clock here is a stand-in that writes down what
// it was asked to play, so none of this needs a browser.
const sheet=JSON.parse(readFileSync('art/opus/room.json','utf8')),sonnet=JSON.parse(readFileSync('art/opus/sonnet.json','utf8'))
const rate=48000,beat=60/sonnet.bpm*rate,ids=['hill','house','light','rain','stop','road','bridge','school','shop','tree','moon','snow']
globalThis.document=Object.assign(new EventTarget,{hidden:false})
setMaxListeners(0,document)
const {RoomSound}=await import('../src/breakdown/sound.ts')
// The plane comes in on the bar before the poem.
const lead=sonnet.prelude*rate/beat

const param=()=>{const p={value:1,set:[]};for(const k of ['setValueAtTime','linearRampToValueAtTime','setTargetAtTime'])p[k]=(v,t)=>{p.set.push([k,v,t]);p.value=v;return p};p.cancelScheduledValues=()=>p;return p}
class Clock{
  currentTime=1;sampleRate=rate;state='running';destination={};played=[]
  node(o={}){const n={to:undefined,connect(t){n.to=t;return t},disconnect(){n.to=undefined},...o};return n}
  createGain(){return this.node({gain:param()})}
  createBufferSource(){const s=this.node({playbackRate:param(),start:(...at)=>{s.at=at;this.played.push(s)},stop(t){s.end=t}});return s}
  // This browser kept 1024 samples of the encoder's silence.
  async decodeAudioData(){const a=new Float32Array(rate);a[sheet.slate+1024]=.4;a[rate-1]=1;return {sampleRate:rate,getChannelData:()=>a}}
  async resume(){this.state='running'}
  async close(){this.state='closed'}
}
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})
async function desk(){const clock=new Clock,room=new RoomSound(f=>f,clock);await room.load();return {clock,room}}
const volume=s=>{let v=1;for(let n=s.to;n?.gain;n=n.to)if(n.to?.gain)v*=n.gain.value;return v}
const heard=clock=>clock.played.filter(s=>!s.loop&&volume(s)>0).map(s=>s.at)

test('every word has two taps and a part that covers its own notes',()=>{
  const notes={hill:[10],house:[13,14],light:[16,17,17.5],rain:[26],stop:[30],road:[34],bridge:[40],school:[42],shop:[44],tree:[48],moon:[56,56.5,57],snow:[66,70]}
  for(const id of ids){
    assert.equal(sheet.taps[id].length,2,id)
    for(const q of notes[id])assert(sheet.words[id].some(([at,,long])=>at<=q*beat&&at+long>q*beat+900),`${id} ${q}`)
  }
  assert.deepEqual(Object.keys(sheet.words).sort(),[...ids,'drip','ring'].sort())
  assert.deepEqual(Object.keys(sheet.cues).sort(),['away','back','drip','flat','lens','lift','pencil','pop','pour'])
})
test('nothing on a reel overlaps, and the bed is there from the bar before the poem to past the last beat',()=>{
  const reels=[sheet.bed.map(c=>c.slice(1)),[...Object.values(sheet.words).flat().map(c=>c.slice(1)),sheet.pour],[...Object.values(sheet.taps),...Object.values(sheet.cues)].flat()]
  for(const reel of reels){
    let end=9600
    for(const [where,long] of reel.sort((a,b)=>a[0]-b[0])){assert(long>0&&where>=end,`${where} ${end}`);end=where+long+3000}
  }
  assert.equal(sheet.bed[0][0],-lead*beat);assert(sheet.bed[0][2]>=(lead+sonnet.syllables)*beat+rate)
})
test('the files are small',()=>{
  const size=['taps','bed','words'].reduce((n,f)=>n+statSync(`public/opus/room/${f}.m4a`).size,0)
  assert(size>5e5&&size<2.5e6,String(size))
})
test('from any beat, every part starts at the same place in the poem',async()=>{
  for(const from of [-lead,0,7,30,31,53.5,64,139]){
    const {clock,room}=await desk();room.play(new Set(ids),from)
    const clips=[...sheet.bed,...Object.values(sheet.words).flat()],zero=1+.08-from*beat/rate
    assert(clock.played.length>0)
    for(const s of clock.played.filter(s=>!s.loop)){
      const [t,offset,long]=s.at,where=offset*rate-1024
      assert(t>=1.08-1e-4)
      // One clip on the reels has to begin exactly this far back, and end where this does.
      assert(clips.some(([when,w,l])=>where>w-1.5&&Math.abs((t-zero)*rate-when-(where-w))<1.5&&Math.abs(where+long*rate-w-l)<1.5),`${from}: ${s.at}`)
    }
  }
})
test('a word that is folded away takes its part with it, and only its part',async()=>{
  const count=async off=>{const {clock,room}=await desk();room.play(new Set(ids.filter(id=>!off.includes(id))),0);return {n:heard(clock).length,rain:clock.played.find(s=>s.loop).to}}
  const w=sheet.words,all=sheet.bed.length+ids.reduce((n,id)=>n+w[id].length,0)+w.drip.length
  assert.equal((await count([])).n,all)
  assert.equal((await count(['bridge'])).n,all-w.bridge.length)
  // Rain that was never stopped has nothing left hanging, and the band rings on.
  const free=await count(['stop']);assert.equal(free.n,all-w.stop.length-w.drip.length+w.ring.length);assert.equal(volume(free.rain),1)
  assert.equal(volume((await count([])).rain),0);assert.equal(volume((await count(['rain','stop'])).rain),0)
  assert.equal((await count(ids)).n,sheet.bed.length+w.ring.length)
})
test('beat follows what the speaker plays, never runs back, and waits for the start',async()=>{
  const {clock,room}=await desk();clock.outputLatency=.02;room.play(new Set(ids),40)
  assert.equal(room.beat(),40);clock.currentTime=1.05;assert.equal(room.beat(),40)
  clock.currentTime=1.08+.02+4;assert(Math.abs(room.beat()-50)<.001)
  clock.currentTime-=.1;assert(Math.abs(room.beat()-50)<.001)
  clock.currentTime=1.08+.02+44;assert(room.beat()>149)
})
test('outside the poem, rain that nobody stops keeps falling until somebody does',async()=>{
  const {clock,room}=await desk(),raining=()=>clock.played.filter(s=>s.loop&&s.end===undefined).length
  room.word('rain',true);assert.equal(raining(),0)
  room.word('stop',false);assert.equal(raining(),1)
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));assert.equal(raining(),0)
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));assert.equal(raining(),1)
  room.word('stop',true);assert.equal(raining(),0)
  assert.equal(Math.round(clock.played.at(-1).at[1]*rate)-1024,sheet.cues.drip[0][0]);assert(Math.abs(clock.played.at(-1).at[0]-1.78)<1e-9)
  room.word('stop',false);room.keep(new Set(ids));assert.equal(raining(),0)
})
test('nothing throws before it has loaded or after it is closed',async()=>{
  const clock=new Clock,room=new RoomSound(f=>f,clock),all=()=>{room.stop();room.word('hill',true);room.cue('lift');room.cue('flat',.5);room.keep(new Set);room.play(new Set,0);room.beat();room.stop();room.muted=true}
  all();assert.equal(clock.played.length,0);await room.load();room.word('hill',true);assert.equal(clock.played.length,1)
  room.dispose();room.dispose();all();assert.equal(clock.played.length,1);assert.equal(clock.state,'closed')
})
