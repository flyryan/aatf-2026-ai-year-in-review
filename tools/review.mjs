// Advance this month only when the next chapter has been approved for the site.
// A local --september build can test the full transition without changing it.
import {execFileSync} from 'node:child_process'
const published='august'
const cut=process.argv[2]??'--'+published
if(!['--august','--september'].includes(cut)||process.argv.length>3)throw Error('Choose one supported release')
for(const command of ['january-reader','overture-package','overture-site']){
  execFileSync(process.execPath,['tools/'+command+'.mjs',cut,'--film'],{stdio:'inherit',
    env:{...process.env,REVIEW_OUTPUT:process.argv[2]?'working/'+cut.slice(2)+'/site':'working/overture/site'}})
}
