// Cuts the arm that writes the proof (src/april/nib.ts) out of its painting. Never calls a model.
//   node art/april/arm.mjs
// The painting reaches further down than any screen shows. What is left over stays out of the file.
import sharp from 'sharp'
import {matte} from '../../tools/character-matte.mjs'
const [left,width,height]=[270,1070,1935]
const {data,info}=await sharp('working/masters/april-writing-bent.png').raw().toBuffer({resolveWithObject:true})
if(info.channels!==4)throw Error('Expected transparency')
matte(data,info.width,info.height)
// It lies large on white paper, where its dark shading must not break up.
const {size}=await sharp(data,{raw:info}).extract({left,top:0,width,height})
  .webp({quality:94,smartSubsample:true,alphaQuality:100,effort:6}).toFile('public/april/writing.webp')
console.log(width,height,size)
