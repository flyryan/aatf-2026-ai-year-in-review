// Like the chapter proofs, the silent preview opens directly from disk.
// Scope every generated file to the ignored QA directory.
import {build} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,extname} from 'node:path'

const root = 'working/qa/windmill'
const dir = join(root,'preview')
const entry = 'prototypes/windmill/index.html'
await build({build:{outDir:dir,emptyOutDir:true,copyPublicDir:false,rollupOptions:{input:entry}}})
const read = name => readFileSync(join(dir,'prototypes/windmill',name),'utf8')
const mime = {'.otf':'font/otf','.woff2':'font/woff2','.webp':'image/webp'}
const inline = name => 'data:' + mime[extname(name)] + ';base64,' + readFileSync(join('public',name)).toString('base64')
const html = readFileSync(join(dir,entry),'utf8')
const js = html.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/)
const css = html.match(/<link rel="stylesheet" crossorigin href="([^"]+)">/)
if (!js || !css) throw new Error('Missing preview script or style')
const style = read(css[1]).replace(/url\(["']?(?:\.\.\/|\/)*(fonts\/[\w.-]+)["']?\)/g,(_,path) => 'url('+inline(path)+')')
const main = read(js[1]).replaceAll('/march/board.webp',inline('march/board.webp'))
  .replaceAll('/january/plaster.webp',inline('january/plaster.webp')).replace(/<\/script/gi,'<\\/script')
const license = readFileSync('public/fonts/work.txt','utf8').replaceAll('--','—')
const doc = html.replace(js[0],'').replace(css[0],() => '<style>'+style+'</style>')
  .replace('</body>',() => '<script type="module">'+main+'</script>\n</body>')
  .replace('</html>',() => '<!--\n'+license+'\n-->\n</html>')
if (/\/Users\/|(?:href|src)="\.\.|url\(\.\.|\/march\/board.webp|\/january\/plaster.webp/.test(doc))
  throw new Error('Local reference in preview')
const path = join(root,'Windmill.html')
writeFileSync(path,doc)
console.log(path,Math.round(Buffer.byteLength(doc)/1024),'KiB')
