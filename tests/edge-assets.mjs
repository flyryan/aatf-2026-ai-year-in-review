import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,truncateSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {edgeAssets} from '../tools/edge-assets.mjs'
import {filmFiles} from '../tools/film-files.mjs'
import {asset} from '../worker/paths.mjs'

const MiB=1024*1024
function site(t,files){
  const root=mkdtempSync(join(tmpdir(),'film-assets-'))
  t.after(()=>rmSync(root,{force:true,recursive:true}))
  for(const [name,size] of Object.entries(files)){
    mkdirSync(dirname(join(root,name)),{recursive:true})
    writeFileSync(join(root,name),name);truncateSync(join(root,name),size)
  }
  return root
}

test('every file that goes along with the Worker is small enough for Cloudflare, or the build stops',t=>{
  // The film's sound is above the limit and stays behind.
  const fine=site(t,{'audio/score-1.m4a':37*MiB,'november/workshop/bench.webp':25*MiB,'assets/december-a.js':100})
  edgeAssets(fine)
  assert.equal(readFileSync(join(fine,'.assetsignore'),'utf8'),'/audio/\n')
  // Building over an older site changes nothing.
  edgeAssets(fine)
  const large=site(t,{'audio/score-1.m4a':37*MiB,'november/workshop/bench.webp':25*MiB+1,'riemann/audio/talk.mp4':26*MiB,'assets/december-a.js':100})
  assert.throws(()=>edgeAssets(large),e=>/25 MiB/.test(e.message)&&e.message.includes('bench.webp')&&e.message.includes('talk.mp4')&&!e.message.includes('score-1'))
})

test('the list of what stays behind is no part of a release',t=>{
  const root=site(t,{'brand/aatf.webp':10,'cover.jpg':10,'licenses.txt':10,'robots.txt':10,'audio/score.m4a':10})
  writeFileSync(join(root,'index.html'),`<meta name="film-cels" content='{}'><meta name="film-audio" content="./audio/score.m4a"><meta name="film-rewind">
    <link rel="canonical" href="https://2026.aatf.ai/"><button aria-label="Play from August"></button>`)
  edgeAssets(root)
  const names=[...filmFiles(root).files.keys()].map(path=>asset(path).name)
  assert.ok(names.includes('audio/score.m4a'))
  assert.ok(!names.some(name=>name.includes('assetsignore')))
  assert.equal(asset('/film/'+'a'.repeat(64)+'/.assetsignore'),undefined)
})

// wrangler looks for the list at the top of the folder that goes along.
test('the list lies where wrangler reads it',()=>{
  const config=readFileSync('wrangler.opening.jsonc','utf8'),build=readFileSync('tools/overture-site.mjs','utf8')
  assert.equal(JSON.parse(config).assets.directory,'./working/overture/site')
  assert.match(build,/if\(site!=='working\/overture\/site'\)\{[\s\S]+\n\}\nelse edgeAssets\(site\)/)
})
