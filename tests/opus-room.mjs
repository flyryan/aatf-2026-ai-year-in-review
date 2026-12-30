import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {build} from 'vite'
import {beats,buildings,poem,reply,said,tools,words} from '../src/breakdown/copy.ts'
import {room} from '../src/breakdown/files.ts'
import {story} from '../src/breakdown/story.ts'
import {filmFiles} from '../tools/film-files.mjs'
import {asset} from '../worker/paths.mjs'
import sonnet from '../art/opus/sonnet.json' with {type:'json'}

const read=file=>readFileSync(file,'utf8')
const page=read('december.html'),panel=read('src/breakdown/panel.html'),style=read('src/breakdown/panel.css')
const desk=read('src/breakdown/open.ts'),entry=read('src/breakdown/enter.ts')
const text=html=>html.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim()

test('December offers the companion beside Astra’s in the bar and in Sources',()=>{
  const both=page.match(/<button data-(?:listen|town)[\s\S]*?<\/button>/g).map(text)
  assert.deepEqual(both,['How Astra scored its film','How Claude built its town',
    'How Astra scored its filmHear each part on its own','How Claude built its townFold it, read it, add a line'])
  const dialog=page.match(/<dialog id="town"[\s\S]*?<\/dialog>/)[0]
  assert.match(dialog,/aria-label="How Claude built its town"/)
  // Until the room arrives, the page's own Close button and status line are all there is.
  assert.match(dialog,/<button aria-label="Close">/)
  assert.match(dialog,/role="status"/)
})

test('Nothing of the room is fetched until somebody asks for it',()=>{
  const eager=[...entry.matchAll(/^import (?!type\b).*'(.+)'$/gm)].map(m=>m[1])
  assert.deepEqual(eager,['./enter.css'])
  const files=readdirSync('src',{recursive:true}).filter(f=>/\.ts$/.test(f)&&!f.startsWith('breakdown'))
  // The film's own page and the end of its credits have a door to it. The door
  // loads nothing by itself, and it is all that they may import.
  const doors=Object.fromEntries(files.map(f=>[f,[...read(join('src',f)).matchAll(/['"][^'"]*breakdown\/([^'"]*)['"]/g)].map(m=>m[1])]).filter(([,all])=>all.length))
  // The credits show the room at work, so they borrow its paper camera and its folding. Both
  // are plain geometry: no panel, no picture and no text of the room comes along with them.
  assert.deepEqual(doors,{'december/player.ts':['enter.ts'],'ending/after/index.ts':['enter.ts'],'ending/films/gear.ts':['set.ts'],'ending/films/town.ts':['sheets/fold.ts','sheets/skin.ts']})
  for(const f of ['set.ts','sheets/fold.ts','sheets/net.ts','sheets/skin.ts','sheets/page.ts'])
    assert.doesNotMatch(read('src/breakdown/'+f),/opus\/room|panel\.|open\.ts|import\(|fetch\(/,f)
})

test('The builds carry every file in the folder and no others',()=>{
  const folder=readdirSync('public/opus/room').filter(f=>!f.startsWith('.')).sort()
  assert.deepEqual([...room].sort(),folder)
  for(const {image} of story)assert.ok(room.includes(image.replace('opus/room/','')),image)
  // An offline copy holds all of this as base64, opened or not.
  const total=folder.reduce((n,f)=>n+statSync('public/opus/room/'+f).size,0)
  assert.ok(total<3*1024*1024,'The room has grown to '+total)
})

test('The hosted film gives the room addresses its server already allows',t=>{
  const root=mkdtempSync(join(tmpdir(),'film-room-'))
  t.after(()=>rmSync(root,{force:true,recursive:true}))
  const put=name=>{mkdirSync(dirname(join(root,name)),{recursive:true});writeFileSync(join(root,name),name)}
  const names=room.map(f=>'opus/room/'+f),stage=more=>{
    const cels=Object.fromEntries([...names,...more].map(n=>[n,[createHash('sha256').update(n).digest('hex').slice(0,16),n.length]]))
    writeFileSync(join(root,'index.html'),`<meta name="film-cels" content='${JSON.stringify(cels)}'>
      <meta name="film-audio" content="./audio/test.m4a"><meta name="film-town" content="./assets/town-Ab_1-x.js"><meta name="film-rewind">
      <link rel="canonical" href="https://2026.aatf.ai/"><button aria-label="Play from August"></button>`)
  }
  for(const name of [...names,'brand/aatf.webp','cover.jpg','licenses.txt','robots.txt','audio/test.m4a','assets/town-Ab_1-x.js','opus/spare/a.webp','opus/notes.json'])put(name)
  stage([])
  const {files,release}=filmFiles(root),hosted=files.get(release.entry).toString()
  const cels=JSON.parse(hosted.match(/name="film-cels" content='([^']+)'/)[1])
  for(const name of names){
    const at=asset(cels[name][2])
    assert.equal(at.name,name.replace('opus/room/','opus/room-').replace('.json','.txt'))
    assert.equal(files.get(cels[name][2]).toString(),name)
  }
  assert.match(hosted,/name="film-town" content="\/film\/[a-f0-9]{64}\/assets\/town-Ab_1-x\.js"/)
  for(const stray of ['opus/spare/a.webp','opus/notes.json']){
    stage([stray])
    assert.throws(()=>filmFiles(root),/Invalid film path/,stray)
  }
})

// On the site the film's loader only notes where each picture is, and a scene
// asks for it later. The town has no scenes, so it must ask for its own, or it
// opens blank there and nowhere else.
test('The hosted town waits for every picture it draws',async t=>{
  const {output:[{code}]}=await build({configFile:false,logLevel:'error',build:{write:false,minify:false,target:'esnext',copyPublicDir:false,
    rollupOptions:{input:'src/breakdown/view.ts',preserveEntrySignatures:'strict',output:{format:'es',inlineDynamicImports:true}}}})
  const asked=[],meta={'film-audio':'a.m4a','film-cels':'{}'}
  class Image{src='';async decode(){asked.push(this.src.match(/([\w-]+)\.\w+$/)[1])}}
  const page={window:globalThis,location:{search:'',href:'https://film.test/'},Image,HTMLImageElement:Image,fetch:async()=>({ok:true,json:async()=>({lines:[],tiles:{}})}),
    document:{querySelector:q=>{const content=meta[q.match(/name="([^"]+)"/)?.[1]];return content?{content}:null},fonts:{load:async()=>[]},createElement:()=>({getContext:()=>null,style:{}})}}
  const was=Object.keys(page).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])
  t.after(()=>{for(const [k,d] of was)d?Object.defineProperty(globalThis,k,d):delete globalThis[k]})
  for(const [k,value] of Object.entries(page))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true})
  const {open}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
  // There is no graphics card here, so it stops where it would start to draw.
  await assert.rejects(open({getContext:()=>({})},{url:p=>p}))
  const names=(file,...found)=>found.flatMap(r=>[...read('src/opus/'+file).matchAll(r)].map(m=>m[1]))
  const drawn=new Set([...names('stage.ts',/(?:own|atlas)\('([\w-]+)'\)/g,/\bart\.(\w+)/g),...names('room.ts',/\ba\.(\w+)/g,/\bart\.(\w+)/g),...names('bust.ts',/\ba\['([\w-]+)'\]/g),
    ...read('src/opus/film.ts').match(/^const cels=\[(.+)\]$/m)[1].match(/\w+/g)])
  drawn.delete('ts')
  assert.ok(drawn.size>=19,'Only found '+[...drawn])
  assert.deepEqual([...drawn].filter(k=>!asked.includes(k)),[])
})

test('The poem on the sheet is the poem in the film, with twelve words to fold',()=>{
  assert.equal(poem.length,14)
  poem.forEach((line,i)=>assert.equal(line.words.map(w=>w.text+w.tail).join(' '),sonnet.lines[i].rows.flat().map(w=>w.text).join(' ')))
  const marked=poem.flatMap((l,i)=>l.words.filter(w=>w.id).map(w=>[w.id,i]))
  assert.deepEqual(marked.map(([id])=>id).sort(),[...words].sort())
  // Only what the person asked for can be taken back.
  for(const [id,i] of marked)assert.equal(poem[i].voice,'you',id)
  const all=poem.flatMap(l=>l.words)
  all.forEach((w,i)=>{
    assert.ok(w.to>w.from&&w.to<=beats,w.text)
    if(i)assert.ok(w.from>=all[i-1].to,w.text+' starts before the last word ends')
  })
})

test('Every switch says what happened, and every tool explains itself in a line',()=>{
  const lines=Object.values(said).flat()
  assert.equal(new Set(lines).size,words.length*2)
  for(const line of lines)assert.match(line,/^[A-Z].*\.$/)
  assert.deepEqual(tools.map(t=>t.name),['Build','Read','Set','Fold'])
  for(const {help} of tools)assert.ok(help.length<=42&&/^[A-Z].*\.$/.test(help),help)
  assert.equal(new Set(Object.values(buildings)).size,9)
  assert.equal(reply('  ',[]),'')
  assert.equal(reply('hello',[]),'Stays on the page as handwriting.')
  assert.equal(reply('a train',['train']),'Folds up: train.')
  assert.equal(reply('trains, an owl, more Trains',['trains','owl','Trains']),'Folds up: trains and owl.')
  assert.equal(reply('x',['cat','dog','kite']),'Folds up: cat, dog and kite.')
})

test('The copy is plain, and the heading keeps to the brief Claude was given',()=>{
  assert.match(panel,/<h2 id="stages-title">Given six hours<\/h2>/)
  assert.match(panel,/<h1>How Claude built its town<\/h1>/)
  const shown=[text(panel),...tools.map(t=>t.help),...Object.values(said).flat(),...story.flatMap(s=>[s.title,s.text])]
  for(const line of shown){
    assert.doesNotMatch(line,/[—!]|\p{Extended_Pictographic}/u,line)
    assert.doesNotMatch(line,/\b(simply|seamless|magical|stunning|delight|journey|unleash|just)\b/i,line)
  }
})

test('What a person types stays in the page',()=>{
  assert.match(panel,/Nothing you type is sent or saved\./)
  assert.doesNotMatch(panel,/<form/)
  for(const file of readdirSync('src/breakdown',{recursive:true}).filter(f=>/\.ts$/.test(f)&&!['who.ts','sound.ts'].includes(f)))
    assert.doesNotMatch(read(join('src/breakdown',file)),/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie/,file)
})

test('The site’s policy allows everything the room puts in the page',()=>{
  for(const [name,markup] of [['panel',panel],['desk',desk]])assert.doesNotMatch(markup,/<style|\sstyle="|\son\w+="|(?:data|blob):/,name)
  assert.doesNotMatch(style,/url\(|@import/)
  assert.doesNotMatch(panel,/(?:src|href)="(?!#)/)
})

test('Every control has a name and every icon and id exists',()=>{
  const ids=[...panel.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,ids.length)
  const wanted=[...desk.matchAll(/\b(?:find(?:<\w+>)?|button|input)\('([\w-]+)'\)/g)].map(m=>m[1])
  assert.ok(wanted.length>25)
  for(const id of wanted)assert.ok(ids.includes(id),id)
  for(const [,refs] of panel.matchAll(/aria-(?:labelledby|describedby|controls)="([^"]+)"/g))for(const id of refs.split(' '))assert.ok(ids.includes(id),id)
  for(const [,id] of panel.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(id),id)
  for(const {id} of tools)assert.ok(ids.includes('i-'+id),id)
  // The grip and the sound button are named by the script as their state changes.
  for(const [whole,attrs] of panel.matchAll(/<button([^>]*)>[\s\S]*?<\/button>/g))
    assert.ok(text(whole)||/aria-label="/.test(attrs)||/id="(grip|sound)"/.test(attrs),whole)
  assert.match(panel,/role="status"/)
  assert.match(desk,/aria-pressed/)
})

test('No type is under 13px, and reduced motion stops every transition',()=>{
  const sizes=[...style.matchAll(/(?:font-size:|font:[^;{}]*?)(?:clamp\()?(\d+(?:\.\d+)?)px/g)].map(m=>Number(m[1]))
  assert.ok(sizes.length>20)
  assert.ok(Math.min(...sizes)>=13,'Smallest type is '+Math.min(...sizes))
  assert.match(style,/@media\(prefers-reduced-motion:reduce\)\{\*\{transition:none!important\}\}/)
})
