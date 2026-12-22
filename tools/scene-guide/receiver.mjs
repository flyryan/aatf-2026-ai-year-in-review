// Optional, local-only handoff for the file:// reviewer. Never included in
// the site build. A request can only update a single guide's private notes.
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {merge} from './notes.mjs'

export function project(name,folder=resolve('working/feedback')){
  if(!/^[a-z0-9-]{1,48}$/.test(name))throw Error('Invalid guide name')
  mkdirSync(folder,{recursive:true,mode:0o700})
  const path=join(folder,name+'.json'), keyFile=join(folder,name+'.key')
  try{writeFileSync(keyFile,randomBytes(32).toString('hex'),{flag:'wx',mode:0o600})}
  catch(e){if(e.code!=='EEXIST')throw e}
  const key=readFileSync(keyFile,'utf8')
  if(!/^[0-9a-f]{64}$/.test(key))throw Error('Invalid local key')
  // Keep the earlier guides on their original endpoint. The December
  // reviewer can stay open beside November without sharing a listener.
  const port=name==='december'?48327:48326
  return {path,key,url:'/'+name,port}
}

export function receiver({path,key,url}){
  return createServer(async(req,res)=>{
    const done=(code,body='')=>{res.writeHead(code);res.end(body)}
    if(req.headers.host!=='127.0.0.1:'+req.socket.localPort||
       req.headers.origin!=='null'||req.url!==url)return done(403)
    res.setHeader('Access-Control-Allow-Origin','null')
    res.setHeader('Cache-Control','no-store')
    if(req.method==='OPTIONS'){
      res.setHeader('Access-Control-Allow-Methods','POST')
      res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Guide-Key')
      res.setHeader('Access-Control-Allow-Private-Network','true')
      return done(204)
    }
    if(req.method!=='POST'||req.headers['x-guide-key']!==key||
       req.headers['content-type']!=='application/json')return done(403)
    let incoming
    try{
      const data=[]
      let bytes=0
      for await(const chunk of req){
        bytes+=chunk.length
        if(bytes>4*1024*1024)return done(413)
        data.push(chunk)
      }
      const parsed=JSON.parse(Buffer.concat(data))
      if(!Array.isArray(parsed))return done(400)
      incoming=merge(parsed)
    }catch{return done(400)}
    try{
      // Read, merge and rename synchronously so concurrent tabs cannot
      // overwrite each other's writes or leave a partially written file.
      let previous=[]
      try{previous=JSON.parse(readFileSync(path,'utf8'))}
      catch(e){if(e.code!=='ENOENT')throw e}
      const rows=merge(previous,incoming)
      if(JSON.stringify(rows)!==JSON.stringify(previous)){
        writeFileSync(path+'.tmp',JSON.stringify(rows,null,2)+'\n',{mode:0o600})
        renameSync(path+'.tmp',path)
      }
      res.setHeader('Content-Type','application/json')
      done(200,JSON.stringify(rows))
    }catch{done(500)}
  })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const target=project(process.argv[2]??'october')
  receiver(target).listen(target.port,'127.0.0.1',()=>console.log('Saving review notes to',target.path))
}
