// Render the whole standalone passage. Intermediate frames stay on the
// GPU. Only the integrated exposure needs to cross into the encoder.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdirSync,readFileSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {withCamera} from './camera.mjs'
import {captions,optionalTrack} from './captions.mjs'
import {duration,cues} from '../../src/astra/cues.ts'
import {loopLength} from '../../src/astra/roller.ts'

const {values:v}=parseArgs({options:{
  proof:{type:'boolean'},portrait:{type:'boolean'},stills:{type:'boolean'},
  offline:{type:'boolean'},loop:{type:'boolean'},uhd:{type:'boolean'}
}})
if(v.uhd&&v.proof)throw new Error('Choose either a 720p proof or a 4K master')
const out='working/december/astra/renders'
mkdirSync(out,{recursive:true})
const file='AATF-2026-Astra'
const label=(v.uhd?'-4K':'')+(v.portrait?'-Portrait':'')+(v.stills?'-Reduced':'')+(v.loop?'-Loop':'')
const destination=v.proof?out+'/Review'+label+'.mp4':file+label+'.mp4'
const tmp=out+'/render'+label+'-'+process.pid+'.mp4'
const cc=tmp+'.srt'
const span=v.loop?loopLength:duration
const rate=v.proof?30:60,n=span*rate
const [width,height]=v.proof?[1280,720]:v.uhd?[3840,2160]:[1920,1080]
const [w,h]=v.portrait?[height,width]:[width,height]
const track='working/december/astra/audio/'+(v.loop?'Loop':'City')+'.wav'
if(v.loop&&!existsSync(track))throw new Error('Record the extra bar with tools/astra/loop.py first')
if(!Number.isInteger(n))throw new Error('Duration must lie on a frame boundary')
const mix=existsSync(track)?track:'public/astra/score.m4a'
const video='scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,'+
  'format=yuv420p,setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709'
const transcode=mix.endsWith('wav')
const opts=['-nostdin','-loglevel','error','-y','-framerate',String(rate),'-f','image2pipe',
  '-vcodec','mjpeg','-i','pipe:0','-i',mix,'-i',cc,'-map','0:v','-map','1:a','-map','2:s:0',
  '-c:s','mov_text','-disposition:s:0','0','-metadata:s:s:0','language=eng',
  '-metadata:s:s:0','handler_name=English · Sounds and music',
  '-vf',video,'-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
  '-c:v','libx264','-pix_fmt','yuv420p','-crf',v.proof?'18':'15','-preset',v.proof?'veryfast':'fast',
  '-force_key_frames',cues.slice(1).map(c=>c[0]).join(','),'-g',String(rate*2),
  ...transcode?['-c:a','aac','-b:a','320k']:['-c:a','copy'],'-movflags','+faststart','-t',String(span),
  '-metadata','title=AATF’s 2026 AI Year in Review · The City That Answered'+(v.loop?' · Loop':''),
  '-metadata','comment='+readFileSync('art/astra/credit.txt','utf8').trim(),tmp]
const began=Date.now()
await withCamera(async(page,check)=>{
  const length=await page.locator('#position').getAttribute('max')
  if(Number(length)!==duration)throw new Error('Rebuild the standalone film first')
  writeFileSync(cc,captions(v.loop))
  const child=spawn('ffmpeg',opts,{stdio:['pipe','ignore','inherit']})
  const done=once(child,'exit')
  let error
  child.stdin.on('error',e=>{error=e})
  const reduced=!!v.stills,master=!v.proof
  try{
    await page.evaluate(([w,h,rate,master,reduced])=>{
      const exposure=document.createElement('canvas')
      exposure.width=w;exposure.height=h
      const c=exposure.getContext('2d',{alpha:false})
      const frame=document.querySelector('#screen')
      const interval=1/rate
      window.expose=async t=>{
        // Symmetric subframes leave every impact centred on its cue.
        // The printed edge has its own shutter along the feed axis.
        const blend=master&&!reduced&&t>=1.58&&t<55.39
        if(blend){
          c.globalAlpha=1
          const turn=t>8.36&&t<38.45
          const shutter=interval*(turn?.214:.157)
          const samples=turn?[-1,-.5,0,.5,1]:[-1,0,1]
          let total=0
          for(const part of samples){
            const k=1-.39*Math.abs(part)
            total+=k
            c.globalAlpha=k/total
            await window.capture(t+part*shutter,w,h,false)
            c.drawImage(frame,0,0)
          }
        }else await window.capture(t,w,h,reduced)
        return (blend?exposure:frame).toDataURL('image/jpeg',master?1:.963).split(',')[1]
      }
    },[w,h,rate,master,reduced])
    for(let i=0;i<n;i++){
      const jpeg=await page.evaluate(t=>window.expose(t),i/rate)
      check()
      if(error)throw error
      if(!jpeg||jpeg.length<800)throw new Error('Empty frame '+i)
      if(!child.stdin.write(Buffer.from(jpeg,'base64')))await once(child.stdin,'drain')
      if(i%(rate*4)===0)console.log((i/rate).toFixed(2),'s',((Date.now()-began)/1000).toFixed(1),'s elapsed')
    }
    child.stdin.end()
    const [code]=await done
    if(code!==0)throw new Error('FFmpeg exited '+code)
    check()
    optionalTrack(tmp)
    renameSync(tmp,destination)
    console.log(destination,n,'frames',Math.round((Date.now()-began)/1000),'s elapsed')
  }finally{
    if(child.exitCode===null)child.kill()
    rmSync(cc,{force:true})
    rmSync(tmp,{force:true})
  }
},v.offline?file+'.html':undefined,v.loop)
