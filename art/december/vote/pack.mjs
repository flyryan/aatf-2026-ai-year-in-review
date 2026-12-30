// Turn the approved paintings into what the scene draws. Never calls a model.
//   node art/december/vote/pack.mjs
// The masters are in working/december-last/vote/masters, their receipts here
// in paintings.json. Each place gets two pictures of the same painting: the
// place at night, and what the scene's own light does to it, on black, to be
// added on top ("lighter").
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
const from='working/december-last/vote/masters/',to='public/december/vote/'
await mkdir(to,{recursive:true})
// The crate is an edit of quay-2: only the computers in it are new.
const used=['chamber-2','quay-2','crate']
const {briefs}=JSON.parse(await readFile('art/december/vote/briefs.json','utf8'))
const masters=await Promise.all(used.map(async name=>{
  const file=await readFile(from+name+'.png'),receipt=JSON.parse(await readFile(from+name+'.json','utf8'))
  if(createHash('sha256').update(file).digest('hex')!==receipt.sha256)throw Error('Check '+name)
  return {id:name,sha256:receipt.sha256,cost:receipt.cost,prompt:briefs[name.replace(/-\d$/,'')].prompt}
}))
await writeFile('art/december/vote/paintings.json',JSON.stringify({provider:'OpenRouter',model:'google/gemini-nano-banana-3',use_case:'film_story',masters},null,2)+'\n')

// The quay is 2048 wide then, like the other backgrounds of December.
const fine=2048/2336
const clamp=x=>x<0?0:x>1?1:x,ease=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
async function read(name){
  const {data,info}=await sharp(from+name+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true})
  return {data,W:info.width,H:info.height}
}
let total=0
async function save(name,{W,H},shade,[w,h],scale,quality){
  const out=Buffer.alloc(W*H*3)
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=3)shade(x,y,i,out)
  const cut=await sharp(out,{raw:{width:W,height:H,channels:3}}).extract({left:0,top:0,width:w,height:h}).png().toBuffer()
  const png=await sharp(cut).resize(Math.round(w*scale)).png().toBuffer()
  const a=await sharp(png).webp({quality,effort:6}).toFile(to+name+'.webp')
  const b=await sharp(png).avif({quality:quality-18,effort:6,chromaSubsampling:'4:4:4'}).toFile(to+name+'.avif')
  console.log(name,a.width+'x'+a.height,a.size,b.size);total+=a.size
}
const put=(o,i,r,g,b)=>{o[i]=Math.min(255,r);o[i+1]=Math.min(255,g);o[i+2]=Math.min(255,b)}

// The chamber, as much of it as any frame shows. The board's face is at
// 1060..1893, 276..822 of the painting (src/december/rollcall.ts).
const face=[1060,276,1893,822],hall=[2180,1530]
{
  const p=await read('chamber-2'),{data:d,W}=p
  const inside=(x,y)=>x>face[0]-3&&x<face[2]+3&&y>face[1]-3&&y<face[3]+3
  await save('chamber',p,(x,y,i,o)=>{
    const l=.3*d[i]+.59*d[i+1]+.11*d[i+2],m=(c,k)=>(.45*c+.55*l)*k
    // Deeper towards the ceiling and the corners.
    const far=1-.35*ease(.25,.75,Math.hypot((x-1476)/W,(y-760)/W))
    put(o,i,m(d[i],.2)*far+3,m(d[i+1],.29)*far+7,m(d[i+2],.47)*far+16)
  },hall,fine,90)
  await save('chamber-light',p,(x,y,i,o)=>{
    if(inside(x,y)){put(o,i,0,0,0);return}
    const dx=Math.max(face[0]-x,0,x-face[2])/W,dy=Math.max(face[1]-y,0,y-face[3])/W
    const near=.8*Math.exp(-Math.hypot(dx,dy)/.055)+.4*Math.exp(-Math.hypot(dx*1.15,dy*.8)/.17)
    // Paint that is bright in the master faces the board. The dark backs don't.
    const f=c=>{const v=(c/255)**1.5*2.1*near;return 255*v/(1+.85*v)}
    put(o,i,f(d[i])*.42,f(d[i+1])*1.02,f(d[i+2])*.62)
  },hall,fine/2,90)
}
// The quay. The glass of the lamp is at 1883, 873.
const lens=[1883,873]
{
  const p=await read('crate'),{data:d,W,H}=p
  await save('quay',p,(x,y,i,o)=>{
    const l=.3*d[i]+.59*d[i+1]+.11*d[i+2],m=(c,k)=>(.7*c+.3*l)*k
    put(o,i,m(d[i],.5),m(d[i+1],.6),m(d[i+2],.78)+4)
  },[W,H],fine,82)
  await save('quay-light',p,(x,y,i,o)=>{
    const dx=(x-lens[0])/W,dy=(y-lens[1])/W,r=Math.hypot(dx,dy)
    // The front of the crate, and the stone before it. Not the sky behind.
    const front=ease(945,1010,x)*(1-ease(2085,2100,x))*ease(588,606,y-(x-1150)*.037)*(1-ease(1395,1420,y))
    const floor=ease(1300,1420,y)
    const near=front*(1.25/(1+(r/.075)**2)+.16*Math.exp(-r/.25))+floor*.62*Math.exp(-(((x-1800)/W/.19)**2)-((y-1440)/W/.12)**2)
    const f=c=>255*(c/255)**1.1*1.5*near
    put(o,i,f(d[i])*1.12,f(d[i+1])*.27,f(d[i+2])*.2)
  },[W,H],fine/2,90)
  // The lamp's brass ring, as the painter saw it: the socket of every lamp.
  const R=48,ring=Buffer.from(`<svg width="${2*R}" height="${2*R}"><circle cx="${R}" cy="${R}" r="46" fill="#fff"/></svg>`)
  const cut=await sharp(from+'crate.png').extract({left:lens[0]-R,top:lens[1]-R,width:2*R,height:2*R}).ensureAlpha().composite([{input:ring,blend:'dest-in'}]).png().toBuffer()
  const a=await sharp(cut).webp({quality:90,alphaQuality:95}).toFile(to+'bezel.webp')
  const b=await sharp(cut).avif({quality:72,effort:6,chromaSubsampling:'4:4:4'}).toFile(to+'bezel.avif')
  console.log('bezel',a.width+'x'+a.height,a.size,b.size);total+=a.size
}
console.log((total/1048576).toFixed(2)+' MB as webp')
