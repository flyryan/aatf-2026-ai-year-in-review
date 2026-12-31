import assert from 'node:assert/strict'
import test from 'node:test'
import {cues,speed,way,clacks,lamps,slowdown,ride} from '../src/december/slowdown.ts'
import {cues as sights,places,light} from '../src/december/lineside.ts'
import {cues as theft,places as spots,ahead} from '../src/december/vitrine.ts'
import {cues as story,numbers,primes,checks,lanterns,lightsAt,lands,clear,place,way as beside} from '../src/december/strait.ts'
import {at as walked,deeper,foot,pose,step,touches} from '../src/december/walker.ts'
import {at,end} from '../src/december/timing.ts'
import words from '../art/december/captions.json' with {type:'json'}
const near=(a,b,by=1e-6)=>Math.abs(a-b)<=by,{held,joins,extra,insert}=cues,bar=1.6,nearest=1.4
// The page and the strait were let into the ride at `insert.at`. What came there before comes `runs` later.
const shown=t=>t<insert.at?t:+(t+insert.runs).toFixed(6)

// A stage that writes down whatever leaves something on the picture: what is painted, with
// which ink, how strongly, and where the camera stands then.
function record(t,[w,h]=[1920,1080],draw=slowdown){
  const log=[],own=['Path2D','document'].map(k=>[k,globalThis[k]])
  const flat=a=>a.map(v=>typeof v==='number'||typeof v==='string'?v:v?.log?[...v.log]:'').flat(Infinity)
  const stage=quiet=>{
    let state={fillStyle:'',strokeStyle:'',lineWidth:1,globalAlpha:1,globalCompositeOperation:'source-over',m:[1,0,0,1,0,0]},path=[]
    const kept=[],move=([a,b,c,d,e,f])=>{const [A,B,C,D,E,F]=state.m;state.m=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]}
    const known={
      canvas:{width:1,height:1},
      save(){kept.push({...state})},restore(){state=kept.pop()},
      translate:(x,y)=>move([1,0,0,1,x,y]),scale:(x,y)=>move([x,0,0,y,0,0]),rotate:a=>move([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]),
      transform:(...m)=>move(m),setTransform:(...m)=>{state.m=m},getTransform:()=>{const [a,b,c,d,e,f]=state.m;return {a,b,c,d,e,f}},
      beginPath(){path=[]},measureText:()=>({width:1}),setLineDash(){},clip(){}
    }
    const paints=k=>/^(fill|stroke|drawImage|fillRect|fillText)$/.test(k)
    return new Proxy(known,{get:(_,k)=>k in known?known[k]:k in state?state[k]
      :/^create/.test(k)?(...a)=>{const g=[k,...a];return {log:g,addColorStop:(n,v)=>g.push(n,v)}}
      :paints(k)?(...a)=>{if(!quiet&&state.globalAlpha>1e-6)log.push(k,state.globalAlpha,state.globalCompositeOperation,...state.m,...flat([k.startsWith('stroke')?state.strokeStyle:state.fillStyle]),...k==='stroke'?[state.lineWidth]:[],...flat(a),...a[0]?.log?[]:path)}
      :(...a)=>{path.push(k,...flat(a))},
      set:(_,k,v)=>(state[k]=v,true)})
  }
  globalThis.Path2D=class{constructor(d){this.log=[d??''];return new Proxy(this,{get:(o,k)=>k==='log'?o.log:(...a)=>{o.log.push(k,...flat(a))}})}}
  globalThis.document={createElement:()=>{const c=stage(true),el={width:1,height:1,getContext:()=>c};c.canvas=el;return el}}
  try{draw({c:stage(false),w,h,t,a:new Proxy({},{get:()=>({width:600,height:338,naturalWidth:600})})})}
  finally{for(const [k,v] of own)if(v===undefined)delete globalThis[k];else globalThis[k]=v}
  return log
}
// The numbers in a written path may differ in their last digit.
const even=v=>typeof v==='string'?v.replace(/-?\d+\.\d{9,}/g,n=>String(+(+n).toFixed(9))):v
function same(a,b,by,what){
  assert.equal(a.length,b.length,what+': as much is drawn')
  let most=0
  a.forEach((v,i)=>{if(typeof v==='number')most=Math.max(most,Math.abs(v-b[i]));else assert.equal(even(v),even(b[i]),what)})
  assert.ok(most<=by,what+': off by '+most)
}
// How far ahead the next lamps stand. The nearest is drawn until it is beside us.
const lampsFrom=s=>Array.from({length:4},(_,i)=>15+32*(Math.ceil((s+nearest-15)/32)+i)-s)
test('the first six bars are as they were',()=>{
  // Where the train was at the bar lines before anything followed them.
  for(const [t,m] of [[0,0],[1.6,96],[4.8,232],[8,296],[9.6,328]])assert.ok(near(way(t),m,.4)||t<4.8,'at '+t)
  assert.equal(words.slowdown.follow.at,4.4)
})
test('from the end of the braking on it goes at one speed, for whole bars',()=>{
  for(let t=4.8;t<held+extra+2.4;t+=.1){
    assert.ok(near(speed(t),1/3,1e-12));assert.ok(near(way(t+.1)-way(t),2,1e-9),'at '+t.toFixed(1))
  }
  assert.ok(near(extra/bar,15,1e-9))
  // Lamps, joints and sleepers stand where they stood.
  for(const apart of [32,8,2])assert.ok(near((way(held+extra)-way(held))/apart%1,0,1e-9))
  const after=clacks.filter(t=>t>4.79);after.forEach((t,i)=>assert.ok(near(t,4.8+.4*i,.001)));assert.ok(after.at(-1)>=held+extra+2.4)
  lamps.filter(t=>t>4.79).slice(1).forEach((t,i,all)=>i&&assert.ok(near(t-all[i-1],bar,.001)))
})
// And so are those after the cut, which the monitor of the ending shows.
test('the last picture is the one December 23 ended with',()=>{
  for(const size of [[1920,1080],[1080,1920],[390,844]])for(const t of [54.8,55,56,56.8,58.39])same(record(t,size),record(+(t-extra-insert.runs).toFixed(6),size,ride),1e-6,size+' at '+t)
})
test('the insert is fourteen whole bars, where the ride already shows its last pictures',()=>{
  assert.deepEqual(insert,{at:32.4,runs:22.4});assert.ok(near(insert.runs/bar,14,1e-9))
  assert.equal(insert.at,joins);assert.ok(near(end-at.slowdown,held+extra+insert.runs))
})
// The train is still there under the page that blows against the window, and again under the end of the strait.
// All of the old picture is there, in its order, whatever else there is.
function holds(now,old,by,what){
  let i=0
  for(const v of now)if(i<old.length&&(typeof v==='number'?near(v,old[i],by):even(v)===even(old[i])))i++
  assert.equal(i,old.length,what)
}
test('the page flies in front of the old ride, and the ride goes on where the page stopped it',()=>{
  for(const size of [[1920,1080],[1080,1920],[390,844]]){
    // Up to there nobody has moved: the cab is the old one, and the page is all that is new.
    const old=record(+(insert.at-extra).toFixed(6),size,ride),now=record(insert.at,size)
    holds(now,old,1e-6,size+' has the whole cab');assert.ok(now.length>old.length,size+' has a page')
    // We step back from the glass and stand where we stood, without a jump.
    const e=.0003;same(record(story.back-e,size),record(+(story.back-e-extra-insert.runs).toFixed(6),size,ride),.05,size+' at the end')
  }
})
test('nothing jumps where the new bars begin and end',()=>{
  const e=.0003
  for(const size of [[1920,1080],[1080,1920]]){
    same(record(held+e,size),record(held+e,size,ride),.05,size+' at the beginning')
    holds(record(joins-e,size),record(joins-extra-e,size,ride),.05,size+' at the end')
  }
})
test('everything new comes after December 23 and is behind us in time',()=>{
  const when=z=>held+(z-way(held))/20
  assert.ok(sights.arcade[0]>held);assert.ok(when(places.arcade+places.deep)<17.6+1e-9,'through the arcade before the next headline')
  assert.ok(sights.gate[1]<sights.tries[0]&&sights.shut<when(places.gate)&&when(places.gate)<joins)
  // The cover shuts on a bar line, the pins and tries fall on the half beats.
  assert.ok(near(sights.shut/bar%1,0,1e-9))
  for(const t of [...sights.drops,...sights.tries,...sights.strikes])assert.ok(near(t/.2,Math.round(t/.2),1e-6),'at '+t)
  // The case comes out of the snow behind the gate, and we are below it before the last picture.
  assert.ok(theft.case[0]>when(places.gate)&&theft.falls[1][2]<when(spots.case)&&when(spots.case)<joins)
  for(const t of [theft.badge,theft.open[0],theft.leaves,theft.dark])assert.ok(near(t/.4,Math.round(t/.4),1e-6),'at '+t)
  // The wagon is never beside us, and it is gone before the last picture.
  for(let t=theft.case[0];t<joins;t+=1/60)assert.ok(ahead(t)>20,'ahead of us at '+t.toFixed(2))
  // No lamp stands in any of them.
  for(const z of [places.arcade,places.arcade+places.deep,places.gate])assert.ok(Math.abs((z-15)/32-Math.round((z-15)/32))*32>5)
  assert.ok(Math.abs((spots.case-15)/32-Math.round((spots.case-15)/32))*32>2.5)
  // The light never flies faster than it can be followed, and never back past us.
  for(let t=sights.leaves;t<sights.shut+1;t+=1/60)assert.ok(light(t)[2]>way(t)+2,'ahead of us at '+t.toFixed(2))
})
test('a street lamp stands before whatever is further away, and behind whatever is nearer',()=>{
  const cut=l=>{const o=[];for(const v of l){if(/^(fill|stroke|drawImage|fillRect|fillText)$/.test(v))o.push([]);o.at(-1).push(v)}return o}
  const seen={},gate=way(12)+80
  for(const size of [[1920,1080],[1080,1920],[390,844],[970,1322]])for(let t=held-.6;t<held+extra+2.4;t+=.1){
    const list=cut(record(shown(t),size)),s=way(t),at=ink=>list.flatMap((r,i)=>r[9]===ink?[i]:[])
    // Every lamp, from the far end to us, and how large it is drawn.
    const posts=at('#fffbe6').flatMap(i=>{const r=list[i],k=r.indexOf('ellipse');return k>0?[[i,r[k+3]*Math.hypot(r[3],r[4])]]:[]})
    const first=Math.min(...lampsFrom(s)),f=posts.at(-1)[1]*first
    posts.forEach(([i,q],n)=>assert.ok(near(f/q-first,(posts.length-1-n)*32,.05),'the lamps are 32 meters apart at '+t.toFixed(1)))
    // The arcade and the gate are each painted as one picture, the gate first.
    const whole=[[],...list.flatMap((r,i)=>r[0]==='drawImage'&&r.length>=19&&r[11]===0&&r[12]===0&&r[13]===r[17]&&r[14]===r[18]?[[i]]:[])]
    if(t>sights.arcade[1]&&t<sights.shut)assert.ok(whole.length>1,'one of them is in sight at '+t.toFixed(1))
    const things={
      signal:[at('#c9fbf2'),t<17?gate:gate+way(held+extra)-way(held)],pegs:[at('#ff7b2b'),t<17?gate:gate+way(held+extra)-way(held)],
      arcade:[t>sights.gate[0]?whole[2]??[]:whole[1]??[],places.arcade],lock:[t>sights.gate[0]&&t<theft.case[0]?whole[1]??[]:[],places.gate],
      // The case is one picture too. The wagon, known by the snow on its deck, waits just behind a lamp.
      case:[t>theft.case[1]?whole[1]??[]:[],spots.case],
      wagon:[t>theft.case[1]?at('#c4d6ee'):[],t<theft.leaves?ahead(t)+s+.5:ahead(t)+s]
    }
    for(const [name,[marks,z]] of Object.entries(things)){
      if(!marks.length)continue
      for(const [i,q] of posts){
        const nearer=s+f/q<z
        if(name==='wagon'&&t>=theft.leaves&&near(s+f/q,z,.1))continue
        for(const m of marks)assert.equal(i>m,nearer,name+' and the lamp at '+(s+f/q).toFixed(0)+' m, '+size+' at '+t.toFixed(1))
        const k=name+(t<17?1:2)+(nearer?' behind a lamp':' before a lamp');seen[k]=(seen[k]??0)+1
      }
    }
  }
  for(const name of ['signal1','signal2','pegs1','pegs2','arcade1','lock2','case2','wagon2'])for(const side of [' behind a lamp',' before a lamp'])assert.ok(seen[name+side]>20,name+side+' '+seen[name+side])
})
test('each headline stays long enough',()=>{
  const list=[];let c=words.slowdown,from=0
  while(c){const to=c.follow?.at??end-at.slowdown;list.push([c,to-from]);from=to;c=c.follow}
  assert.equal(list.length,8)
  // The first two are older than this.
  for(const [card,long] of list.slice(2)){const n=card.lines.join(' ').replace(/[*+]/g,'').split(/\s+/).length;assert.ok(long+1e-9>=1.5+n/2.5,card.lines[0]+' '+long)}
})

test('the lamps of both shores show a true example',()=>{
  // Solutions of y² + y = x³ − x² modulo p, against q ∏ (1 − qⁿ)² (1 − q¹¹ⁿ)² multiplied out.
  const most=40;let q=Array(most).fill(0);q[1]=1
  for(let n=1;n<most;n++)for(const k of [n,n,11*n,11*n])q=q.map((v,i)=>v-(q[i-k]??0))
  primes.forEach((p,i)=>{
    let count=0
    for(let x=0;x<p;x++)for(let y=0;y<p;y++)if((y*y+y-x*x*x+x*x)%p===0)count++
    assert.equal(p-count,numbers[i],'solutions modulo '+p);assert.equal(q[p],numbers[i],'coefficient '+p)
  })
})
test('six lanterns stay lit, two go out, and everything keeps the beat',()=>{
  assert.equal(story.pages.length,17)
  const late=lanterns(story.lanterns+4);assert.equal(late.filter(v=>v>.9).length,checks.passed);assert.equal(late.filter(v=>v===0).length,checks.all-checks.passed)
  assert.match(JSON.stringify(words.slowdown),/Six of eight/)
  for(const t of [...lightsAt,story.lanterns])assert.ok(near(t/.4,Math.round(t/.4),1e-6),'at '+t)
  assert.ok(lands(0)>story.code[0]&&near(lands(41),story.code[1]))
  assert.ok(story.flies<insert.at&&story.back<insert.at+insert.runs)
})
test('all eight lanterns can be counted, whatever the shape of the screen',()=>{
  for(const [w,h] of [[1920,1080],[1911,1335],[1024,768],[2732,2048],[2560,1080],[3440,1440],[844,390],[1180,820],[600,600],[1080,1920],[390,844],[430,932],[768,1024],[970,1322]]){
    const free=clear(w,h);assert.equal(free.length,checks.all);assert.ok(Math.min(...free)>.2,w+'x'+h+' '+free.map(v=>v.toFixed(2)))
  }
})
const shapes=[[1920,1080],[1911,1335],[1024,768],[1600,900],[2560,1080],[3440,1440],[844,390],[600,600],[1080,1920],[390,844],[768,1024]]
test('the person comes in from outside the picture and through the first tower between its posts',()=>{
  for(const [w,h] of shapes){
    const p=place(w,h),x=(z,x)=>p.vx+(p.off+x*p.half)/z,half=z=>p.high*.4*.16/z,post=p.m*.0085/1.15,name=w+'x'+h
    const first=walked(story.walks[0]);assert.ok(x(first,beside)-half(first)>w,name)
    for(let z=1.15;z<=walked(story.snows+.8);z+=.01){
      assert.ok(x(z,beside)-half(z)>x(1.15,-1.07)+post,name+' '+z.toFixed(2));assert.ok(x(z,beside)+half(z)<x(1.15,1.07)-post,name+' '+z.toFixed(2))
    }
  }
})
test('a foot on the ground stays where it stands, and nothing jumps',()=>{
  const go=step.long/step.every,frame=1/60;let was
  for(let t=47;t<54.4;t+=frame){
    const now=pose(t)
    for(const l of now.legs){
      const old=was?.legs[l.side]
      if(old){
        if(l.down&&old.down)assert.ok(Math.abs(l.on+go*frame-old.on)<1e-9,'slides at '+t)
        for(const part of ['knee','ankle'])assert.ok(Math.hypot(l[part][0]-old[part][0],l[part][1]-old[part][1])<.03,part+' at '+t)
        assert.ok(Math.abs(l.turn-old.turn)<.22,'turns at '+t)
      }
      assert.ok(l.ankle[1]>.05,'under the ground at '+t)
    }
    assert.ok(now.legs.some(l=>l.down),'both feet up at '+t)
    was=now
  }
})
test('the soles come down three to a bar, and the first step on the boards is on a downbeat',()=>{
  const all=touches(47,54.4);assert.equal(all[1],48)
  for(const [i,t] of all.entries())assert.ok(near(t,48+(i-1)*1.6/3,2e-3))
  const boards=all.find(t=>walked(t)+foot(Math.round((t-48)/step.every)%2,t).on*deeper>=1);assert.ok(near((boards-48)%1.6,0,2e-3)||near((boards-48)%1.6,1.6,2e-3),String(boards))
})
