// The film is set in Gotham, which AATF can't give away. Where its two files are
// missing, this puts an openly licensed face in their place. It never touches a
// file that is already there, so your own Gotham stays.
//   node tools/stand-in/install.mjs              this checkout. npm runs it by itself
//   node tools/stand-in/install.mjs ../april-cut an older cut in a folder of its own
import {copyFileSync,existsSync,mkdirSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,'../..'),to=process.argv[2]?resolve(process.argv[2]):root
const wanted=[['Black.otf','public/fonts/Gotham-Black.otf'],['Bold.otf','public/fonts/Gotham-Bold.otf']].map(([from,file])=>[join(here,from),file])
// An older cut also lacks the letters of August's printed calendar.
if(to!==root&&existsSync(join(to,'src/august')))wanted.push([join(root,'art/august/ink.json'),'art/august/ink.json'])
for(const [from,file] of wanted)if(!existsSync(join(to,file))){
  mkdirSync(dirname(join(to,file)),{recursive:true})
  copyFileSync(from,join(to,file))
  console.log(file+': the stand-in')
}
