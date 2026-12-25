import {createRemoteJWKSet,jwtVerify} from 'jose'
import {asset,packedPage} from './paths.mjs'

const issuer='https://token.actions.githubusercontent.com'
const github=createRemoteJWKSet(new URL(issuer+'/.well-known/jwks'))
const repository='flyryan/2026-ai-year-in-review'
const workflow=repository+'/.github/workflows/film.yml@refs/heads/main'
export const audience='https://2026.aatf.ai/_publish'

// The job gets permission to write one film, never a Cloudflare API token.
// Match immutable owner and repository IDs as well as the branch and workflow.
export async function identity(token,keys=github){
  const {payload:p}=await jwtVerify(token,keys,{
    issuer,audience,algorithms:['RS256'],maxTokenAge:'6m',
    requiredClaims:['exp','iat','nbf','sub','run_id','run_attempt','sha']
  })
  if(p.repository!==repository||p.repository_id!=='1503607691'||p.repository_owner_id!=='1487351'||
     p.ref!=='refs/heads/main'||p.ref_type!=='branch'||p.event_name!=='push'||
     p.workflow_ref!==workflow||p.workflow_sha!==p.sha||p.runner_environment!=='github-hosted'||
     (p.job_workflow_ref&&p.job_workflow_ref!==workflow)||
     !/^[a-f0-9]{40}$/.test(p.sha)||!/^\d+$/.test(p.run_id)||!/^\d+$/.test(p.run_attempt))return null
  return {commit:p.sha,run:p.run_id,attempt:p.run_attempt}
}

const reply=(status,result)=>Response.json(result,{status,headers:{'Cache-Control':'no-store'}})
async function missing(bucket,paths){
  const remaining=new Set(paths)
  let cursor
  do{
    const page=await bucket.list({prefix:'film/',cursor})
    for(const file of page.objects)remaining.delete('/'+file.key)
    cursor=page.truncated?page.cursor:undefined
  }while(cursor&&remaining.size)
  return [...remaining]
}

export async function publish(request,bucket){
  const token=/^Bearer ([\w.-]{1,10000})$/.exec(request.headers.get('authorization'))?.[1]
  const job=token&&await identity(token).catch(()=>null)
  if(!job)return reply(403,'Expected the main release workflow')
  return storeRelease(request,bucket,job)
}

export async function storeRelease(request,bucket,job){
  const path=new URL(request.url).pathname.slice('/_publish'.length)
  const file=asset(path)
  if(request.method==='PUT'&&file){
    if(!request.body||Number(request.headers.get('content-length'))>64*1024*1024)return reply(413,'Invalid size')
    // R2 checks the payload before it commits an object under its digest.
    await bucket.put(file.key,request.body,{sha256:file.hash})
    return reply(200,'Stored')
  }
  if(request.method!=='POST'||!['/plan','/activate'].includes(path))return reply(404,'Unknown operation')
  const {files,release}=await request.json()
  if(!Array.isArray(files)||!files.length||files.length>1500||!files.every(asset))return reply(400,'Invalid file list')
  const needed=await missing(bucket,files)
  if(path==='/plan')return reply(200,{needed})
  if(needed.length)return reply(409,'Upload incomplete')

  const meta={...job}
  for(const [key,name] of Object.entries({entry:'index.html',cover:'cover.jpg',licenses:'licenses.txt',robots:'robots.txt'})){
    const path=release?.[key]
    if(!files.includes(path)||asset(path)?.name!==name)return reply(400,'Missing '+name)
    meta[key]=path
  }
  // Older releases have no packed page.
  if(release.packed!==undefined){
    if(!files.includes(release.packed)||asset(release.packed)?.name!==packedPage)return reply(400,'Missing '+packedPage)
    meta.packed=release.packed
  }

  // Reject a late job or a rerun of an older commit. The single conditional
  // write of current is the only step that can change a viewer's entry page.
  const prior=await bucket.head('current')
  const old=prior?.customMetadata
  if(old&&(BigInt(old.run)>BigInt(job.run)||(old.run===job.run&&Number(old.attempt)>Number(job.attempt))))
    return reply(409,'A newer run is already live')
  const entry=await bucket.get(asset(meta.entry).key)
  const live=await bucket.put('current',entry.body,{
    customMetadata:meta,onlyIf:prior?{etagMatches:prior.etag}:{etagDoesNotMatch:'*'}
  })
  if(!live)return reply(409,'Another job published first')
  return reply(200,job)
}
