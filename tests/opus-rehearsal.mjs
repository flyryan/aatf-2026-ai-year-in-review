import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

// Claude's film is rehearsed during the scene before it. Painting the studio, handing it to the
// graphics card and drawing it with the town each take a picture of their own, and a frame that
// somebody asks for in between is the same as without the rehearsal.
const nothing=()=>{},pen=canvas=>new Proxy({canvas},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
Object.assign(globalThis,{location:{search:''},Path2D:class{constructor(){return new Proxy(this,{get:()=>nothing})}},HTMLCanvasElement:class{},HTMLImageElement:class{},Image:class{},
  document:{createElement:()=>{const c={width:1280,height:720,addEventListener:nothing};c.getContext=()=>pen(c);return c},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,addEventListener:nothing}})
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const {Opus}=await server.ssrLoadModule('/src/opus/film.ts')
// The film's own steps, on a stage that only writes down what is asked of it.
function film(){
  const log=[],plate={set needsUpdate(v){this.stale=v}},f=Object.create(Opus.prototype)
  const stage={plate,renderer:{initTexture(t){if(t.stale){t.stale=false;log.push('hands over')}}},render(){if(plate.stale){plate.stale=false;log.push('hands over')}log.push('draws')}}
  Object.assign(f,{lost:false,empty:false,c:pen({}),canvas:{width:1280,height:720}})
  f.paint=(t,low)=>{log.push('paints '+t);return {t,low,b:0,v:{},shot:{},dark:f.dark??0,full:false,stage}}
  f.show=()=>{stage.render()}
  return {f,log}
}
const steps=(g,log)=>{const all=[];for(let done=false;!done;){log.length=0;done=!!g.next().done;all.push([...log])}return all}
test('one thing a picture',()=>{
  const {f,log}=film()
  assert.deepEqual(steps(f.rehearse(7),log),[['paints 7'],['hands over'],['draws']])
})
test('a frame in between paints, hands over and draws all of its own',()=>{
  for(const after of [1,2])for(const dark of [0,1]){
    const {f,log}=film(),g=f.rehearse(7);for(let i=0;i<after;i++)g.next()
    log.length=0;f.dark=dark;f.draw(3,false);assert.deepEqual(log,['paints 3','hands over','draws'],after+' '+dark)
    // The rehearsal goes on, and the next frame has its own studio again.
    while(!g.next().done);log.length=0;f.dark=0;f.draw(4,false);assert.deepEqual(log,['paints 4','hands over','draws'])
  }
})
test('a studio that stays dark is not handed over again, except after a rehearsal',()=>{
  const {f,log}=film();f.dark=1;f.draw(1,false);log.length=0
  f.draw(2,false);assert.deepEqual(log,['paints 2','draws'])
  f.dark=0;f.rehearse(7).next();f.dark=1;log.length=0;f.draw(3,false);assert.deepEqual(log,['paints 3','hands over','draws'])
})
test('it ends where the graphics are lost, and takes no longer than before',()=>{
  const {f,log}=film(),g=f.rehearse(7);g.next();f.lost=true;log.length=0
  assert.ok(g.next().done);assert.deepEqual(log,[])
  // Six pictures for each: three of rest, and the three above.
  assert.match(readFileSync('src/opus/film.ts','utf8'),/for\(let i=0;i<3;i\+\+\)yield\n/)
})
test('Safari unpacks a picture beside the page, and takes the file if it can’t',async()=>{
  const asked=[],was=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  for(const [vendor,fails,wanted] of [['Apple Computer, Inc.',false,['decode','image']],['Apple Computer, Inc.',true,['decode','fetch','file']],['Google Inc.',false,['fetch','file']]]){
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vendor}});asked.length=0
    const own=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
    try{
      const {bitmap}=await own.ssrLoadModule('/src/opus/art.ts'),image={src:'a',async decode(){asked.push('decode');if(fails)throw Error('no')}},file={}
      globalThis.fetch=async()=>{asked.push('fetch');return {blob:async()=>file}}
      globalThis.createImageBitmap=async from=>{asked.push(from===file?'file':'image');return {}}
      await bitmap(image);assert.deepEqual(asked,wanted,vendor+' '+fails)
    }finally{await own.close();Object.defineProperty(globalThis,'navigator',was)}
  }
})
