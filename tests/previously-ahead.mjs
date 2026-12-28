// Site 0:18.8 and 0:22 to 0:27: the camera leaves the marked sentence. Its three large canvases were
// made in that picture, and one of them was written again after strips were taken from it, which
// Safari pays for with a copy of 31 MB in every picture.
import test,{after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const vite=await createServer({server:{middlewareMode:true,hmr:false,watch:null,ws:false},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
after(()=>vite.close())
const made=[]
globalThis.Path2D=class{constructor(){return new Proxy(this,{get:()=>()=>{}})}}
globalThis.DOMMatrix??=class{}
const context=canvas=>new Proxy({canvas},{get:(o,k)=>k in o?o[k]:(...a)=>{
  if(k==='drawImage')a[0].read=true
  if((k==='fillRect'||k==='drawImage')&&canvas.read)canvas.again=(canvas.again??0)+1
  if(k==='measureText')return {width:9}
  return {addColorStop(){}}
},set:(o,k,v)=>{o[k]=v;return true}})
globalThis.document={createElement:()=>{const c={width:0,height:0};c.getContext=()=>c.context??=context(c);made.push(c);return c}}
const {Tube}=await vite.ssrLoadModule('/src/previously/tube.ts')
const w=1376,h=970,large=()=>made.filter(c=>c.width>w)
const doc={tube:()=>({x:399,y:220,z:.2}),page:c=>c.fillRect(0,0,1,1)}
const draw=(tube,screen)=>{for(const c of made)c.read=false;tube.draw(screen,doc,{left:300,right:500,top:150,bottom:300},9,w,h,1,.5,1)}

test('the three canvases are made one a picture while the page stands still',()=>{
  made.length=0;const tube=new Tube
  for(const n of [1,2,3,3,3]){tube.ahead(w,h);assert.equal(large().length,n)}
  draw(tube,context({width:w,height:h}));assert.equal(large().length,3)
  tube.reset();assert.equal(large().length,0)
})
test('after a jump they are made at once, and none is written again after it was read',()=>{
  made.length=0;const tube=new Tube
  draw(tube,context({width:w,height:h}));assert.equal(large().length,3)
  assert.ok(large().filter(c=>c.read).length===3);assert.deepEqual(large().filter(c=>c.again),[])
  tube.reset()
})
