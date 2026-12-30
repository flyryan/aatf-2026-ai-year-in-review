// Cut the paintings of the strait to what the scene needs. Never calls a model.
//   node art/december/strait/pack.mjs [folder with the masters]
// What each was asked for, and its checksum, stand in paintings.json.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
const from=(process.argv[2]??'working/december-last/strait/masters')+'/',to='public/december/slowdown/'
const masters=[]
for(const id of ['desk','strait','ink','checker'])masters.push({id,sha256:createHash('sha256').update(await readFile(from+id+'.png')).digest('hex'),prompt:(await readFile(from+id+'.txt','utf8')).trim()})
await writeFile('art/december/strait/paintings.json',JSON.stringify({provider:'OpenRouter',model:'google/gemini-nano-banana-3',use_case:'film_story',masters},null,2)+'\n')
async function save(name,image,quality=88){
  const png=await image.png().toBuffer()
  const a=await sharp(png).webp({quality,alphaQuality:92,effort:6}).toFile(to+name+'.webp')
  const b=await sharp(png).avif({quality:quality-20,effort:6,chromaSubsampling:'4:4:4'}).toFile(to+name+'.avif')
  console.log(name,a.width+'x'+a.height,a.size,b.size)
}
await save('strait-desk',sharp(from+'desk.png').resize(1792))
await save('strait',sharp(from+'strait.png').resize(2240))
// Only the pen's lines, so that they lie on the paper and later on the night.
{
  const {data,info}=await sharp(from+'ink.png').resize(1600).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const out=Buffer.alloc(info.width*info.height*4)
  for(let i=0;i<info.width*info.height;i++){
    const light=.3*data[3*i]+.59*data[3*i+1]+.11*data[3*i+2]
    out[4*i]=27;out[4*i+1]=35;out[4*i+2]=66
    out[4*i+3]=Math.round(255*Math.max(0,Math.min(1,(206-light)/140)))
  }
  await save('strait-ink',sharp(out,{raw:{width:info.width,height:info.height,channels:4}}),84)
}
// The one who checks, cut from the green. Under the cap nobody is anybody.
{
  const {data,info}=await sharp(from+'checker.png').ensureAlpha().raw().toBuffer({resolveWithObject:true}),{width:w,height:h}=info
  let [l,o,r,b]=[w,h,0,0]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(y*w+x),most=Math.max(data[i],data[i+2]),spill=data[i+1]-most
    const a=Math.max(0,Math.min(1,1-(spill-24)/90))
    if(spill>0)data[i+1]=most
    const grey=Math.max(data[i],data[i+1],data[i+2])
    if(y<h*.185&&grey>84){const k=(84+(grey-84)*.12)/grey*.8;data[i]*=k;data[i+1]*=k*.9;data[i+2]*=k*.86}
    data[i+3]=Math.round(255*a)
    if(a>.5){l=Math.min(l,x);r=Math.max(r,x);o=Math.min(o,y);b=Math.max(b,y)}
  }
  const box={left:l-3,top:o-3,width:r-l+6,height:b-o+6}
  await save('strait-checker',sharp(await sharp(data,{raw:{width:w,height:h,channels:4}}).extract(box).png().toBuffer()).resize({height:720}))
}
