import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

// Edges in the making of the film that once showed: a dashed line round soft things, black
// slabs for leaving towers, corners in the long threads of light, noise in the city's windows.
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:{ignored:['**']}},appType:'custom',optimizeDeps:{noDiscovery:true,include:[]},logLevel:'error'})
test.after(()=>server.close())
const source=f=>readFileSync(new URL('../src/ending/'+f,import.meta.url),'utf8')

test('the lens does not find a sharp pixel between something near and something far',()=>{
  const rule=/rgb\)\),(size>[^;]+)\);/.exec(source('world/lens.ts'))
  assert.ok(rule,'the line that joins the four pixels')
  const join=new Function('d','abs','const mean=d.reduce((a,b)=>a+b)/4,size=d.reduce((a,b)=>a+Math.abs(b),0)/4;return '+rule[1])
  const of=(...d)=>join(d,Math.abs)
  for(const near of [1,2,3]){
    const soft=of(...Array.from({length:4},(_,i)=>i<near?-.02:.02))
    assert.ok(Math.abs(soft+.02)<1e-9,near+' of four near: '+soft)
  }
  // Where all four lie on one side it is the plain mean, as ever.
  assert.ok(Math.abs(of(.01,.02,.03,.02)-.02)<1e-9)
  assert.ok(Math.abs(of(-.01,-.02,-.03,-.02)+.02)<1e-9)
  assert.equal(of(0,0,0,0),0)
})

test('a tower that leaves lets the swirl behind it through',async()=>{
  const {Towers}=await server.ssrLoadModule('/src/ending/year/days.ts'),{cue}=await server.ssrLoadModule('/src/ending/year/time.ts'),t=new Towers({})
  const look=at=>{t.set(at);return t.meshes.map(m=>[m.material.transparent,m.material.depthWrite])}
  for(const m of look(cue.lift-.1))assert.deepEqual(m,[false,true])
  for(const m of look(cue.lift+.1))assert.deepEqual(m,[true,false])
  // Back again, as after a jump.
  for(const m of look(cue.lift-.1))assert.deepEqual(m,[false,true])
  t.dispose()
})

test('the long threads of light are bent from more points than the short ones',async()=>{
  const {Threads}=await server.ssrLoadModule('/src/ending/year/threads.ts'),steps=20,count=900,t=new Threads({},count,steps)
  const all=[...new Set(t.meshes.map(m=>m.geometry))];let n=0
  for(const g of all){
    const parts=g.index.count/6,seed=g.getAttribute('seed');n+=g.instanceCount
    for(let i=0;i<seed.count;i++){
      const tail=.10+.40*seed.getY(i)**2+(seed.getZ(i)>=.965?.65:0)
      assert.ok(tail/parts<=.41/steps,'a thread of '+tail.toFixed(2)+' in '+parts+' pieces')
    }
  }
  assert.equal(n,count);t.dispose()
})

test('a window asks for its number whole',()=>{
  // Between the corners of a wall a number is only nearly itself: as a seed it made every pixel another window.
  assert.match(source('year/town.ts'),/hash\(cell\+floor\(id\+\.5\)/)
  assert.doesNotMatch(source('year/town.ts'),/hash\(cell\+id/)
  // A month's house has none: its pictures would cut the window into slivers.
  assert.match(source('year/town.ts'),/id=month<0\.\?floor\(.+\):-1\.;/)
  assert.match(source('year/town.ts'),/float lamp=[^;]+step\(-\.5,id\)/)
})
