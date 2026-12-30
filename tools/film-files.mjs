import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {brotliCompressSync,constants} from 'node:zlib'
import {asset,filmType,packedPage} from '../worker/paths.mjs'
import {lent} from './ending/apart.mjs'

// Keep the original cel key for the player. The existing production
// Worker accepts one directory between the content hash and filename, and
// serves no JSON and no bare bytes. The companion reads its list of lines as
// text, and the ending its two tables.
export const served=name=>name.replace(/^november\/(workshop|finale)\//,'november/$1-').replace(/^december\/([a-z]+)\//,'december/$1-')
  .replace(/^opus\/room\/who\.json$/,'opus/room/who.txt').replace(/^opus\/room\//,'opus/room-')
  .replace(/^ending\/([a-z]+)\//,'ending/$1-').replace(/^(ending\/[\w-]+)\.bin$/,'$1.txt')

// Start from the page, never from a recursive directory upload. A stray
// .env, private storyboard or unapproved chapter cannot enter the release.
export function filmFiles(root='working/overture/site'){
  const files=new Map(),paths=new Map()
  function add(name,contents){
    if(paths.has(name))return paths.get(name)
    const hosted=served(name)
    if(!filmType(hosted))throw Error('Invalid film path '+name)
    let bytes=contents??readFileSync(join(root,name))
    if(name.endsWith('.css')){
      bytes=Buffer.from(bytes.toString().replace(/url\(\.\.\/(fonts\/[\w.-]+)\)/g,(_,font)=>'url('+add(font)+')'))
      if(bytes.includes('../'))throw Error('Unresolved stylesheet URL')
    }
    // Every file lies in a folder of its own there. The ending's script finds the
    // film's own at its full address, so the page has each module only once.
    if(/^assets\/(?:months|ending)-[\w-]+\.js$/.test(name))bytes=Buffer.from(bytes.toString().replace(lent,(_,script)=>'from"'+add('assets/'+script)+'"'))
    const hash=createHash('sha256').update(bytes).digest('hex')
    const path='/film/'+hash+'/'+hosted
    if(!asset(path)||!bytes.length)throw Error('Unsupported film file '+name)
    files.set(path,bytes)
    paths.set(name,path)
    return path
  }

  let page=readFileSync(join(root,'index.html'),'utf8')
  const original=page.match(/<meta name="film-cels" content='([^']+)'>/)?.[1]
  const cels=JSON.parse(original)
  for(const [name,entry] of Object.entries(cels)){
    const path=add(name)
    if(!asset(path).hash.startsWith(entry[0])||files.get(path).length!==entry[1])throw Error('Stale artwork '+name)
    entry.push(path)
  }
  // The logo also appears on the canvas, independent of the cover's <img>.
  const crest=add('brand/aatf.webp')
  cels['brand/aatf.webp']=[asset(crest).hash.slice(0,16),files.get(crest).length,crest]
  const cover=add('cover.jpg'),licenses=add('licenses.txt'),robots=add('robots.txt')
  page=page.replace(original,JSON.stringify(cels))
    .replace(/\b(src|href|srcset|content)="\.\/([^"]+)"/g,(_,key,name)=>key+'="'+add(name)+'"')
    .replace('https://2026.aatf.ai/cover.jpg','https://2026.aatf.ai'+cover)
  if(!page.includes('name="film-audio" content="/film/')||!page.includes('name="film-rewind"')||
     page.includes('noindex')||!page.includes('rel="canonical"')||page.indexOf('og:image')>page.indexOf('name="film-cels"')||!page.includes('aria-label="Play from August"')||
     /\b(?:src|href|srcset|content)="\.\//.test(page))throw Error('Incomplete hosted film')
  const whole=Buffer.from(page),entry=add('index.html',whole)
  // Once more, packed as small as it gets, for every browser that takes Brotli.
  const packed=add(packedPage,brotliCompressSync(whole,{params:{
    [constants.BROTLI_PARAM_QUALITY]:constants.BROTLI_MAX_QUALITY,[constants.BROTLI_PARAM_SIZE_HINT]:whole.length}}))
  return {files,release:{entry,cover,licenses,robots,packed}}
}
