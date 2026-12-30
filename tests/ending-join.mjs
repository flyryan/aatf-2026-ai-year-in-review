import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {duration,alone,ends,stations,lasts,landing} from '../src/ending/timing.ts'
import {length as december} from '../src/december/timing.ts'
import {files,later,carried,fits} from '../src/ending/files.ts'
import {filmFiles} from '../tools/film-files.mjs'
import {lead} from '../tools/previously-film.mjs'
import film from '../worker/film.mjs'
import says from '../src/ending/says.json' with {type:'json'}
import {says as landingSays} from '../src/ending/landing/times.ts'
import release from '../src/ending/release.json' with {type:'json'}

const page=ends=>{
  const code="import('./tools/previously-film.mjs').then(async m=>{const {readFileSync}=await import('node:fs');console.log(JSON.stringify([m.releasePage(readFileSync('december.html','utf8')),m.sound(),m.extra]))})"
  return JSON.parse(execFileSync(process.execPath,['--experimental-strip-types','--no-warnings','-e',code],{env:{...process.env,FILM_ENDS:ends}}))
}
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')

test('one word decides where the released film ends, and its clock follows',()=>{
  assert.ok(release.ends in ends)
  for(const [end,more] of Object.entries({december:0,landing:alone,credits:duration})){
    const [html,sound,extra]=page(end),length=december+lead+more
    assert.equal(extra,more)
    assert.ok(Math.abs(Number(html.match(/id="position"[^>]+max="([\d.]+)"/)[1])-length)<1e-6)
    assert.ok(html.includes(' / '+clock(length)),clock(length))
    assert.equal(html.match(/name="film-ends" content="(\w+)"/)?.[1],more?end:undefined)
    assert.equal(sound,{december:'december/review.m4a',landing:'ending/landing.m4a',credits:'ending/review.m4a'}[end])
  }
})

test('each sound is as long as the film it belongs to',()=>{
  const length=file=>{
    const b=readFileSync(file),i=b.indexOf('mvhd')
    assert.equal(b[i+4],0)
    return b.readUInt32BE(i+20)/b.readUInt32BE(i+16)
  }
  // A sound that no release needs yet may be missing.
  for(const [name,end] of [['landing','landing'],['review','credits']])if(release.ends===end||existsSync('public/ending/'+name+'.m4a'))
    assert.ok(Math.abs(length('public/ending/'+name+'.m4a')-december-ends[end])<.025,name+' lasts '+length('public/ending/'+name+'.m4a'))
})

test('the release carries every file of the ending, and none that nobody asks for',()=>{
  const all=carried('credits'),there=readdirSync('public/ending',{recursive:true}).map(f=>'ending/'+f).filter(f=>statSync('public/'+f).isFile()&&!/\.m4a$|\.DS_Store$/.test(f))
  assert.deepEqual([...all].sort(),there.sort())
  assert.deepEqual(carried('landing'),files.landing)
  assert.deepEqual(carried('december'),[])
  // On every shape of screen each picture comes once, and the other shapes wait.
  for(const [aspect,kind] of [[16/9,'wide'],[.75,'tall'],[.46,'tall']]){
    const come=[...files.open,...files.dawn].filter(f=>fits(f,aspect))
    assert.ok(come.every(f=>!/open\/(wide|tall)-/.test(f)||f.includes('open/'+kind+'-')))
    assert.deepEqual(come.filter(f=>files.dawn.includes(f)),files.dawn.filter(f=>!/dawn\/(wide|tall)/.test(f)||f.includes('dawn/'+kind)))
    assert.equal(come.filter(f=>f.includes('dawn/'+kind)).length,7)
  }
  assert.ok(later.every(f=>f.startsWith('ending/films/')))
})

test('the words for a screen reader are there for every part, in order',()=>{
  assert.deepEqual(Object.keys(says),['landing',...stations.map(([id])=>id)])
  assert.deepEqual(says.landing,landingSays,'The landing has new words: node tools/ending/says.mjs')
  for(const [id,lines] of Object.entries(says)){
    assert.ok(lines.length,id+' says nothing: node tools/ending/says.mjs')
    lines.forEach(([t,text],i)=>assert.ok(t>=(i?lines[i-1][0]:-2)&&t<(id==='landing'?landing:lasts[id])&&text.length>8,id+' '+t))
  }
})

test('the server that is already there hands out every file of the ending',async t=>{
  const root=mkdtempSync(join(tmpdir(),'film-ending-'))
  t.after(()=>rmSync(root,{force:true,recursive:true}))
  const put=(name,text)=>{mkdirSync(dirname(join(root,name)),{recursive:true});writeFileSync(join(root,name),text)}
  const all=carried('credits'),cels=Object.fromEntries(all.map(f=>[f,[createHash('sha256').update(f).digest('hex').slice(0,16),f.length]]))
  for(const f of [...all,'brand/aatf.webp','cover.jpg','licenses.txt','robots.txt','audio/test.m4a'])put(f,f)
  put('assets/december-a_1.js','export const a=1');put('assets/ending-b2.js','import{a}from"./december-a_1.js";export const b=a');put('assets/ending-c3.css','#after{color:red}')
  put('index.html',`<meta name="film-cels" content='${JSON.stringify(cels)}'><meta name="film-audio" content="./audio/test.m4a"><meta name="film-rewind">
    <meta name="film-ending" content="./assets/ending-b2.js"><meta name="film-ending-style" content="./assets/ending-c3.css"><script type="module" crossorigin src="./assets/december-a_1.js"></script>
    <link rel="canonical" href="https://2026.aatf.ai/"><button aria-label="Play from August"></button>`)
  const {files:sent,release}=filmFiles(root),html=sent.get(release.entry).toString()
  const hosted=JSON.parse(html.match(/name="film-cels" content='([^']+)'/)[1])
  const bucket={head:async key=>sent.has('/'+key)?{size:sent.get('/'+key).length,httpEtag:'"x"'}:null}
  for(const name of all){
    const path=hosted[name][2],reply=await film.fetch(new Request('https://2026.aatf.ai'+path,{method:'HEAD'}),{RELEASES:bucket},{})
    assert.equal(reply.status,200,name)
    assert.equal(sent.get(path).toString(),name)
  }
  // The film's script has one address, wherever it is asked for.
  const address=html.match(/src="([^"]*december-a_1\.js)"/)[1],script=sent.get(html.match(/film-ending" content="([^"]+)"/)[1]).toString()
  assert.ok(script.includes('from"'+address+'"'),script)
})

test('no part of the ending asks for a file or a picture the hosted page can’t give',()=>{
  // Its files have an address of their own there, and the server's rules refuse
  // pictures that a page makes up itself.
  for(const name of readdirSync('src/ending',{recursive:true}).filter(f=>f.endsWith('.ts'))){
    const code=readFileSync('src/ending/'+name,'utf8')
    assert.doesNotMatch(code,/fetch\(\s*['"`]/,name)
    assert.doesNotMatch(code,/\.src\s*=\s*['"`](?!data:,)/,name)
    assert.doesNotMatch(code,/createObjectURL/,name)
  }
  for(const name of ['trendai','openai','anthropic'])assert.ok(existsSync('public/ending/names/'+name+'.svg'))
})
