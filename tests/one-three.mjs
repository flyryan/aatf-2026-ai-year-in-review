import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {resolveConfig} from 'vite'

// A part of three.js that the development server only finds during a visit gives the scenes after it
// a second three.js. Two panes of the ending were drawn empty like that.
test('the development server knows every part of three.js before a page opens',async()=>{
  const used=new Set()
  for(const file of readdirSync('src',{recursive:true}))if(/\.(ts|js|mjs)$/.test(file))
    for(const [,part] of readFileSync('src/'+file,'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](three(?:\/[^'"]+)?)['"]/g))used.add(part)
  assert.ok(used.size>1)
  // As the drawing tools start it.
  const {optimizeDeps}=await resolveConfig({optimizeDeps:{entries:['december.html']},logLevel:'error'},'serve')
  assert.deepEqual([...optimizeDeps.include??[]].sort(),[...used].sort(),'Bring the list in vite.config.ts up to date')
})
test('a test that opens no page has nothing bundled for it',async()=>{
  const {optimizeDeps}=await resolveConfig({optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'},'serve')
  assert.deepEqual(optimizeDeps.include,[])
})
test('a tool stops when a second three.js is asked for, and a page that reloads doesn’t',async()=>{
  const {plugins}=await resolveConfig({logLevel:'error'},'serve'),{configureServer}=plugins.find(p=>p.name==='one-three')
  const {exit}=process,{error}=console
  const stops=(hmr,urls)=>{
    let ask,stopped=0
    configureServer({config:{server:{hmr}},middlewares:{use(f){ask=f}}})
    process.exit=()=>{stopped++};console.error=()=>{}
    try{for(const url of urls)ask?.({url},{},()=>{})}finally{process.exit=exit;console.error=error}
    return stopped
  }
  const a='/node_modules/.vite/deps/three.js?v=5b759029',b='/node_modules/.vite-ending/deps/three.js?v=e56226fd'
  assert.equal(stops(false,[a,'/src/ending/index.ts',a]),0)
  assert.equal(stops(false,[a,b]),1)
  assert.equal(stops(undefined,[a,b]),0)
})
