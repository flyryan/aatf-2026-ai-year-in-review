// Puts the drafts of a shot, rendered from old commits, onto the page: node tools/behind/drafts.mjs FOLDER
// FOLDER holds one folder a shot with its pictures and list.json. The words are in behind/data/shots.json.
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const from=process.argv[2],words=JSON.parse(readFileSync('behind/data/shots.json','utf8'))
mkdirSync('behind/public/drafts',{recursive:true})
const out=words.map(({seen,notes,...shot})=>{
  const list=JSON.parse(readFileSync(`${from}/${shot.id}/list.json`,'utf8'))
  if(list.length!==seen.length)throw Error(`${shot.id}: ${list.length} pictures, ${seen.length} lines`)
  return {...shot,notes,drafts:list.map((d,i)=>{const file=`${shot.id}-${i+1}.webp`;copyFileSync(`${from}/${shot.id}/${d.file}`,'behind/public/drafts/'+file);return {file,sha:d.sha,when:d.when,seen:seen[i]}})}
})
writeFileSync('behind/data/drafts.json',JSON.stringify(out,null,1)+'\n')
