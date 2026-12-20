import original,{byteRange} from './score.mjs'
import {publish} from './publish.mjs'
import {asset} from './paths.mjs'

const root=new Map([['/','entry'],['/index.html','entry'],['/cover.jpg','cover'],['/licenses.txt','licenses'],['/robots.txt','robots']])
const safe={
  'X-Robots-Tag':'noindex, nofollow, noarchive, noimageindex',
  'Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; media-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
}
const absent=()=>new Response(null,{status:404,headers:safe})

const timed=file=>file.type==='audio/mp4'||file.type==='video/mp4'

async function read(request,bucket,file,entry,alias){
  const media=timed(file),head=request.method==='HEAD'
  const range=media&&!head&&request.headers.get('range')
  // A seek starts at the requested byte in R2, even near the film's end.
  const item=entry||(head||range?await bucket.head(file.key):await bucket.get(file.key))
  if(!item)return absent()
  const headers=new Headers(safe)
  headers.set('Content-Type',file.type)
  headers.set('ETag',item.httpEtag)
  // Preserve the same HTML policy as the original static build. Edge
  // script injection breaks both the CSP and the staged page comparison.
  headers.set('Cache-Control',alias||file.name==='index.html'?'public, no-transform, max-age=0, must-revalidate':
    'public, max-age=31536000, immutable'+(media||file.type.startsWith('image/')?', no-transform':''))
  if(entry)headers.set('X-Review-Commit',entry.customMetadata.commit)
  if(media)headers.set('Accept-Ranges','bytes')
  if(request.headers.get('if-none-match')===item.httpEtag){
    await item.body?.cancel()
    return new Response(null,{status:304,headers})
  }
  const size=item.size
  const tag=request.headers.get('if-range')
  if(range&&(!tag||tag===item.httpEtag)){
    const span=byteRange(range,size)
    if(span===false){
      headers.set('Content-Range','bytes */'+size)
      return new Response(null,{status:416,headers})
    }
    if(span){
      const [first,end]=span
      const last=end===size-1&&/^bytes=\d+-\d*$/i.test(range.trim())?Math.min(first+4194303,end):end
      const length=last-first+1
      const part=await bucket.get(file.key,{range:{offset:first,length}})
      headers.set('Content-Range','bytes '+first+'-'+last+'/'+size)
      headers.set('Content-Length',String(length))
      return new Response(part.body,{status:206,headers})
    }
  }
  headers.set('Content-Length',String(size))
  return new Response(head?null:(item.body??(await bucket.get(file.key)).body),{headers})
}

export default {
  async fetch(request,env,ctx){
    const url=new URL(request.url),path=url.pathname,bucket=env.RELEASES
    if(path.startsWith('/_publish/'))return publish(request,bucket)
    if(!['GET','HEAD'].includes(request.method))return absent()
    const alias=root.get(path)
    if(alias){
      const entry=alias==='entry'&&request.method==='GET'
        ?await bucket.get('current'):await bucket.head('current')
      // During initial provisioning the approved static cut remains live.
      if(!entry)return env.ASSETS.fetch(request)
      return read(request,bucket,asset(entry.customMetadata[alias]),alias==='entry'?entry:null,true)
    }
    const file=asset(path)
    // Keep old, already-open players and their original soundtrack working.
    if(!file)return original.fetch(request,env)
    const cacheable=request.method==='GET'&&!timed(file)&&file.name!=='index.html'&&
      !request.headers.has('if-none-match')
    url.search=''
    if(cacheable){
      const hit=await caches.default.match(url.href)
      if(hit)return hit
    }
    const response=await read(request,bucket,file,null,false)
    if(cacheable&&response.status===200)ctx.waitUntil(caches.default.put(url.href,response.clone()))
    return response
  }
}
