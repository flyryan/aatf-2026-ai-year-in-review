// The ending as one video file with sound, on the Linux machine's graphics card:
//   python3 working/opus/far.py . --as render --gpu --bring working/ending/build/render -- \
//     node tools/ending/reel.mjs --size 960x540 --fps 30 --jobs 4 --sheet 2 --out working/ending/build/render/quick.mp4
// --from, --to     seconds of the ending, 0 to 296 (landing, then the credits)
// --size WxH       1920x1080 if left out   --portrait  turns it upright
// --fps N          60 if left out
// --jobs N         so many browsers draw at once, fewer if there is not 4 GB of memory for each
// --pieces N       and share so many pieces of the time, three for each if left out
// --quality N      x264's CRF, 21 if left out; --rate N  never above so many Mbit/s, 20
// --sheet S        contact sheets beside the video, a picture every S seconds
// --run S          each piece plays S seconds before its first frame, .5 if left out
// --anyway         go on if the page complains, and say at the end what it said
// Every frame is drawn for its own time and sent on as it is; nothing is recorded
// while it plays. Where two pieces meet, both draw the frame and the two are compared.
// Fails if the page warns or complains, if a frame is missing, or if the picture jumps
// where two pieces meet.
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdirSync,writeFileSync,renameSync,rmSync,statSync} from 'node:fs'
import {basename,dirname,resolve} from 'node:path'
import {availableParallelism,freemem} from 'node:os'
import {parseArgs} from 'node:util'

// Frames first to last, without last, in n pieces of nearly the same length.
export function split(first,last,n){
  const all=last-first,count=Math.max(1,Math.min(n,all)),cut=k=>first+Math.round(all*k/count)
  return Array.from({length:count},(_,k)=>[cut(k),cut(k+1)])
}
// Frame i shows the second i/fps.
export const range=(from,to,fps)=>[Math.round(from*fps),Math.round(to*fps)]

// Two drawings of one frame. Fine edges may differ unseen: over the landing that is
// at most .012 of 255 on average. Above .1 something in the picture jumps.
export function compare(a,b){
  let most=0,many=0,sum=0
  for(let p=0;p<a.length;p++){const d=Math.abs(a[p]-b[p]);if(d){many++;sum+=d;if(d>most)most=d}}
  return {most,many:many/a.length,mean:sum/a.length,jump:sum/a.length>.1}
}

const quiet=['-loglevel','error','-nostdin','-y']
const colour=['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv']
export const encoding=({w,h,fps,crf=21,rate=20,threads=4},path)=>[...quiet,
  '-f','rawvideo','-pix_fmt','rgba','-video_size',w+'x'+h,'-framerate',String(fps),'-i','pipe:0',
  '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p,'+
    'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
  '-c:v','libx264','-profile:v','high','-preset','slow','-crf',String(crf),'-maxrate',rate+'M','-bufsize',2*rate+'M',
  '-x264-params','aq-mode=3','-g',String(2*fps),'-threads',String(threads),...colour,path]

// Puts the pieces behind each other without touching their pictures. The whole
// score is copied as it is. A part of it is encoded again, with the fast coder:
// FFmpeg 9.1's usual one never came back from a sound that is almost silent.
export function join(paths,{sound,from,span,whole},out){
  const list=out+'.txt'
  writeFileSync(list,paths.map(p=>"file '"+resolve(p).replaceAll("'","'\\''")+"'\n").join(''))
  try{
    execFileSync('ffmpeg',[...quiet,'-f','concat','-safe','0','-i',list,...whole?[]:['-ss',String(from),'-t',String(span)],'-i',sound,
      '-map','0:v:0','-map','1:a:0','-c:v','copy',...whole?['-c:a','copy']:['-c:a','aac','-aac_coder','fast','-b:a','192k'],...colour,
      '-movflags','+faststart+write_colr',out],{stdio:['ignore','ignore','inherit'],timeout:300000,killSignal:'SIGKILL'})
  }finally{rmSync(list,{force:true})}
}

// Every frame once, each at its own time, and sound as long as the picture.
export function verify(path,{w,h,fps,frames}){
  const probe=(...a)=>execFileSync('ffprobe',['-v','error',...a,path],{encoding:'utf8',maxBuffer:1<<28})
  const {streams}=JSON.parse(probe('-show_streams','-of','json')),v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
  const [n,d]=v.time_base.split('/').map(Number),step=d/n/fps
  const shown=probe('-select_streams','v:0','-show_entries','packet=pts','-of','csv=p=0').split('\n').filter(Boolean).map(x=>parseInt(x)).sort((x,y)=>x-y)
  const wrong=shown.findIndex((t,i)=>t!==i*step)
  if(shown.length!==frames||wrong>=0)throw Error(path+': '+shown.length+' frames for '+frames+(wrong>=0?', the first wrong time is at frame '+wrong:''))
  const is=[v.codec_name,v.pix_fmt,v.width+'x'+v.height,v.r_frame_rate,v.color_space,v.color_primaries,v.color_transfer,v.color_range].join(' ')
  const want=['h264','yuv420p',w+'x'+h,fps+'/1','bt709','bt709','bt709','tv'].join(' ')
  if(is!==want)throw Error(path+' is '+is+', expected '+want)
  if(a&&(Math.abs(a.start_time-v.start_time)>1e-3||Math.abs(a.duration-frames/fps)>.03))throw Error(path+': the sound runs from '+a.start_time+' for '+a.duration+' s')
  return {seconds:frames/fps,mbit:statSync(path).size*8e-6/(frames/fps)}
}

async function main(){
  const {values:o}=parseArgs({options:{from:{type:'string'},to:{type:'string'},size:{type:'string',default:'1920x1080'},portrait:{type:'boolean'},
    fps:{type:'string',default:'60'},jobs:{type:'string',default:'1'},pieces:{type:'string'},quality:{type:'string',default:'21'},rate:{type:'string',default:'20'},
    sheet:{type:'string'},run:{type:'string',default:'.5'},anyway:{type:'boolean'},out:{type:'string',default:'working/ending/build/render/ending.mp4'}}})
  const {createServer}=await import('vite'),{chromium}=await import('playwright'),{start,duration,landing,stations,at}=await import('../../src/ending/timing.ts')
  const began=Date.now(),took=since=>((Date.now()-since)/1000).toFixed(0)+' s'
  let [w,h]=o.size.split('x').map(Number)
  if(o.portrait&&w>h)[w,h]=[h,w]
  if(!(w>0&&h>0)||w%2||h%2)throw Error('H.264 needs an even --size, such as 1920x1080')
  const fps=Number(o.fps),from=Number(o.from??0),to=Number(o.to??duration),out=o.out,parts=out+'.parts'
  if(!(from>=0&&to<=duration&&from<to))throw Error('--from and --to lie between 0 and '+duration)
  const [first,last]=range(from,to,fps),total=last-first,room=process.platform==='linux'?Math.max(1,Math.floor(freemem()/4e9)):99,jobs=Math.min(Number(o.jobs),total,room),pieces=split(first,last,Number(o.pieces??(jobs>1?3*jobs:1)))
  if(jobs===room&&room<Number(o.jobs))console.log('Only '+jobs+' browsers instead of '+o.jobs+': '+(freemem()/1e9).toFixed(0)+' GB of memory are free')
  const encoder={w,h,fps,crf:Number(o.quality),rate:Number(o.rate),threads:Math.max(2,Math.floor(availableParallelism()/jobs))}
  const place=t=>{
    if(t<landing)return 'landing '+t.toFixed(1)
    const id=stations.findLast(([id])=>at[id]<=t-landing+1e-6)[0]
    return id+' '+(t-landing-at[id]).toFixed(1)
  }
  mkdirSync(dirname(out),{recursive:true});rmSync(parts,{recursive:true,force:true});mkdirSync(parts)

  // One complaint of the page stops everything, unless --anyway collects them.
  const broken=Promise.withResolvers(),said=new Map();broken.promise.catch(()=>{})
  const complain=(text,where)=>{
    text=text.replace(/0x[0-9a-f]{8,}/g,'').slice(0,1800)
    if(!said.has(text)){said.set(text,{n:0,where});console.log(where+': '+text)}
    said.get(text).n++
    if(!o.anyway)broken.reject(Error('The page complained, '+where+'. Nothing was written. --anyway goes on regardless'))
  }

  // The page sends its frames here, and each goes straight into FFmpeg.
  const takers=new Map(),running=new Set(),empty=[],meets=new Map(),seams=[]
  let done=0
  const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['ending.html']},logLevel:'error',cacheDir:'node_modules/.vite-ending',
    plugins:[{name:'frames',configureServer(s){s.middlewares.use('/frame',(req,res)=>{
      const [k,i]=req.url.slice(1).split('/').map(Number),chunks=[]
      req.on('data',c=>chunks.push(c)).on('end',async()=>{
        try{await takers.get(k)(i,Buffer.concat(chunks));res.statusCode=204}catch(e){res.statusCode=500;broken.reject(e)}
        res.end()
      })
    })}}]})
  // The same frame, once at the end of a piece and once at the start of the next.
  const meet=(i,frame)=>{
    const other=meets.get(i)
    if(!other){meets.set(i,frame);return}
    meets.delete(i);seams.push({i,...compare(other,frame)})
  }
  async function piece(page,k){
    const [a,b]=pieces[k],path=parts+'/'+String(k).padStart(3,'0')+'.mp4',more=k<pieces.length-1
    const ff=spawn('ffmpeg',encoding(encoder,path),{stdio:['pipe','inherit','inherit']}),over=once(ff,'exit')
    let next=a,failed
    running.add(ff);ff.stdin.on('error',e=>{failed=e})
    takers.set(k,async(i,frame)=>{
      if(i!==next++)throw Error('Frame '+i+' came instead of '+(next-1))
      if(frame.length!==w*h*4)throw Error('Frame '+i+' is not complete')
      if(i===b&&more){meet(i,frame);return}
      if(i===a&&k)meet(i,frame)
      if(failed)throw Error('FFmpeg stopped at frame '+i+': '+failed.message)
      let low=255,high=0
      for(let p=0;p<frame.length;p+=388){const v=frame[p+1];if(v<low)low=v;if(v>high)high=v}
      if(high-low<3)empty.push(i)
      if(!ff.stdin.write(frame))await Promise.race([once(ff.stdin,'drain'),over])
      done++
    })
    await page.evaluate(async({k,a,b,w,h,fps,start,run})=>{
      const film=window.film,c=Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d',{alpha:false,willReadFrequently:true})
      let sent
      for(let i=Math.max(0,a-run);i<b;i++){
        film.frameAt(start+i/fps)
        if(i<a)continue
        const s=film.shown
        if(s.width!==w||s.height!==h)throw Error('Frame '+i+' has '+s.width+'x'+s.height)
        c.drawImage(s,0,0)
        // As a Blob: Playwright reports the bytes of any other body and keeps them all.
        const body=new Blob([c.getImageData(0,0,w,h).data])
        await sent
        sent=fetch('/frame/'+k+'/'+i,{method:'POST',body}).then(r=>{if(!r.ok)throw Error('Frame '+i+' was not taken')})
      }
      await sent
    },{k,a,b:more?b+1:b,w,h,fps,start,run:Math.round(Number(o.run)*fps)})
    ff.stdin.end()
    if((await over)[0]!==0)throw Error('FFmpeg failed for '+path)
    running.delete(ff);takers.delete(k)
    if(next!==(more?b+1:b))throw Error('Piece '+k+' ends at frame '+next)
    return path
  }

  const browsers=[],paths=[],waiting=pieces.map((_,k)=>k)
  let drawing=0,progress
  async function work(job){
    const flags=['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']
    if(process.platform==='darwin')flags.push('--enable-features=Metal')
    const browser=await chromium.launch({channel:'chrome',args:flags});browsers.push(browser)
    const page=await browser.newPage({viewport:{width:Math.min(w,1600),height:Math.min(h,1400)}})
    let now
    const where=()=>now===undefined?'while loading':'around '+(pieces[now][0]/fps).toFixed(1)+' to '+(pieces[now][1]/fps).toFixed(1)+' s ('+place(pieces[now][0]/fps)+')'
    page.on('pageerror',e=>complain(e.message,where()))
    page.on('crash',()=>broken.reject(Error('A browser crashed '+where())))
    page.on('response',r=>{if(r.status()>=400)complain(r.status()+' '+r.url().replace(/^https?:\/\/[^/]+/,''),where())})
    // Chrome remarks that reading a picture back is slow. That is not a fault.
    page.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!/GPU stall due to ReadPixels/.test(m.text()))complain(m.text(),where())})
    await page.goto(server.resolvedUrls.local[0]+'ending.html?capture&size='+w+'x'+h)
    // A station that is broken leaves a stand-in. If the page itself is, it never starts.
    await page.evaluate(()=>import('/src/ending/player.ts').then(()=>0)).catch(()=>{throw Error('The page cannot start. The reason stands above')})
    await page.waitForFunction(()=>window.capture&&window.film,null,{timeout:900000})
    await page.evaluate(({w,h})=>window.film.resize(w,h),{w,h})
    console.log('Browser '+(job+1)+' has everything ready after '+took(began))
    drawing||=Date.now()
    for(let k;(k=waiting.shift())!==undefined;){now=k;paths[k]=await piece(page,k)}
    await browser.close()
  }
  try{
    await server.listen()
    let before=0,still=0
    progress=setInterval(()=>{
      if(!drawing)return
      const rate=done*1000/(Date.now()-drawing)
      console.log(done+' of '+total+' frames, '+rate.toFixed(1)+' a second, about '+((total-done)/rate/60).toFixed(1)+' min left')
      still=done===before?still+1:0;before=done
      if(still>11&&done<total)broken.reject(Error('No new frame for three minutes, after '+done+' of '+total))
    },15000)
    await Promise.race([broken.promise,Promise.all(Array.from({length:jobs},(_,j)=>work(j)))])
    clearInterval(progress)
    if(done!==total)throw Error(done+' frames for '+total)
    const drawn=took(drawing),fresh=out.replace(/\.mp4$/,'')+'.new.mp4'
    join(paths,{sound:'public/ending/score.m4a',from:first/fps,span:total/fps,whole:first===0&&total===Math.round(duration*fps)},fresh)
    const {seconds,mbit}=verify(fresh,{w,h,fps,frames:total})
    renameSync(fresh,out)
    if(o.sheet)await sheets(out,{w,h,fps,first,total,every:Number(o.sheet),place})
    console.log(out+': '+total+' frames, '+seconds+' s, '+w+'x'+h+' at '+fps+', '+(statSync(out).size/1e6).toFixed(0)+' MB, '+mbit.toFixed(1)+' Mbit/s')
    console.log('Drawn in '+drawn+' by '+jobs+' browsers in '+pieces.length+' pieces, '+took(began)+' in all')
    const off=seams.filter(s=>s.most>0).sort((a,b)=>b.most-a.most)
    console.log(seams.length+' places where two pieces meet, '+(seams.length-off.length)+' the same to the last bit'+off.map(s=>'\n  '+(s.i/fps).toFixed(2)+' s ('+place(s.i/fps)+'): up to '+s.most+' of 255 apart, '+(s.many*100).toFixed(2)+' % of the values, '+s.mean.toFixed(3)+' on average').join(''))
    const jumps=off.filter(s=>s.jump)
    if(jumps.length){
      console.log('NOT CLEAN. The video jumps at '+jumps.map(s=>(s.i/fps).toFixed(2)+' s ('+place(s.i/fps)+')').join(', ')+': a station shows something else when it is not played up to there. A longer --run may help')
      process.exitCode=1
    }
    if(empty.length){
      empty.sort((a,b)=>a-b)
      const runs=empty.reduce((l,i)=>{if(l.at(-1)?.[1]===i-1)l.at(-1)[1]=i;else l.push([i,i]);return l},[])
      console.log(empty.length+' frames of one single colour: '+runs.map(([a,b])=>(a/fps).toFixed(2)+' to '+(b/fps).toFixed(2)+' s ('+place(a/fps)+')').join(', '))
    }
    if(said.size){
      console.log('NOT CLEAN. The page complained:\n'+[...said].map(([text,{n,where}])=>'  '+n+' times, first '+where+': '+text.split('\n')[0].slice(0,300)).join('\n'))
      process.exitCode=1
    }
  }finally{
    clearInterval(progress)
    for(const ff of running)ff.kill('SIGKILL')
    await Promise.allSettled(browsers.map(b=>b.close()));await server.close()
    rmSync(parts,{recursive:true,force:true})
  }
}

// Read back out of the finished file, so they also show how it was joined.
async function sheets(path,{w,h,fps,first,total,every,place}){
  const {default:sharp}=await import('sharp')
  const step=Math.max(1,Math.round(every*fps)),wide=w>h,cell=wide?480:270,tall=2*Math.round(cell*h/w/2),columns=wide?5:9,most=columns*(wide?8:4),gap=6,size=cell*tall*3
  const raw=execFileSync('ffmpeg',[...quiet,'-i',path,'-vf',`select=not(mod(n\\,${step})),scale=${cell}:${tall}:in_color_matrix=bt709:in_range=tv:out_range=full,format=rgb24`,
    '-fps_mode','passthrough','-f','rawvideo','pipe:1'],{maxBuffer:2**31-1,stdio:['ignore','pipe','inherit']})
  const n=Math.ceil(total/step)
  if(raw.length!==n*size)throw Error('The contact sheet has '+raw.length/size+' pictures for '+n)
  for(let s=0;s*most<n;s++){
    const count=Math.min(most,n-s*most)
    const cells=await Promise.all(Array.from({length:count},async(_,j)=>{
      const i=s*most+j,t=(first+i*step)/fps,label=`<svg width="${cell}" height="${tall}"><text x="8" y="20" font-family="monospace" font-size="15" fill="#fff" stroke="#000" stroke-width="3" paint-order="stroke">${t.toFixed(1)} ${place(t)}</text></svg>`
      return {input:await sharp(raw.subarray(i*size,(i+1)*size),{raw:{width:cell,height:tall,channels:3}}).composite([{input:Buffer.from(label)}]).png().toBuffer(),
        left:j%columns*(cell+gap),top:Math.floor(j/columns)*(tall+gap)}
    }))
    const file=path.replace(/\.mp4$/,'')+'-sheet-'+(s+1)+'.jpg'
    await sharp({create:{width:columns*(cell+gap)-gap,height:Math.ceil(count/columns)*(tall+gap)-gap,channels:3,background:'#222'}}).composite(cells).jpeg({quality:86}).toFile(file)
    console.log(basename(file)+': '+(first/fps+s*most*every).toFixed(1)+' to '+((first+(s*most+count-1)*step)/fps).toFixed(1)+' s')
  }
}

if(import.meta.main)main().catch(e=>{console.error('FAILED: '+e.message);process.exitCode=1})
