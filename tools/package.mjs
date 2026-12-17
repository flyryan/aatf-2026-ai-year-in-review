// Make the same build available as a single, offline HTML file. No server,
// service worker or access to the source checkout required to play it.
import {readFileSync,writeFileSync,readdirSync,statSync} from 'node:fs'
import {basename,extname,join} from 'node:path'
import {createHash} from 'node:crypto'

const root='dist'
const read=file=>readFileSync(join(root,file),'utf8')
const type={'.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.otf':'font/otf'}
const inline=name=>{
 const mime=type[extname(name)]
 if(!mime||name.includes('..'))throw new Error('Unexpected asset '+name)
 return 'data:'+mime+';base64,'+readFileSync(join(root,name)).toString('base64')
}
const once=(html,pattern)=>{
 const paths=Array.from(html.matchAll(pattern))
 if(paths.length!==1)throw new Error('Unexpected build layout. Expected one '+pattern)
 return paths[0]
}
const files=folder=>readdirSync(join(root,folder)).filter(file=>!file.startsWith('.')).sort()
const artwork=Object.fromEntries(files('art').filter(f=>f.endsWith('.webp')).map(f=>[basename(f,'.webp'),inline('art/'+f)]))
for(const name of files('days').filter(f=>f.endsWith('.webp'))) artwork[basename(name,'.webp')]=inline('days/'+name)
const licenses=['Three.js\n'+readFileSync('node_modules/three/LICENSE','utf8')]
for(const file of files('fonts').filter(f=>f.endsWith('.txt')))licenses.push(read('fonts/'+file))
writeFileSync(join(root,'notices.txt'),licenses.join('\n\n'))
const production=process.env.REVIEW_URL
let html=read('index.html')
if(production){
 const url=new URL(production)
 if(url.protocol!=='https:'||url.pathname!=='/'||url.href!==url.origin+'/')throw new Error('Set REVIEW_URL to the final https origin only.')
 const site=url.origin
 html=html.replace('</head>','  <link rel="canonical" href="'+site+'/">\n  <meta property="og:url" content="'+site+'/">\n  <meta property="og:image" content="'+site+'/art/cover.webp">\n  <meta property="og:type" content="website">\n  <meta name="twitter:card" content="summary_large_image">\n</head>')
 writeFileSync(join(root,'index.html'),html)
}
const [jsTag,jsFile]=once(html,/<script type="module" crossorigin src="([^"]+)"><\/script>/g)
const [cssTag,cssFile]=once(html,/<link rel="stylesheet" crossorigin href="([^"]+)">/g)
const js=read(jsFile).replace(/<\/script/gi,'<\\/script')
const style=read(cssFile).replace(/url\(\.\.\/(fonts\/[^)]+)\)/g,(_,name)=>'url('+inline(name)+')')
const doc=html.replace(jsTag,'').replace(cssTag,()=>'<style>'+style+'</style>')
 .replace(/\.\/(brand\/[\w.-]+)/g,(_,name)=>inline(name))
 .replace('</body>',()=>'<script>window.plates='+JSON.stringify(artwork)+'</script>\n<script type="module">'+js+'</script>\n</body>')
 .replace('</html>',()=>'<!--\n'+licenses.join('\n').replaceAll('--','—')+'\n-->\n</html>')
if(doc.includes('OPENROUTER_API_KEY')||doc.includes('/Users/')||doc.includes('working/masters')||doc.includes('sk-or-v1-'))throw new Error('Local authoring data in public build')
const name='AATF-AI-Year-in-Review-2026.html'
writeFileSync(name,doc)
console.log('Offline edition',name,(statSync(name).size/1048576).toFixed(2)+' MiB',createHash('sha256').update(doc).digest('hex').slice(0,16))
