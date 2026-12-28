import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {createServer} from 'vite'
import sharp from 'sharp'
import {browser,Canvas,forever,faults,acted,during} from './lib/graphics.mjs'

// An iPad closes a page that holds too much. What the film has painted for a chapter goes when the
// chapter is over (src/overture/kept.ts, tidy), and is painted again for whoever comes back. Here the
// whole film is played on canvases that draw nothing (lib/graphics.mjs), as it runs in Safari. It says
// how much is held at every moment, and whether somebody misses something that has gone.
// Runs on the PC, about three minutes:
//   node --experimental-strip-types --test tests/parts.mjs    STEP=.4 SIZE=1902x1341 SHOW=1
const {SIZE='1902x1341',STEP='.4',SHOW=''}=process.env,[w,h]=SIZE.split('x').map(Number)
const own=readdirSync('public',{recursive:true}),cels=Object.fromEntries(own.filter(f=>/\.(webp|jpg|svg)$/.test(f)||f.endsWith('.avif')&&!own.some(o=>o===f.slice(0,-4)+'webp'||o===f.slice(0,-4)+'jpg')).map(f=>[f,['0',1000]]))
const place=url=>'public/'+url.replace(/^\.\//,'').replace(/\?.*/,'')
browser(async at=>{const {width,height}=await sharp(typeof at==='string'?place(at):Buffer.from(await at.arrayBuffer())).metadata();return [width,height]},{vendor:'Apple',meta:{'film-rewind':'','film-audio':'none','film-cels':JSON.stringify(cels)}})
innerWidth=w;innerHeight=h
let now=0
const things=new Map,wrong=new Map,lines=s=>s.split('\n').slice(1).filter(l=>/\/src\//.test(l)&&!/sheet \(|overture\/kept/.test(l)).slice(0,3).map(l=>l.trim().replace(/^at /,'').replace(/\(?[^ (]*\/src\//,'').replace(/\)$/,'')).join(' < ')
const note=el=>{if(!el.forever&&!things.has(el.made+el.width))things.set(el.made+el.width,0);all.add(new WeakRef(el))},all=new Set,seen=new WeakSet
const get=Canvas.prototype.getContext
Canvas.prototype.getContext=function(kind,o){
  const pen=get.call(this,kind,o)
  if(!seen.has(this)){seen.add(this);note(this)}
  if(pen&&kind==='2d'&&!pen.noting){
    pen.noting=true
    // A browser refuses to draw from a canvas without dots, and from a bitmap that was closed.
    for(const k of ['lay','createPattern']){const mine=pen[k];pen[k]=function(im,...a){
      if(im&&'made' in im&&(!im.width||!im.height)&&!wrong.has(im.made))wrong.set(im.made,`${now.toFixed(1)} drawn after it had gone: ${lines(im.made)}, by ${lines(Error().stack)}`)
      return mine.call(this,im,...a)}}
  }
  return pen
}
const bitmap=globalThis.createImageBitmap
globalThis.createImageBitmap=async(...a)=>{const made=Error().stack,b=await bitmap(...a);b.made=made;note(b);return b}
globalThis.fetch=async url=>{const from=new Response(readFileSync(place(String(url).replace('http://film/','')))),blob=await from.clone().blob();return Object.assign(from,{blob:async()=>Object.assign(blob,{address:String(url)})})}
const {setTimeout:later,clearTimeout:never}=globalThis,turns=new WeakSet
globalThis.setTimeout=(f,ms=0,...a)=>{if(ms>4&&ms!==16)return later(f,ms,...a);const i=setImmediate(f,...a);turns.add(i);return i}
globalThis.clearTimeout=i=>i&&turns.has(i)?clearImmediate(i):never(i)
console.log=(say=>(...a)=>String(a[0]).startsWith('THREE.')?undefined:say(...a))(console.log)
let asked
globalThis.playerAsked=o=>{asked=o}
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error',
  plugins:[{name:'no player',enforce:'pre',load:id=>id.endsWith('/src/overture/player.ts')?'export const player=globalThis.playerAsked':undefined}]})
test.after(()=>{ending?.dispose();return server.close()})
const load=path=>server.ssrLoadModule('/src/'+path)
const {borders,tidy}=await load('overture/kept.ts'),{need,prefetch}=await load('overture/stream.ts')
const {Ending}=await load('ending/reel.ts'),{length}=await load('ending/timing.ts'),{player}=await load('previously/player.ts'),{lead}=await load('previously/times.json')
let ending
player({length,cues:[],load:async canvas=>ending=await Ending.load(canvas)})
const screen=forever(new Canvas(w,h)),film=await asked.load(screen)
film.resize(w,h)
const errors=new Map,attempt=f=>{try{f()}catch(e){if(!errors.has(e.message))errors.set(e.message,now.toFixed(1)+' '+e.stack.split('\n').slice(0,4).join(' '))}}
const rest=()=>new Promise(go=>setImmediate(go))
const step=async t=>{
  during((now=t).toFixed(2))
  await need(t,()=>{},false)
  if(t-lead>0&&!ending.stands(t-lead)){const until=performance.now()+20000;await ending.arrive(()=>performance.now()<until?t-lead:undefined)}
  prefetch(t);attempt(()=>film.prepareNext(t));attempt(()=>film.frameAt(t,false))
  for(let i=0;i<6;i++)await rest()
}
// Only what nobody holds any more may be missing from the sum, so the memory is cleaned up first.
setFlagsFromString('--expose-gc')
const gc=runInNewContext('gc')
const held=async()=>{gc();await rest();let sum=0;for(const r of all){const el=r.deref();if(!el)all.delete(r);else sum+=el.width*el.height*4}return Math.round(sum/1e6)}
const said=()=>{const out=[...errors.values(),...wrong.values(),...[...faults.values()].map(f=>`${f.kind} ${lines(f.made)}`)];errors.clear();wrong.clear();faults.clear();return out}

test('the times of the parts are those of the chapters',async()=>{
  const at=Object.fromEntries(borders),is=async(name,path,read)=>{const real=read(await load(path));assert.ok(Math.abs(at[name]-real)<.05,`${name} begins at ${real}, kept.ts says ${at[name]}`)}
  await is('january','overture/film.ts',m=>m.length);await is('february','january/reel.ts',m=>m.length);await is('march','february/reel.ts',m=>m.length)
  await is('april','march/reel.ts',m=>m.length);await is('may','may/timing.ts',m=>m.may.start)
  for(const [name,before] of [['june','may'],['july','june'],['august','july'],['september','august'],['october','september'],['november','october'],['december','november'],['ending','december']])await is(name,before+'/timing.ts',m=>m.length)
})
// Some light is painted once and then kept, so a moment is drawn until two pictures of it are alike.
const picture=async t=>{
  let last,seen
  for(let k=0;k<20&&(!last||last.join()!==seen.join());k++){last=seen;seen=acted(()=>attempt(()=>film.frameAt(t,false))).map(a=>a.what);await rest()}
  return seen
}
const unlike=(a,b)=>{
  const n=new Map;for(const x of a)n.set(x,(n.get(x)??0)+1);for(const x of b)n.set(x,(n.get(x)??0)-1)
  const some=how=>[...n].filter(([,k])=>k*how>0).slice(0,3).map(([x])=>(how>0?'gone: ':'new: ')+x.slice(0,110))
  return [...some(1),...some(-1)].join('\n')
}
// To both sides of every border and into the middle of the chapters. A month that somebody plays into
// fades out the caption before it for 1.2 seconds, and one that somebody jumps to doesn't.
const times=borders.flatMap(([,at],i)=>{const from=Math.max(0,at+lead),to=(borders[i+1]?.[1]??length)+lead;return [from+1.4,from+2.6,from+9,(from+to)/2,to-6.3,to-.7]}).filter(t=>t<asked.length-1).sort((a,b)=>a-b)
const was=new Map
test('whoever plays the film to its end never holds much more than the chapter needs',async()=>{
  const rows=[],stops=[...times]
  for(let t=0,n=0;t<asked.length;t+=+STEP,n++){
    if(stops[0]<=t){const at=stops.shift();await step(at);was.set(at,await picture(at))}
    await step(t);if(n%5===0)rows.push([t,await held()])
  }
  if(SHOW)console.log(rows.filter((_,i)=>i%15===0).map(([t,mb])=>t.toFixed(0)+':'+mb).join(' '))
  assert.deepEqual(said(),[])
  const worst=rows.toSorted((a,b)=>b[1]-a[1]).slice(0,5).map(([t,mb])=>`${mb} MB at ${t.toFixed(0)}`).join(', ')
  if(SHOW)console.log('most: '+worst)
  // The opening's sheets, January's meadow with its sketch, February's copies and March's postcard stay on purpose, 87 MB: a jump back would wait for them.
  assert.ok(Math.max(...rows.map(([,mb])=>mb))<540,'held: '+worst)
})
test('whoever jumps about finds every picture as it was, and what is left behind goes',async()=>{
  const differ=[];let n=0
  // The landing leaves the film's canvas at half its size, and the look back alone doesn't put it right.
  await step(lead+8)
  // Far apart, back and forth.
  for(const round of [0,1])for(let i=0;i<times.length;i++,n++){
    const t=times[(i*37+round*11)%times.length]
    await step(t)
    const differs=unlike(was.get(t),await picture(t))
    if(differs)differ.push(t.toFixed(1)+' in round '+round+'\n'+differs)
  }
  assert.deepEqual(said(),[]);assert.ok(!differ.length,differ.length+' pictures of '+n+' differ from the first visit:\n'+differ.join('\n'))
  await step(lead+5);await step(lead+22);const left=await held()
  if(SHOW)console.log('left after '+n+' jumps: '+left+' MB')
  // Most of that is still the ending's, Astra's and December's own.
  assert.ok(left<400,left+' MB are held in the opening after jumping about')
  assert.ok(!tidy(new Set(['november'])).has('opening'),'many start over: the beginning loses nothing, so nobody waits for it')
})
