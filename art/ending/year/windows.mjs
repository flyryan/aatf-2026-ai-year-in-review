// The windows of the year: every daily cover of AI News Daily and every second
// of the film, packed into three grey pages (brightness on the first two, the
// two colour parts at half size on the third). One byte a pixel on the card.
//   node --experimental-strip-types art/ending/year/windows.mjs      pack again, after new days
// The film is the one of the first full cut, `made.film` seconds long
// (src/ending/year/numbers.ts), however long today's film is: the city shows what
// was made in those eight days. Its pictures are taken over from the pages that
// are there, and only the covers are packed anew. To draw them again:
//   node art/ending/year/film.mjs       at commit 8c1b83a, one picture a second
//   ffmpeg -i <first full cut, 30 a second> -vf "select='not(mod(n-60,120))',scale=384:216" -fps_mode passthrough working/ending/build/names/first-cut/%02d.jpg
//   node --experimental-strip-types art/ending/year/windows.mjs film
import sharp from 'sharp'
import {pathToFileURL} from 'node:url'
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
const root=new URL('../../../',import.meta.url).pathname
const before=JSON.parse(readFileSync(root+'art/ending/year/windows.json','utf8')),again=process.argv.includes('film')
const shots=root+'working/ending/build/names/film/'
const page=4096,strip=1024
export const film={w:128,h:72,g:4,across:30,rows:51},cover={w:256,h:112,g:3,across:15}
export const tint={w:64,h:36,g:2,across:60},wash={w:128,h:56,g:2,across:31}
const roomFor=1950,extra=14,cut=root+'working/ending/build/names/first-cut/'
const days=readdirSync(root+'public/days').filter(f=>/^\d{4}-\d\d-\d\d\.webp$/.test(f)).sort()
const {made,apart}=await import(pathToFileURL(root+'src/ending/year/numbers.ts').href),seconds=made.film,out=root+'public/ending/year/'
if(days.length>375)throw Error('No room for so many covers')
const pictures=Math.ceil(Math.max(0,made.lengths.at(-1)-seconds)/apart)
if(seconds+pictures>roomFor)throw Error('No room for the ending')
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
const means=[],frames=seconds+pictures
if(again){
  const files=Array.from({length:frames},(_,i)=>i<seconds?shots+String(i).padStart(4,'0')+'.jpg':cut+String(i-seconds+1).padStart(2,'0')+'.jpg'),gone=files.filter(f=>!existsSync(f))
  if(gone.length)throw Error(gone.length+' pictures of the film are missing, the first is '+gone[0])
  for(const [i,file] of files.entries()){
    const {y,cb,cr,mean}=await split(file,film,tint)
    const a=i<film.across*film.rows,[x,v]=place(a?i:i-film.across*film.rows,film)
    put(pages[a?0:1],x,v,y,film)
    put(pages[2],...place(2*i,tint),cb,tint);put(pages[2],...place(2*i+1,tint),cr,tint)
    means.push(...mean)
  }
}else{
  if(before.seconds!==seconds)throw Error('The pages hold '+before.seconds+' seconds of film, not '+seconds)
  for(let p=0;p<3;p++)for(let s=0;s<page/strip;s++){
    const {data,info}=await sharp(out+'w'+p+s+'.avif').toColourspace('b-w').raw().toBuffer({resolveWithObject:true})
    for(let i=0;i<page*strip;i++)pages[p][s*strip*page+i]=data[i*info.channels]
  }
  means.push(...Buffer.from(before.means,'base64').subarray(0,frames*3))
}
const lower=extra*(film.h+2*film.g),under=roomFor*2/tint.across*(tint.h+2*tint.g)
for(let i=0;i<days.length;i++){
  const {y,cb,cr,mean}=await split(root+'public/days/'+days[i],cover,wash)
  put(pages[1],...place(i,cover,lower),y,cover)
  put(pages[2],...place(2*i,wash,under),cb,wash);put(pages[2],...place(2*i+1,wash,under),cr,wash)
  means.push(...mean)
}
mkdirSync(out,{recursive:true})
let total=0
// Every packing takes a little sharpness away. A strip with nothing but film is
// therefore left as it is: the whole first page, and the others down to the covers.
const from=again?[0,0,0]:[page/strip,Math.floor(lower/strip),Math.floor(under/strip)]
for(let p=0;p<3;p++)for(let s=from[p];s<page/strip;s++){
  const {size}=await sharp(pages[p].subarray(s*strip*page,(s+1)*strip*page),{raw:{width:page,height:strip,channels:1}})
    .toColourspace('b-w').avif({quality:p<2?+(process.env.Q??46):+(process.env.C??52),effort:6,chromaSubsampling:'4:2:0'}).toFile(out+'w'+p+s+'.avif')
  total+=size
}
writeFileSync(root+'art/ending/year/windows.json',JSON.stringify({seconds,days:days.map(d=>d.slice(5,10)),means:Buffer.from(means).toString('base64')})+'\n')
console.log(days.length+' covers, '+days.filter(d=>d.slice(5,7)==='12').length+' of them in December. The film’s '+frames+' pictures '+(again?'are drawn again. ':'stay as they were. ')+(total/1048576).toFixed(2)+' MB written')
