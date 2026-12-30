import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {brotliDecompressSync} from 'node:zlib'

// Every letter a font file can set, from its table of characters.
function letters(name){
  const file=readFileSync('public/fonts/'+name),has=new Set()
  let b
  if(file.toString('latin1',0,4)==='wOF2'){
    let at=48,from=0
    const number=()=>{let n=0,v;do{v=file[at++];n=n*128+(v&127)}while(v&128);return n}
    for(let n=file.readUInt16BE(12);n;n--){
      const flags=file[at++],kind=flags&63,packed=[10,11].includes(kind)?flags>>6!==3:flags>>6>0
      if(kind===63)at+=4
      const full=number(),size=packed?number():full
      if(kind===0)b=[from,size]
      from+=size
    }
    const all=brotliDecompressSync(file.subarray(at,at+file.readUInt32BE(20)))
    b=all.subarray(b[0],b[0]+b[1])
  }else for(let i=0;i<file.readUInt16BE(4);i++){
    const row=12+16*i
    if(file.toString('latin1',row,row+4)==='cmap')b=file.subarray(file.readUInt32BE(row+8))
  }
  for(let i=0;i<b.readUInt16BE(2);i++){
    const t=b.subarray(b.readUInt32BE(8+8*i)),n=t.readUInt16BE(6)
    if(b.readUInt16BE(4+8*i)===1||t.readUInt16BE(0)!==4)continue
    for(let k=0;k<n;k+=2){
      const last=t.readUInt16BE(14+k),first=t.readUInt16BE(16+n+k),delta=t.readUInt16BE(16+2*n+k),jump=16+3*n+k,skip=t.readUInt16BE(jump)
      for(let v=first;v<=last&&v<65535;v++)if((skip?t.readUInt16BE(jump+skip+2*(v-first)):v+delta)%65536)has.add(v)
    }
  }
  return has
}
const [bold,black,work,jet]=['Gotham-Bold.otf','Gotham-Black.otf','work.woff2','jetbrains.woff2'].map(letters)
// Jet stands behind the other two in type(), label() and the captions.
const carried=v=>jet.has(v)||[bold,black,work].every(f=>f.has(v))
const strings=code=>[...code.replace(/^\s*\/\/.*$/gm,'').matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/gs)].map(m=>m[2]).join('')
const missing=s=>[...new Set(s.replace(/\\u\{?([\da-f]{4})\}?/gi,(_,v)=>String.fromCharCode(parseInt(v,16))))].filter(v=>v>=' '&&!carried(v.codePointAt(0)))

test('the font files are read right',()=>{
  assert.deepEqual([work.size,jet.size],[232,243])
  for(const f of [bold,black])assert.ok([344,357].includes(f.size),'neither Gotham nor the stand-in')
  for(const v of '∀∃∈→∑≠∧≈πε∣ő◀⅝')assert.ok(jet.has(v.codePointAt(0)),v)
  assert.ok(bold.has(65)&&!bold.has(0x2248)&&!work.has(0x3c0)&&!jet.has(0x2728))
})

// On an iPad the film froze for 4.8 seconds at 13:16 while our font lacked the
// signs at 12:15, and never once it had them. Most likely Safari searches the
// device's fonts for a missing letter, and the next font a scene names waits.
test('no scene draws a letter that the film’s own fonts lack',()=>{
  // Claude's town and the sources are pages, not scenes.
  const scenes=readdirSync('src',{recursive:true}).filter(f=>f.endsWith('.ts')&&!/^(breakdown|content)\//.test(f))
  // The captions turn the non-breaking hyphen into a plain one as they draw.
  // The poem's ✨ is three stars of our own.
  const handled={'october/captions.ts':'‑','september/captions.ts':'‑','september/copy.ts':'‑','overture/player.ts':'‑','october/sky/aurora.ts':'✨'}
  assert.ok(scenes.length>300)
  for(const f of scenes)assert.deepEqual(missing(strings(readFileSync('src/'+f,'utf8'))).filter(v=>!(handled[f]??'').includes(v)),[],f)
  for(const month of ['october','november','december'])
    assert.deepEqual(missing(readFileSync('art/'+month+'/captions.json','utf8')).filter(v=>v!=='‑'&&v!=='✨'),[],month)
  assert.deepEqual(missing('≈ π ő'),[])
  assert.deepEqual(missing('⊕ GPT‑6'),['⊕','‑'])
})

// Georgia is on no Android phone. The film's own typewriter face stood in for it there, on every newspaper.
test('where a device has no Georgia, its own book face stands in',async()=>{
  const {type,beside}=await import('../src/overture/paint.ts'),{label}=await import('../src/november/workshop/stage.ts')
  const fonts=[],c={globalAlpha:1,save(){},restore(){},fillText(){},measureText:()=>({width:0}),set font(f){fonts.push(f)}}
  type(c,'AI News Daily',0,0,54,'#000','bold Georgia');label(c,'Paris Call',0,0,29,'#000','bold Georgia');type(c,'AATF',0,0,20,'#000','700 Gotham')
  assert.deepEqual(fonts,['bold 54px Georgia,serif,Jet','bold 29px Georgia,serif,Jet','700 20px Gotham,Jet,sans-serif'])
  assert.equal(beside('italic Georgia'),',serif,Jet')
  // Nobody asks for it past those two without naming what follows it.
  for(const f of readdirSync('src',{recursive:true}).filter(f=>f.endsWith('.ts')&&!f.endsWith('faces.ts')))
    for(const line of readFileSync('src/'+f,'utf8').split('\n'))
      if(/\.font=.*px[^']*Georgia/.test(line))assert.match(line,/Georgia,\s*["\w ,]*serif/,f)
})
