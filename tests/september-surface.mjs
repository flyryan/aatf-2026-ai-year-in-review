import test from 'node:test'
import assert from 'node:assert/strict'
import {Optics} from '../src/september/optics.ts'
import {ascent} from '../src/september/ascent.ts'

globalThis.Path2D??=class{}
const {ashore,poolside}=await import('../src/september/poolside.ts')

// The stage with its drawing left out: it writes down what goes where.
function stage(w,h){
  const log=[],sheet=(name,canvas)=>{
    const image={width:1,height:1}
    if(canvas)image.getContext=()=>({clearRect:(...a)=>log.push('wipe '+a.slice(2).join('x'))})
    return {value:{name,image,dispose(){log.push('drop '+name)},set needsUpdate(on){log.push('fill '+name+' '+image.width+'x'+image.height)}}}
  }
  const under={scene:sheet('scene'),figure:sheet('figure',true)}
  const glass=Object.assign(Object.create(Optics.prototype),{log,under,width:w,height:h,u:{seconds:{value:0}},surface:{children:['back','surface']},
    renderer:{domElement:'card',getContext:()=>({TEXTURE0:'first'}),state:{activeTexture(unit){log.push('unit '+unit)}},clear(){log.push('clear')},render(what){log.push('draw '+what+(this.autoClear===false?' into it':''))},copyFramebufferToTexture(t){log.push('keep '+t.name)}}})
  glass.ascent=()=>log.push('draw room');glass.portal=()=>log.push('draw flume')
  return glass
}
const sizes=({under})=>Object.values(under).map(({value:{image}})=>image.width+'x'+image.height)

test('until somebody is painted in, the frame under the water never leaves the graphics card',()=>{
  const glass=stage(1920,1080)
  glass.cross(29.7,{},true);glass.log.length=0
  assert.equal(glass.cross(29.8,{},true),'card')
  assert.deepEqual(glass.log,['draw room','unit first','keep scene','draw flume','draw back into it','unit first','keep scene','draw surface'])
  assert.deepEqual(sizes(glass),['1920x1080','1x1'])
  // Nothing is lost by it: there is nobody to be seen before.
  const c=new Proxy({},{get(_,k){assert.fail('draws '+String(k))},set(){assert.fail('draws')}})
  for(let t=29.67;t<ashore;t+=1/120)poolside(c,t,ascent(1920,1080,t),{})
})

test('after that only his sheet is copied, wiped before every frame',()=>{
  const glass=stage(900,1600),seen=[]
  glass.cross(30.2,{},true,()=>seen.push(glass.log.at(-1)));glass.log.length=0
  glass.cross(30.8,{},false,()=>seen.push(glass.log.at(-1)))
  assert.deepEqual(glass.log,['wipe 900x1600','fill figure 900x1600','draw room','unit first','keep scene','clear','draw back into it','unit first','keep scene','draw surface'])
  assert.deepEqual(seen,['wipe 900x1600','wipe 900x1600'])
})

test('the pictures for it are let go as soon as the lens is dry, and at a new size',()=>{
  const glass=stage(1920,1080)
  assert.equal(glass.wet(30.3),true)
  glass.cross(30.3,{},true,()=>{})
  assert.equal(glass.wet(30.5),true);assert.deepEqual(sizes(glass),['1920x1080','1920x1080'])
  assert.equal(glass.wet(31),false);assert.deepEqual(sizes(glass),['1x1','1x1'])
  glass.cross(30.3,{},true,()=>{});glass.log.length=0
  glass.renderer.setSize=()=>{};Object.assign(glass.u,{width:{},ratio:{},aspect:{}})
  glass.resize(640,360)
  assert.deepEqual(glass.log.filter(l=>l.startsWith('drop')),['drop scene','drop figure'])
  glass.cross(30.3,{},true,()=>{})
  assert.deepEqual(sizes(glass),['640x360','640x360'])
})
