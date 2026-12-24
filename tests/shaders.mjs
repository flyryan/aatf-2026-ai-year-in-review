import test from 'node:test'
import assert from 'node:assert/strict'
import {compile,slowly} from '../src/overture/shaders.ts'
import {Optics} from '../src/september/optics.ts'
import {Riverside} from '../src/september/riverside.ts'

// A renderer that only writes down what would hold up the page.
function card(count=2){
  const log=[],card={ready:false,lost:false}
  let target=null
  const renderer={
    info:{programs:Array.from({length:count},(_,i)=>({isReady:()=>card.ready,getUniforms(){log.push('program '+i)},getAttributes(){}}))},
    getContext:()=>({isContextLost:()=>card.lost}),setRenderTarget(to){target=to},
    compile(scene){assert.equal(target?.for??scene,scene);log.push('compile '+scene)},initTexture(t){log.push('picture '+t)}
  }
  return {log,renderer,card}
}
// One list per step, waiting at most a hundred times.
function steps(work,log,after=()=>{}){
  const all=[]
  for(let i=0;i<100;i++){const n=log.length,{done}=work.next();all.push(log.slice(n));if(done)break;after(i)}
  return all
}

test('A shader is only used once the browser has finished it',()=>{
  const {log,renderer,card:c}=card(),work=compile(renderer,[['sky','eye'],['sea','eye',{for:'sea'}]])
  steps({next:()=>log.length<2?work.next():{done:true}},log)
  assert.deepEqual(log,['compile sky','compile sea'])
  for(let i=0;i<20;i++)assert.equal(work.next().value,'wait')
  assert.equal(log.length,2)
  c.ready=true
  assert.ok(steps(work,log).every(s=>s.length<2))
  assert.deepEqual(log.slice(2),['program 0','program 1'])
})

test('A graphics card that drops out does not keep the film waiting',()=>{
  const {log,renderer,card:c}=card();c.lost=true
  assert.ok(steps(compile(renderer,[['sky','eye']]),log).length<9)
})

test('A jump takes no pauses, but still leaves the browser time to compile',async()=>{
  const {log,renderer,card:c}=card()
  setTimeout(()=>{c.ready=true},20)
  await slowly(compile(renderer,[['sky','eye']]))
  assert.equal(log.length,3)
})

test('Work for a stage that has gone stops at the next step',async()=>{
  const {log,renderer,card:c}=card(9);c.ready=true
  await slowly(compile(renderer,[['sky','eye']]),undefined,()=>log.length<4)
  assert.equal(log.length,4)
})

test('The Thames and the glass stage do one thing at a time',()=>{
  const river=card();river.card.ready=true
  let all=steps(Riverside.prototype.warm.call({renderer:river.renderer,scene:'river',camera:'eye',mirror:{for:'river'},images:['shore','belfry','wharf']}),river.log)
  assert.ok(all.every(s=>s.length<2))
  assert.deepEqual(river.log.filter(s=>s.startsWith('picture')),['picture shore','picture belfry','picture wharf'])
  const glass=card(8);glass.card.ready=true
  all=steps(Optics.prototype.warm.call({renderer:glass.renderer,surface:'surface',room:'room',dive:'dive',wave:'wave',vortex:'vortex',
    library:{views:[['hall','eye'],['pool','eye']]},dome:{glass:{value:'dome'}},hall(t){glass.log.push('draw '+t)}}),glass.log)
  assert.ok(all.every(s=>s.length<2))
  assert.equal(glass.log.at(-1),'draw 11.7')
  assert.equal(glass.log.length,7+8+1+1)
})
