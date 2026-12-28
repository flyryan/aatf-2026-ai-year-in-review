// Standalone, offline proofs. Each cut has its own release and media.
import {observatory} from '../src/october/art.ts'
import take from '../art/riemann/numberphile.json' with {type:'json'}
import {closing as standaloneLondon} from '../src/august/art.ts'
import {next as afterJuly} from '../src/july/art.ts'
import {build} from 'vite'
import {releasePage,featureDir,filmFile,joinScore,master,pages,filmCover,novemberMedia,credit,typefaces,last,sound} from './previously-film.mjs'
import {apart} from './ending/apart.mjs'
import {carried} from '../src/ending/files.ts'
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync, readdirSync} from 'node:fs'
import {join, extname} from 'node:path'

const cuts=['overture','january','february','march','april','may','june','july','august','september','october','november','december']
const latest=cuts.findLast(dir=>process.argv.includes('--'+dir))||'overture'
const film=process.argv.includes('--film')
const trial=process.argv.includes('--window-study')
const navier=process.argv.includes('--navier')
const riemann=process.argv.includes('--riemann')
const astra=process.argv.includes('--astra')
const standalone=[trial,navier,riemann,astra].filter(Boolean).length
if(standalone>1||(standalone&&latest!=='overture'))throw Error('Choose one cut')
const chapter=astra?'astra':riemann?'riemann':navier?'navier':latest==='overture'?'opening':latest
const entry=chapter+'.html'
if(film&&(standalone||cuts.indexOf(latest)<8))throw Error('Choose a full release')
const outDir=film?join(featureDir,'release'):astra?'working/december/astra/release':trial?'working/september/window-study':navier?'working/september/navier-release':riemann?'working/riemann/release':'working/'+latest+'/release'
const plugins=film?[{name:'film-opening',transformIndexHtml:{order:'pre',handler:html=>
  filmCover(releasePage(html),cuts.slice(1,cuts.indexOf(latest)+1))}}]:[]
const runsOn=film&&latest==='december'&&last!=='december'
// A film that ends with December has nothing of the ending in its script.
const bundle=(define,own={plugins:[],define:runsOn?{}:{'import.meta.env.VITE_ENDING_LEFT_OUT':'true'}})=>build({plugins:[...plugins,...own.plugins],define:{...define,...own.define},
  build:{outDir,emptyOutDir:true,copyPublicDir:false,rollupOptions:{input:entry,...own.output&&{output:own.output}}}})
await bundle()
const read=name=>readFileSync(join(outDir,name),'utf8')
const mime={'.flac':'audio/flac','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.avif':'image/avif','.svg':'image/svg+xml','.m4a':'audio/mp4','.mp4':'video/mp4','.otf':'font/otf','.woff2':'font/woff2','.json':'application/json','.bin':'application/octet-stream'}
const inline=name=>{
  if(!mime[extname(name)] || name.includes('..'))throw new Error('Unexpected asset '+name)
  const bytes=readFileSync(film&&name===audio?master:join('public',name))
  return 'data:'+mime[extname(name)]+';base64,'+bytes.toString('base64')
}
const media=dir=>readdirSync('public/'+dir).filter(n=>/\.(webp|m4a)$/.test(n)).map(n=>dir+'/'+n)
// Only the latest master includes the entire score through this chapter.
const feature=JSON.parse(readFileSync('art/september/layers.json','utf8')).feature
const full=cuts.indexOf(latest)>=cuts.indexOf('september')
const audio=runsOn?sound():(astra?'astra':riemann?'riemann':navier?'september':latest)+(full?'/review.m4a':'/score.m4a')
const names=astra?[...media('overture').filter(path=>!path.endsWith('.m4a')),...media('astra')]:riemann?[...media('riemann'),'october/vault.webp',take.movie]:navier?
  [...media('overture').filter(path=>!path.endsWith('.m4a')),...feature.map(n=>'september/'+n+'.webp'),audio]:
  cuts.slice(0,cuts.indexOf(latest)+1).flatMap(dir=>media(dir).filter(file=>file===audio||!file.endsWith('.m4a')))
if(latest==='july')names.push(...afterJuly.map(name=>'august/'+name+'.webp'))
if(latest==='october')names.push(...observatory.map(name=>'riemann/'+name+'.webp'))
if(latest==='november'||latest==='december')names.push(...await novemberMedia())
if(latest==='december'){
  const {strips,spares,listens,latest:late,pages:sheets}=await import('../src/december/media.ts')
  const {room}=await import('../src/breakdown/files.ts')
  names.push(...[...strips,...spares].map(n=>'astra/'+n+'.webp'),...listens.map(n=>'astra/'+n),
    ...late.map(n=>n+'.webp'),...sheets.map(n=>'opus/'+n+'.webp'),...room.map(n=>'opus/room/'+n))
  // The small pictures above the scrubber.
  names.push(...(await import('../src/overture/peek.ts')).files)
}
// Nothing of the ending goes along before it is part of the release.
if(runsOn)names.push(...carried(last),audio)
if(full&&!navier)for(const image of standaloneLondon){
  const i=names.indexOf('august/'+image+'.webp')
  if(i>=0)names.splice(i,1)
}
if(!names.includes(audio))throw Error('Missing score for '+chapter)
names.push('brand/aatf.webp')
if(film){
  names.push(...pages)
  const duration=Number(read(entry).match(/id="position"[^>]+max="([\d.]+)"/)?.[1])
  joinScore(audio,duration)
}
const files=Object.fromEntries(names.map(n=>[n,inline(n)]))
const html=read(entry)
const js=html.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/)
const css=html.match(/<link rel="stylesheet" crossorigin href="([^"]+)">/)
if(!js||!css)throw new Error('Film entry point missing')
const style=read(css[1]).replace(/url\(["']?(?:\.\.\/|\/)(fonts\/[\w.-]+)["']?\)/g,(_,path)=>'url('+inline(path)+')')
const main=read(js[1]).replace(/<\/script/gi,'<\\/script')
const license=['node_modules/three/LICENSE',...['work','jetbrains',...(['october','november','december'].includes(latest)?typefaces:[])].map(n=>'public/fonts/'+n+'.txt')].map(n=>readFileSync(n,'utf8'))
if(latest==='november'||latest==='december')license.push(credit(latest==='december'))
// It unpacks the closing's files in browsers that can't. three.js brings it along, and @types/three its license.
if(latest==='december')license.push('fflate\n'+readFileSync('node_modules/fflate/LICENSE','utf8'))
const doc=html.replace(js[0],'').replace(css[0],()=>'<style>'+style+'</style>')
  .replace(/\.\/(brand\/[\w.-]+)/g,(_,path)=>inline(path))
  .replace('</body>',()=>'<script>window.overtureFiles='+JSON.stringify(files)+'</script>\n<script type="module">'+main+'</script>\n</body>')
  .replace('</html>',()=>'<!--\n'+license.join('\n').replaceAll('--','—')+'\n-->\n</html>')
if(/OPENROUTER_API_KEY|\/Users\/|working\/masters|sk-or-v1-|(?:src|href)="\.\/|url\(\.\.\//.test(doc))throw new Error('Unexpected local reference in opening')
const label=trial?'Opening-Lights':navier?'Navier-Stokes':chapter[0].toUpperCase()+chapter.slice(1)
const output=film?filmFile:'AATF-2026-'+label+'.html'
writeFileSync(output,doc)
console.log(output, (Buffer.byteLength(doc)/1048576).toFixed(2)+' MiB',createHash('sha256').update(doc).digest('hex').slice(0,16))
// This file has to carry the companion to Claude's film. A visitor to the site
// only downloads it by opening it, so leave the site a script without it and
// a second one that stands alone. overture-site.mjs names that in the page.
if(latest==='december'){
  await bundle({'import.meta.env.VITE_TOWN_APART':'true'},runsOn?apart(entry):undefined)
  await build({build:{outDir,emptyOutDir:false,copyPublicDir:false,rollupOptions:{input:'src/breakdown/open.ts',
    preserveEntrySignatures:'strict',output:{entryFileNames:'assets/town-[hash].js'}}}})
  // So are the controls beside Play and the scrubber (src/overture/later.ts).
  await build({define:{'import.meta.env.VITE_TOWN_APART':'true'},build:{outDir,emptyOutDir:false,copyPublicDir:false,rollupOptions:{input:'src/december/controls.ts',
    preserveEntrySignatures:'strict',output:{entryFileNames:'assets/controls-[hash].js'}}}})
  // And what draws a paused picture once more (src/overture/drawing/offer.ts asks for it).
  await build({build:{outDir,emptyOutDir:false,copyPublicDir:false,rollupOptions:{input:'src/overture/drawing/show.ts',
    preserveEntrySignatures:'strict',output:{entryFileNames:'assets/drawing-[hash].js'}}}})
}
