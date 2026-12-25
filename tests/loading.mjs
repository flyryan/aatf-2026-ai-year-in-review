import test from 'node:test'
import assert from 'node:assert/strict'
import worker,{byteRange} from '../worker/score.mjs'

test('A single audio range can be open, closed, a suffix, or unsatisfiable',()=>{
  for(const [header,expected] of [
    ['bytes=0-1',[0,1]],['bytes=10-',[10,15]],['bytes=7-50',[7,15]],
    ['bytes=-4',[12,15]],['bytes=-64',[0,15]],['bytes=16-',false],['bytes=5-1',false],
    ['bytes=-0',false],['bytes=1-2,3-4',null],['items=3-4',null],['bytes=-',null],[null,null]
  ])assert.deepEqual(byteRange(header,16),expected,header)
})

test('Worker serves the exact requested bytes and passes only cache validators to static assets',async t=>{
  // workerd's FixedLengthStream also sets Content-Length on the wire.
  globalThis.FixedLengthStream=class extends TransformStream{constructor(){super()}}
  t.after(()=>{delete globalThis.FixedLengthStream})
  const path='https://example.org/audio/score-0123456789abcdef-16.m4a'
  const env={ASSETS:{fetch:async req=>{
    assert.equal(req.url,path)
    assert.deepEqual([...req.headers.keys()],['if-none-match'])
    const stream=new ReadableStream({start(c){
      for(const block of ['012','34567','89','abcdef'])c.enqueue(new TextEncoder().encode(block))
      c.close()
    }})
    return new Response(req.method==='HEAD'?null:stream,{headers:{ETag:'"score"'}})
  }}}
  const get=(range,extra={},method='GET')=>worker.fetch(new Request(path+'?test=1',{
    method,headers:{Range:range,'If-None-Match':'"other"',Cookie:'test',Authorization:'test',...extra}
  }),env)
  const slice=await get('bytes=2-13',{'If-Range':'"score"'})
  assert.equal(slice.status,206)
  assert.equal(slice.headers.get('content-range'),'bytes 2-13/16')
  assert.equal(slice.headers.get('content-length'),'12')
  assert.equal(slice.headers.get('accept-ranges'),'bytes')
  assert.equal(await slice.text(),'23456789abcd')
  assert.equal(await (await get('bytes=-3')).text(),'def')
  assert.equal(await (await get('bytes=0-')).text(),'0123456789abcdef')
  const changed=await get('bytes=0-1',{'If-Range':'"different"'})
  assert.equal(changed.status,200)
  assert.equal(await changed.text(),'0123456789abcdef')
  const beyond=await get('bytes=16-')
  assert.equal(beyond.status,416)
  assert.equal(beyond.headers.get('content-range'),'bytes */16')
  assert.equal(await beyond.text(),'')
  assert.equal((await get('bytes=0-1',{},'HEAD')).status,200)
  assert.equal((await get('bytes=0-1',{},'POST')).status,404)
  assert.equal((await worker.fetch(new Request('https://example.org/audio/secret'),env)).status,404)
})

test('the preview can seek into the interview even if static assets omit Content-Length',async t=>{
  globalThis.FixedLengthStream=class extends TransformStream{constructor(){super()}}
  t.after(()=>{delete globalThis.FixedLengthStream})
  const path='/riemann/numberphile.mp4'
  const request=(file=path)=>new Request('https://example.org'+file,{headers:{Range:'bytes=4-7'}})
  const env={
    PREVIEW_VIDEO_SIZES:{[path]:12},
    ASSETS:{fetch:async req=>{
      assert.equal(req.headers.has('Range'),false)
      return new Response('0123456789ab')
    }}
  }
  const part=await worker.fetch(request(),env)
  assert.equal(part.status,206)
  assert.equal(part.headers.get('Content-Type'),'video/mp4')
  assert.equal(part.headers.get('Content-Range'),'bytes 4-7/12')
  assert.equal(await part.text(),'4567')
  assert.equal((await worker.fetch(request('/riemann/other.mp4'),env)).status,404)
  assert.equal((await worker.fetch(request(),{ASSETS:env.ASSETS})).status,404)
})

test('Playback to EOF advances in contiguous spans without shortening exact seeks or downloads',async t=>{
  globalThis.FixedLengthStream=class extends TransformStream{constructor(){super()}}
  t.after(()=>{delete globalThis.FixedLengthStream})
  const chunk=4*1024*1024
  const size=2*chunk+347
  const path='https://example.org/audio/score-0123456789abcdef-'+size+'.m4a'
  const body=new Uint8Array(size)
  for(let i=0;i<size;i++)body[i]=i%249
  const env={ASSETS:{fetch:async()=>new Response(body)}}
  const get=range=>worker.fetch(new Request(path,{headers:range?{Range:range}:{}}),env)
  let start=0
  for(const span of ['bytes=0-',`bytes=${chunk}-${size-1}`,`bytes=${chunk*2}-`]){
    const response=await get(span)
    const end=Math.min(size,start+chunk)
    assert.equal(response.status,206)
    assert.equal(response.headers.get('Content-Range'),`bytes ${start}-${end-1}/${size}`)
    assert.equal(Number(response.headers.get('Content-Length')),end-start)
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()),body.subarray(start,end))
    start=end
  }
  assert.equal(start,size)
  for(const [header,length] of [[null,size],[`bytes=-${chunk+2}`,chunk+2],[`bytes=2-${chunk+4}`,chunk+3]]){
    const result=await get(header)
    assert.equal((await result.arrayBuffer()).byteLength,length)
  }
})

test('the streamed player yields between layers only while preparing in the background',async t=>{
  globalThis.document={querySelector:key=>key.includes('film-audio')?{content:'./score.m4a'}:null}
  globalThis.location={search:''}
  t.after(()=>{delete globalThis.document;delete globalThis.location})
  const {scene,need,prefetch}=await import('../src/overture/stream.ts?layers')
  const events=[],timers=[]
  t.mock.method(globalThis,'setTimeout',resume=>{timers.push(resume)})
  scene(0,[],pause=>{assert.equal(pause,undefined);events.push('direct')})
  scene(8,[],async pause=>{
    events.push('field')
    await pause()
    events.push('exposure')
    await pause()
    events.push('sketch')
  })
  await need(0,()=>{})
  prefetch(1)
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(events,['direct','field'])
  assert.equal(timers.length,1)
  const sought=need(8,()=>{})
  timers.shift()()
  await sought
  assert.deepEqual(events,['direct','field','exposure','sketch'])
  assert.equal(timers.length,0)
  assert.equal(need(8,()=>{}),undefined)
})

test('Hosted player downloads only the desired shot and prepares upcoming transitions once',async t=>{
  const loaded=[]
  globalThis.window={}
  globalThis.document={querySelector:key=>key.includes('film-audio')?{content:'./audio/score.m4a'}:null}
  globalThis.location={search:''}
  globalThis.Image=globalThis.HTMLImageElement=class {
    async decode(){
      loaded.push(this.src)
      if(this.src.endsWith('retry.webp')&&!this.attempted){
        this.attempted=true
        throw Error('interrupted')
      }
    }
  }
  t.after(()=>{for(const key of ['window','document','location','Image','HTMLImageElement'])delete globalThis[key]})
  const {scene,finale,loadCels,need,prefetch,lettering}=await import('../src/overture/stream.ts?hosted')
  const {first,shared,retry,board,last}=await loadCels('july',['first','shared','retry','board','last'])
  const {skyline}=await loadCels('overture',['skyline'])
  const prepared=[],progress=[]
  lettering(Promise.resolve())
  scene(0,[first,first],()=>prepared.push(0))
  scene(14,[first,shared],()=>prepared.push(14))
  scene(15,[shared,retry],()=>prepared.push(15))
  scene(40,[skyline],undefined,3.2)
  scene(99,[shared,last],()=>prepared.push(99))
  finale([board])
  assert.deepEqual(loaded,[])
  await need(0,(n,m)=>progress.push([n,m]))
  assert.deepEqual(progress,[[0,2],[1,2],[2,2]])
  assert.equal(need(0,()=>{}),undefined)
  assert.deepEqual(loaded,['./july/first.webp'])
  prefetch(0)
  prefetch(0)
  await need(14,()=>{})
  assert.deepEqual(loaded,['./july/first.webp','./july/shared.webp'])
  await need(100,()=>{})
  assert.deepEqual(loaded.slice(2),['./july/last.webp','./july/board.webp'])
  assert.deepEqual(prepared,[0,14,99])
  await assert.rejects(need(15,()=>{}),/interrupted/)
  await need(15,()=>{})
  assert.deepEqual(loaded.slice(4),['./july/retry.webp','./july/retry.webp?retry=1'])
  assert.deepEqual(prepared,[0,14,99,15])
  prefetch(3.19)
  assert.equal(loaded.length,6)
  prefetch(3.2)
  assert.equal(loaded.at(-1),'./overture/skyline.webp')
  globalThis.location.search='?capture'
  const capture=await import('../src/overture/stream.ts?capture')
  assert.equal(capture.streaming,false)
  await capture.loadCels('july',['first','shared'])
  assert.deepEqual(loaded.slice(-2),['./july/first.webp','./july/shared.webp'])
})

test('Warm in order, keep original cache keys and budget for a cold link near a cut',async t=>{
  const manifest={'may/desk.webp':['one',400000],'may/press.webp':['two',440000],
    'may/room.webp':['three',600000],'january/coast.webp':['four',530000],'july/field.webp':['five',880000]}
  const requested=[],decoded=[]
  globalThis.window={}
  globalThis.document={querySelector:key=>({content:key.includes('film-audio')?'./audio/score.m4a':JSON.stringify(manifest)})}
  globalThis.location={search:''}
  globalThis.Image=globalThis.HTMLImageElement=class {
    url=''
    complete=true
    naturalWidth=0
    set src(url){requested.push(url);this.url=url;this.complete=false}
    get src(){return this.url}
    async decode(){
      decoded.push(this.url)
      if(!this.complete)await new Promise(resolve=>{this.finish=resolve})
    }
    arrive(ok=true){this.naturalWidth=ok?1200:0;this.complete=true;this.finish?.()}
  }
  t.after(()=>{for(const key of ['window','document','location','Image','HTMLImageElement'])delete globalThis[key]})
  const {scene,loadCels,need,prefetch,lettering,reserve,transferRate}=await import('../src/overture/stream.ts?schedule')
  const {desk,press,room}=await loadCels('may',['desk','press','room'])
  const {coast}=await loadCels('january',['coast'])
  const {field}=await loadCels('july',['field'])
  const prepared=[]
  lettering(Promise.resolve())
  scene(238,[desk])
  scene(240,[press,desk],()=>{prepared.push('press')})
  scene(250,[press,room],()=>{prepared.push('room')})
  scene(263,[room,coast],()=>{prepared.push('coast')})
  scene(300,[field])
  const rate=transferRate([{startTime:1,responseEnd:2001,transferSize:180000},
    {startTime:1,responseEnd:3001,transferSize:300000},{startTime:0,responseEnd:7012,transferSize:0}])
  assert.equal(rate,160000)
  assert.equal(transferRate([]),Infinity)
  assert.deepEqual(reserve(238,rate).buffer,[press])
  // A returning reader can have the entire player in cache and none of
  // the next scene. Cover the first two seconds without warming the room.
  const cached=transferRate([{startTime:110,responseEnd:113,transferSize:0}])
  assert.deepEqual(reserve(238,cached).buffer,[press])
  assert.deepEqual(reserve(240,cached),{buffer:[],grace:0})
  assert.deepEqual(reserve(0,cached),{buffer:[],grace:0})
  assert.deepEqual(reserve(238,2000000),{buffer:[],grace:0})
  assert.deepEqual(reserve(0,rate),{buffer:[],grace:0})
  assert.deepEqual(requested,[])
  let now=need(238,()=>{})
  desk.arrive()
  await now
  prefetch(238,48)
  prefetch(238,48)
  assert.deepEqual(requested,['./may/desk.webp?v=one','./may/press.webp?v=two'])
  press.arrive()
  await need(240,()=>{})
  prefetch(240,48)
  assert.equal(requested.at(-1),'./may/room.webp?v=three')
  assert.equal(requested.length,3)
  room.arrive()
  await need(250,()=>{})
  prefetch(250,48)
  assert.equal(requested.length,4)
  coast.arrive()
  await need(263,()=>{})
  assert.deepEqual(prepared,['press','room','coast'])
  assert.deepEqual(decoded,requested)
  prefetch(263,48)
  assert.equal(requested.length,5)
  assert.equal(decoded.length,4)
  assert.equal(field.fetchPriority,'low')
  field.arrive(false)
  now=need(300,()=>{})
  assert.match(requested[5],/field\.webp\?v=five&retry=1$/)
  field.arrive()
  await now
})

test('A cold visit reserves the next large layer and can use WebP after a failed AVIF decode',async t=>{
  const manifest={
    'august/causeway.avif':['av',232779],'august/causeway.webp':['orig',292522],
    'august/cyclone.avif':['cloud',801322],'august/cyclone.webp':['storm',2243976],
    'august/earth.webp':['land',188848]
  }
  const urls=[]
  globalThis.window={}
  globalThis.document={querySelector:key=>({content:key.includes('film-audio')?'./audio/track.m4a':JSON.stringify(manifest)})}
  globalThis.location={search:''}
  globalThis.Image=globalThis.HTMLImageElement=class {
    async decode(){
      urls.push(this.src)
      if(this.src.includes('causeway.avif'))throw Error('Unsupported format')
    }
  }
  t.after(()=>{for(const key of ['window','document','location','Image','HTMLImageElement'])delete globalThis[key]})
  const {scene,loadCels,need,reserve}=await import('../src/overture/stream.ts?formats')
  const {causeway,cyclone,earth}=await loadCels('august',['causeway','cyclone','earth'])
  scene(580,[causeway])
  scene(584.93,[causeway,cyclone,earth])
  scene(587.07,[cyclone,earth])
  const slow=reserve(580,110000)
  assert.deepEqual(slow.buffer,[cyclone])
  assert.ok(slow.grace>5000&&slow.grace<=6500)
  assert.equal(reserve(580,15000).grace,6500)
  assert.deepEqual(reserve(580,1250000),{buffer:[],grace:0})
  assert.equal(urls.length,0)
  await need(580,()=>{})
  assert.equal(causeway.src,'./august/causeway.webp?v=orig')
  await need(584.93,()=>{})
  await need(587.07,()=>{})
  assert.deepEqual(urls,['./august/causeway.avif?v=av','./august/causeway.webp?v=orig',
    './august/cyclone.avif?v=cloud','./august/earth.webp?v=land'])
})

test('single pictures of a release come from its own pinned files, and from the masters',async t=>{
  // On a released address the page has a folder of its own: './may/desk.webp' is not there.
  const pin=name=>'/film/'+name+'/may-desk',manifest={'may/desk.avif':['av',9,pin('a')],'may/desk.webp':['orig',12,pin('w')]},urls=[]
  globalThis.window={}
  globalThis.document={querySelector:key=>({content:key.includes('film-audio')?'/film/s/score.m4a':JSON.stringify(manifest)})}
  globalThis.location={search:''}
  globalThis.Image=globalThis.HTMLImageElement=class {async decode(){urls.push(this.src)}}
  t.after(()=>{for(const key of ['window','document','location','Image','HTMLImageElement'])delete globalThis[key]})
  const live=await import('../src/overture/stream.ts?pinned')
  const {desk}=await live.loadCels('may',['desk'])
  assert.deepEqual(urls,[]);await live.decode(desk)
  globalThis.location.search='?capture'
  const capture=await import('../src/overture/stream.ts?pinned-capture')
  assert.equal(capture.streaming,false)
  await capture.loadCels('may',['desk'])
  assert.deepEqual(urls,[pin('a')+'?v=av',pin('w')+'?v=orig'])
  assert.equal(capture.resource('may/desk.webp'),pin('w'))
})

test('The opening accounts for the first audio range and the selected room size',async t=>{
  const manifest=Object.fromEntries(Object.entries({desk:448000,head:94000,tail:63000,torso:79000,room:488000})
    .map(([name,bytes])=>['overture/'+name+'.webp',['hash',bytes]]))
  globalThis.window={}
  globalThis.document={querySelector:key=>({content:key.includes('film-audio')?'./score.m4a':JSON.stringify(manifest)})}
  globalThis.location={search:''}
  globalThis.Image=globalThis.HTMLImageElement=class {}
  t.after(()=>{for(const key of ['window','document','location','Image','HTMLImageElement'])delete globalThis[key]})
  const {scene,loadCels,reserve}=await import('../src/overture/stream.ts?room')
  const {desk,head,tail,torso,room}=await loadCels('overture',['desk','head','tail','torso','room'])
  scene(0,[desk])
  scene(6.78,[desk,head,tail,torso,room])
  assert.deepEqual(reserve(0,120000).buffer,[room])
  assert.deepEqual(reserve(0,200000).buffer,[head])
  assert.deepEqual(reserve(0,1250000).buffer,[])
})

test('a picture the site was built without is reported when the page opens, not when its scene comes',async t=>{
  const said=t.mock.method(console,'error',()=>{})
  const built={'july/first.webp':['0123456789abcdef',9],'july/first.avif':['0123456789abcdef',9]}
  globalThis.window={}
  globalThis.document={querySelector:key=>({content:key.includes('film-audio')?'./audio/score.m4a':JSON.stringify(built)})}
  globalThis.location={search:''}
  globalThis.Image=globalThis.HTMLImageElement=class {}
  t.after(()=>{for(const key of ['window','document','location','Image','HTMLImageElement'])delete globalThis[key]})
  const {loadCels}=await import('../src/overture/stream.ts?gaps')
  await loadCels('july',['first'])
  assert.equal(said.mock.callCount(),0)
  await loadCels('july',['first','forgotten'])
  assert.deepEqual(said.mock.calls.map(c=>c.arguments),[['Not in this release: july/forgotten.webp']])
})
