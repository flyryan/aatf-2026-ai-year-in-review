// Take only the quoted passage from a local copy of the Numberphile interview.
// For a partial source, the second argument is the timestamp of its first frame.
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import take from '../art/riemann/numberphile.json' with {type:'json'}

const [, ,video,offset='0']=process.argv
if(!video)throw Error('Provide the Numberphile interview and optionally the in-point of the source file')
const start=Number((take.firstSecond-Number(offset)).toFixed(6))
const seconds=take.frames/take.fps, end=Number((start+seconds).toFixed(6))
const target='public/'+take.movie
const input=['-nostdin','-v','error','-y','-i',video]
const info=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',file])).streams
const source=info(video).find(s=>s.codec_type==='video')
if(start<0||source.width!==1920||source.height!==1080||source.r_frame_rate!==take.fps+'/1')
  throw Error('Check the interview edition, dimensions and cadence')
// Keep the full height. Center the fixed crop on the speaker in the aperture.
// No rate conversion, interpolation, motion tracking or second audio stream.
execFileSync('ffmpeg',[...input,'-an','-vf',
  'trim=start='+start+':end='+end+',setpts=PTS-STARTPTS,crop=1080:1080:530:0,scale=960:960:flags=lanczos',
  '-c:v','libx264','-crf','23','-preset','slow','-g','25','-movflags','faststart',target])
const [picture,extra]=info(target)
if(extra||Number(picture.nb_frames)!==take.frames||Number(picture.duration)!==seconds)
  throw Error('Check the cut before the interviewer returns')
// Begin in the room tone before “I mean”. The fades stay inside the
// original pauses, keeping the first consonant and final question intact.
execFileSync('ffmpeg',[...input,'-vn','-af',
  'atrim=start='+start+':end='+end+',asetpts=PTS-STARTPTS,afade=in:st=0:d=0.037,afade=out:st='+(seconds-.1)+':d=0.1',
  '-ar','48000','-ac','1','-sample_fmt','s32','art/riemann/foley/numberphile.flac'])
// Reduced motion gets a real frame, with the same original sound.
const still=execFileSync('ffmpeg',['-v','error','-ss',String(seconds-1.8),'-i',target,'-frames:v','1','-c:v','png','-f','image2pipe','-'],{maxBuffer:5e6})
for(const format of ['webp','avif']){
  await sharp(still)[format]({quality:format==='avif'?66:90,effort:5})
    .toFile(target.replace('.mp4','.'+format))
}
console.log(take.title,start,end,seconds,'seconds',take.frames,'frames')
