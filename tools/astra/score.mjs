// Build a self-contained listening copy without adding the isolated
// recordings to any public asset list or to the regular film player.
import {build} from 'vite'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {extname} from 'node:path'
import {assets} from '../../src/overture/paint.ts'

const {output}=await build({logLevel:'warn',build:{
  copyPublicDir:false,write:false,rollupOptions:{input:'src/astra/score/standalone.ts'}
}})
if(output.length!==1||output[0].type!=='chunk')throw new Error('Expected one listening room bundle')
const js=output[0].code.replace(/<\/script/gi,'<\\/script')
const mime={'.webp':'image/webp','.otf':'font/otf','.woff2':'font/woff2'}
const resource=file=>'data:'+mime[extname(file)]+';base64,'+readFileSync('public/'+file,'base64')
const images=[...assets.map(n=>n==='crest'?'brand/aatf.webp':'overture/'+n+'.webp'),
  ...readdirSync('public/astra').filter(n=>n.endsWith('.webp')).map(n=>'astra/'+n)]
const art=Object.fromEntries(images.map(key=>[key,resource(key)]))
const studio='working/december/astra/audio/'
const words=f=>readFileSync(f,'utf8')
const music=JSON.parse(words(studio+'Solos.json'))
const style=words('tools/astra/score.css').replace(/url\('\/(fonts\/[\w.-]+)'\)/g,(_,path)=>'url('+resource(path)+')')
const credits=words('art/astra/credit.txt').trim().replace(/https:\/\/[^ ,.]+(?:\.[^ ,.]+)*/g,url=>'<a href="'+url+'" target="_blank" rel="noreferrer">'+url+'</a>')
const license=['node_modules/three/LICENSE','public/fonts/work.txt','public/fonts/jetbrains.txt']
const body=words('tools/astra/score.html')
  .replace('<!-- panel -->',()=>words('src/astra/score/panel.html'))
  .replace('./brand/aatf.webp',art['brand/aatf.webp'])
  .replace('/* score.css */',()=>style)
  .replace('<!-- recording -->',()=>credits)
  .replace('<!-- bundle -->',()=>[
    '<script type="application/json" id="melody">'+JSON.stringify(music)+'</script>',
    ...['Music','Places'].map((name,i)=>'<script type="application/octet-stream" id="'+(i?'effects':'band')+'">'+readFileSync(studio+name+'.wav','base64')+'</script>'),
    '<script>window.overtureFiles='+JSON.stringify(art)+'</script>',
    '<script type="module">'+js+'</script>',
    '<!--\n'+license.map(words).join('\n').replaceAll('--','—')+'\n-->'
  ].join('\n'))
const path='AATF-2026-Astra-Score.html'
writeFileSync(path,body)
console.log(path,(Buffer.byteLength(body)/1048576).toFixed(2)+' MiB')
