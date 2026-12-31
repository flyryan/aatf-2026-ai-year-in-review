import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {start,landing,at} from '../src/ending/timing.ts'

// Something the ending needs is lost on its way, with an error. Without a browser: pictures and
// files that come or fail when we say so.
const settled=async()=>{for(let i=0;i<12;i++)await new Promise(go=>setImmediate(go))}
let asked=[],busy=null
// Until something is so, however busy the machine is, but not for ever.
const until=async so=>{for(let i=0;!so();i++){assert.ok(i<2000,'It never comes');await new Promise(go=>setTimeout(go,5))}}
class Picture{
  naturalWidth=0;complete=false
  get src(){return this.at??''}
  set src(at){this.at=at;asked.push({url:at,come:()=>{this.naturalWidth=9;this.complete=true;this.go()},fail:()=>this.stop(Error('gone'))})}
  decode(){return new Promise((go,stop)=>{this.go=go;this.stop=stop})}
}
const metas={'film-audio':'./score.m4a','film-cels':JSON.stringify({'ending/one.webp':['1',9]})}
Object.assign(globalThis,{window:{},HTMLImageElement:Picture,Image:Picture,innerWidth:1280,innerHeight:720,location:{search:'',hash:'',href:'https://film.test/'},HTMLCanvasElement:class{},Path2D:class{ellipse(){} moveTo(){} lineTo(){} bezierCurveTo(){} quadraticCurveTo(){} closePath(){} arc(){} arcTo(){} rect(){} roundRect(){} addPath(){}},
  fetch:(url,{method='GET',signal}={})=>new Promise((go,stop)=>{
    asked.push({url,method,come:text=>go(new Response(text,{headers:{'content-type':'text/plain'}})),fail:()=>stop(Error('gone'))});signal?.addEventListener('abort',()=>stop(signal.reason))}),
  document:{baseURI:'https://film.test/',createElement:()=>({style:{},getContext:()=>null}),getElementById:id=>id==='screen'?{getAttribute:()=>busy}:null,querySelectorAll:()=>[],styleSheets:[],fonts:Object.assign([],{load:async()=>[]}),body:{dataset:{}},
    querySelector:s=>{const name=/name="([^"]+)"/.exec(s)?.[1];return metas[name]?{content:metas[name]}:null}}})
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const {Surely}=await server.ssrLoadModule('/src/ending/surely.ts'),{Ending}=await server.ssrLoadModule('/src/ending/reel.ts'),{Credits}=await server.ssrLoadModule('/src/ending/credits.ts')
const {loadCels,insist}=await server.ssrLoadModule('/src/overture/stream.ts')

test('a lost picture is asked for again at once, then whenever somebody waits for it, each time from the network',async()=>{
  const s=new Surely(),{one}=await loadCels('ending',['one']);let got=0
  s.decode(one).then(()=>{got++});await settled()
  asked[0].fail();await settled();assert.equal(asked.length,2);assert.ok(!s.missing)
  asked[1].fail();await settled();assert.equal(asked.length,2,'a broken line isn’t asked again and again');assert.ok(s.missing)
  s.again();await settled();assert.equal(asked.length,3);assert.ok(!s.missing)
  asked[2].fail();await settled();assert.ok(s.missing);s.again();await settled();asked[3].come();await settled()
  assert.equal(got,1);assert.ok(!s.missing);s.again();await settled();assert.equal(asked.length,4)
  // The browser may answer the same address with the same failure.
  assert.equal(new Set(asked.map(a=>a.url)).size,4)
})
test('any other file comes whole after a loss, and nobody asks for a place that is gone',async()=>{
  asked=[];const s=new Surely();let got,failed
  s.file('lines.txt').then(async b=>{got=[b.type,await b.text()]});await settled();asked[0].fail();await settled();asked[1].come('all of it');await settled();await settled()
  assert.deepEqual(got,['text/plain','all of it'])
  for(const lost of [1,2]){
    asked=[];const p=new Surely();failed=undefined
    p.file('lines.txt').catch(e=>{failed=e});await settled()
    if(lost===2){asked[0].fail();await settled();asked[1].fail();await settled();assert.ok(p.missing)}
    p.close();assert.ok(!p.missing);if(lost===1){asked[0].fail();await settled();assert.equal(failed.message,'gone')}
    p.again();await settled();assert.equal(asked.length,lost)
  }
})

// An ending whose landing and places need one file each.
function ending(){
  const surely=new Surely(),film=Object.assign(Object.create(Ending.prototype),{lands:landing,over:landing+3,until:'credits',broken:new Set(),last:start+2,hurrying:false,surely,screen:{dispatchEvent(){}},first:{frameAt(){}}})
  film.warming=(function*(){let there=false;surely.file('landing.txt').then(()=>{there=true});while(!there)yield 'wait';yield 'work'})()
  const c=film.credits=Object.assign(Object.create(Credits.prototype),{canvas:{width:1280,height:720},set:true,links:new Map(),scene:{remove(){}},host:{arrived(){}},places:['music','swirl'].map(id=>({id,ready:false}))})
  c.build=function*(p){const s=p.surely=new Surely();let there=false;s.file(p.id+'.txt').then(()=>{there=true},()=>{});while(!there)yield 'wait';p.station={dispose(){}};p.ready=true}
  return film
}
const failing=async film=>{for(let i=0;i<2;i++){asked.at(-1).fail();await settled()}}
test('the film says that something of the ending is lost, and the next press asks again',async()=>{
  for(const [name,t] of [['landing',start+5],['music',start+landing+at.music+4]]){
    asked=[];const film=ending();let said
    film.arrive(()=>t).catch(e=>{said=e});await until(()=>asked.length)
    assert.deepEqual(asked.map(a=>a.url),[name+'.txt']);await failing(film);await until(()=>said)
    assert.match(said.message,/Not all of the ending/);assert.equal(asked.length,2)
    // Nothing is built a second time: what waited for it goes on.
    let there=false;const steps=film.warming;film.arrive(()=>t).then(()=>{there=true});await settled()
    assert.equal(asked.length,3);assert.equal(film.warming,steps);asked[2].come('x');await until(()=>there);assert.ok(film.stands(t))
  }
})
test('whoever jumps on while something is lost doesn’t wait for it, and it belongs to nobody any more',async()=>{
  asked=[];const film=ending(),c=film.credits,t=start+landing+at.music+4;let now=t,left=false,said
  film.arrive(()=>now).then(()=>{left=true},e=>{said=e});await until(()=>asked.length)
  // The next one is being built, and what the first one has lost is no news there.
  const [music]=c.places,old=music.surely;await failing(film)
  await until(()=>said);assert.ok(old.missing)
  c.drop(music);assert.ok(!old.missing&&!music.surely);old.again();await settled();assert.equal(asked.length,2)
  said=undefined;film.arrive(()=>now).then(()=>{left=true},e=>{said=e});await settled();now=undefined;asked.at(-1).come('x')
  await until(()=>left);assert.equal(said,undefined)
})

// Skunky's movement in the landing: three files that are read whole.
test('each of his three movements comes after a loss and after a silence, and the closing waits for it meanwhile',async t=>{
  const {Nets,himNets}=await server.ssrLoadModule('/src/ending/landing/nets.ts').then(async m=>({...m,...await server.ssrLoadModule('/src/ending/landing/him.ts')}))
  let now=0;t.mock.method(performance,'now',()=>now);t.after(()=>{busy=null})
  assert.equal(himNets.length,3)
  for(const file of himNets)for(const how of ['lost','silent']){
    asked=[];busy='true';const steps=new Nets({},file).bring([]),next=()=>steps.next().value,name=file.split('/').at(-1);await settled()
    assert.deepEqual([asked.length,next()],[1,'wait']);assert.ok(asked[0].url.includes(name))
    if(how==='lost'){
      asked[0].fail();await settled();assert.equal(next(),'wait');assert.equal(asked.length,1)
      now+=2000;assert.equal(next(),'wait');await settled()
    }else{
      insist();await settled();assert.deepEqual(asked.map(a=>a.method),['GET','HEAD'])
      asked[1].come(null);await until(()=>asked.at(-1).method==='GET'&&asked.length>2)
    }
    assert.equal(next(),'wait');const n=asked.length;asked.at(-1).come(readFileSync('public/'+file.replace(/^.*?ending\//,'ending/')))
    // It is there: reading it is work, and nobody asks any more.
    let step;await until(()=>(step=next())!=='wait');assert.equal(step,'work',name+' '+how);insist();await settled();assert.equal(asked.length,n)
  }
})
test('with time to spare his movements are asked for one after another, and at once when they are needed',async t=>{
  const {Nets,himNets}=await server.ssrLoadModule('/src/ending/landing/nets.ts').then(async m=>({...m,...await server.ssrLoadModule('/src/ending/landing/him.ts')}))
  t.mock.timers.enable({apis:['setTimeout']});asked=[]
  const three=himNets.map((f,i)=>new Nets({},f,[],undefined,500*i))
  assert.equal(asked.length,1);t.mock.timers.tick(499);assert.equal(asked.length,1);t.mock.timers.tick(1);assert.equal(asked.length,2)
  assert.equal(three[2].bring([]).next().value,'wait');assert.equal(asked.length,3)
  t.mock.timers.tick(5000);assert.equal(asked.length,3)
})
// Like the lamp: it stands, and fetches what is seen later only shortly before.
test('a station that stands already says so as well when something it needs later is lost',async()=>{
  asked=[];const film=ending(),c=film.credits,t=start+landing+at.music+4,[music]=c.places
  music.ready=true;music.surely=new Surely();let more,there=false,said
  music.station={dispose(){},whole:()=>there,step(){
    if(there)return
    more??=music.surely.file('later.txt').then(()=>{there=true});return 'wait'
  }}
  film.arrive(()=>t).catch(e=>{said=e});await until(()=>asked.length)
  assert.deepEqual(asked.map(a=>a.url),['later.txt']);await failing(film);await until(()=>said)
  assert.match(said.message,/Not all of the ending/);assert.equal(asked.length,2)
  let on=false;film.arrive(()=>t).then(()=>{on=true});await until(()=>asked.length===3);asked[2].come('x');await until(()=>on);assert.ok(film.stands(t))
})
