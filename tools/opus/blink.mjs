// Skunky's closed eyes for his three new drawings, cut out of the blink
// masters and packed side by side. Prints where each belongs, as fractions of
// its drawing. node tools/opus/blink.mjs
import sharp from 'sharp'
const drawings=[['awe','opus-awe-a','opus-awe-blink'],['string','opus-string-a','opus-string-blink'],['offer','opus-offer-b','opus-offer-blink']]
const size=1500,cells=[],where={}
let left=0,tall=0
for(const [name,open,shut] of drawings){
  const read=f=>sharp(`working/masters/${f}.png`).resize(size,size).ensureAlpha().raw().toBuffer()
  const [a,b]=await Promise.all([read(open),read(shut)]),mask=Buffer.alloc(size*size)
  let x0=size,x1=0,y0=size,y1=0
  for(let y=0;y<size/2;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])
    if(d>70&&a[i+3]>250&&b[i+3]>250){mask[y*size+x]=255;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  }
  const pad=22;x0-=pad;y0-=pad;x1+=pad;y1+=pad
  const w=x1-x0,h=y1-y0
  // Grown past the change, then feathered, so no seam falls on the fur.
  const soft=await sharp(mask,{raw:{width:size,height:size,channels:1}}).blur(9).linear(9,0).blur(4).extract({left:x0,top:y0,width:w,height:h}).extractChannel(0).raw().toBuffer()
  const cell=await sharp(b,{raw:{width:size,height:size,channels:4}}).extract({left:x0,top:y0,width:w,height:h}).raw().toBuffer()
  for(let i=0;i<w*h;i++)cell[i*4+3]=Math.min(cell[i*4+3],soft[i])
  cells.push({left,top:0,input:cell,raw:{width:w,height:h,channels:4}})
  where[name]=[left,w,h,...[x0,y0].map(v=>+(v/size).toFixed(5)),+(w/size).toFixed(5),+(h/size).toFixed(5)]
  left+=w+8;tall=Math.max(tall,h)
}
await sharp({create:{width:left,height:tall,channels:4,background:'#0000'}}).composite(cells).webp({quality:90,alphaQuality:95}).toFile('public/opus/blink.webp')
console.log(left,tall,JSON.stringify(where))
