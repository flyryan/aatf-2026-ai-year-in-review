import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {filmFiles} from '../tools/film-files.mjs'
import {SignJWT,generateKeyPair} from 'jose'
import {identity,audience,publish,storeRelease} from '../worker/publish.mjs'
import {asset} from '../worker/paths.mjs'
import film from '../worker/film.mjs'
import {createServer} from 'node:http'
import {brotliCompressSync,brotliDecompressSync} from 'node:zlib'
import {unpacks} from '../tools/publish-film.mjs'

const job={commit:'a'.repeat(40),run:'105',attempt:'1'}
const slug='flyryan/2026-ai-year-in-review'
const claims={
  iss:'https://token.actions.githubusercontent.com',aud:audience,sub:'repo:'+slug+':ref:refs/heads/main',
  run_id:job.run,run_attempt:job.attempt,sha:job.commit,workflow_sha:job.commit,
  repository:slug,repository_id:'1503607691',repository_owner_id:'1487351',
  ref:'refs/heads/main',ref_type:'branch',event_name:'push',runner_environment:'github-hosted',
  workflow_ref:slug+'/.github/workflows/film.yml@refs/heads/main'
}

test('Only the production workflow on the owner’s main branch can publish',async()=>{
  const {privateKey,publicKey}=await generateKeyPair('RS256')
  const token=change=>new SignJWT({...claims,...change}).setProtectedHeader({alg:'RS256'})
    .setIssuedAt().setNotBefore('0s').setExpirationTime('4m').sign(privateKey)
  assert.deepEqual(await identity(await token({}),publicKey),job)
  for(const change of [
    {ref:'refs/heads/dev'},{event_name:'pull_request'},{repository_id:'1'},{repository_owner_id:'1'},
    {workflow_ref:'another.yml'},{job_workflow_ref:'a/reusable/workflow'},{workflow_sha:'b'.repeat(40)},
    {repository:'a/fork'},{runner_environment:'self-hosted'},
    // The public copy has the same workflow and the same owner.
    {repository:'flyryan/aatf-2026-ai-year-in-review'},
    {repository:'flyryan/aatf-2026-ai-year-in-review',repository_id:'1',workflow_ref:'flyryan/aatf-2026-ai-year-in-review/.github/workflows/film.yml@refs/heads/main'}
  ])assert.equal(await identity(await token(change),publicKey),null)
  await assert.rejects(identity(await token({aud:'another site'}),publicKey))
  await assert.rejects(identity(await token({iss:'another issuer'}),publicKey))
  assert.equal((await publish(new Request(audience+'/activate',{method:'POST'}),null)).status,403)
})

test('Only immutable public film paths and supported types can be stored',()=>{
  const base='/film/'+'f'.repeat(64)+'/'
  assert.equal(asset(base+'audio/score-123-456.m4a').type,'audio/mp4')
  for(const name of ['foo.html','../secret.js','_headers','.env','dist/x/y.js','art/frame.blend'])
    assert.equal(asset(base+name),undefined)
  assert.equal(asset('/film/test/index.html'),undefined)
})

test('Hosted November cels keep their player keys and use single-directory URLs',t=>{
  const root=mkdtempSync(join(tmpdir(),'film-release-'))
  t.after(()=>rmSync(root,{force:true,recursive:true}))
  const names=['november/workshop/bench.webp','november/finale/bench.avif','november/bench.webp']
  const cels={}
  for(const name of [...names,'brand/aatf.webp','cover.jpg','licenses.txt','robots.txt','audio/test.m4a']){
    mkdirSync(dirname(join(root,name)),{recursive:true})
    writeFileSync(join(root,name),name)
    if(names.includes(name))cels[name]=[createHash('sha256').update(name).digest('hex').slice(0,16),name.length]
  }
  writeFileSync(join(root,'index.html'),`<meta name="film-cels" content='${JSON.stringify(cels)}'>
    <meta name="film-audio" content="./audio/test.m4a"><meta name="film-rewind">
    <link rel="canonical" href="https://2026.aatf.ai/"><button aria-label="Play from August"></button>`)
  // A robot that reads only the start of the page finds the picture for its preview there.
  const right=readFileSync(join(root,'index.html'),'utf8')
  writeFileSync(join(root,'index.html'),right+'<meta property="og:image" content="https://2026.aatf.ai/cover.jpg">')
  assert.throws(()=>filmFiles(root),/Incomplete/)
  writeFileSync(join(root,'index.html'),right)
  const {files,release}=filmFiles(root)
  const hosted=JSON.parse(files.get(release.entry).toString().match(/name="film-cels" content='([^']+)'/)[1])
  assert.equal(asset(release.packed).name,'index-br.txt')
  assert.deepEqual(brotliDecompressSync(files.get(release.packed)),files.get(release.entry))
  // The Worker before this one takes a release only if it knows the kind of every file, and
  // looks at these four names. So both can go out in either order.
  assert.match(asset(release.packed).name,/^[\w-]+\.(html|txt|js|css|webp|avif|jpg|png|svg|otf|woff2|m4a|mp4)$/)
  for(const [name,file] of Object.entries({entry:'index.html',cover:'cover.jpg',licenses:'licenses.txt',robots:'robots.txt'}))
    assert.equal(asset(release[name]).name,file)
  for(const [index,key] of names.entries()){
    const [hash,size,path]=hosted[key]
    assert.deepEqual([hash,size],cels[key])
    assert.equal(asset(path).name,['november/workshop-bench.webp','november/finale-bench.avif','november/bench.webp'][index])
    assert.equal(files.get(path).toString(),key)
  }
})

test('Only the November workshop and finale can serve nested WebP and AVIF artwork',async()=>{
  const hash='a'.repeat(64),base='/film/'+hash+'/'
  for(const folder of ['workshop','finale'])for(const ext of ['webp','avif']){
    const name='november/'+folder+'/scene-1.'+ext,path=base+name
    const key=path.slice(1),type='image/'+ext
    assert.deepEqual(asset(path),{hash,name,key,type})
    const bucket={head:async requested=>{
      assert.equal(requested,key)
      return {size:123,httpEtag:'"art"'}
    }}
    const req=new Request('https://2026.aatf.ai'+path,{method:'HEAD'})
    const res=await film.fetch(req,{RELEASES:bucket},{})
    assert.equal(res.status,200)
    assert.equal(res.headers.get('Content-Type'),type)
    assert.equal(res.headers.get('Content-Length'),'123')
  }
  for(const name of [
    'november/workshop/index.html','november/finale/score.m4a','november/finale/scene.mp4',
    'november/workshop/script.js','november/finale/scene.svg','november/finale/more/art.avif',
    'november/workshop/../art.webp','november/private/art.webp','october/workshop/art.webp'
  ])assert.equal(asset(base+name),undefined,name)
})

test('The interview serves byte ranges for inline video seeks without changing the audio route',async()=>{
  const path='/film/'+'1'.repeat(64)+'/riemann/numberphile.mp4'
  assert.equal(asset(path).type,'video/mp4')
  const bucket={
    head:async key=>{
      assert.equal(key,path.slice(1))
      return {size:10000,httpEtag:'"clip"'}
    },
    get:async(key,{range})=>{
      assert.equal(key,path.slice(1))
      assert.deepEqual(range,{offset:321,length:4})
      return {body:'film'}
    }
  }
  const req=new Request('https://2026.aatf.ai'+path,{headers:{range:'bytes=321-324'}})
  const res=await film.fetch(req,{RELEASES:bucket},{})
  assert.equal(res.status,206)
  assert.equal(res.headers.get('Content-Type'),'video/mp4')
  assert.equal(res.headers.get('Content-Range'),'bytes 321-324/10000')
  assert.equal(res.headers.get('Accept-Ranges'),'bytes')
  assert.equal(await res.text(),'film')
})

test('An incomplete upload or an older run cannot replace a working film',async()=>{
  const base='/film/'+'1'.repeat(64)+'/'
  const release={entry:base+'index.html',cover:base+'cover.jpg',licenses:base+'licenses.txt',robots:base+'robots.txt'}
  const files=[...Object.values(release),base+'august/wave.avif']
  const objects=files.slice(0,-1).map(path=>({key:path.slice(1)}))
  let active={etag:'abc',customMetadata:{run:'99',attempt:'2'}}
  const bucket={
    list:async()=>({objects}),head:async()=>active,get:async()=>({body:'film'}),
    put:async(key,body,options)=>{
      assert.equal(key,'current')
      assert.equal(body,'film')
      assert.equal(options.onlyIf.etagMatches,active.etag)
      active={etag:'def',customMetadata:options.customMetadata}
      return active
    }
  }
  const send=(path,who=job)=>storeRelease(new Request(audience+'/'+path,{
    method:'POST',body:JSON.stringify({release,files})
  }),bucket,who)
  assert.deepEqual((await (await send('plan')).json()).needed,[files.at(-1)])
  assert.equal((await send('activate')).status,409)
  assert.equal(active.etag,'abc')
  objects.push({key:files.at(-1).slice(1)})
  assert.equal((await send('activate')).status,200)
  assert.equal(active.customMetadata.commit,job.commit)
  assert.equal((await send('activate',{...job,run:'98',attempt:'5'})).status,409)
  assert.equal((await send('activate',{...job,attempt:'0'})).status,409)
  bucket.put=async()=>null
  assert.equal((await send('activate')).status,409)
})

test('Search engines may list the film and its cover, but none of the files behind it',async()=>{
  const at=(n,name)=>'/film/'+n.repeat(64)+'/'+name
  const named={entry:at('1','index.html'),cover:at('2','cover.jpg'),licenses:at('3','licenses.txt'),robots:at('4','robots.txt')}
  const item={body:'test',size:4,httpEtag:'"x"',customMetadata:{...named,commit:job.commit}}
  const bucket={get:async()=>item,head:async()=>item}
  const said=async path=>(await film.fetch(new Request('https://2026.aatf.ai'+path,{method:'HEAD'}),{RELEASES:bucket},{waitUntil(){}})).headers.get('x-robots-tag')
  for(const path of ['/','/index.html','/cover.jpg','/robots.txt',named.cover])assert.equal(await said(path),null,path)
  for(const path of ['/licenses.txt',at('5','august/wave.avif'),at('6','assets/december-A1.js')])assert.match(await said(path),/^noindex/,path)
})

test('A cover that the edge has kept since before loses its noindex too, and no other file does',async()=>{
  const at=(n,name)=>'https://2026.aatf.ai/film/'+n.repeat(64)+'/'+name,old=globalThis.caches
  const said={'X-Robots-Tag':'noindex, nofollow, noarchive, noimageindex','Cache-Control':'public, max-age=31536000, immutable, no-transform',ETag:'"x"'}
  globalThis.caches={default:{match:async url=>new Response('kept '+url,{headers:said}),put(){throw Error('It was there already')}}}
  const bucket={get(){throw Error('No need to read it')},head(){throw Error('No need to read it')}}
  try{
    for(const [url,open] of [[at('2','cover.jpg'),true],[at('4','robots.txt'),true],[at('3','licenses.txt')],[at('7','index-br.txt')],[at('5','august/wave.avif')],[at('6','assets/december-A1.js')],[at('8','brand/cover.jpg')]]){
      const reply=await film.fetch(new Request(url),{RELEASES:bucket},{waitUntil(){}}),{'x-robots-tag':robots,...rest}=Object.fromEntries(reply.headers)
      assert.equal(robots,open?undefined:said['X-Robots-Tag'],url)
      assert.deepEqual([reply.status,rest['cache-control'],rest.etag,await reply.text()],[200,said['Cache-Control'],'"x"','kept '+url])
    }
  }finally{globalThis.caches=old}
})

test('Both the staged page and the homepage prohibit edge injection and keep the CSP',async()=>{
  const entry='/film/'+'f'.repeat(64)+'/index.html'
  const bucket={get:async()=>({body:'test',size:4,httpEtag:'"page"',customMetadata:{entry,commit:job.commit}})}
  for(const path of ['/',entry]){
    const response=await film.fetch(new Request('https://2026.aatf.ai'+path),{RELEASES:bucket},{})
    assert.match(response.headers.get('cache-control'),/no-transform/)
    assert.match(response.headers.get('content-security-policy'),/^default-src 'self';/)
    assert.equal(await response.text(),'test')
  }
})

test('A release switches the page and its packed form in one step, or has no packed form at all',async()=>{
  const at=(digit,name)=>'/film/'+digit.repeat(64)+'/'+name
  const release={entry:at('1','index.html'),cover:at('2','cover.jpg'),licenses:at('3','licenses.txt'),robots:at('4','robots.txt')}
  const send=async(packed,files=Object.values({...release,...packed}))=>{
    let live
    const bucket={
      list:async()=>({objects:files.map(path=>({key:path.slice(1)}))}),head:async()=>null,get:async()=>({body:'film'}),
      put:async(key,body,options)=>{assert.equal(key,'current');assert.equal(live,undefined);return live=options.customMetadata}
    }
    const reply=await storeRelease(new Request(audience+'/activate',{method:'POST',body:JSON.stringify({release:{...release,...packed},files})}),bucket,job)
    return {status:reply.status,live}
  }
  const packed=at('5','index-br.txt')
  assert.deepEqual(await send({packed}),{status:200,live:{...job,...release,packed}})
  assert.deepEqual(await send({}),{status:200,live:{...job,...release}})
  // Something else under that name, or a file that never came, changes nothing.
  assert.deepEqual(await send({packed:release.robots}),{status:400,live:undefined})
  assert.deepEqual(await send({packed},Object.values(release)),{status:400,live:undefined})
})

test('The page goes out packed to a browser that can unpack it, and nothing else changes',async()=>{
  const entry='/film/'+'f'.repeat(64)+'/index.html',packed='/film/'+'e'.repeat(64)+'/index-br.txt',page='<!doctype html>film'
  const files={[packed.slice(1)]:brotliCompressSync(page),[entry.slice(1)]:Buffer.from(page)}
  let read=[]
  const bucket=(names,gone)=>{
    const item=key=>{
      read.push(key)
      const bytes=key==='current'?files[entry.slice(1)]:key===gone?undefined:files[key]
      return bytes?{size:bytes.length,httpEtag:'"'+(key==='current'?'page':'file')+'"',customMetadata:{...names,commit:job.commit}}:null
    }
    return {head:async key=>item(key),get:async key=>{const o=item(key);return o&&{...o,body:new Response(key==='current'?page:files[key]).body}}}
  }
  const now=bucket({entry,packed}),before=bucket({entry}),torn=bucket({entry,packed},packed.slice(1))
  const kept=new Map(),old=globalThis.caches
  globalThis.caches={default:{match:async url=>kept.get(url)?.clone(),put:async(url,reply)=>{kept.set(url,new Response(await reply.arrayBuffer(),reply))}}}
  try{
    const waiting=[]
    const ask=async(from,takes,{cf,method='GET',tag,path='/'}={})=>{
      read=[]
      const headers={...takes&&{'accept-encoding':takes},...tag&&{'if-none-match':tag}}
      const reply=await film.fetch(Object.assign(new Request('https://2026.aatf.ai'+path,{headers,method}),cf&&{cf}),{RELEASES:from},{waitUntil:p=>waiting.push(p)})
      return Object.assign(reply,{all:Object.fromEntries(reply.headers),bytes:Buffer.from(await reply.arrayBuffer())})
    }
    const plain=await ask(now)
    assert.equal(plain.bytes.toString(),page)
    assert.equal(plain.all['content-encoding'],undefined)
    assert.equal(plain.all['content-length'],String(page.length))
    assert.equal(plain.all.etag,'"page"')
    assert.equal(plain.all.vary,'Accept-Encoding')
    assert.equal(plain.all['x-review-commit'],job.commit)
    assert.deepEqual(read,['current'])

    const slim=files[packed.slice(1)],same={...plain.all,etag:'W/"page"','content-encoding':'br','content-length':String(slim.length)}
    for(const takes of ['gzip, deflate, br, zstd','br','BR;q=0.5, gzip']){
      const reply=await ask(now,takes)
      assert.deepEqual(reply.all,same,takes)
      assert.deepEqual(reply.bytes,slim)
      await Promise.all(waiting)
    }
    // The packed page never changes at its address, so the edge keeps it: no second read.
    assert.deepEqual(read,['current'])
    assert.match(kept.get('https://2026.aatf.ai'+packed).headers.get('cache-control'),/immutable, no-transform/)
    assert.deepEqual((await ask(now,'br',{method:'HEAD'})).all,same)

    // At the edge every request says gzip and br. What the browser said lies beside it.
    for(const [takes,cf] of [['gzip'],['identity'],['br;q=0, gzip'],['zstd, brotli'],['gzip, br',{}],['gzip, br',{clientAcceptEncoding:'gzip'}]]){
      const reply=await ask(now,takes,{cf})
      assert.deepEqual(reply.all,plain.all,takes)
      assert.equal(reply.bytes.toString(),page)
    }
    assert.equal((await ask(now,'gzip, br',{cf:{clientAcceptEncoding:'gzip, deflate, br'}})).all['content-encoding'],'br')

    // Somebody who has this page already doesn't get it again, in neither form.
    for(const takes of [undefined,'br'])for(const tag of ['"page"','W/"page"']){
      const reply=await ask(now,takes,{tag})
      assert.equal(reply.status,304);assert.equal(reply.bytes.length,0)
      assert.equal(reply.all.etag,takes?'W/"page"':'"page"')
      assert.deepEqual(read,['current'])
    }
    assert.equal((await ask(now,'br',{tag:'W/"older"'})).status,200)

    // A release from before, and one whose packed page can't be read.
    kept.clear()
    for(const from of [before,torn]){
      const reply=await ask(from,'br')
      assert.deepEqual(reply.all,plain.all)
      assert.equal(reply.bytes.toString(),page)
    }
    // The staged page is always the plain one: that is what the publisher compares.
    const staged=await ask(now,'br',{path:entry})
    assert.equal(staged.bytes.toString(),page);assert.equal(staged.all['content-encoding'],undefined)
  }finally{globalThis.caches=old}
})

test('The publisher turns down a packed page that is not the page',async t=>{
  const page=Buffer.from('<!doctype html>film'),answers={'/good':brotliCompressSync(page),'/other':brotliCompressSync('something else'),'/broken':page}
  // The edge may pack a text on its way once more. fetch takes that off again.
  const server=createServer((req,res)=>{
    const [path,twice]=req.url.split('?')
    if(twice)res.setHeader('Content-Encoding','br')
    res.end(twice?brotliCompressSync(answers[path]):answers[path])
  }).listen(0,'127.0.0.1')
  await new Promise(go=>server.once('listening',go))
  t.after(()=>server.close())
  const host='http://127.0.0.1:'+server.address().port
  await unpacks(host+'/good',page)
  await unpacks(host+'/good?twice',page)
  await assert.rejects(unpacks(host+'/other',page),/is not the page/)
  await assert.rejects(unpacks(host+'/broken',page))
})
