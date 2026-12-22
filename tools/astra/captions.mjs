import {closeSync,openSync,readSync,writeSync} from 'node:fs'
import {sounds} from '../../src/astra/sounds.ts'

function stamp(t){
  const ms=Math.round(t*1000)
  if(ms<0||ms>=60000)throw new Error('Expected a cue in the one-minute short')
  return '00:00:'+String(Math.floor(ms/1000)).padStart(2,'0')+','+String(ms%1000).padStart(3,'0')
}
export function captions(loop=false){
  return sounds(loop).map(([from,to,line],i)=>
    `${i+1}\n${stamp(from)} --> ${stamp(to)}\n${line}\n`).join('\n')+'\n'
}

// For a single subtitle stream the MOV muxer enables the track even with
// -disposition:s:0 0. Keep timed text selectable, but off on first play.
// https://developer.apple.com/documentation/quicktime-file-format/track_header_atom/flags
export function optionalTrack(path){
  const fd=openSync(path,'r+')
  try{
    // +faststart places the movie header first. Only examine the atoms
    // within it and only touch the single text track's enabled bit.
    const prefix=Buffer.alloc(2**20)
    const read=readSync(fd,prefix,0,prefix.length,0)
    const u32=i=>prefix.readUInt32BE(i)
    const fourcc=i=>prefix.toString('ascii',i,i+4)
    function* atoms(from,to,name){
      for(let i=from;i+8<=to;){
        const n=u32(i)
        if(n<8||i+n>to)throw new Error('Unexpected MP4 layout')
        if(fourcc(i+4)===name)yield [i+8,i+n]
        i+=n
      }
    }
    function first(range,type){
      const atom=atoms(...range,type).next().value
      if(!atom)throw new Error('Missing '+type+' in MP4 header')
      return atom
    }
    const moov=first([0,read],'moov')
    const tracks=[...atoms(...moov,'trak')].filter(trak=>{
      const media=first(trak,'mdia')
      const [handler,end]=first(media,'hdlr')
      if(end-handler<12||!['sbtl','text','subt'].includes(fourcc(handler+8)))return false
      // The QuickTime chapters are another text track. Only select the
      // timed-text sample entry, leaving the chapter reference untouched.
      const [desc,limit]=first(first(first(media,'minf'),'stbl'),'stsd')
      return limit-desc>=16&&fourcc(desc+12)==='tx3g'
    })
    if(tracks.length!==1)throw new Error('Expected one subtitle track')
    const [i,end]=first(tracks[0],'tkhd')
    if(i+4>end)throw new Error('Truncated track flags')
    if(prefix[i+3]&1){
      prefix[i+3]&=0xfe
      if(writeSync(fd,prefix,i+3,1,i+3)!==1)throw new Error('Could not disable automatic captions')
    }
  }finally{
    closeSync(fd)
  }
}
