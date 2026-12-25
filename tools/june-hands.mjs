// Cut the two arms of June's garment worker from their approved paintings, with a
// soft shadow for each. This never calls a model. It checks each painting against
// its record.
//   node tools/june-hands.mjs [masters] [output]
import {readFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import sharp from 'sharp'
import record from '../art/june/hands-usage.json' with {type:'json'}

const [from='working/masters',to='public/june']=process.argv.slice(2)
await mkdir(to,{recursive:true})
// Each arm is turned until its knuckles lie level, so that the film can bend it at
// the knuckles and the wrist with plain rows of the picture. src/june/hands.ts
// knows the numbers this prints.
const plans={
  left:{name:'june-hand-longer-a',turn:7.3,tip:[1845,161],knuckles:[1608,461],wrist:[1507,846]},
  right:{name:'june-hand-right-b',turn:25.9,tip:[102,195],knuckles:[677,381],wrist:[986,763]}}
const share=.7
for(const [side,{name,turn,tip,knuckles,wrist}] of Object.entries(plans)){
  const bytes=await readFile(join(from,name+'.png'))
  const {sha256}=record.masters.find(m=>m.name===name)
  if(createHash('sha256').update(bytes).digest('hex')!==sha256)throw Error('Check the source of '+name)
  const turned=await sharp(bytes).ensureAlpha().rotate(turn,{background:'#00000000'}).png().toBuffer()
  const {data,info}=await sharp(turned).raw().toBuffer({resolveWithObject:true})
  let l=info.width,r=0,t=info.height,b=0
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>8){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  l=Math.max(0,l-2);t=Math.max(0,t-2)
  const cut={left:l,top:t,width:Math.min(info.width,r+3)-l,height:Math.min(info.height,b+3)-t}
  // Where a place on the painting lies in the picture for the film.
  const a=turn*Math.PI/180,at=([x,y])=>[(x-1024)*Math.cos(a)-(y-1024)*Math.sin(a)+info.width/2-cut.left,
    (x-1024)*Math.sin(a)+(y-1024)*Math.cos(a)+info.height/2-cut.top].map(v=>+(v*share).toFixed(1))
  const arm=sharp(await sharp(turned).extract(cut).png().toBuffer())
  const out=await arm.clone().resize({width:Math.round(cut.width*share)}).webp({quality:93,alphaQuality:100,effort:5}).toFile(join(to,'hand-'+side+'.webp'))
  console.log(side,'tip',at(tip),'knuckles',Math.round(at(knuckles)[1]),'wrist',Math.round(at(wrist)[1]),'height',out.height)
  // A small silhouette, already soft. The film only moves it.
  const width=Math.round(cut.width/8),height=Math.round(cut.height/8),pad=16
  // One pipeline takes out only one channel, so the silhouette is a picture of its own first.
  const flat=await arm.clone().extractChannel(3).png().toBuffer()
  const alpha=await sharp(flat).resize(width,height).extend({top:pad,bottom:pad,left:pad,right:pad,background:'#000'}).blur(3.2).extractChannel(0).raw().toBuffer()
  const size={width:width+2*pad,height:height+2*pad}
  const soft=await sharp({create:{...size,channels:3,background:'#1c0a0d'}}).joinChannel(alpha,{raw:{...size,channels:1}})
    .webp({quality:80,alphaQuality:90,effort:5}).toFile(join(to,'hand-'+side+'-shade.webp'))
  console.log(side,out.width+' × '+out.height,Math.round(out.size/1024)+' KB','shadow',soft.width+' × '+soft.height,Math.round(soft.size/1024)+' KB')
}
