// Decode every frame of a screening copy. Detect a dropped last frame,
// blank handoff, freeze or accidental whole-frame flash after encoding.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {duration as chapter,hits} from '../../src/astra/cues.ts'
import {loopLength} from '../../src/astra/roller.ts'
import {captions} from './captions.mjs'

const files=process.argv.slice(2)
if(!files.length)files.push('AATF-2026-Astra.mp4')
for(const path of files){
  const loop=path.endsWith('-Loop.mp4')
  const duration=loop?loopLength:chapter
  const {streams,format}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json',path]))
  const [v,a,s]=streams
  const rate=Number(v.nb_frames)/duration
  assert.equal(streams.length,3)
  assert.equal(v.disposition.default,1)
  assert.equal(a.disposition.default,1)
  assert.equal(s.codec_name,'mov_text')
  assert.equal(s.tags.language,'eng')
  assert.equal(s.disposition.default,0)
  assert.equal(s.disposition.forced,0)
  const text=execFileSync('ffmpeg',['-nostdin','-v','error','-i',path,'-map','0:s:0','-f','srt','-'])
  assert.equal(text.toString().replaceAll('\r',''),captions(loop))
  assert.ok([30,60].includes(rate))
  assert.equal(Number(v.duration),duration)
  assert.equal(Number(a.duration),duration)
  assert.equal(a.channels,2)
  assert.equal(a.sample_rate,'48000')
  assert.ok(v.width*9===v.height*16||v.width*16===v.height*9)
  if(path.includes('-4K-')||path.endsWith('-4K.mp4')){
    assert.deepEqual([Math.max(v.width,v.height),Math.min(v.width,v.height),rate],[3840,2160,60])
  }
  assert.equal(v.color_space,'bt709')
  assert.match(format.tags.comment,/VocalSet/)
  for(const t of Object.values(hits).flat())assert.ok(Math.abs(t*rate-Math.round(t*rate))<1e-5)
  const [w,h]=v.height>v.width?[90,160]:[160,90]
  const bytes=execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i',path,'-an',
    '-vf','scale='+w+':'+h+':flags=area,format=gray','-f','rawvideo','-'],
    {maxBuffer:w*h*(+v.nb_frames+2)})
  assert.equal(bytes.length,w*h*v.nb_frames)
  let prev=0,peak=0,least=255
  for(let n=0;n<v.nb_frames;n++){
    const size=w*h,start=n*size
    let sum=0,diff=0
    for(let j=start;j<start+size;j++){
      const k=bytes[j]
      sum+=k
      if(n)diff+=Math.abs(k-bytes[j-size])
    }
    const light=sum/size
    assert.ok(light>4&&light<235,'Blank picture at '+n/rate)
    if(n)peak=Math.max(peak,Math.abs(light-prev))
    if(n)least=Math.min(least,diff/size)
    prev=light
  }
  assert.ok(peak<16,'Large brightness jump between frames')
  if(loop){
    let d=0
    const size=w*h
    for(let j=0;j<size;j++)d+=Math.abs(bytes[j]-bytes[bytes.length-size+j])
    assert.ok(d/size<1,'Jump at loop point')
    console.log('Loop boundary mean luma difference',(d/size).toFixed(3),'/ 255')
  }
  if(!path.includes('-Reduced'))assert.ok(least>.006,'Frozen frame')
  console.log(path,v.nb_frames,'frames verified. Peak change in mean luma',peak.toFixed(2),'/ 255')
}
