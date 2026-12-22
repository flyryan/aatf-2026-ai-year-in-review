// Append a chapter to cuts when it can be previewed. Advance published
// separately once the cut has been approved for the site.
import {execFileSync} from 'node:child_process'
const cuts=['august','september','october','november','december']
const published='november'
const arg=process.argv[2]
const check=arg==='--check-preview'
const cut=check?'--'+cuts.at(-1):arg??'--'+published
if(!cuts.map(name=>'--'+name).includes(cut)||process.argv.length>3)throw Error('Choose one supported release')
const env={...process.env,REVIEW_OUTPUT:arg?'working/'+cut.slice(2)+'/site':'working/overture/site'}
if(!check||cut!=='--'+published){
  for(const command of ['january-reader','overture-package','overture-site']){
    execFileSync(process.execPath,['tools/'+command+'.mjs',cut,'--film'],{stdio:'inherit',env})
  }
  if(check)execFileSync(process.execPath,['tools/check-film.mjs'],{stdio:'inherit',env})
}
