// The two pages of the archive go along as they are. Run by npm run behind, after Vite.
import {copyFileSync,existsSync,readdirSync,statSync} from 'node:fs'
const to='dist/behind/'
copyFileSync('2026-creative-directions.html',to+'pitches.html')
copyFileSync('AATF-2026-Editorial-Outline.html',to+'outline.html')
if(!existsSync('tools/stand-in'))console.log('Only to look at: the outline page here holds Gotham. The public copy publishes the page.')
let all=0
for(const f of readdirSync(to,{recursive:true})){const s=statSync(to+f);if(s.isFile())all+=s.size}
console.log('dist/behind',(all/1e6).toFixed(1)+' MB')
