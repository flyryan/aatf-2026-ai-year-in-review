// Preserve the actual printed outlines and footnote marker of one sentence.
// Split into phrases so the original can be reflowed at narrow widths.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const file=process.argv[2]??'working/rh/references/remark.pdf'
const sha256=createHash('sha256').update(readFileSync(file)).digest('hex')
const page=execFileSync('pdftocairo',['-svg','-f','1','-l','1',file,'-'],{encoding:'utf8'})
const paths=new Map([...page.matchAll(/<g id="(glyph-.*?)">\s*<path d="([^"]+)"/g)].map(m=>[m[1],m[2]]))
const letters=[...page.matchAll(/<use xlink:href="#(glyph-.*?)" x="([^"]+)" y="([^"]+)"/g)]
  .map(([,key,x,y])=>({d:paths.get(key),x:+x,y:+y}))
  .filter(({x,y})=>y>100&&y<117&&(y<105||x<186))
if(letters.length!==72)throw Error('Recheck the source note, this is a different edition')
function excerpt(text,start,end){
  const origin=letters[start]
  const d=letters.slice(start,end).map(({d,x,y})=>{
    if(!d||/[^MLCZ.0-9 \-]/.test(d))throw Error('Unexpected PDF outline')
    let a=true
    return d.replace(/-?\d+(?:\.\d+)?/g,n=>{
      const z=Number(n)+(a?x-origin.x:y-origin.y)
      a=!a
      return String(+z.toFixed(3))
    }).replaceAll(/ *([MLCZ]) */g,'$1')
  }).join('')
  return {text,d}
}
const phrases=[
  excerpt('I believe I have,',0,14),
  excerpt('working with Claude,',14,32),
  excerpt('discovered a proof¹',32,49),
  excerpt('of the',49,54),
  excerpt('Riemann',54,61),
  excerpt('Hypothesis.',61,72)
]
const source='https://alpo.ge/remark.pdf'
writeFileSync('art/riemann/remark.json',JSON.stringify({source,sha256,phrases},null,2)+'\n')
console.log(phrases.map(s=>s.text).join(' '))
