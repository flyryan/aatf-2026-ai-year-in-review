import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {filmFiles} from '../tools/film-files.mjs'
import {SignJWT,generateKeyPair} from 'jose'
import {identity,audience,publish,storeRelease} from '../worker/publish.mjs'
import {asset} from '../worker/paths.mjs'
import film from '../worker/film.mjs'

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
    {repository:'a/fork'},{runner_environment:'self-hosted'}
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
    <meta name="robots" content="noindex,nofollow"><button aria-label="Play from August"></button>`)
  const {files,release}=filmFiles(root)
  const hosted=JSON.parse(files.get(release.entry).toString().match(/name="film-cels" content='([^']+)'/)[1])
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
