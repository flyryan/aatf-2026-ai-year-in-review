import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {completed,dial,trialTime} from '../src/march/trials.ts'
import {sentence} from '../src/february/copy.ts'
import {shots,descriptions} from '../src/march/copy.ts'
import {shot,dolly} from '../src/march/camera.ts'
import {bones,glass,reachAt} from '../src/march/reach.ts'
import {position,contact} from '../src/windmill/film.ts'
import {CUP,legal,start} from '../src/windmill/puzzle.ts'
import {center,marbleLens} from '../src/windmill/geometry.ts'
import cues from '../art/windmill/cues.json' with {type:'json'}

const read=path=>readFileSync(path,'utf8')
const near=(x,y,tolerance=1e-7)=>assert.ok(Math.abs(x-y)<tolerance,x+' vs '+y)
const close=(a,b)=>a.forEach((x,i)=>near(x,b[i]))

test('March keeps four dated scenes and all 28 other reports with their own sources',()=>{
  const chapter=JSON.parse(read('research/outline/03.json'))
  const stories=[chapter,...chapter.beats].filter(v=>v.film).sort((a,b)=>a.film.order-b.film.order)
  assert.deepEqual(stories.map(s=>s.refs[0]),['m20','global4','m25','arc'])
  assert.deepEqual(stories.map(s=>s.film.seconds),[9,9,9,11])
  assert.equal(stories.reduce((total,s)=>total+s.film.seconds,0),chapter.seconds)
  assert.equal(131+chapter.seconds,169)
  const html=read('march.html').split('data-sources="131"')[1].split('</dialog>')[0]
  const jumps=Array.from(html.matchAll(/data-jump="(\d+)"[^>]+>.*?Mar (\d+)<\/button>/g))
  assert.deepEqual(jumps.map(m=>[+m[1],+m[2]]),[[131,7],[140,18],[149,23],[158,25]])
  const days=Array.from(html.matchAll(/<details><summary><span>Mar (\d+)/g),m=>+m[1])
  assert.equal(days.length,28)
  assert.deepEqual(days,days.toSorted((a,b)=>a-b))
  const records=JSON.parse(read('research/2026-catalog.json')).records.filter(r=>r.month===3)
  assert.equal(records.length,32)
  const notes=Array.from(html.matchAll(/<(section|details)\b[^>]*>(.*?)<\/\1>/g),m=>m[2])
  assert.equal(notes.length,records.length)
  for(const n of notes)assert.match(n,/href="https:\/\//)
  for(const record of records){
    const links=[...record.sources.map(s=>s.url),...record.archive]
    assert.ok(notes.some(n=>links.every(url=>n.includes(url.replaceAll('&','&amp;')))),record.id)
  }
  assert.ok(html.includes('ARC Prize changed the scoring rules in April.'))
  assert.ok(html.includes('AATF made the windmill game for this film.'))
  assert.doesNotMatch(html,/atlassian\.net|>Source<|>https?:\/\//)
  for(let i=0;i<4;i++){
    const title=shots.slice(i,i===3?5:i+1).map(s=>sentence(s.headline)).join(' ')
    assert.equal(title,stories[i].film.line)
  }
})

test('the screen reader follows the film and keeps March’s new test separate from February’s scores',()=>{
  assert.deepEqual(shots.map(s=>s.at),[131,140,149,158,163.08])
  const cues=new Map(descriptions)
  for(const s of shots){
    assert.ok(cues.get(s.at).includes(sentence(s.headline)))
    if(s.detail.length)assert.ok(cues.get(s.at).includes(sentence(s.detail)))
  }
  assert.match(cues.get(131),/about 100/)
  assert.match(cues.get(140),/example prompt/)
  assert.match(cues.get(149),/on your Mac/)
  assert.match(cues.get(158),/55 games without instructions/)
  assert.ok(!cues.get(158).includes('0.51%'))
  assert.match(cues.get(163.08),/0\.51%.*100%.*moves per level/)
  assert.doesNotMatch(cues.get(163.08),/77\.1%|win rate/)
})

test('100 visible trial marks land on the 100 audible gear clicks',()=>{
  close([1,2,3,4,25,50,100].map(n=>Math.round((131+trialTime(n))*1e5)/1e5),
    [132.25,133.25,134,134.52948,136.88522,137.65087,138.4])
  let period=Infinity
  for(let n=1;n<=100;n++){
    const at=trialTime(n),dt=at-trialTime(n-1)
    assert.ok(dt>0&&dt<period)
    period=dt
    assert.equal(completed(at-1e-6),n-1)
    assert.equal(completed(at),n)
    near(dial(at),n/100)
    const lead=Math.min(.104,.57*dt)
    near(dial(at-lead),(n-1)/100)
    near(dial(at-lead/2),(n-.5)/100)
  }
  assert.equal(completed(9),100)
  assert.equal(dial(9),1)
})

test('the phone tap keeps the wrist attached and the pad on Send through contact',()=>{
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const joints=['button','tip','wrist','elbow','shoulder']
  let previous=reachAt(0)
  for(let i=0;i<=502;i++){
    const t=i/120,pose=reachAt(t)
    near(dist(pose.elbow,pose.shoulder),bones.upper)
    near(dist(pose.elbow,pose.wrist),bones.fore)
    assert.ok(pose.elbow[1]>pose.shoulder[1] && pose.elbow[0]>pose.wrist[0])
    close(pose.button,pose.grip(glass.x,glass.y))
    // The edges of the middle digit at x=85 in the phone illustration.
    // Its projected width should match the index pad (19 plus the outline).
    near(dist(pose.grip(85,280),pose.grip(85,329)),21,2)
    for(const joint of joints)assert.ok(dist(pose[joint],previous[joint])<3.6,joint+' at '+t)
    if(t>=2.425&&t<=2.55)close(pose.tip,pose.button)
    if(t<1.54||t>=3.2)close(pose.tip,reachAt(0).tip)
    previous=pose
  }
  // In the March UI Send sits at the bottom right of the composer.
  // The phone stays in the supporting paw as the tapping finger moves.
  const tapping=reachAt(2.45)
  close(tapping.tip,tapping.grip(253,366))
  close(tapping.grip(210,369),[639.45,360])
  near(tapping.touch,1)
  assert.ok(reachAt(2.4).sent===0 && reachAt(2.7).sent===1)
  assert.ok(dist(reachAt(2.86).tip,reachAt(2.86).button)>48)
})

test('camera travel keeps the Mac at a continuously increasing scale',()=>{
  const a=shot(1280,720,744,312,905,.707,.51),b=shot(1280,720,500,270,261,.688,.518)
  let previous=Infinity
  for(let i=0;i<=200;i++){
    const f=dolly(a,b,500,270,i/200)
    assert.ok(f.width<previous)
    previous=f.width
    if(i===0||i===200){
      const end=i===0?a:b
      close([f.left,f.top,f.width],[end.left,end.top,end.width])
    }
  }
})

test('March releases once, stops on the first wheel and holds the unlit box for April',()=>{
  assert.equal(cues.march.length,1)
  const [{at,duration}]=cues.march
  assert.equal(position('march',0).state.at,CUP)
  near(contact('march',at).phase,.8)
  assert.equal(contact('march',at).step.before,start)
  const {state,finish}=position('march',at+duration)
  assert.equal(state.at,6)
  assert.deepEqual(legal(state),['turn'])
  assert.deepEqual(state.wheels,start.wheels)
  assert.equal(state.bells,0)
  assert.equal(finish,0)
  for(const t of [4.7,7.65,11,13,15]){
    assert.deepEqual(position('march',t).state,state)
    assert.equal(position('march',t).finish,0)
    assert.equal(contact('march',t),undefined)
  }
  const midway=marbleLens(position('march',at+duration*.5))
  near(midway.x,(center(CUP)[0]+center(6)[0])/2)
})
