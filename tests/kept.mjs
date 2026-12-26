import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {createServer} from 'vite'
import sharp from 'sharp'
import {browser,Canvas,forever,stop,during,faults,era,acted,arrived} from './lib/graphics.mjs'

// Safari can stop its graphics process. Everything the film has painted and kept is empty
// from then on, and src/overture/kept.ts has to hear of it. Here the whole film is played on
// canvases that know whether anything is on them (lib/graphics.mjs), with such a stop at every
// step. Nothing may be drawn from an empty canvas, bitmap or texture afterwards.
//   SIZE=390x844 VENDOR=Apple LOW=1 STEP=.5 FROM=0 TO=300    another shape, reduced motion, closer
//   VENDOR=Google    Chrome's way, with the pictures unpacked ahead (near.ts). They have other names
//                    and sizes than their files, so there it is only about empty ones.
const {SIZE='1280x720',VENDOR='',LOW='',STEP='1.7',FROM='0',TO=''}=process.env,[w,h]=SIZE.split('x').map(Number),low=!!LOW
// Of two pictures alike the older kind is taken here. Some are there as AVIF only.
const own=readdirSync('public',{recursive:true}),cels=Object.fromEntries(own.filter(f=>/\.(webp|jpg)$/.test(f)||f.endsWith('.avif')&&!own.some(o=>o===f.slice(0,-4)+'webp'||o===f.slice(0,-4)+'jpg')).map(f=>[f,['0',1000]]))
const place=url=>'public/'+url.replace(/^\.\//,'').replace(/\?.*/,'')
console.log=(say=>(...a)=>String(a[0]).startsWith('THREE.')?undefined:say(...a))(console.log)
// A scene that can't be built only says so, something else stands in its place, and the film goes
// on. So whatever the film reports by itself makes the test fail in which it was said.
const told=new Map
for(const how of ['error','warn'])console[how]=(say=>(...a)=>{
  const what=a.map(x=>x?.stack?.split('\n').slice(0,6).join('\n')??String(x)).join(' ')
  told.set(what,(told.get(what)??0)+1);say(...a)
})(console[how])
test.afterEach(()=>{const all=[...told];told.clear();assert.ok(!all.length,'the film reports:\n'+all.map(([what,n])=>n+' times: '+what).join('\n'))})
// The release's own list has the drawn logos too.
for(const f of readdirSync('public',{recursive:true}))if(f.endsWith('.svg'))cels[f]=['0',1000]
browser(async at=>{const {width,height}=await sharp(typeof at==='string'?place(at):Buffer.from(await at.arrayBuffer())).metadata();return [width,height]},{vendor:VENDOR,meta:{'film-rewind':'','film-audio':'none','film-cels':JSON.stringify(cels)}})
innerWidth=w;innerHeight=h
globalThis.fetch=async url=>{const from=new Response(readFileSync(place(String(url).replace('http://film/','')))),blob=await from.clone().blob();return Object.assign(from,{blob:async()=>Object.assign(blob,{address:String(url)})})}
// Whoever waits a few milliseconds waits for the next turn only: nothing takes time here. The
// pauses before somebody asks for graphics once more (kept.ts) only keep their order.
const {setTimeout:later,clearTimeout:never}=globalThis,turns=new WeakSet
globalThis.setTimeout=(f,ms=0,...a)=>{if(ms>4)return later(f,[1000,2000,4000].includes(ms)?ms/500:ms,...a);const i=setImmediate(f,...a);turns.add(i);return i}
globalThis.clearTimeout=i=>i&&turns.has(i)?clearImmediate(i):never(i)
// The film as the page puts it together, without the page: its player only says what it was asked.
let asked
globalThis.playerAsked=o=>{asked=o}
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error',...process.env.CACHE&&{cacheDir:process.env.CACHE},
  plugins:[{name:'no player',enforce:'pre',load:id=>id.endsWith('/src/overture/player.ts')?'export const player=globalThis.playerAsked':undefined}]})
test.after(()=>{ending.dispose();return server.close()})
const load=path=>server.ssrLoadModule('/src/'+path)
const {shown,afresh,waiting,onceMore}=await load('overture/kept.ts'),{need,prefetch}=await load('overture/stream.ts')
const {Ending}=await load('ending/reel.ts'),{length,start,landing,duration}=await load('ending/timing.ts'),{player}=await load('previously/player.ts'),{lead}=await load('previously/times.json')
let shows=0
shown(()=>{shows++})
// Like the player.
const draw=t=>{afresh(screen.getContext('2d'));film.frameAt(t,low)}
let ending
player({length,cues:[],load:async canvas=>ending=await Ending.load(canvas)})
const screen=forever(new Canvas(w,h)),film=await asked.load(screen)
film.resize(w,h)

const lines=s=>s.split('\n').slice(1).filter(l=>/\/src\//.test(l)&&!/sheet \(|overture\/kept/.test(l)).slice(0,5).map(l=>l.trim().replace(/^at /,'').replace(/\(?[^ (]*\/src\//,'').replace(/\)$/,'')).join(' < ')
const rest=()=>new Promise(go=>setImmediate(go))
const errors=new Map(),attempt=(t,f)=>{try{f()}catch(e){if(!errors.has(e.stack))errors.set(e.stack,t)}}
const frame=t=>{prefetch(t);attempt(t,()=>film.prepareNext(t));attempt(t,()=>draw(t))}
// Like the player after a jump: what the moment shows is prepared, and then it is asked for.
const ready=async t=>{
  await need(t,()=>{},low)
  const until=performance.now()+30000
  await ending.arrive(()=>performance.now()<until?t-lead:undefined)
  if(!ending.stands(t-lead))errors.set('never ready: '+t.toFixed(2),t)
}
// What one picture draws and the other doesn't, with the places in the film.
const unlike=(a,b)=>{
  if(VENDOR==='Google')return ''
  const n=new Map;for(const x of a)n.set(x.what,(n.get(x.what)??0)+1);for(const x of b)n.set(x.what,(n.get(x.what)??0)-1)
  const some=(list,more)=>list.filter(x=>n.get(x.what)*more>0).slice(0,3).map(x=>'    '+x.what.slice(0,90)+'  '+lines(server.ssrRewriteStacktrace?.(x.from.stack)??x.from.stack))
  const gone=some(a,1),come=some(b,-1)
  return gone.length||come.length?['  no longer drawn:',...gone,'  drawn instead:',...come].join('\n'):''
}
// Some light is painted once and kept, some work is done ahead, a few steps in every picture.
// So the same moment is drawn until two pictures of it are alike, or until it is `enough`: in
// the credits the next station is still being built while the moment itself already stands.
const settled=async(t,enough=()=>false)=>{
  let last,now
  for(let i=0;i<(enough.tries??40)&&!(now&&(enough.tries?enough(now):last&&!unlike(last,now)));i++){attempt(t,()=>draw(t-.01));last=now;now=acted(()=>attempt(t,()=>draw(t)));await rest()}
  return now
}
// compile() and proof() in shaders.ts draw on purpose before there is anything to see. A strip
// that was on its way to the card belongs to a scene that is thrown away.
const seen=f=>!/[ .](proof|compile) \(| strip \(.*send\.ts/.test(f.seen)

// Right after a stop the browser may refuse new graphics: the next `refuse` times it does. Whoever
// was refused is noted with the moment.
let refuse=0,refusals=0
const refusedAt=new Map,{getContext}=Canvas.prototype
Canvas.prototype.getContext=function(kind,o){
  if(!refuse||kind!=='webgl2'||this.kind)return getContext.call(this,kind,o)
  refuse--;refusals++
  const who=lines(server.ssrRewriteStacktrace?.(Error().stack)??Error().stack).split(' < ').slice(0,3).join(' < ')
  if(!refusedAt.has(who))refusedAt.set(who,now)
  return null
}
let now=0
// Until nobody asks for the same moment once more.
const again=async t=>{for(let was=-1;was!==shows;){was=shows;await ready(t);attempt(t,()=>draw(t));while(waiting())await rest()}}

test('after a stop of the graphics process every moment of the film is whole again',async()=>{
  const dark=[],other=[];let n=0
  for(let t=+FROM;t<(+TO||asked.length);t+=+STEP,n++){
    during(t.toFixed(2))
    await ready(t);frame(t);await rest();await ready(t+.03)
    // The film doesn't wait for every picture: one of the article may come while the title stands.
    await arrived()
    // As it is when the film has played up to here: the neighbours stand as well.
    if(t+.03-lead>=start+landing)await ending.credits.ready(Math.min(t+.03-lead-start,duration)-landing)
    const was=await settled(t+.03)
    // Every other time the film plays on for a picture before kept.ts hears of the new process.
    // And two times out of four it refuses the first new graphics.
    const before=new Map(faults),asked=shows
    now=t;refuse=n%4===2?1:0
    stop(n%2?()=>{frame(t+.01);faults.clear();for(const [k,f] of before)faults.set(k,f)}:undefined)
    assert.ok(shows>asked,'a picture that stands still is asked for once more')
    if(n%4===3)refuse=1
    await again(t+.03);refuse=0
    if(ending.shown.drawn!==era()&&ending.shown.era!==era())dark.push(t)
    const differs=unlike(was,await settled(t+.03,Object.assign(now=>!unlike(was,now),{tries:4000})))
    if(differs)other.push(t.toFixed(2)+'\n'+differs)
    frame(t+.03);await rest()
  }
  const all=[...faults.values()].filter(seen).map(f=>`${f.kind} ${lines(server.ssrRewriteStacktrace?.(f.made)??f.made)}\n    at ${f.when}, ${f.times} times, by ${lines(server.ssrRewriteStacktrace?.(f.seen)??f.seen)}`)
  const said=[
    ...[...errors].map(([e,t])=>'error at '+t+': '+e),
    ...dark.length?['moments without a picture: '+dark.join(' ')]:[],
    ...other.length?[other.length+' moments are drawn in another way after a stop:\n'+other.slice(0,40).join('\n')]:[],
    ...all.length?[all.length+' things are empty or damaged after a stop:\n'+all.sort().join('\n')]:[]]
  assert.ok(!said.length,said.join('\n\n'))
})
test('when the browser refuses all new graphics after a stop, a few attempts are made, and a jump makes one more',async()=>{
  assert.ok(refusedAt.size||FROM!=='0'||TO,'somebody was refused in the test before')
  for(const [who,t] of [...refusedAt]){
    during(t.toFixed(2));errors.clear()
    const at=t+.03,credits=at-lead>=start+landing
    await ready(at);frame(at);await rest()
    if(credits)await ending.credits.ready(Math.min(at-lead-start,duration)-landing)
    const was=await settled(at),from=refusals
    refuse=Infinity;stop()
    // The ending says that it can't be shown: the player tells the viewer so.
    for(let i=0,seen=-1;i<9&&seen!==shows;i++){seen=shows;await ready(at).catch(()=>{});if(ending.stands(at-lead))try{draw(at)}catch{}while(waiting())await rest()}
    const asked=refusals-from
    assert.ok(asked>=2&&asked<=24,`${asked} attempts: ${who}`)
    for(let i=0;i<50;i++)await rest()
    assert.equal(refusals-from,asked,'then it is quiet: '+who)
    refuse=0;onceMore();await again(at);errors.clear()
    const differs=unlike(was,await settled(at,Object.assign(now=>!unlike(was,now),{tries:4000})))
    assert.ok(!differs&&!errors.size,`${t.toFixed(2)} ${who}\n${differs}`)
  }
})

test('after a jump to either side of a change of station, the first picture of the credits is all it will be',async()=>{
  const {at}=await load('ending/timing.ts'),{over,reach}=await load('ending/path.ts'),late=[]
  await ready(lead+start+landing+1);frame(lead+start+landing+1)
  const {credits}=ending,view=()=>[...credits.camera.matrixWorld.elements,credits.camera.fov].map(n=>n.toFixed(4)).join(' ')
  // Nothing is left of the jump before, as if nobody had been here yet.
  const jump=t=>{errors.clear();for(const p of credits.places){credits.drop(p);p.early=p.late=undefined}return ready(t)}
  for(const still of [false,true]){
    ending.low=still
    const picture=t=>{
      let last,now
      do{last=now;now=acted(()=>attempt(t,()=>film.frameAt(t,still)))}while(!last||unlike(last,now))
      return now
    }
    for(const after of [.4,1.4,2.7,3.3,4.4,-1,-1.9,-2.9,-3.8])for(const p of credits.places.slice(1)){
      const t=lead+start+landing+at[p.id]+after
      during(t.toFixed(2)+(still?' without motion':''))
      await jump(t)
      const first=picture(t),from=view(),built=credits.places.filter(p=>p.ready).map(p=>p.id)
      // As it is for whoever has played on to here from the change of station.
      await credits.ready(at[p.id]);await credits.ready(at[p.id]+after)
      const differs=unlike(first,picture(t))||(view()===from?'':'    the camera')
      if(differs||errors.size)late.push(`${p.id} ${after>0?'+':''}${after}${still?' without motion':''} with ${built.join(', ')}\n${differs}${[...errors.keys()].join('\n')}`)
    }
  }
  assert.ok(!late.length,late.length+' pictures were not whole at once:\n'+late.join('\n'))
  // What path.ts says of a station before it is built is what the station says itself.
  for(const p of credits.places){
    await credits.ready(at[p.id]+1)
    for(const side of ['early','late'])assert.ok(Math.abs((reach[p.id]?.[side]??over)-(p.station[side]??over))<.001,p.id+' '+side+': '+p.station[side])
  }
  // Whoever plays on is held up only for what is already seen.
  ending.low=false
  const from=lead+start+landing+at.snow,snow=credits.places.find(p=>p.id==='snow')
  await jump(from-2.5);credits.drop(snow)
  for(let t=-2.5;t<-over-.05;t+=1/30)assert.ok(ending.stands(from+t-lead),'the film would stop at '+t.toFixed(2))
  assert.ok(!ending.stands(from-over+.05-lead));await ready(from-over+.05);assert.ok(snow.ready)
})

// Two moments show two places at once: just before snow, and at the start of the year. Both are
// built after a jump there, one after the other.
test('a stop or another jump while a place is half built leaves nothing of it behind, and two never are',async()=>{
  const {at}=await load('ending/timing.ts'),wrong=[]
  // What the tests before this one have found is told there.
  await ready(lead+start+landing+1);ending.low=low;faults.clear()
  let some=0
  for(const [id,by] of [['year',2.7],['snow',-1.9]]){
    const s=at[id]+by,t=lead+start+landing+s
    during(t.toFixed(2));errors.clear();await ready(t)
    const empty=async()=>{await ready(lead+start+landing+at.names+20);for(const p of ending.credits.places)if(p.id!=='names')ending.credits.drop(p);await ready(t)}
    await empty();const was=await settled(t)
    for(const what of ['stop','jump'])for(const share of [.3,.8]){
      const {credits}=ending,places=credits.places
      for(const p of places)credits.drop(p)
      // As far as this share of all steps. Two at once would be faster, but Safari then needs far
      // more memory, and a phone may not have it.
      let all=0
      for(let s1;(s1=credits.step(s))&&all<20000;all++)if(s1==='wait')await rest()
      for(const p of places)credits.drop(p)
      let half=[]
      for(let n=0;n<all*share;n++){
        if(credits.step(s)==='wait')await rest()
        half=places.filter(p=>p.steps&&!p.ready).map(p=>p.id)
        if(half.length>1){wrong.push(`${id} ${by}: ${half.join(' and ')} are built at once`);break}
      }
      if(half.length)some++
      if(what==='stop')stop();else await ready(lead+start+landing+at.names+20)
      await again(t)
      const differs=unlike(was,await settled(t,Object.assign(now=>!unlike(was,now),{tries:4000})))
      if(differs||errors.size)wrong.push(`${id} ${by}, ${what} at ${share} with ${half.join(' and ')||'none'} half built\n${differs}${[...errors.keys()].join('\n')}`)
      errors.clear()
    }
  }
  const empty=[...faults.values()].filter(seen).map(f=>f.kind+' '+lines(f.made))
  assert.ok(!wrong.length&&!empty.length,[...wrong,...empty].join('\n'))
  assert.ok(some>=4,'one was half built only '+some+' times')
})
