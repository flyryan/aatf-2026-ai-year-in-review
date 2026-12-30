// The leaf "In the film", cut anew from the closing as it is now:  node art/ending/lamp/closing.mjs
// The old monitor stands in it, so it has to be cut again when that shows another page (docs/releases.md).
// Only film.avif and lever.avif are written. How the parts move stays as it is in film-moves.avif and
// lever-moves.avif: cut.py measures that, and needs doing only when the gesture itself has changed.
import {execFileSync} from 'node:child_process'
import {copyFileSync,readdirSync,statSync} from 'node:fs'
import sharp from 'sharp'
const work='working/ending/lamp/closing/',out='public/ending/lamp/'
// The times of src/ending/lamp/shown.ts, on the closing's own clock.
const film=[21.4,21.44,21.48,21.52,21.56,21.6,21.64,21.68,21.72,21.76,21.8,21.84,21.88,21.92,21.96,
  22,22.02,22.04,22.06,22.08,22.1,22.12,22.16,22.22,22.26,22.3,22.38,22.46,22.54,22.62,22.7,22.78]
const lever=[21.8,21.82,21.84,21.86,21.88,21.9,21.92,21.94,21.96,21.98,22,22.01,22.02,22.03,22.04,22.05,22.06,22.08,22.1,22.12]
const shoot=(name,times,size)=>{
  execFileSync(process.execPath,['tools/ending/shoot.mjs','--at',times.join(),'--size',size,'--out',work+name],{stdio:'inherit'})
  const all=readdirSync(work+name).filter(f=>/^\d/.test(f)).sort();if(all.length!==times.length)throw Error(name+': '+all.length+' pictures')
  return all.map(f=>work+name+'/'+f)
}
// Smaller by the mean of what each dot covers, as cut.py has it.
const spans=(from,to)=>Array.from({length:to},(_,i)=>{
  const a=i*from/to,b=(i+1)*from/to,all=[]
  for(let k=Math.floor(a);k<Math.min(from,Math.ceil(b-1e-9));k++)all.push([k,(Math.min(b,k+1)-Math.max(a,k))*to/from])
  return all
})
async function small(file,[left,top,width,height],w,h){
  const from=await sharp(file).extract({left,top,width,height}).removeAlpha().raw().toBuffer()
  const mid=new Float32Array(w*height*3),to=Buffer.alloc(w*h*3),xs=spans(width,w),ys=spans(height,h)
  for(let y=0;y<height;y++)for(let x=0;x<w;x++)for(const [k,part] of xs[x])for(let n=0;n<3;n++)mid[(y*w+x)*3+n]+=from[(y*width+k)*3+n]*part
  for(let y=0;y<h;y++)for(let x=0;x<w*3;x++){let v=0;for(const [k,part] of ys[y])v+=mid[k*w*3+x]*part;to[y*w*3+x]=Math.round(v)}
  return to
}
async function pack(name,files,part,w,h,columns){
  const width=w*columns,height=h*Math.ceil(files.length/columns),all=Buffer.alloc(width*height*3)
  for(const [i,file] of files.entries()){
    const one=await small(file,part,w,h),left=i%columns*w,top=Math.floor(i/columns)*h
    for(let y=0;y<h;y++)one.copy(all,((top+y)*width+left)*3,y*w*3,(y+1)*w*3)
  }
  await sharp(all,{raw:{width,height,channels:3}}).avif({quality:56,effort:6,chromaSubsampling:'4:2:0'}).toFile(out+name+'.avif')
  console.log(name,width+'x'+height,Math.round(statSync(out+name+'.avif').size/1e3)+' KB')
}
// Everything between the leaf's two edges, 90 to 640 of 960 across. Around the lever the same once more, drawn twice as large.
await pack('film',shoot('film',film,'1920x1080'),[180,0,1100,1080],480,472,8)
await pack('lever',shoot('lever',lever,'3840x2160'),[640,1060,1152,640],960,532,4)
// Which page the monitor showed. tests/ending-lamp.mjs compares.
copyFileSync('src/ending/landing/eve.json','art/ending/lamp/closing.json')
