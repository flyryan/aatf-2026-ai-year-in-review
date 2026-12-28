// Astra's film on the monitor of the credits (site 35:01.6 to 35:11). Its desk is painted one picture ahead,
// because Safari waits 15 to 35 ms for a canvas that is sent to the card right after it was painted.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
test.after(()=>server.close())
globalThis.Path2D??=class{constructor(){return new Proxy(this,{get:(o,k)=>k in o?o[k]:()=>{}})}}
const {Answer}=await server.ssrLoadModule('/src/ending/films/film.ts')

// The film with everything left out but its timing: which moments it paints, and which one it sends.
function film(){
  const a=Object.create(Answer.prototype),log={painted:0,sent:[],atOnce:0};let on=0,fresh=false
  Object.assign(a,{desk:{canvas:{width:480,height:270}},painted:{dispose(){}},shows:NaN,ahead:0,last:NaN,pace:0,small:'',
    paint(t){on=t;log.painted++;fresh=true}})
  const r={initTexture(){log.sent.push(on);if(fresh)log.atOnce++}}
  return {log,at(t){fresh=false;const before=log.atOnce;a.at(r,t,480,270);return {shown:log.sent.at(-1),atOnce:log.atOnce>before}}}
}
const p=1/60

test('at an even pace every picture is the one of its moment, painted before',()=>{
  for(const step of [p,1/120,1/30]){
    const f=film();f.at(0)
    for(let i=1;i<60;i++){const {shown,atOnce}=f.at(i*step);if(i<3)continue;assert.ok(Math.abs(shown-i*step)<1e-9);assert.equal(atOnce,false)}
  }
})
test('a late picture is not followed by others',()=>{
  const f=film();let t=0,late=0;f.at(t)
  for(let i=1;i<120;i++){
    // Whatever is painted and sent at once takes so long that the next picture comes one later.
    const {atOnce,shown}=f.at(t+=p*(i===40||late?2:1));late=atOnce
    assert.ok(Math.abs(shown-t)<.02,'never more than a picture away')
    if(i>3)assert.equal(atOnce,false,'picture '+i)
  }
})
test('uneven steps do not send a canvas that was painted just now',()=>{
  const f=film();let t=0;f.at(t);f.at(t+=p);f.at(t+=p)
  for(let i=0;i<60;i++){const {atOnce,shown}=f.at(t+=i%2?p:2*p);assert.equal(atOnce,false);assert.ok(Math.abs(shown-t)<.02)}
})
test('after a jump, forwards or back, the picture is that of its own moment',()=>{
  const f=film();let t=0;for(let i=0;i<10;i++)f.at(t+=p)
  for(const to of [5,4.99,4.98,8,1,1.2]){f.at(to);assert.equal(f.log.sent.at(-1),to)}
})
