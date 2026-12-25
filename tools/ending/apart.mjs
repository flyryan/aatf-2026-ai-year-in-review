// For the site, the film comes in three scripts. The first has the player, the cover and the
// look back at last year. The months follow at once, while those are on the screen. The
// ending is a script and a stylesheet of its own, which the
// page only fetches in the film's last minutes. The script uses the film's own
// modules (three.js, the months, the pictures that are already there) and has
// none of them twice. overture-site.mjs names both files in the page.
import {resolve} from 'node:path'
import {readdirSync,readFileSync} from 'node:fs'

export function apart(entry){
  const film=resolve('src/december/player.ts'),months=resolve('src/december/months.ts')
  let early,middle
  return {
    define:{'import.meta.env.VITE_ENDING_APART':'true'},
    plugins:[{name:'ending-apart',buildStart(){
      this.emitFile({type:'chunk',id:months,name:'months',preserveSignature:'allow-extension',implicitlyLoadedAfterOneOf:[film]})
      this.emitFile({type:'chunk',id:resolve('src/ending/attach.ts'),name:'ending',preserveSignature:'allow-extension',implicitlyLoadedAfterOneOf:[months]})
    }}],
    output:{inlineDynamicImports:false,manualChunks(id,{getModuleInfo}){
      if(!early){
        const all=from=>{
          const set=new Set(),todo=[from]
          for(let next;next=todo.pop();)if(!set.has(next)){set.add(next);todo.push(...getModuleInfo(next)?.importedIds??[])}
          return set
        }
        early=all(resolve(entry));middle=all(months)
        if(!early.has(film))throw Error('The film’s own modules were not found')
      }
      return early.has(id)?entry.replace('.html',''):middle.has(id)?'months':'ending'
    }}
  }
}
// The addresses in them that are not written out yet: the scripts they lean on.
export const lent=/\bfrom"\.\/([\w-]+\.js)"/g
export function pieces(folder,film){
  const one=(name,type)=>{
    const found=readdirSync(folder).filter(f=>f.startsWith(name+'-')&&f.endsWith('.'+type))
    if(found.length!==1)throw Error('Expected one '+name+' .'+type)
    return found[0]
  }
  const own=film.split('/').at(-1),months=one('months','js'),script=one('ending','js'),style=one('ending','css')
  const leans=(name,on)=>{
    const code=readFileSync(folder+'/'+name,'utf8'),uses=[...code.matchAll(lent)].map(m=>m[1])
    if(!uses.length||uses.some(use=>!on.includes(use))||/\bimport\("\.\//.test(code))throw Error(name+' should lean on '+on.join(' and ')+' and on nothing else')
  }
  leans(months,[own]);leans(script,[own,months])
  return {months:'assets/'+months,script:'assets/'+script,style:'assets/'+style}
}
