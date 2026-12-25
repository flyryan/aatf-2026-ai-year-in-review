// The approved Astra 60 fps print already has its own multi-sample shutter.
// Keep its encoded picture intact, with one continuous stereo master below it.
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {shots,start,end,at,poem} from '../src/december/timing.ts'
import {optionalTrack} from './astra/captions.mjs'
import {sounds} from '../src/astra/sounds.ts'
import {sounds as sonnet} from '../src/opus/sounds.ts'
import {duration} from '../src/astra/cues.ts'
import guide from '../art/december/guide.json' with {type:'json'}

const {values:{portrait,reuse,retain,remux}}=parseArgs({options:{
  portrait:{type:'boolean'},reuse:{type:'boolean'},retain:{type:'boolean'},remux:{type:'boolean'}
}})
const label=portrait?'-Portrait':'',rate=60
const [w,h]=portrait?[1080,1920]:[1920,1080]
const directory='working/december/prints'
mkdirSync(directory,{recursive:true})
const base=directory+'/December'+label
const out='AATF-2026-December-Only'+label+'.mp4'
const approved=resolve('AATF-2026-Astra'+label+'.mp4')
const score='working/december/audio/December.wav'
const frames=t=>Math.round(rate*t)
const ff=['-loglevel','error','-nostdin','-y']
function verify(path,span){
  const [v]=JSON.parse(execFileSync('ffprobe',['-loglevel','error','-select_streams','v:0',
    '-show_streams','-of','json',path])).streams
  if(v.width!==w||v.height!==h||v.r_frame_rate!==rate+'/1'||v.codec_name!=='h264'||
    v.pix_fmt!=='yuv420p'||v.time_base!=='1/15360'||Number(v.nb_frames)!==frames(span)||
    Math.abs(v.duration-span)>.0001)throw Error('Unexpected print format in '+path)
}

async function take(page,check,path,from,to){
  if(reuse&&existsSync(path))return verify(path,to-from)
  const dest=path+'.new.mp4'
  const marks=shots.filter(s=>s.start>from&&s.start<to).map(s=>(s.start-from).toFixed(3))
  const encoder=spawn('ffmpeg',[...ff,'-framerate',String(rate),'-f','image2pipe',
    '-vcodec','mjpeg','-i','pipe:0','-vf',
    'scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,'+
    'format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-c:v','libx264','-crf','15','-preset','fast','-threads','6','-g','120',
    '-force_key_frames',marks.join(','),dest],{stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'exit')
  let error
  encoder.stdin.on('error',e=>{error=e})
  const began=Date.now()
  try{
    for(let i=frames(from);i<frames(to);i++){
      const jpeg=await page.evaluate(frame=>window.expose(frame),i)
      check()
      if(error)throw error
      if(!jpeg||jpeg.length<2000)throw Error('Empty frame '+i)
      if(!encoder.stdin.write(Buffer.from(jpeg,'base64')))await once(encoder.stdin,'drain')
      if((i-frames(from))%(6*rate)===0)console.log(label||'Landscape',i/rate,'s',((Date.now()-began)/1000).toFixed(1),'s elapsed')
    }
    encoder.stdin.end()
    if((await done)[0]!==0)throw Error('Encoding failed for '+dest)
    verify(dest,to-from)
    renameSync(dest,path)
  }finally{
    if(encoder.exitCode===null)encoder.kill()
    rmSync(dest,{force:true})
  }
}

async function draw(segments){
  const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:{ignored:['**']}},
    optimizeDeps:{entries:['december.html']},logLevel:'error'})
  let browser
  try{
    await server.listen()
    const args=['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']
    if(process.platform==='darwin')args.push('--enable-features=Metal')
    browser=await chromium.launch({channel:'chrome',args})
    const page=await browser.newPage({viewport:{width:w,height:h}})
    const errors=[]
    const check=()=>{if(errors.length)throw Error(errors[0])}
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.status()+' '+r.url())})
    await page.route('**/reel.html*',r=>r.fulfill({contentType:'text/html',
      body:'<link rel="stylesheet" href="/src/december/december.css"><canvas id="screen"></canvas>'}))
    await page.goto(server.resolvedUrls.local[0]+'reel.html?capture')
    await page.evaluate(async({w,h,rate,start,at})=>{
      const canvas=document.getElementById('screen')
      canvas.width=w;canvas.height=h
      const {December,plates}=await import('/src/december/reel.ts')
      const art=await plates()
      const reel=new December(canvas,{prepareNext(){}},art)
      for(const family of ['700 48px Gotham','900 48px Gotham','600 24px Jet','600 32px Work']){
        if(!(await document.fonts.load(family)).length)throw Error('Missing '+family)
      }
      const matte=document.createElement('canvas')
      matte.width=w;matte.height=h
      const c=matte.getContext('2d',{alpha:false})
      window.expose=frame=>{
        const t=frame/rate
        reel.prepareNext(start+t)
        // Short centred exposures for the fastest moves. The projected
        // film frames already integrate the shutter in the feed direction.
        // Claude's film draws every one of its own frames. No exposure
        // may reach across the cuts on either side of it.
        const swept=(t>=at.orbit-.81&&t<at.hearing+.3)||
          (t>=at.planet+4.88&&t<at.waymo+.65)||(t>at.astra-1.41&&t<at.astra-.01)||
          (t>=at.claude-.5&&t<at.opus-.01)||(t>at.pretraining+.01&&t<at.pretraining+.34)||(t>=at.wait-.79&&t<at.wait+.55)||
          (t>=at.voyager-1.02&&t<at.voyager+.45)||(t>=at.cosmos-1.28)
        if(swept){
          let total=0
          for(const delta of [-1,0,1]){
            const weight=delta===0?2:1
            total+=weight
            reel.frameAt(start+t+delta*.163/rate)
            c.globalAlpha=weight/total
            c.drawImage(canvas,0,0)
          }
        }else reel.frameAt(start+t)
        return (swept?matte:canvas).toDataURL('image/jpeg',1).split(',')[1]
      }
    },{w,h,rate,start,at})
    for(const segment of segments)await take(page,check,...segment)
  }finally{
    await browser?.close()
    await server.close()
  }
}

function stamp(t){
  const v=Math.round(1000*t)
  const pair=x=>String(Math.floor(x)).padStart(2,'0')
  return '00:'+pair(v/60000)+':'+pair(v/1000%60)+','+String(v%1000).padStart(3,'0')
}
function titles(){
  const p=JSON.parse(readFileSync('art/december/listen.json','utf8'))
  const films={astra:sounds(),opus:sonnet()}
  const entries=shots.flatMap(({id,start})=>{
    const cues=films[id]??p[id]
    if(!cues)throw Error('Missing audio captions for '+id)
    // Claude's film counts from its first beat, one bar into the shot.
    const from=id==='opus'?poem:start
    return cues.map(([a,b,line])=>[from+a,from+b,line])
  })
  return entries.map(([a,b,line],i)=>{
    if(a<0||a>=b||b>end||b>(entries[i+1]?.[0]??end)+1e-6)throw Error('Wrong caption timing at '+a)
    if(line.length>40||line.length/(b-a)>16)throw Error('Check caption reading speed at '+a)
    return (i+1)+'\n'+stamp(a)+' --> '+stamp(b)+'\n'+line+'\n'
  }).join('\n')+'\n'
}

// Claude's film only needs a line if it borrows a recording.
const credits=['astra','opus'].map(name=>'art/'+name+'/credit.txt')
  .filter((file,i)=>!i||existsSync(file)).map(file=>readFileSync(file,'utf8').trim()).join('\n')

function assemble(paths){
  const meta=base+'.ffmeta',cc=base+'.srt',join=base+'.txt'
  const tmp=base+'.tmp.mp4'
  const chapters=shots.map(({id,start},i)=>[
    '[CHAPTER]','TIMEBASE=1/1000','START='+Math.round(start*1000),
    'END='+Math.round((shots[i+1]?.start??end)*1000),'title='+guide[id].title
  ].join('\n'))
  writeFileSync(meta,';FFMETADATA1\n'+chapters.join('\n')+'\n')
  writeFileSync(cc,titles())
  // A score, credit or chapter-only revision can reuse the whole picture.
  const input=paths.length?['-f','concat','-safe','0','-i',join]:['-i',out]
  if(paths.length)writeFileSync(join,paths.map(path=>"file '"+resolve(path).replaceAll("'","'\\''")+"'").join('\n')+'\n')
  execFileSync('ffmpeg',[...ff,...input,'-i',score,'-i',cc,'-i',meta,
    '-map','0:v:0','-map','1:a:0','-map','2:s:0','-map_chapters','3','-map_metadata','3',
    '-c:v','copy',
    // Keep the same BT.709 signal across cuts, even if an older print
    // carried the browser’s embedded JPEG profile instead of H.264 VUI.
    ...(remux||reuse?['-bsf:v','h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1']:[]),
    '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-c:a','aac','-b:a','320k','-c:s','mov_text','-disposition:s:0','0',
    '-metadata:s:s:0','language=eng','-metadata:s:s:0','handler_name=English · Sounds and music',
    '-metadata','title=AATF’s 2026 AI Year in Review · December',
    '-metadata','comment='+credits,
    // The default LCM of the video, audio and caption clocks can reach
    // 48 MHz. Astra's 57.6-second chapter would overflow the QT duration.
    '-movie_timescale','48000','-movflags','+faststart+write_colr','-t',String(end),tmp],{stdio:'inherit'})
  optionalTrack(tmp)
  verify(tmp,end)
  const readback=JSON.parse(execFileSync('ffprobe',['-v','error','-show_chapters','-of','json',tmp])).chapters
  if(readback.length!==shots.length||shots.some(({id,start},i)=>
    Number(readback[i].start_time)!==start||Number(readback[i].end_time)!==(shots[i+1]?.start??end)||
    readback[i].tags?.title!==guide[id].title))
    throw Error('Check chapter names and timecodes')
  renameSync(tmp,out)
  if(!retain)for(const path of paths)rmSync(path,{force:true})
  console.log(out,frames(end),'frames')
}

const segments=[[base+'-before.mp4',0,at.astra],[base+'-after.mp4',at.scanner,end]]
const city=base+'-city.mp4'
if(!existsSync(score)||Math.abs(duration-at.scanner+at.astra)>1e-6)throw Error('Check December and Astra recordings')
verify(approved,duration)
titles()
if(remux){
  verify(out,end)
  assemble([])
}else{
  if(!(reuse&&segments.every(([path])=>existsSync(path))))await draw(segments)
  for(const [path,from,to] of segments)verify(path,to-from)
  execFileSync('ffmpeg',[...ff,'-i',approved,'-map','0:v:0','-map_metadata','-1','-map_chapters','-1','-c:v','copy',city])
  verify(city,duration)
  assemble([segments[0][0],city,segments[1][0]])
}
