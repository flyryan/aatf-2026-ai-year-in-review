// Workers Static Assets returns the entire file for Range requests. Serve
// the soundtrack in browser-requested spans so WebKit and Chrome can seek.
// Every other matching asset bypasses this module.
export function byteRange(value,size){
  const match=/^bytes=(\d*)-(\d*)$/i.exec(value?.trim())
  if(!match||(!match[1]&&!match[2]))return null
  const first=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
  const last=match[1]&&match[2]?Math.min(Number(match[2]),size-1):size-1
  if(first>last||first>=size)return false
  return [first,last]
}

// Forward only the requested bytes and cancel the upstream read at the
// end of the range. A seek near the end never buffers a whole copy in RAM.
async function copy(source,writer,first,last){
  try{
    let offset=0
    for await(const block of source){
      const end=offset+block.byteLength
      if(end>first)await writer.write(block.subarray(Math.max(0,first-offset),last-offset+1))
      if(end>last)break
      offset=end
    }
    await writer.close()
  }catch(error){
    // Seeking again may already have cancelled the downstream stream.
    await writer.abort(error).catch(()=>{})
  }
}

export default {
  async fetch(request,env){
    const url=new URL(request.url)
    // The internal static binding can omit Content-Length. Use the exact
    // byte count recorded in the real asset name at build time in that case.
    const score=/^\/audio\/score-[0-9a-f]{16}-(\d+)\.m4a$/.exec(url.pathname)
    // All non-audio assets are served directly by Cloudflare. Unmatched
    // paths can still reach the script and need an ordinary 404.
    if(!score||!['GET','HEAD'].includes(request.method)){
      return new Response(null,{status:404,headers:{'X-Robots-Tag':'noindex, nofollow'}})
    }
    const incoming=new Headers()
    for(const key of ['if-none-match','if-modified-since']){
      const value=request.headers.get(key)
      if(value)incoming.set(key,value)
    }
    url.search=''
    const asset=await env.ASSETS.fetch(new Request(url,{method:request.method,headers:incoming}))
    if(asset.status!==200)return asset
    const headers=new Headers(asset.headers)
    headers.set('Content-Type','audio/mp4')
    headers.set('Accept-Ranges','bytes')
    const size=Number(headers.get('Content-Length')||score[1])
    const tag=request.headers.get('if-range')
    const range=request.method==='GET'&&size>0&&(!tag||tag===headers.get('etag'))
      ?byteRange(request.headers.get('range'),size):null
    if(range===null)return new Response(asset.body,{headers})
    if(!range){
      await asset.body.cancel()
      headers.set('Content-Range','bytes */'+size)
      headers.delete('Content-Length')
      return new Response(null,{status:416,headers})
    }
    // Chrome reads the media in bursts, leaving a single open-ended
    // response idle for minutes. Finish each such request within two
    // read-aheads. Upon cache revalidation Chrome supplies the actual
    // length, so include a range to EOF, preserving suffixes and seeks.
    const [first,requested]=range
    const last=requested===size-1&&/^bytes=\d+-\d*$/i.test(request.headers.get('range')?.trim())
      ?Math.min(first+4*1024*1024-1,requested):requested
    headers.set('Content-Range','bytes '+first+'-'+last+'/'+size)
    headers.set('Content-Length',String(last-first+1))
    if(first===0&&last===size-1)return new Response(asset.body,{status:206,headers})
    const {readable,writable}=new FixedLengthStream(last-first+1)
    void copy(asset.body,writable.getWriter(),first,last)
    return new Response(readable,{status:206,headers})
  }
}
