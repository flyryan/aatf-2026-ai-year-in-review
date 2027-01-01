// Cut the paintings of the strait to what the scene needs. Never calls a model.
//   node art/december/strait/pack.mjs [folder with the masters]
// What each was asked for, and its checksum, stand in paintings.json.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
const from=(process.argv[2]??'working/december-last/strait/masters')+'/',to='public/december/slowdown/'
const masters=[]
for(const id of ['desk','strait','ink','walker','walker-body','walker-parts'])masters.push({id,sha256:createHash('sha256').update(await readFile(from+id+'.png')).digest('hex'),prompt:(await readFile(from+id+'.txt','utf8')).trim()})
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
// The one who checks, in six parts that src/december/walker.ts puts together and makes walk, all
// seen from behind: the coat with the head, both arms, a leg, a boot that stands and one whose sole
// is turned to us. Cut from the green, side by side. `walker` is the whole figure the parts were
// painted after, and the one in the motion study.
{
  async function cut(file){
    const {data,info}=await sharp(from+file).ensureAlpha().raw().toBuffer({resolveWithObject:true}),{width:w,height:h}=info,parts=[]
    for(let i=0;i<4*w*h;i+=4){
      const most=Math.max(data[i],data[i+2]),spill=data[i+1]-most
      if(spill>0)data[i+1]=most
      data[i+3]=Math.round(255*Math.max(0,Math.min(1,1-(spill-24)/90)))
    }
    const solid=(x,y)=>data[4*(y*w+x)+3]>128
    for(let x=0,left=-1;x<=w;x++){
      let any=false;if(x<w)for(let y=0;y<h&&!any;y++)any=solid(x,y)
      if(any&&left<0)left=x
      if(!any&&left>=0){
        if(x-left>40){
          let top=h,low=0;for(let y=0;y<h;y++)for(let X=left;X<x;X++)if(solid(X,y)){top=Math.min(top,y);low=Math.max(low,y)}
          parts.push({left,top,width:x-left,height:low-top+1})
        }
        left=-1
      }
    }
    return {data,w,h,parts}
  }
  const whole=await cut('walker.png'),body=await cut('walker-body.png'),rest=await cut('walker-parts.png')
  // Under the cap nobody is anybody: what shows of the head lies in shadow.
  const [box]=body.parts
  for(let y=Math.round(box.height*.06);y<box.height*.17;y++)for(let x=0;x<box.width;x++){
    const i=4*((y+box.top)*body.w+x+box.left),[r,g,b]=body.data.subarray(i,i+3),most=Math.max(r,g,b)
    if(r-b>10&&most>46||most>112){const k=(44+(most-44)*.16)/most;body.data[i]=r*k*.9;body.data[i+1]=g*k;body.data[i+2]=Math.min(255,b*k*1.25)}
  }
  // The person is 900 dots tall. The sheet with the limbs was painted larger than the figure.
  const tall=900/whole.parts[0].height,names=['body','left','right','leg','stands','sole'],scales=[1,.685,.685,.685,.655,.655]
  const all=[[body,box],...rest.parts.map(p=>[rest,p])],pieces=[],at={};let x=2,high=0
  if(all.length!==6)throw Error('Six parts, not '+all.length)
  for(const [i,[src,p]] of all.entries()){
    const width=Math.round(p.width*tall*scales[i]),height=Math.round(p.height*tall*scales[i])
    const dots=await sharp(await sharp(src.data,{raw:{width:src.w,height:src.h,channels:4}}).extract(p).png().toBuffer()).resize({width,height,fit:'fill'}).png().toBuffer()
    pieces.push({input:dots,left:x,top:2});at[names[i]]=[x,2,width,height];x+=width+4;high=Math.max(high,height)
  }
  console.log('walker.ts:',JSON.stringify(at))
  await save('strait-checker',sharp({create:{width:x,height:high+4,channels:4,background:'#0000'}}).composite(pieces))
}
