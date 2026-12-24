// The windows of the year: every daily cover of AI News Daily and every second
// of the film, packed into three grey pages (brightness on the first two, the
// two colour parts at half size on the third). One byte a pixel on the card.
//   node art/ending/year/windows.mjs            pack again, after new days or a new film
// The film's seconds come from `film.mjs` (working/ending/build/names/film/).
// Without them the pictures above the scrubber stand in.
import sharp from 'sharp'
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
const root=new URL('../../../',import.meta.url).pathname
const book=JSON.parse(readFileSync(root+'art/peek/pictures.json','utf8'))
const shots=root+'working/ending/build/names/film/'
const page=4096,strip=1024
export const film={w:128,h:72,g:4,across:30,rows:51},cover={w:256,h:112,g:3,across:15}
export const tint={w:64,h:36,g:2,across:60},wash={w:128,h:56,g:2,across:31}
const roomFor=1950,extra=14
const days=readdirSync(root+'public/days').filter(f=>/^\d{4}-\d\d-\d\d\.webp$/.test(f)).sort()
const seconds=Math.floor(book.length)
if(seconds>roomFor||days.length>375)throw Error('The pages are full')
const pages=Array.from({length:3},()=>Buffer.alloc(page*page))

// Brightness and colour as the shader puts them together again.
async function split(input,{w,h},small){
  const get=(w,h)=>sharp(input).resize(w,h,{fit:'fill',kernel:'lanczos3'}).removeAlpha().toColourspace('srgb').raw().toBuffer()
  const [big,little]=await Promise.all([get(w,h),get(small.w,small.h)])
  const y=Buffer.alloc(w*h),cb=Buffer.alloc(small.w*small.h),cr=Buffer.alloc(small.w*small.h),mean=[0,0,0];let all=0
  const byte=v=>Math.max(0,Math.min(255,Math.round(v)))
  for(let i=0;i<y.length;i++)y[i]=byte(.299*big[3*i]+.587*big[3*i+1]+.114*big[3*i+2])
  for(let i=0;i<cb.length;i++){
    const [r,g,b]=little.subarray(3*i,3*i+3),l=.299*r+.587*g+.114*b
    cb[i]=byte(128+(b-l)/1.772);cr[i]=byte(128+(r-l)/1.402)
    // The mean of light, not of its display values. What is colourful counts
    // more: from afar a sea has to look like a sea.
    const strong=.04+(Math.max(r,g,b)-Math.min(r,g,b))/255*Math.max(r,g,b)/255;all+=strong
    ;[r,g,b].forEach((v,k)=>mean[k]+=strong*(v/255)**2.2)
  }
  return {y,cb,cr,mean:mean.map(v=>byte((v/all)**(1/2.2)*255))}
}
// Every cell goes on past its own edge, so that no neighbour shines in.
function put(target,x,y,data,{w,h,g}){
  for(let j=-g;j<h+g;j++){
    const row=Math.max(0,Math.min(h-1,j))*w,to=(y+j+g)*page+x
    for(let i=-g;i<w+g;i++)target[to+i+g]=data[row+Math.max(0,Math.min(w-1,i))]
  }
}
const place=(i,{w,h,g,across},top=0)=>[(i%across)*(w+2*g),top+Math.floor(i/across)*(h+2*g)]
const sheets=new Map()
async function second(t){
  const own=shots+String(t).padStart(4,'0')+'.jpg'
  if(existsSync(own))return own
  const s=book.sheets.findLastIndex(s=>s.from[0]<=t+.5),{from}=book.sheets[s],k=from.findLastIndex(x=>x<=t+.5)
  if(!sheets.has(s))sheets.set(s,sharp(root+'public/peek/'+String(s).padStart(2,'0')+'.avif').png({compressionLevel:0}).toBuffer())
  const {width,height,gap,across}=book
  return sharp(await sheets.get(s)).extract({left:k%across*(width+2*gap)+gap,top:Math.floor(k/across)*(height+2*gap)+gap,width,height}).png({compressionLevel:1}).toBuffer()
}
const means=[]
let own=0
for(let i=0;i<seconds;i++){
  const input=await second(i);if(typeof input==='string')own++
  const {y,cb,cr,mean}=await split(input,film,tint)
  const a=i<film.across*film.rows,[x,v]=place(a?i:i-film.across*film.rows,film)
  put(pages[a?0:1],x,v,y,film)
  put(pages[2],...place(2*i,tint),cb,tint);put(pages[2],...place(2*i+1,tint),cr,tint)
  means.push(...mean)
}
const lower=extra*(film.h+2*film.g),under=roomFor*2/tint.across*(tint.h+2*tint.g)
for(let i=0;i<days.length;i++){
  const {y,cb,cr,mean}=await split(root+'public/days/'+days[i],cover,wash)
  put(pages[1],...place(i,cover,lower),y,cover)
  put(pages[2],...place(2*i,wash,under),cb,wash);put(pages[2],...place(2*i+1,wash,under),cr,wash)
  means.push(...mean)
}
const out=root+'public/ending/year/'
mkdirSync(out,{recursive:true})
for(const f of readdirSync(out))if(/^w\d+\.(webp|avif)$/.test(f))rmSync(out+f)
let total=0
for(let p=0;p<3;p++)for(let s=0;s<page/strip;s++){
  const {size}=await sharp(pages[p].subarray(s*strip*page,(s+1)*strip*page),{raw:{width:page,height:strip,channels:1}})
    .toColourspace('b-w').avif({quality:p<2?+(process.env.Q??46):+(process.env.C??52),effort:6,chromaSubsampling:'4:2:0'}).toFile(out+'w'+p+s+'.avif')
  total+=size
}
writeFileSync(root+'art/ending/year/windows.json',JSON.stringify({seconds,days:days.map(d=>d.slice(5,10)),means:Buffer.from(means).toString('base64')})+'\n')
console.log(days.length,'covers,',seconds,'seconds,',own,'of them drawn for this,',(total/1048576).toFixed(2),'MB')
