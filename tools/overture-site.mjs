// Only stage the selected player and its media. The default Vite build,
// public directory and research archive also contain other projects.
import {cels as juneCels} from '../src/june/art.ts'
import {names as julyCels,next as afterJuly} from '../src/july/art.ts'
import {names as augustCels,common as throughAugust} from '../src/august/art.ts'
import {cels as octoberCels,observatory} from '../src/october/art.ts'
import {site,featureDir,filmFile,master,filmCover,pages,iso,lead,novemberMedia,credit,typefaces,extra,last} from './previously-film.mjs'
import {pieces} from './ending/apart.mjs'
import {carried} from '../src/ending/files.ts'
import {soon} from './soon.mjs'
import {transformWithEsbuild} from 'vite'
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { assets } from '../src/overture/paint.ts'
import { served } from './film-files.mjs'
import { filmType } from '../worker/paths.mjs'
import { edgeAssets } from './edge-assets.mjs'

const editions=['opening','january','february','march','april','may','june','july','august','september','october','november','december']
const cut=editions.findLast(k=>process.argv.includes('--'+k))||'opening'
const included=editions.slice(1,editions.indexOf(cut)+1)
const review=cut!=='opening'
const name=cut[0].toUpperCase()+cut.slice(1)
const film=process.argv.includes('--film')
const cues=included.includes('october')?JSON.parse(readFileSync('art/'+cut+'/cues.json','utf8')):null
const seconds=cues?cues.start+cues.duration:{august:673,september:873}[cut]
// The film may run on into the landing and the credits.
const runsOn=film&&cut==='december'&&last!=='december'
const duration=seconds?iso(seconds+(film?lead:0)+(runsOn?extra:0)):
  {opening:'PT52S',march:'PT2M49S',april:'PT3M58S',may:'PT6M14S',june:'PT8M18S',july:'PT9M40S'}[cut]
const media=review?cut:'overture'
const bundle=film?join(featureDir,'release'):'working/'+media+'/release'
// Only clean these two disposable build paths. An in-progress cut can be
// served locally without replacing the currently approved release.
if(site!=='working/overture/site'&&site!=='working/'+media+'/site')throw Error('Unexpected REVIEW_OUTPUT')
const dest=name=>join(site,name)
const cels={}
const record=name=>{
  // A path that the server would turn down stops the build here, not the release.
  if(!filmType(served(name)))throw Error('The server has no place for '+name)
  const data=readFileSync(dest(name))
  cels[name]=[createHash('sha256').update(data).digest('hex').slice(0,16),data.length]
}
const copy=(from,name)=>{
  mkdirSync(dirname(dest(name)),{recursive:true})
  copyFileSync(join(from,name),dest(name))
  if(/\.(webp|avif|jpg|mp4)$/.test(name)&&!name.startsWith('brand/')){
    record(name)
  }
}
let html=readFileSync(join(bundle,cut+'.html'),'utf8')
const bundled=[...html.matchAll(/(?:src|href)="\.\/(assets\/[\w-]+\.(?:js|css))"/g)].map(m=>m[1])
if(bundled.length!==2 || !bundled.every(f=>f.startsWith('assets/'+cut+'-')) ||
   !html.includes('noindex,nofollow') || !html.includes(duration)) {
  throw new Error('Expected the unlisted '+cut+' build')
}
// The companion to Claude's film waits in a script of its own.
const town=included.includes('december')?readdirSync(join(bundle,'assets')).filter(f=>/^town-[\w-]+\.js$/.test(f)):[]
if(included.includes('december')&&town.length!==1)throw Error('Expected one script for the companion')
// And the controls beside Play and the scrubber.
const controls=included.includes('december')?readdirSync(join(bundle,'assets')).filter(f=>/^controls-[\w-]+\.js$/.test(f)):[]
if(included.includes('december')&&controls.length!==1)throw Error('Expected one script for the controls')
// And what draws a paused picture once more.
const drawing=included.includes('december')?readdirSync(join(bundle,'assets')).filter(f=>/^drawing-[\w-]+\.js$/.test(f)):[]
if(included.includes('december')&&drawing.length!==1)throw Error('Expected one script for the drawing')
if(film&&bundled.some(f=>readFileSync(join(bundle,f),'utf8').includes('Find a story')))throw Error('The film’s own script should have nothing of the controls in it')
// So does the ending, with its own stylesheet.
const rest=runsOn?pieces(join(bundle,'assets'),bundled.find(f=>f.endsWith('.js'))):undefined
if(film&&bundled.some(f=>readFileSync(join(bundle,f),'utf8').includes('Look around')))throw Error('The film’s own script should have nothing of the ending in it')
if(review&&!film)html=filmCover(html,included)
if(film){
  const names=[...html.matchAll(/aria-label="Play from (\w+)"/g)].map(m=>m[1].toLowerCase())
  if(!html.includes('name="film-rewind"')||names.join()!==included.join())throw Error('Check full release controls')
}
rmSync(site,{recursive:true,force:true})
for(const file of [...bundled,...[...town,...controls,...drawing].map(f=>'assets/'+f),...rest?Object.values(rest):[]])copy(bundle,file)
if(film)for(const file of pages)copy('public',file)
for(const file of [
  'brand/aatf.webp','brand/favicon.png','brand/icon.png','brand/square.jpg','brand/trendai.svg',
  'fonts/Gotham-Black.otf','fonts/Gotham-Bold.otf','fonts/work.woff2','fonts/jetbrains.woff2',
  // The crest is the brand's own file, above.
  ...assets.filter(name=>name!=='crest').map(name=>'overture/'+name+'.webp'),
])copy('public',file)
if(review){
  const chapters={
    january:['newsroom','terrain','meadow','trail','plaster','coast'],
    february:['workshop','machine','stamp','stage','case','postcard'],
    march:['window','crt','arms-rest','kitchen','cup','specs','room','cradle','board']
  }
  if(included.includes('april'))chapters.april=['nocturne','specimen','stock','walnut','writing','sky','office','printer','hall','arena','bat']
  if(included.includes('may'))chapters.may=['workbench','portrait-bench','board','cheek','grasp','hall','memphis',
    'empty-keys','typing-room','print','study','nightdesk','teleprinter','bell','astronomy']
  if(included.includes('june'))chapters.june=juneCels
  if(included.includes('july'))chapters.july=julyCels
  if(included.includes('august'))chapters.august=included.includes('september')?throughAugust:augustCels
  else if(included.includes('july'))chapters.august=afterJuly
  const {feature,sets,cels:actors}=JSON.parse(readFileSync('art/september/layers.json','utf8'))
  if(included.includes('september'))chapters.september=[...feature,...sets,...actors]
  if(included.includes('october'))chapters.october=octoberCels
  if(included.includes('december')){
    const {paintings,late,strips,spares,listens,pages:sheets}=await import('../src/december/media.ts')
    chapters.december=paintings
    for(const [id,names] of Object.entries(late))chapters['december/'+id]=names
    chapters.astra=[...strips,...spares]
    chapters.opus=sheets
    const {room}=await import('../src/breakdown/files.ts')
    for(const file of room){
      copy('public','opus/room/'+file)
      if(!cels['opus/room/'+file])record('opus/room/'+file)
    }
    // The small pictures above the scrubber.
    for(const name of (await import('../src/overture/peek.ts')).files)copy('public',name)
    // Keep the two isolated performances lossless. FLAC packets in
    // an MP4 audio container fit the existing hosted audio path.
    mkdirSync(dest('astra'),{recursive:true})
    for(const stem of listens){
      const name='astra/'+stem.replace('.flac','.m4a')
      execFileSync('ffmpeg',['-v','error','-y','-i','public/astra/'+stem,
        '-c:a','copy','-strict','-2','-f','mp4','-movflags','faststart',dest(name)])
      record(name)
    }
  }
  if(included.includes('november')){
    for(const file of await novemberMedia(true))copy('public',file)
  }else if(included.includes('october'))chapters.riemann=observatory
  for(const [chapter,art] of Object.entries(chapters)){
    for(const name of art){
      copy('public',chapter+'/'+name+'.webp')
      if((chapter==='august'&&name!=='handset')||(chapter==='september'&&!feature.includes(name))||chapter==='october'||/^december\b/.test(chapter)||
        (chapter==='opus'&&existsSync('public/opus/'+name+'.avif')))copy('public',chapter+'/'+name+'.avif')
    }
  }
}
if(runsOn)for(const file of carried(last)){
  copy('public',file)
  if(!cels[file])record(file)
}
if(included.includes('october'))for(const name of typefaces)copy('public','fonts/'+name+'.woff2')
const licenses=['node_modules/three/LICENSE',...['work','jetbrains',...(included.includes('october')?typefaces:[])].map(name=>'public/fonts/'+name+'.txt')].map(file=>readFileSync(file,'utf8'))
if(included.includes('november'))licenses.push(credit(included.includes('december')))
// It unpacks the closing's files in browsers that can't. three.js brings it along, and @types/three its license.
if(included.includes('december'))licenses.push('fflate\n'+readFileSync('node_modules/fflate/LICENSE','utf8'))
writeFileSync(dest('licenses.txt'),licenses.join('\n'))

// The host serves byte ranges from the same fast-start M4A as the local
// proof. The browser can seek without downloading a full base64 script.
const score=readFileSync(film?master:'public/'+media+(included.includes('september')?'/review.m4a':'/score.m4a'))
if(score.indexOf('moov')<0||score.indexOf('moov')>score.indexOf('mdat'))throw Error('Expected fast-start score')
const scoreFile='audio/score-'+createHash('sha256').update(score).digest('hex').slice(0,16)+'-'+score.length+'.m4a'
mkdirSync(dirname(dest(scoreFile)),{recursive:true})
writeFileSync(dest(scoreFile),score)

// Capture the approved cover for links shared directly with viewers.
const browser=await chromium.launch({channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:1200,height:630},offline:true,reducedMotion:'reduce'})
  await page.goto(pathToFileURL(resolve(film?filmFile:'AATF-2026-'+name+'.html')).href)
  await page.waitForFunction(()=>document.body.classList.contains('loading')===false)
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:dest('cover.jpg'),quality:93,style:'#modes,#start,#full,#chapters{display:none!important}'})
  if(film){
    // Crop the animated cover exactly once. Its CSS frame uses the same
    // aperture as Article.poster at every aspect ratio, including phones.
    await page.setViewportSize({width:1376,height:1006})
    await page.waitForFunction(()=>document.getElementById('screen').height===1006)
    const encoded=await page.evaluate(()=>{
      const image=document.createElement('canvas')
      image.width=1376;image.height=768
      image.getContext('2d').drawImage(document.getElementById('screen'),0,-119)
      return image.toDataURL('image/webp',.93).split(',')[1]
    })
    const bytes=Buffer.from(encoded,'base64')
    const file='assets/poster-'+createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.webp'
    writeFileSync(dest(file),bytes)
    const picture='<picture id="still" aria-hidden="true"><img alt="" fetchpriority="high" src="./'+file+'"></picture>'
    html=html.replace('<canvas id="screen"',picture+'\n    <canvas id="screen"')
  }else if(review){
    // Show the film's own still while the score and scene art load.
    // The real title and buttons stay in place when the canvas takes over.
    const sizes=[[780,1688],[1024,1024],[1440,810]]
    const covers=[]
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await page.waitForFunction(w=>document.getElementById('screen').width===w,width)
      const still=await page.evaluate(()=>document.getElementById('screen').toDataURL('image/webp',.88).split(',')[1])
      const bytes=Buffer.from(still,'base64')
      const file='assets/poster-'+createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.webp'
      writeFileSync(dest(file),bytes)
      covers.push('./'+file)
    }
    const picture='<picture id="still" aria-hidden="true">'+
      '<source media="(max-aspect-ratio:2/3)" srcset="'+covers[0]+'">'+
      '<source media="(max-aspect-ratio:28/25)" srcset="'+covers[1]+'">'+
      '<img alt="" fetchpriority="high" src="'+covers[2]+'"></picture>'
    html=html.replace('<canvas id="screen"',picture+'\n    <canvas id="screen"')
  }
} finally {
  await browser.close()
}

const description=review?'Watch January through '+name+' of AATF’s 2026 AI Year in Review and play Skunky’s windmill game.':'Watch the 52-second opening of AATF’s 2026 AI Year in Review.'
const metadata=`  <meta name="description" content="${description}">
  <meta property="og:title" content="AATF’s 2026 AI Year in Review">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="https://2026.aatf.ai/">
  <meta property="og:image" content="https://2026.aatf.ai/cover.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${film?'Skunky celebrates under fireworks spelling 2027.':'Skunky at his desk in the AI News Daily newsroom.'}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="film-square" content="./brand/square.jpg">
  <link rel="apple-touch-icon" href="./brand/icon.png">
  <meta name="apple-mobile-web-app-title" content="2026 in AI">
  <meta name="apple-mobile-web-app-capable" content="yes">`
// Give each full-resolution plate a stable cache key across releases.
// The hosted player can also estimate the cost of the next transition.
const manifest=JSON.stringify(cels)
if(!/^[a-z0-9_./,"{}[\]:-]+$/i.test(manifest))throw Error('Unexpected film asset path')
const page=html.replace('<script type="module"', `<meta name="film-cels" content='${manifest}'>
  <meta name="film-audio" content="./${scoreFile}">${town.map(f=>`
  <meta name="film-town" content="./assets/${f}">`).join('')}${controls.map(f=>`
  <meta name="film-controls" content="./assets/${f}">`).join('')}${drawing.map(f=>`
  <meta name="film-drawing" content="./assets/${f}">`).join('')}${rest?`
  <meta name="film-months" content="./${rest.months}">
  <meta name="film-ending" content="./${rest.script}">
  <meta name="film-ending-style" content="./${rest.style}">`:''}
  <script type="module"`)
if(/atlassian\.net|sharepoint\.com|\/Users\/|working\/|localhost|sk-or-v1-|OPENROUTER_API_KEY|\.env\b/i.test(page))throw Error('Private reference in public page')
// Search engines may list the film. Every other cut stays out of them.
const unlisted=/\s*<meta name="robots" content="noindex,nofollow">/
if(!unlisted.test(page))throw Error('Expected an unlisted page')
// Right behind the title: the robots that make a link's preview read only the start of a page.
const whole=(film?page.replace(unlisted,''):page).replace('</title>','</title>\n'+metadata+(film?'\n  <link rel="canonical" href="https://2026.aatf.ai/">':''))
if(film)writeFileSync(dest('assets/early.js'),(await transformWithEsbuild(readFileSync('src/overture/early.js','utf8'),'early.js',{minify:true})).code)
writeFileSync(dest('index.html'),film?soon(whole,scoreFile,'assets/early.js'):whole)
writeFileSync(dest('robots.txt'),'User-agent: *\n'+(film?'Allow':'Disallow')+': /\n')
writeFileSync(dest('_headers'),`/*
  X-Robots-Tag: noindex, nofollow, noarchive, noimageindex
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Content-Security-Policy: default-src 'self'; media-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'

/
  Cache-Control: public, no-transform, max-age=0, must-revalidate

/index.html
  Cache-Control: public, no-transform, max-age=0, must-revalidate

/audio/*
  Cache-Control: public, no-transform, max-age=31536000, immutable

/assets/*
  Cache-Control: public, max-age=31536000, immutable

${['overture',...(film?['previously']:[]),...included,...(included.includes('december')?['astra','opus','peek']:[]),...(included.includes('november')?['riemann']:[]),...(runsOn?['ending']:[])].map(dir=>'/'+dir+'/*\n  Cache-Control: public, no-transform, max-age=31536000, immutable').join('\n\n')}
`)
if(site!=='working/overture/site'){
  const {compatibility_date,assets}=JSON.parse(readFileSync('wrangler.opening.jsonc','utf8'))
  // Locally the interview comes from static assets. Give Chrome the same
  // seekable MP4 it receives from the release bucket, even on a cold jump.
  const videos=Object.fromEntries(Object.entries(cels).filter(([path])=>path.endsWith('.mp4'))
    .map(([path,[,size]])=>['/'+path,size]))
  const preview={name:'aatf-review-local-'+media,compatibility_date,workers_dev:false,preview_urls:false,
    main:'../../worker/score.mjs',vars:{PREVIEW_VIDEO_SIZES:videos},
    assets:{...assets,directory:'./site',run_worker_first:['/audio/*',...Object.keys(videos)]}}
  writeFileSync(join(dirname(site),'wrangler.preview.jsonc'),JSON.stringify(preview,null,2)+'\n')
}
else edgeAssets(site)
console.log(cut+' ready in '+site)
