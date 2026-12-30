import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {start,landing,stations,at} from '../src/ending/timing.ts'

// Places that are built while somebody waits for them, and let go again. The hall and the
// landing are stand-ins here: only the order of things counts.
const canvas=()=>{
  const c={width:300,height:150,style:{},dataset:{}},pen=new Proxy({canvas:c,measureText:s=>({width:s.length*50}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},
    {get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
  c.getContext=()=>pen
  return c
}
Object.assign(globalThis,{innerWidth:1280,innerHeight:720,location:{search:''},HTMLCanvasElement:class{},Image:class{},
  Path2D:class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} arc(){} arcTo(){} rect(){} roundRect(){} addPath(){}},
  document:{baseURI:'http://film/',createElement:canvas,querySelector:()=>null,getElementById:()=>null,querySelectorAll:()=>[],fonts:{load:async()=>[]}}})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const {Credits}=await server.ssrLoadModule('/src/ending/credits.ts'),{Ending}=await server.ssrLoadModule('/src/ending/reel.ts')
const pause=(ms=0)=>new Promise(go=>setTimeout(go,ms))

const hall=arrived=>{
  const c=Object.assign(Object.create(Credits.prototype),{canvas:{width:1280,height:720},set:true,links:new Map(),scene:{remove(){}},host:{arrived:()=>arrived(c)},places:stations.map(([id])=>({id,ready:false}))})
  c.build=function*(p){for(let i=0;i<4;i++)yield 'work';p.station={dispose(){}};p.ready=true}
  return c
}
test('whoever hears that a place stands may let go of it at once',async()=>{
  for(const how of ['step','ready']){
    let heard=0
    const c=hall(c=>{if(++heard===1)for(const p of c.places)c.drop(p)}),t=at.names+8
    if(how==='ready')await c.ready(t);else while(!c.whole(t))assert.ok(c.step(t),'it counts as a place that can’t be built')
    assert.ok(c.whole(t),how+': it is built again');assert.ok(heard>1)
  }
})

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' is not '+b)
// A landing that keeps only the picture of the second it is asked for.
const film=(o={})=>{
  const kept={at:undefined,steps:0,asked:[]},first={frameAt(){},whole:t=>{kept.asked.push(t);return Math.abs((kept.at??-99)-t)<4},step:t=>{if(first.whole(t))return;if(++kept.steps%5===0)kept.at=t;return kept.steps%5===1?'wait':'work'},...o}
  return {kept,film:Object.assign(Object.create(Ending.prototype),{first,hurrying:false,lands:landing,over:landing+3,until:'credits',broken:new Set(),last:start+2,december:{frameAt(){},prepareNext(){}},screen:{dispatchEvent(){}},page:{},stage:{},fit(){},open(){}})}
}
test('a landing that keeps little is asked before its picture is shown, after every jump',async()=>{
  const {film:f,kept}=film()
  for(const t of [2,30,8,landing-1]){
    assert.ok(!f.stands(start+t),'not yet at '+t);await f.arrive(()=>start+t);assert.ok(f.stands(start+t));near(kept.at,t)
  }
  // While it is still built for the first time, nothing else counts.
  f.warming=(function*(){yield 'work'})();assert.ok(!f.stands(start+landing-1));await f.arrive(()=>start+landing-1);assert.ok(!f.warming&&f.stands(start+landing-1))
  // The film's own end lies behind the landing's, where nothing follows it.
  f.lands=Infinity;await f.arrive(()=>start+landing+20);near(kept.at,landing+3)
})
test('whoever comes from somewhere else sees that picture until the landing has the right one',async()=>{
  const drawn=[],{film:f}=film({frameAt:t=>drawn.push(t)}),page=f.page={hidden:true},stage=f.stage={hidden:false}
  f.frameAt(start+30);assert.ok(page.hidden&&!stage.hidden&&!drawn.length,'its last picture from another place is on the screen')
  while(f.hurrying)await pause(1)
  f.frameAt(start+30);assert.ok(!page.hidden&&stage.hidden);near(drawn.pop(),30)
  // Within the landing it keeps its own picture until then.
  f.frameAt(start+8);assert.ok(!page.hidden);near(drawn.pop(),8);while(f.hurrying)await pause(1)
})
test('back in December, the landing gets its first pictures again before the join',()=>{
  const {film:f,kept}=film();kept.at=40
  for(let t=-20;t<-.5;t+=1/30)f.prepareNext(start+t)
  assert.equal(kept.at,0,'the film would stand still at the join');assert.ok(f.stands(start))
  const before=kept.steps;f.prepareNext(start-.4);assert.equal(kept.steps,before)
})
// The months only put away their bitmaps and canvases when they hear that their time is over.
test('after a jump out of the year its months hear once that it is over, on either side',async()=>{
  const heard=[],{film:f}=film({whole:undefined,step:undefined});f.december.prepareNext=t=>heard.push(t);f.release=()=>{};f.until='landing'
  // Whoever opens the film behind its end has nothing to put away.
  f.prepareNext(start+70);assert.deepEqual(heard,[])
  for(const t of [start-400,start-399.9,start+60,start+60.1,start+300])f.prepareNext(t)
  assert.deepEqual(heard,[start-400,start-399.9,start+60]);heard.length=0
  for(const t of [start-1,start,start+.1,start-90,start+20])f.prepareNext(t)
  assert.deepEqual(heard,[start-1,start,start-90,start+20])
})
test('whoever jumps to just before the year or the films waits for them there, and whoever plays into them doesn’t',()=>{
  for(const id of ['year','films']){
    const c=hall(()=>{}),before=c.places[c.places.findIndex(p=>p.id===id)-1],jump=t=>{c.stood=NaN;return c.whole(t)}
    before.ready=true;before.station={dispose(){}}
    assert.ok(jump(at[id]-12));assert.ok(!jump(at[id]-6));assert.ok(!jump(at[id]-3))
    c.stood=at[id]-6.01;assert.ok(c.whole(at[id]-6),'the film plays on')
    const place=c.places.find(p=>p.id===id);place.ready=true;place.station={dispose(){}};assert.ok(jump(at[id]-6))
  }
})
test('behind the landing only the credits are fetched and built, and a landing half built rests',()=>{
  const {film:f}=film();let opened=0,landed=0;const stepped=[]
  Object.defineProperty(f,'reel',{value:{step:t=>{stepped.push(t)},left:()=>0}})
  f.open=()=>{opened++};f.warming=(function*(){for(;;){landed++;yield 'wait'}})()
  f.prepareNext(start+landing+200);assert.deepEqual([opened,landed,stepped.length],[0,0,1]);near(stepped[0],200)
  f.prepareNext(start+landing-5);assert.deepEqual([opened,landed,stepped.length],[1,1,1])
})
test('a landing that keeps everything is never asked, and one that can’t go on holds nobody up',async()=>{
  const {film:f}=film({whole:undefined,step:undefined});assert.ok(f.stands(start+20));f.prepareNext(start-3)
  const {film:g}=film({whole:()=>false,step:()=>undefined});assert.ok(!g.stands(start+5));await g.arrive(()=>start+5);assert.ok(g.stands(start+5))
})

test('a page whose graphics come back in a moment still gets the ending',async()=>{
  const was={document:globalThis.document,location:globalThis.location}
  // The page is opened anew each time, and its graphics are missing for the first `gone` questions.
  const visit=async(hash,gone)=>{
    let asked=0
    const rail={value:'0',max:'2310'},gl={getExtension:()=>null}
    globalThis.location={search:'',hash}
    globalThis.document={...was.document,createElement:()=>({getContext:()=>asked++<gone?null:gl}),getElementById:()=>rail,querySelector:s=>s.includes('film-ends')?{content:'credits'}:null}
    server.moduleGraph.invalidateAll()
    const join=await server.ssrLoadModule('/src/ending/join.ts'),{ends}=await server.ssrLoadModule('/src/ending/timing.ts'),at=performance.now()
    const waited=!!join.deciding;await join.deciding
    return {waited,whole:join.extra===ends.credits,extra:join.extra,sound:join.sound,rail,time:performance.now()-at}
  }
  try{
    const now=await visit('',0);assert.ok(!now.waited&&now.whole);assert.equal(now.sound,'ending/review.m4a')
    const link='#t='+(start+landing+200),[late,never,plain]=[await visit(link,7),await visit('',Infinity),await visit('',2)]
    assert.ok(late.waited&&late.whole,'a link into the credits waits');assert.equal(late.rail.max,'2310')
    assert.ok(plain.whole,'and so does the start, for a moment')
    // Without graphics the film ends with December, and nobody waits long to see it.
    // Its sound is the one that was built in: a film in one file has no other.
    assert.equal(never.extra,0);assert.equal(never.sound,'ending/review.m4a');assert.ok(Number(never.rail.max)<2310);assert.ok(never.time<2500)
  }finally{Object.assign(globalThis,was);server.moduleGraph.invalidateAll()}
})
test('with reduced motion the ending knows from the first jump on that it shows finished pictures',async()=>{
  const was={document:globalThis.document,location:globalThis.location},rail={value:'0',max:'2310'},built=[]
  const film={low:false,up:false,resize(){},stands:()=>film.up,arrive:async()=>{built.push(film.low);film.up=true}}
  globalThis.attached=async()=>film
  globalThis.location={search:'',hash:''}
  globalThis.document={...was.document,body:{classList:{contains:()=>false}},createElement:()=>({getContext:()=>({getExtension:()=>null})}),getElementById:()=>rail,
    querySelector:s=>s.includes('film-ends')?{content:'credits'}:s.includes('film-audio')?{content:'score.m4a'}:null}
  const page=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error',
    plugins:[{name:'no ending',enforce:'pre',load:id=>id.endsWith('/src/ending/attach.ts')?'export const attach=globalThis.attached':undefined}]})
  try{
    const {joined}=await page.ssrLoadModule('/src/ending/join.ts'),{need}=await page.ssrLoadModule('/src/overture/stream.ts'),t=start+landing+at.music+2
    joined({},{});rail.value=String(t)
    await need(t,()=>{},true)
    // And when somebody switches it off or on, before the next picture is drawn.
    film.up=false;await need(t,()=>{},false);film.up=false;await need(t,()=>{},true)
    assert.deepEqual(built,[true,false,true])
  }finally{await page.close();Object.assign(globalThis,was);delete globalThis.attached}
})
