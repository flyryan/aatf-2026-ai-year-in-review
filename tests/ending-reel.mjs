import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join as path} from 'node:path'
import {split,range,encoding,join,verify,compare} from '../tools/ending/reel.mjs'
import {duration} from '../src/ending/timing.ts'

test('Every frame of the ending belongs to exactly one piece',()=>{
  for(const fps of [24,30,60])for(const [from,to] of [[0,duration],[51.2,54.4],[12.34,12.4],[0,.02]]){
    const [first,last]=range(from,to,fps)
    for(let n=1;n<=40;n++){
      const pieces=split(first,last,n),frames=pieces.flatMap(([a,b])=>Array.from({length:b-a},(_,i)=>a+i))
      assert.deepEqual(frames,Array.from({length:last-first},(_,i)=>first+i),`${from} to ${to} at ${fps} in ${n}`)
      const long=pieces.map(([a,b])=>b-a)
      if(last>first)assert.ok(Math.min(...long)>0&&Math.max(...long)-Math.min(...long)<=1)
    }
  }
})

test('The whole ending has its full number of frames',()=>{
  for(const fps of [30,60]){
    assert.ok(Math.abs(duration*fps-Math.round(duration*fps))<1e-6,'it ends between two frames')
    assert.deepEqual(range(0,duration,fps),[0,Math.round(duration*fps)])
  }
})

test('Another picture counts as a jump, softer edges do not',()=>{
  const a=Buffer.alloc(40000,60),edges=Buffer.from(a),other=Buffer.from(a)
  for(let p=0;p<a.length;p+=100)edges[p]+=p%400?1:9
  other.fill(200,0,100)
  assert.deepEqual(compare(a,a),{most:0,many:0,mean:0,jump:false})
  assert.equal(compare(a,edges).most,9);assert.equal(compare(a,edges).many,.01);assert.equal(compare(a,edges).jump,false)
  assert.equal(compare(a,other).jump,true)
})

// Each frame carries its own number as eight black or white bars.
const w=128,h=32,fps=30
const drawn=i=>{
  const b=Buffer.alloc(w*h*4,255)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)b.fill(i>>(x>>4)&1?235:20,(y*w+x)*4,(y*w+x)*4+3)
  return b
}
const shown=b=>Array.from({length:8},(_,k)=>b[(16*w+k*16+8)*3]>128?1<<k:0).reduce((x,y)=>x+y)

test('Joined pieces show every frame once and in order, with their sound',{skip:spawnSync('ffmpeg',['-version']).error&&'FFmpeg is not here'},()=>{
  const folder=mkdtempSync(path(tmpdir(),'reel-'))
  try{
    const sound=path(folder,'sound.m4a')
    // A click at two seconds, so its place can be found again.
    execFileSync('ffmpeg',['-loglevel','error','-f','lavfi','-i','aevalsrc=if(between(t\\,2\\,2.02)\\,sin(6283*t)\\,0):s=48000:d=7','-c:a','aac',sound])
    for(const [first,last,n,whole] of [[0,210,4,true],[45,150,3,false]]){
      const paths=split(first,last,n).map(([a,b],k)=>{
        const file=path(folder,k+'.mp4')
        execFileSync('ffmpeg',encoding({w,h,fps,threads:2},file),{input:Buffer.concat(Array.from({length:b-a},(_,i)=>drawn(a+i)))})
        return file
      })
      const out=path(folder,'out.mp4'),frames=last-first
      join(paths,{sound,from:first/fps,span:frames/fps,whole},out)
      verify(out,{w,h,fps,frames})
      const back=execFileSync('ffmpeg',['-loglevel','error','-i',out,'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{maxBuffer:1<<28})
      assert.deepEqual(Array.from({length:back.length/(w*h*3)},(_,i)=>shown(back.subarray(i*w*h*3,(i+1)*w*h*3))),Array.from({length:frames},(_,i)=>first+i))
      const heard=execFileSync('ffmpeg',['-loglevel','error','-i',out,'-f','f32le','-ac','1','pipe:1'],{maxBuffer:1<<28})
      const click=new Float32Array(heard.buffer,heard.byteOffset,heard.length>>2).findIndex(x=>Math.abs(x)>.2)/48000
      assert.ok(Math.abs(click-(2-first/fps))<.004,'the click is at '+click)
      assert.throws(()=>verify(out,{w,h,fps,frames:frames+1}))
    }
  }finally{rmSync(folder,{recursive:true,force:true})}
})
