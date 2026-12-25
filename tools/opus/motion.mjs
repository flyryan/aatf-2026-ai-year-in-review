// The guest film as a small MP4 with its score, for watching in motion.
// node tools/opus/motion.mjs out.mp4 [--size 960x540] [--fps 30] [--from 0] [--to 56] [--low]
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {spawnSync} from 'node:child_process'
import {mkdirSync,rmSync,writeFileSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const args=process.argv.slice(2),take=(name,fallback)=>{const i=args.indexOf('--'+name);if(i<0)return fallback;const v=args[i+1];args.splice(i,2);return v}
const [w,h]=take('size','960x540').split('x').map(Number),fps=Number(take('fps','30')),from=Number(take('from','0')),to=Number(take('to','56'))
const low=args.includes('--low'),out=args.find(a=>!a.startsWith('--')),hands=3
const dir=join(tmpdir(),'opus-motion-'+process.pid);mkdirSync(dir)
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},optimizeDeps:{entries:['december.html']},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio','--enable-gpu','--enable-features=Metal']})
try{
  const total=Math.round((to-from)*fps),block=Math.ceil(total/hands)
  await Promise.all(Array.from({length:hands},async(_,k)=>{
    const page=await browser.newPage({viewport:{width:w,height:h}})
    page.on('pageerror',e=>console.log('PAGE',e.message))
    await page.route('**/stage.html*',r=>r.fulfill({contentType:'text/html',body:'<link rel="stylesheet" href="/src/december/december.css"><canvas id="screen"></canvas>'}))
    await page.goto(server.resolvedUrls.local[0]+'stage.html?capture')
    await page.evaluate(async({w,h})=>{
      const {Opus}=await import('/src/opus/film.ts'),{load}=await import('/src/opus/art.ts')
      window.film=new Opus(document.getElementById('screen'),await load());window.film.resize(w,h);window.film.frameAt(0)
    },{w,h})
    const last=Math.min(total,(k+1)*block)
    for(let i=k*block;i<last;i+=12){
      const urls=await page.evaluate(({list,low})=>list.map(t=>{window.film.frameAt(t,low);return document.getElementById('screen').toDataURL('image/jpeg',.92)}),
        {low,list:Array.from({length:Math.min(12,last-i)},(_,j)=>from+(i+j)/fps)})
      urls.forEach((u,j)=>writeFileSync(join(dir,String(i+j).padStart(5,'0')+'.jpg'),Buffer.from(u.split(',')[1],'base64')))
    }
  }))
  const sound='working/opus/audio/Sonnet.wav',score=existsSync(sound)?['-ss',String(from),'-t',String(to-from),'-i',sound,'-c:a','aac','-b:a','192k']:[]
  const r=spawnSync('ffmpeg',['-y','-v','error','-framerate',String(fps),'-i',join(dir,'%05d.jpg'),...score.slice(0,6),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p',...score.slice(6),'-shortest','-movflags','+faststart',out],{encoding:'utf8'})
  if(r.status!==0)throw r.error??Error(r.stderr||'FFmpeg stopped on '+r.signal)
  console.log(out,total,'frames')
}finally{await browser.close();await server.close();rmSync(dir,{recursive:true,force:true})}
