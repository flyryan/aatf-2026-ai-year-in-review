// The desk lamp has a lever, not the button it was first painted with. art/lamp holds
// one small patch for each painting that shows it: the changed pixels, and where they go.
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
const places=JSON.parse(await readFile('art/lamp/places.json','utf8'))
export async function withLever(picture,name){
  const place=places[name]
  if(!place)return picture
  const {data,info}=await picture.png({compressionLevel:1}).toBuffer({resolveWithObject:true})
  if(info.width!==place.painting[0]||info.height!==place.painting[1])throw Error('The lever does not fit '+name)
  return sharp(data).composite([{input:'art/lamp/'+name+'.png',left:place.at[0],top:place.at[1]}])
}
