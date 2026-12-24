// The built site on this machine, exactly as 2026.aatf.ai serves it: the same
// addresses, the same rules for content, the Worker's own code. Nothing leaves
// the machine.   node tools/ending/hosted.mjs [port]
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {Readable} from 'node:stream'
import {filmFiles} from '../film-files.mjs'
import film from '../../worker/film.mjs'

export async function hosted(port=0,root){
  const {files,release}=filmFiles(root),custom={...release,commit:'local'}
  globalThis.caches??={};globalThis.caches.default??={match:async()=>undefined,put:async()=>{}}
  const item=(key,range)=>{
    const path=key==='current'?release.entry:'/'+key,bytes=files.get(path)
    if(!bytes)return null
    const part=range?bytes.subarray(range.offset,range.offset+range.length):bytes
    return {size:bytes.length,httpEtag:'"'+createHash('sha256').update(path).digest('hex').slice(0,16)+'"',customMetadata:custom,get body(){return new Blob([part]).stream()}}
  }
  const bucket={get:async(key,o)=>item(key,o?.range),head:async key=>item(key)}
  const server=createServer(async(req,res)=>{
    try{
      const reply=await film.fetch(new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers}),{RELEASES:bucket,ASSETS:{fetch:async()=>new Response(null,{status:404})}},{waitUntil(){}})
      res.writeHead(reply.status,Object.fromEntries(reply.headers))
      if(reply.body)Readable.fromWeb(reply.body).on('error',()=>res.destroy()).pipe(res);else res.end()
    }catch(e){res.writeHead(500);res.end(String(e))}
  })
  await new Promise(go=>server.listen(port,'127.0.0.1',go))
  return {url:'http://127.0.0.1:'+server.address().port+'/',files,release,close:()=>{server.closeAllConnections();return new Promise(go=>server.close(go))}}
}
if(import.meta.main){
  const {url,files}=await hosted(Number(process.argv[2]??0))
  console.log(url,files.size+' files')
}
