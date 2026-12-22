import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

export const rate=24000, channels=2
export const frame=t=>Math.round(t*rate)*channels
export const slice=(track,a,b)=>track.subarray(frame(a),frame(b))

// Seek to an earlier packet, then decode through the requested sample.
// In particular, never seek to packet zero and discard the priming edit.
export function decode(file,a,seconds) {
  const offset=Math.max(0,a-2),bytes=frame(seconds)*4
  const seek=offset?['-ss',String(offset)]:[]
  const data=execFileSync('ffmpeg',['-nostdin','-v','error',...seek,'-i',file,
    '-ss',String(a-offset),'-t',String(seconds),'-ar',String(rate),'-ac','2','-f','f32le','-'],
    {maxBuffer:bytes+4096})
  assert.equal(data.length,bytes,file)
  return new Float32Array(data.buffer,data.byteOffset,bytes/4)
}

export function level(x,mono=false) {
  let sum=0
  for(let i=0;i<x.length;i+=2) {
    const l=x[i],r=x[i+1]
    sum+=mono ? .5*(l+r)**2 : l*l+r*r
  }
  return 10*Math.log10(sum/x.length+1e-16)
}

export function correlation(x,y) {
  assert.equal(x.length,y.length)
  let xx=0,yy=0,xy=0
  for(let i=0;i<x.length;i++) {
    xx+=x[i]*x[i];yy+=y[i]*y[i];xy+=x[i]*y[i]
  }
  return xy/Math.sqrt(xx*yy)
}

export function strongestEdge(track) {
  let hit=0,best=0
  for(let i=2;i<track.length;i++) {
    const edge=Math.abs(track[i]-track[i-2])
    if(edge>best) {hit=i;best=edge}
  }
  return {offset:Math.floor(hit/channels)/rate,peak:best}
}

export function edges(track) {
  return track.subarray(channels).map((sample,i)=>sample-track[i])
}

// Use fast attacks to hear the moving sounds over the sustained strings.
export function balance(track) {
  let left=0,right=0
  for(let i=2;i<track.length;i+=2) {
    left+=(track[i]-track[i-2])**2
    right+=(track[i+1]-track[i-1])**2
  }
  return Math.log(right/left)
}

// Look for the note independent of the level of the continuing strings.
// Allow slight differences in tuning and flutter from the pickup.
export function note(track,key) {
  const omega=2*Math.PI*(440*2**((key-69)/12))/rate
  let loudest=0
  for(const tuning of [.992,.996,1,1.004,1.008]) {
    let real=0,imag=0
    for(let i=0;i<track.length;i+=2) {
      const x=(track[i]+track[i+1])/2
      const phase=i/2*omega*tuning
      real+=Math.cos(phase)*x
      imag+=Math.sin(phase)*x
    }
    loudest=Math.max(loudest,4*Math.hypot(real,imag)/track.length)
  }
  return 20*Math.log10(loudest)
}
