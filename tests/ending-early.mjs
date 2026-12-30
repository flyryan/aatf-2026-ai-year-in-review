import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {start} from '../src/ending/timing.ts'

// Running the ending's script and putting on its styles takes a few pictures. Both happen where the
// film nearly stands still, if they are there by then, and never in the middle of something that moves.
const script='data:text/javascript,globalThis.ran=(globalThis.ran||0)+1;export const attach=async()=>{throw Error("not here")}'
const pause=(ms=0)=>new Promise(go=>setTimeout(go,ms))
const rail={value:'0',max:'2310'},screen={getAttribute:()=>null},body={dataset:{},classList:{contains:()=>false}}
class Picture{complete=false;naturalWidth=0;naturalHeight=0;async decode(){}}
Object.assign(globalThis,{window:globalThis,HTMLImageElement:Picture,Image:Picture,innerWidth:1280,innerHeight:720,location:{search:'',hash:'',href:'http://film/'},HTMLCanvasElement:class{},
  document:{baseURI:'http://film/',hidden:false,body,getElementById:id=>id==='screen'?screen:rail,querySelectorAll:()=>[],addEventListener(){},createElement:()=>({getContext:()=>({getExtension:()=>null})}),
    head:{append(link){worn.push(link.href);queueMicrotask(()=>link.onload())}},
    querySelector:s=>s.includes('film-ending-style')?{content:'ending.css'}:s.includes('film-ends')?{content:'credits'}:s.includes('film-audio')?{content:'score.m4a'}:s.includes('"film-ending"')?{content:script+'//'+visits}:null}})
let asked=0,answer,visits=0
const worn=[]
globalThis.fetch=async()=>{asked++;await answer;return {ok:true,headers:new Map,body:new Response('x').body}}
// A film of its own each time: the script is only looked at once.
async function visit(){
  // A module runs only once, so each visit has another one.
  visits++
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},define:{'import.meta.env.VITE_ENDING_APART':'true'},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
  test.after(()=>server.close())
  const {joined,calm}=await server.ssrLoadModule('/src/ending/join.ts'),{scene,loadCels}=await server.ssrLoadModule('/src/overture/stream.ts');asked=worn.length=0;globalThis.ran=0;delete body.dataset.rate
  const {film}=joined({dispatchEvent(){}},{frameAt(){},prepareNext(){}})
  const play=async(from,to,step=1)=>{for(let t=from;t<to;t+=step){film.prepareNext(t);await pause()}await pause(20)}
  return {film,calm,play,scene,loadCels}
}
test('script and styles come ahead, are put to use in the still moment, and only there',async()=>{
  answer=undefined
  const {film,calm:[from,to],play}=await visit()
  await play(from-40,from-21);assert.equal(asked,0)
  await play(from-20,from-.01,.5);assert.deepEqual([asked,globalThis.ran,worn.length],[2,0,0])
  film.prepareNext(from+.01);await pause(20);assert.equal(globalThis.ran,1);assert.deepEqual(worn,['ending.css'])
  await play(from+.02,to+30,.5);assert.deepEqual([asked,globalThis.ran,worn.length],[2,1,1])
})
test('where a sheet can be made it is made on the way there, and no link is needed',async t=>{
  answer=undefined;let made=0
  globalThis.CSSStyleSheet=class{replaceSync(text){made++;this.text=text}};document.adoptedStyleSheets=[]
  t.after(()=>{delete globalThis.CSSStyleSheet;delete document.adoptedStyleSheets})
  const {calm:[from],film,play}=await visit()
  await play(from-20,from-.01,.5);assert.deepEqual([asked,made,document.adoptedStyleSheets.length],[2,1,0])
  film.prepareNext(from+.01);await pause(20);assert.deepEqual([globalThis.ran,worn.length,document.adoptedStyleSheets.map(s=>s.text)],[1,0,['x']])
  // Whoever jumps over that moment gets them the same way, once.
  document.adoptedStyleSheets=[];const jump=await visit(),told=console.error;console.error=()=>{}
  try{jump.film.prepareNext(start-74);await pause(30)}finally{console.error=told}
  assert.deepEqual([worn.length,document.adoptedStyleSheets.length],[0,1])
})
test('whoever comes later, or has a slow line, has it run where it always did',async()=>{
  const late=await visit(),[from,to]=late.calm
  await late.play(to,to+40);assert.deepEqual([asked,globalThis.ran,worn.length],[0,0,0])
  // A jump into the moment itself: the script is only asked for.
  let come;answer=new Promise(go=>{come=go})
  const slow=await visit();await slow.play(from+.05,to,.05);come();await pause(20)
  await slow.play(to,to+40);assert.deepEqual([asked,globalThis.ran,worn.length],[2,0,0])
})
test('75 s before the ending the styles are not put on again',async()=>{
  answer=undefined
  const {film,calm:[from],play}=await visit(),told=console.error;console.error=()=>{}
  try{await play(from-20,from-.01,.5);film.prepareNext(from+.01);await pause(20);film.prepareNext(start-74);await pause(30)}finally{console.error=told}
  assert.deepEqual([globalThis.ran,worn.length],[1,1])
  // Whoever jumps over that moment has them put on there, once.
  const jump=await visit();console.error=()=>{};try{jump.film.prepareNext(start-74);await pause(30)}finally{console.error=told}
  assert.equal(worn.length,1)
})
test('nothing of it is asked for while the film itself is waiting for a picture',async()=>{
  answer=undefined
  const {calm:[from],play,scene,loadCels}=await visit(),{late:image}=await loadCels('test',['late'])
  image.src='late.webp'
  scene(from+9,[image],async()=>{},Infinity);await play(from-15,from-10);assert.equal(asked,0)
  image.complete=true;await play(from-10,from-9);assert.equal(asked,2)
})
test('at twice the speed it is asked for as many seconds before',async()=>{
  answer=undefined
  const {calm:[from],play}=await visit();body.dataset.rate='2'
  await play(from-41,from-40.5);assert.equal(asked,0);await play(from-39.5,from-39);assert.equal(asked,2)
})
