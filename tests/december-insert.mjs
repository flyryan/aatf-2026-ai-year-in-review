import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Scene,ShaderMaterial,PlaneGeometry,Texture,WebGLRenderTarget} from 'three'

globalThis.document={createElement:()=>({width:300,height:150,getContext(){return {canvas:this}}})}
const {Insert,short}=await import('../src/december/feature.ts')
const {at}=await import('../src/december/timing.ts')
const frame=1/60

// Astra's film without a browser. Everything that would hold up the page is
// noted, and a frame may only do one of them.
function screening({city=true}={}){
  const log=[],plates=[0,1,2].map(()=>{const t=new Texture();t.image={width:4,height:4};return t})
  const mirror=new WebGLRenderTarget(1,1).texture,scene=new Scene()
  for(const t of plates)scene.add(new Mesh(new PlaneGeometry(),new ShaderMaterial({uniforms:{sky:{value:t},shared:{value:plates[0]},mirror:{value:mirror}}})))
  let compiled=false,target=null
  const program=n=>({isReady:()=>compiled,getUniforms(){log.push('program '+n)},getAttributes(){}})
  const film={
    preparePrints(){},resize(w,h){canvas.width=w;canvas.height=h},frameAt(t){log.push(['draw',t])},advance(){},
    prepareNext(t){log.push(['rehearse',t])},dispose(){log.push('dispose')},
    city:city?{scene,camera:{},lens:{exposure:'exposure'},render(t,w,h){log.push('render '+w+'x'+h)},renderer:{
      info:{programs:[]},
      setRenderTarget(to){target=to},
      getContext:()=>({isContextLost:()=>false}),
      compile(part,eye,whole){assert.equal(target,'exposure');assert.equal(whole,scene);assert.equal(part.children.length,0);log.push('compile '+this.info.programs.push(program(this.info.programs.length)))},
      initTexture(t){log.push('plate '+plates.indexOf(t))}
    }}:undefined
  }
  let canvas
  const insert=new Insert(Object.fromEntries(short.map(k=>[k,{naturalWidth:1}])),c=>{canvas=c;log.push('make');return film})
  const run=async(from,to,w=1920,h=1080)=>{
    const steps=[]
    for(let t=from;t<to;t+=frame){
      const n=log.length;insert.ahead(t,w,h);steps.push(log.slice(n));await null
    }
    return steps
  }
  return {insert,log,run,ready(){compiled=true}}
}

test('Astra’s city is prepared one step at a time, before its first frame',async()=>{
  const {log,run,ready}=screening()
  assert.deepEqual((await run(at.astra-5,at.astra-4)).flat(),[])
  const steps=await run(at.astra-4,at.astra-3)
  assert.deepEqual(log,['make','compile 1','compile 2','compile 3'])
  ready()
  steps.push(...await run(at.astra-3,at.astra))
  assert.deepEqual(log.slice(4),['program 0','program 1','program 2','plate 0','plate 1','plate 2',...Array(4).fill('render 48x27'),['rehearse',0]])
  assert.ok(steps.every(s=>s.length<2))
})

test('A phone held upright rehearses its own shape',async()=>{
  const {log,run,ready}=screening()
  ready()
  await run(at.astra-4,at.astra,1080,1920)
  assert.ok(log.includes('render 27x48')&&!log.includes('render 48x27'))
})

test('A browser without WebGL still rehearses the photographs',async()=>{
  const {log,run}=screening({city:false})
  await run(at.astra-4,at.astra)
  assert.deepEqual(log,['make',['rehearse',0]])
})

test('Leaving early lets go at once, and the next visit starts again',async()=>{
  const {insert,log,run}=screening()
  await run(at.astra-4,at.astra-3)
  insert.ahead(at.astra-60,1920,1080)
  assert.equal(log.filter(e=>e==='dispose').length,1)
  await run(at.astra-4,at.astra-3)
  assert.equal(log.filter(e=>e==='make').length,2)
  insert.release()
})
