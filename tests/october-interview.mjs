import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import take from '../art/october/numberphile.json' with {type:'json'}

function tracks(file){
  return JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file])).streams
}

test('the Numberphile excerpt retains the opening pause and synchronizes all 224 original frames',async()=>{
  assert.equal(take.frames,224)
  assert.equal(take.firstSecond,1045.68)
  assert.equal(Math.round(take.firstSecond*take.fps)+take.frames,26366) // 17:34.64
  assert.equal(take.lead*take.fps+take.frames,230)
  const film='public/'+take.movie
  const [video,extra]=tracks(film)
  assert.equal(extra,undefined,'the master provides the voice')
  assert.equal(video.codec_name,'h264')
  assert.equal(video.r_frame_rate,take.fps+'/1')
  assert.equal(video.width,video.height)
  assert.equal(Number(video.nb_frames),take.frames)
  assert.equal(Number(video.duration),take.frames/take.fps)
  const bytes=readFileSync(film)
  assert.ok(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'))
  const [audio]=tracks('art/october/foley/numberphile.flac')
  assert.equal(audio.channels,1)
  assert.equal(Number(audio.sample_rate),48000)
  assert.equal(Number(audio.duration_ts),take.frames*48000/take.fps)
  for(const ext of ['webp','avif']){
    const poster=await sharp(film.replace('.mp4','.'+ext)).metadata()
    assert.equal(poster.width,video.width)
    assert.equal(poster.height,video.height)
  }
})
