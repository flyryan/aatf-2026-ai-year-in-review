// node --experimental-strip-types tools/navier-prep.mjs
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {elevation,streamlines} from '../src/september/streamlines.ts'

const root=fileURLToPath(new URL('../working/',import.meta.url))
const folder=resolve(root,'september/blender')
await Promise.all([folder,resolve(root,'qa/september')].map(p=>mkdir(p,{recursive:true})))
const streams=streamlines().map(({family,hue,points})=>({family,hue,points}))
await writeFile(resolve(folder,'streams.json'),JSON.stringify({elevation,streams}))
console.log('Wrote '+streams.length+' paths to '+folder)
