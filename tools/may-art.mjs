// Package only the reviewed masters. The film never contacts a model.
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises'
import {matte} from './character-matte.mjs'
import {withLever} from './lamp.mjs'
const studies=['paper','ledger','fold','colossus','winter','typing','keys','compass','hinge','return','funding','workflows',
  'wire','range','parallel','atlas','editions']
const sets=['long-desk','workbench','portrait-bench','memphis','hall','print','empty-keys','typing-room','nightdesk','astronomy']
const parts=['grasp','board','cheek','press-body','bell']
const inserts=['typing-seat']
// The printer's bare rollers. Only this part of the painting replaces the
// paper that press-body still has on them. The film draws the one sheet.
const repairs=['press-bare']
const rollers='M555 735L640 690V597L1560 640V860L1462 915L560 845Z'
// Retain the original receipts without shipping superseded artwork.
const retired=['account','nib','viewer','joy','monitor','smile','study','teleprinter']
const masters=[]
for(const path of ['art/may','public/may'])await mkdir(path,{recursive:true})
for(const slug of [...studies,...inserts,...repairs,...sets,...parts,...retired]){
  const id='may-'+slug,file='working/masters/'+id
  const {name,model,provider,width,height,alpha,sha256,usage}=JSON.parse(await readFile(file+'.json','utf8'))
  const bytes=await readFile(file+'.png')
  if(name!==id||provider!=='OpenRouter'||model!=='google/gemini-nano-banana-3'||
     createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Unrecognized master '+id)
  masters.push({name,model,provider,width,height,alpha,sha256,costUSD:usage.cost})
  if(repairs.includes(slug))await sharp(bytes).webp({quality:88,alphaQuality:100,effort:5}).toFile('art/may/'+slug+'.webp')
  if(retired.includes(slug)||inserts.includes(slug)||repairs.includes(slug))continue
  const alias={'long-desk':'study','press-body':'teleprinter'}[slug]||slug
  const mock=studies.includes(slug),path=(mock?'art':'public')+'/may/'+alias+'.webp'
  if(mock){
    await copyFile('working/art-review/'+id+'.webp',path)
    continue
  }
  const spec=JSON.parse(await readFile('art/briefs/'+id+'.json','utf8'))
  let pipeline=sharp(bytes)
  if(parts.includes(slug)){
    if(!alpha)throw Error('Expected a transparent cel for '+id)
    const {data,info}=await pipeline.raw().toBuffer({resolveWithObject:true})
    if(info.channels!==4)throw Error('Check alpha on '+id)
    if(slug==='press-body'){
      const bare=await sharp('working/masters/may-press-bare.png').ensureAlpha().raw().toBuffer()
      const place=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><path fill="#fff" d="'+rollers+'"/></svg>')).blur(3).ensureAlpha().raw().toBuffer()
      if(bare.length!==data.length||place.length!==data.length)throw Error('The rollers do not fit the printer')
      for(let i=0;i<data.length;i+=4){
        const k=place[i+3]/255
        if(k)for(let j=i;j<i+3;j++)data[j]=Math.round(data[j]*(1-k)+bare[j]*k)
      }
    }
    // Preserve the very light window reflections and the transparency
    // *inside* the glass. Only the exterior needs the silhouette pass.
    if(slug==='bell'){
      const outside=Buffer.from(data)
      matte(outside,width,height)
      for(let i=0;i<height;i++) {
        let left=width,right=-1
        const alpha=j=>4*(i*width+j)+3
        for(let j=0;j<width;j++)if(outside[alpha(j)]>64){left=j;break}
        for(let j=width-1;j>=0;j--)if(outside[alpha(j)]>64){right=j;break}
        for(let j=0;j<width;j++)if(j<left||j>right)data[alpha(j)]=outside[alpha(j)]
      }
    }else matte(data,width,height)
    pipeline=sharp(data,{raw:{width,height,channels:4}})
  }
  // Register the wall above the lamp and the stool below the desk to
  // the original 16:9 composition. On the right, blend through the
  // dark coat above the bend so the entire tail comes from one drawing.
  if(slug==='typing-room'){
    const frame=await sharp('working/masters/may-typing.png').resize(2048).ensureAlpha().raw().toBuffer()
    const wall=await pipeline.resize(2048,2036,{fit:'fill'}).extract({left:0,top:0,width:2048,height:555}).png().toBuffer()
    const ramp=v=>Math.min(1,Math.max(0,v))
    for(let x=0;x<2048;x++){
      const bottom=1152-287*ramp((x-1700)/116)
      for(let y=0;y<1152;y++)
        frame[4*(y*2048+x)+3]=Math.round(255*ramp(y/24)*ramp((bottom-y)/103))
    }
    pipeline=sharp('working/masters/may-typing-seat.png').resize(2048,2600,{fit:'fill'}).composite([
      {input:wall,left:0,top:0},{input:frame,raw:{width:2048,height:1152,channels:4},left:0,top:528}])
  }else pipeline=pipeline.resize({width:spec.width,withoutEnlargement:true})
  const quality=slug==='typing-room'||slug==='empty-keys'?94:parts.includes(slug)?92:89
  await (await withLever(pipeline,'may-'+alias)).webp({quality,alphaQuality:100,effort:5}).toFile(path)
}
const totalUSD=Number(masters.reduce((s,m)=>s+m.costUSD,0).toFixed(8))
await writeFile('art/may/usage.json',JSON.stringify({totalUSD,masters},null,2)+'\n')
console.log(masters.length,'verified sources. USD',totalUSD)
