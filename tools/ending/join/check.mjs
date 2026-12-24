// The release's own check against the built site, served by the Worker's code.
import {spawn} from 'node:child_process'
import {hosted} from '../hosted.mjs'
const site=await hosted(),began=Date.now()
const run=spawn(process.execPath,['tools/check-film.mjs',site.url],{stdio:'inherit'})
run.on('exit',async code=>{console.log('the check took '+Math.round((Date.now()-began)/1000)+' s, exit '+code);await site.close();process.exitCode=code??1})
