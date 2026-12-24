// For the site, the ending is a script and a stylesheet of its own, which the
// page only fetches in the film's last minutes. The script uses the film's own
// modules (three.js, the months, the pictures that are already there) and has
// none of them twice. overture-site.mjs names both files in the page.
import {resolve} from 'node:path'
import {readdirSync,readFileSync} from 'node:fs'

export function apart(entry){
  const film=resolve('src/december/player.ts')
  let early
  return {
    define:{'import.meta.env.VITE_ENDING_APART':'true'},
    plugins:[{name:'ending-apart',buildStart(){
      this.emitFile({type:'chunk',id:resolve('src/ending/attach.ts'),name:'ending',preserveSignature:'allow-extension',implicitlyLoadedAfterOneOf:[film]})
    }}],
    output:{inlineDynamicImports:false,manualChunks(id,{getModuleInfo}){
      if(!early){
        early=new Set()
        const todo=[resolve(entry)]
        for(let next;next=todo.pop();)if(!early.has(next)){early.add(next);todo.push(...getModuleInfo(next)?.importedIds??[])}
        if(!early.has(film))throw Error('The film’s own modules were not found')
      }
      return early.has(id)?entry.replace('.html',''):'ending'
    }}
  }
}
// The one address in it that is not written out yet: the film's own script.
export const lent=/\bfrom"\.\/([\w-]+\.js)"/g
export function pieces(folder,film){
  const [script,style]=['js','css'].map(type=>readdirSync(folder).filter(f=>f.startsWith('ending-')&&f.endsWith('.'+type)))
  if(script.length!==1||style.length!==1)throw Error('Expected one script and one stylesheet for the ending')
  const code=readFileSync(folder+'/'+script[0],'utf8'),uses=[...code.matchAll(lent)].map(m=>m[1])
  if(uses.length!==1||!film.endsWith('/'+uses[0])||/\bimport\("\.\//.test(code))throw Error('The ending should lean on the film’s own script and on nothing else')
  return {script:'assets/'+script[0],style:'assets/'+style[0]}
}
