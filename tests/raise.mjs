import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {browser,Canvas} from './lib/graphics.mjs'

browser([1280,720])
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=path=>server.ssrLoadModule(path)
test.after(()=>server.close())

const {Astra}=await load('/src/astra/feature.ts')
const {Night}=await load('/src/astra/night.ts'),{raise}=await load('/src/december/raise.ts'),{early,late}=await load('/src/december/feature.ts')
const night=()=>new Night(new Canvas().getContext('webgl2'),new Image(),new Image(),new Image())
// Everything in the scene in its order, with where it stands and what it consists of.
const parts=({scene})=>{
  const all=[];scene.updateMatrixWorld(true)
  scene.traverse(o=>{const g=o.geometry;all.push({type:o.type,at:o.matrixWorld.elements,order:o.renderOrder,shown:o.visible,lists:g&&Object.fromEntries([...Object.entries(g.attributes).map(([k,a])=>[k,a.array]),['index',g.index?.array??[]]])})})
  return all
}
const alike=(a,b)=>{
  assert.equal(a.length,b.length)
  a.forEach(({lists,...rest},i)=>{
    const {lists:other,...same}=b[i];assert.deepEqual(rest,same,'part '+i)
    if(!lists)return
    assert.deepEqual(Object.keys(lists).sort(),Object.keys(other).sort())
    for(const k in lists)assert.ok(lists[k].length===other[k].length&&lists[k].every((v,n)=>Object.is(v,other[k][n])),k+' of part '+i)
  })
}
const whole=night();while(whole.build());

test('Astra’s city is drawn up in small steps while another scene plays, and comes out the same',()=>{
  for(const portion of [0,8000]){
    const city=night();let steps=0
    for(const _ of raise(city,portion))steps++
    alike(parts(whole),parts(city));assert.equal(city.build(),false)
    // Fifteen pictures a second are enough to have it ready in time.
    if(portion)assert.ok(steps<15*(late-early),steps+' steps')
  }
})

test('Whoever jumps into the city has the rest of it at once',()=>{
  const all=[...raise(night(),8000)].length
  for(const after of [1,all>>2,all>>1,all-3]){
    const city=night(),work=raise(city,8000)
    for(let i=0;i<after;i++)work.next()
    while(!work.next().done);
    alike(parts(whole),parts(city))
  }
})

// It held 102 MB until the end, for a canvas nobody drew on any more.
test('Astra’s 3D canvas is one dot once her film is thrown away',()=>{
  const city=night(),sized=()=>{const canvas=new Canvas();canvas.width=1902;canvas.height=1341;return {canvas}}
  city.resize(1902,1341);assert.equal(city.canvas.width,1902)
  const film=Object.assign(Object.create(Astra.prototype),{city,c:sized(),desk:sized(),cache:[{c:sized()}]})
  film.dispose()
  assert.deepEqual([city.canvas,film.desk.canvas,film.cache[0].c.canvas].map(c=>[c.width,c.height]),Array(3).fill([1,1]))
})
