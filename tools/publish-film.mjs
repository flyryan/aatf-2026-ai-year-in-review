import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {brotliDecompressSync} from 'node:zlib'
import {filmFiles} from './film-files.mjs'

const origin='https://2026.aatf.ai'
const env=process.env
export async function credentials(){
  const url=new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL)
  url.searchParams.set('audience',origin+'/_publish')
  // The connection from the first sign-in is long closed by the second.
  const response=await request(url,{headers:{Authorization:'Bearer '+env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}})
  const {value}=await response.json()
  if(!value)throw Error('No GitHub identity')
  console.log('::add-mask::'+value)
  return {Authorization:'Bearer '+value}
}

async function request(url,options={}){
  for(let i=0;i<4;i++){
    try{
      const response=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(90000)})
      if(response.ok)return response
      await response.body?.cancel()
      if(response.status<500&&response.status!==429)throw Error('HTTP '+response.status+' at '+url)
      if(i===3)throw Error('HTTP '+response.status+' at '+url)
    }catch(error){
      if(i===3||error.message.startsWith('HTTP '))throw error
    }
    await delay(1000*2**i)
  }
}

// What most browsers get has to unpack to exactly the page that was built.
export async function unpacks(url,page){
  const bytes=Buffer.from(await (await request(url)).arrayBuffer())
  assert.deepEqual(brotliDecompressSync(bytes),page,'The packed page is not the page')
}

export async function deploy({host=origin,auth=credentials,commit=env.GITHUB_SHA,assertCurrent}={}){
  const {files,release}=filmFiles()
  const manifest=JSON.stringify({files:[...files.keys()],release})
  const publish=host+'/_publish'
  const headers=await auth()
  const post=async(name,headers)=>(await request(publish+name,{
    method:'POST',headers:{...headers,'Content-Type':'application/json'},body:manifest
  })).json()
  const {needed}=await post('/plan',headers)
  assert.ok(needed.every(path=>files.has(path)))
  console.log('Uploading '+needed.length+' of '+files.size+' files for '+commit)
  await Promise.all(Array.from({length:5},async()=>{
    while(needed.length){
      const path=needed.pop()
      const response=await request(publish+path,{method:'PUT',headers,body:files.get(path)})
      await response.body.cancel()
    }
  }))

  // Check the staged immutable URL, including a real late audio seek.
  const page=files.get(release.entry)
  assert.deepEqual(Buffer.from(await (await request(host+release.entry)).arrayBuffer()),page)
  await unpacks(host+release.packed,page)
  const sound=page.toString().match(/name="film-audio" content="([^"]+)"/)[1]
  const range=await request(host+sound,{headers:{Range:'bytes=-8192'}})
  assert.equal(range.status,206)
  assert.deepEqual(Buffer.from(await range.arrayBuffer()),files.get(sound).subarray(-8192))
  // This limit only ends a browser that hangs. GitHub's machine has no graphics
  // card, and a sound check has taken it from three minutes to more than ten.
  execFileSync(process.execPath,['tools/check-film.mjs',host+release.entry],{stdio:'inherit',timeout:1200000})

  const fresh=await auth()
  await assertCurrent()
  const active=await post('/activate',fresh)
  assert.equal(active.commit,commit)
  const response=await request(host+'/',{headers:{'Cache-Control':'no-cache'}})
  assert.equal(response.headers.get('x-review-commit'),commit)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),page)
  // fetch has unpacked it already. The Worker decides on its own whether to pack.
  console.log('Verified '+host+'/ at '+commit+', sent '+(response.headers.get('content-encoding')??'plain'))
}

if(import.meta.main){
  assert.equal(env.GITHUB_REPOSITORY,'flyryan/2026-ai-year-in-review')
  assert.equal(env.GITHUB_REF,'refs/heads/main')
  assert.equal(env.GITHUB_EVENT_NAME,'push')
  await deploy({assertCurrent:async()=>{
    const r=await request('https://api.github.com/repos/'+env.GITHUB_REPOSITORY+'/git/ref/heads/main',
      {headers:{Authorization:'Bearer '+env.GITHUB_TOKEN,'User-Agent':'AATF-film-release'}})
    assert.equal((await r.json()).object.sha,env.GITHUB_SHA,'main advanced while the film was building')
  }})
}
