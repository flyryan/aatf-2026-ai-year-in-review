import original,{byteRange} from './score.mjs'
import {publish} from './publish.mjs'
import {asset,packedPage} from './paths.mjs'

const root=new Map([['/','entry'],['/index.html','entry'],['/cover.jpg','cover'],['/licenses.txt','licenses'],['/robots.txt','robots']])
const safe={
  'X-Robots-Tag':'noindex, nofollow, noarchive, noimageindex',
  'Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; media-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
}
// Search engines may list the film and show its cover. The single files behind it stay out of the results.
const listed=new Set(['index.html','cover.jpg','robots.txt'])
const absent=()=>new Response(null,{status:404,headers:safe})

const timed=file=>file.type==='audio/mp4'||file.type==='video/mp4'

async function read(request,bucket,file,entry,alias){
  const media=timed(file),head=request.method==='HEAD'
  const range=media&&!head&&request.headers.get('range')
  // A seek starts at the requested byte in R2, even near the film's end.
  const item=entry||(head||range?await bucket.head(file.key):await bucket.get(file.key))
  if(!item)return absent()
  const headers=new Headers(safe)
  if(listed.has(file.name))headers.delete('X-Robots-Tag')
  headers.set('Content-Type',file.type)
  headers.set('ETag',item.httpEtag)
  // Preserve the same HTML policy as the original static build. Edge
  // script injection breaks both the CSP and the staged page comparison.
  headers.set('Cache-Control',alias||file.name==='index.html'?'public, no-transform, max-age=0, must-revalidate':
    'public, max-age=31536000, immutable'+(media||file.type.startsWith('image/')||file.name===packedPage?', no-transform':''))
  if(entry)headers.set('X-Review-Commit',entry.customMetadata.commit)
  if(media)headers.set('Accept-Ranges','bytes')
  if(request.headers.get('if-none-match')?.replace(/^W\//,'')===item.httpEtag){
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

// A file at its own content's address never changes, so the edge may keep it.
async function lasting(request,bucket,file,ctx){
  const url=new URL(request.url)
  url.search=''
  const cacheable=request.method==='GET'&&!timed(file)&&file.name!=='index.html'&&
    !request.headers.has('if-none-match')
  if(cacheable){
    const hit=await caches.default.match(url.href)
    if(hit){
      if(!listed.has(file.name))return hit
      // A cover kept before the film was opened to search engines still says noindex.
      const open=new Response(hit.body,hit)
      open.headers.delete('X-Robots-Tag')
      return open
    }
  }
  const response=await read(request,bucket,file,null,false)
  if(cacheable&&response.status===200)ctx.waitUntil(caches.default.put(url.href,response.clone()))
  return response
}

// The edge puts an Accept-Encoding of its own into the request and keeps what
// the browser said under cf.
function takesBrotli(request){
  const takes=(request.cf?request.cf.clientAcceptEncoding:request.headers.get('accept-encoding'))??''
  return takes.toLowerCase().split(',').some(s=>/^\s*br\s*(;|$)/.test(s)&&!/;\s*q=0(\.0*)?\s*$/.test(s))
}

// The page forbids the edge to touch it, so the edge doesn't compress it either.
// The release brings it packed as well, and names both in one step. Whoever can't
// unpack it gets the plain page, and so does everybody if there is no other.
async function front(request,bucket,entry,ctx){
  const {entry:page,packed}=entry.customMetadata,plain=await read(request,bucket,asset(page),entry,true)
  plain.headers.set('Vary','Accept-Encoding')
  const file=packed&&takesBrotli(request)?asset(packed):undefined
  if(!file)return plain
  // The same page in other bytes on the line: a weak tag says so.
  const tag='W/'+plain.headers.get('ETag')
  if(plain.status!==200){plain.headers.set('ETag',tag);return plain}
  const from=new Request(new URL(packed,request.url),{method:request.method})
  const part=await lasting(from,bucket,file,ctx).catch(()=>undefined)
  if(part?.status!==200)return plain
  await plain.body?.cancel()
  const headers=new Headers(plain.headers),size=part.headers.get('Content-Length')
  headers.set('ETag',tag)
  headers.set('Content-Encoding','br')
  if(size)headers.set('Content-Length',size)
  else headers.delete('Content-Length')
  return new Response(part.body,{headers,encodeBody:'manual'})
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
      if(alias==='entry')return front(request,bucket,entry,ctx)
      return read(request,bucket,asset(entry.customMetadata[alias]),null,true)
    }
    const file=asset(path)
    // Keep old, already-open players and their original soundtrack working.
    if(!file)return original.fetch(request,env)
    return lasting(request,bucket,file,ctx)
  }
}
