import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// The studio behind Claude's paper town goes to the graphics card in every picture. It is out of
// focus there, so it is painted in half the size. Where it is the picture itself, it is whole.
const nothing=()=>{},pen=canvas=>new Proxy({canvas},{get:(o,k)=>k in o?o[k]:()=>({addColorStop(){}}),set:(o,k,v)=>{o[k]=v;return true}})
const setUp=search=>Object.assign(globalThis,{location:{search},Path2D:class{constructor(){return new Proxy(this,{get:()=>nothing})}},HTMLCanvasElement:class{},HTMLImageElement:class{},Image:class{},
  document:{createElement:()=>{const c={width:300,height:150,addEventListener:nothing};c.getContext=()=>pen(c);return c},querySelector:()=>null,querySelectorAll:()=>[],getElementById:()=>null,addEventListener:nothing}})
async function film(search){
  setUp(search)
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
  try{
    const {Opus}=await server.ssrLoadModule('/src/opus/film.ts'),sizes=[],canvas={width:300,height:150},f=Object.create(Opus.prototype),plate={width:960,height:540}
    canvas.getContext=()=>pen(canvas)
    Object.assign(f,{canvas,c:pen(canvas),plate,behind:pen(plate),gl:{},lost:false,pace:{scale:1},made:{lens:{deep:true},resize:(...a)=>sizes.push(a),plate:{dispose:()=>sizes.push('new')}}})
    return {f,plate,sizes,canvas}
  }finally{await server.close()}
}
test('half the size behind the town, and the town as large as ever',async()=>{
  const {f,plate,sizes}=await film('')
  f.resize(2015,1265);assert.deepEqual(sizes.splice(0),[[1916,1203],'new']);assert.deepEqual([plate.width,plate.height],[958,602])
  f.resize(1280,720);assert.deepEqual(sizes.splice(0),[[1280,720],'new']);assert.deepEqual([plate.width,plate.height],[640,360])
  f.pace.scale=.8;f.resize(1280,720);assert.deepEqual(sizes.splice(0),[[1024,576],'new']);assert.deepEqual([plate.width,plate.height],[512,288])
})
test('whole without a graphics card, and from the moment it is lost',async()=>{
  const {f,plate}=await film('');f.gl=null;f.made=undefined;f.resize(1280,720);assert.deepEqual([plate.width,plate.height],[1280,720])
  const other=await film('');other.f.resize(1280,720);assert.equal(other.plate.width,640)
  other.f.lost=true;other.f.art=new Proxy({},{get:()=>({naturalWidth:100,naturalHeight:100,width:100,height:100})});other.f.made=undefined
  try{other.f.paint(5,false)}catch{/* This canvas can't draw him. */}
  assert.deepEqual([other.plate.width,other.plate.height],[1280,720])
})
test('whole where the card has no distances, for nothing is out of focus there',async()=>{
  const {f,plate}=await film('');f.made.lens.deep=false;f.resize(1280,720);assert.deepEqual([plate.width,plate.height],[1280,720])
})
test('whole where the film is recorded',async()=>{
  const {f,plate}=await film('?capture');f.resize(1920,1080);assert.deepEqual([plate.width,plate.height],[1920,1080])
})
