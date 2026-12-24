// A contact sheet of the drawn seconds, to look them over.
import sharp from 'sharp'
import {existsSync} from 'node:fs'
import {made} from '../../../src/ending/year/numbers.ts'
const f='working/ending/build/names/film/',cells=[]
for(let i=0;i<made.film;i+=13){const n=f+String(i).padStart(4,'0')+'.jpg';if(existsSync(n))cells.push(n)}
await sharp({create:{width:16*120,height:Math.ceil(cells.length/16)*68,channels:3,background:'#000'}})
  .composite(await Promise.all(cells.map(async(n,i)=>({input:await sharp(n).resize(118,66).toBuffer(),left:i%16*120,top:Math.floor(i/16)*68}))))
  .jpeg({quality:80}).toFile('working/ending/build/names/film-sheet.jpg')
