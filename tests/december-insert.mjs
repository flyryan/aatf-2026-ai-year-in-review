import test from 'node:test'
import assert from 'node:assert/strict'
import {Mesh,Scene,ShaderMaterial,PlaneGeometry,Texture,WebGLRenderTarget} from 'three'

globalThis.document={createElement:()=>({width:300,height:150,getContext(){return {canvas:this}}})}
const {Insert,short,early,late}=await import('../src/december/feature.ts')
const {at}=await import('../src/december/timing.ts')
const frame=1/60

// Astra's film without a browser. Everything that would hold up the page is
// noted, and a frame may only do one of them.
const stock=new Scene(),glow=new Scene()
for(const s of [stock,glow])s.add(new Mesh(new PlaneGeometry(),new ShaderMaterial()))
const sides=3
function screening({city=true}={}){
  const log=[],plates=[0,1,2].map(()=>{const t=new Texture();t.image={width:4,height:4};return t})
  const mirror=new WebGLRenderTarget(1,1).texture,scene=new Scene()
  for(const t of plates)scene.add(new Mesh(new PlaneGeometry(),new ShaderMaterial({uniforms:{sky:{value:t},shared:{value:plates[0]},mirror:{value:mirror}}})))
  let compiled=false,target=null,parts=3,shape
  const program=n=>({isReady:()=>compiled,getUniforms(){log.push('program '+n)},getAttributes(){}})
  const film={
    preparePrints(){},resize(w,h){canvas.width=w;canvas.height=h},frameAt(t){log.push(['draw',t])},advance(){return true},
    *rehearse(){for(let i=0;i<2;i++){log.push('rehearse');yield}},dispose(){log.push('dispose')},
    reel:city?{view(w,h){log.push('stock '+w+'x'+h);return [stock,{},'exposure']},prints:['frames'],render(t,w,h,low,loop,extra){assert.equal(extra.image.pages,true);log.push('pages '+w+'x'+h)}}:undefined,
    city:city?{scene,build(){if(!parts)return false;log.push('part '+--parts);return true},resize(w,h){shape=w+'x'+h},
      get views(){assert.equal(parts,0);return [[scene,{},'exposure'],[scene,{},'mirror',scene.children[2]],[glow,{}]]},renderer:{
      capabilities:{getMaxAnisotropy(){}},info:{programs:[]},
      setRenderTarget(to){target=to},
      getContext:()=>({isContextLost:()=>false,fenceSync:()=>null,flush(){}}),
      compile(part,eye,whole){
        assert.equal(target,whole===glow?null:target);assert.equal(part.children.length,0)
        if(target!=='mirror')log.push('compile '+this.info.programs.push(program(this.info.programs.length)))
      },
      initTexture(t){log.push('plate '+(plates.includes(t)?plates.indexOf(t):t))},
      render(){log.push('draw '+target+' '+shape)}
    }}:undefined
  }
  let canvas
  const insert=new Insert(Object.fromEntries(short.map(k=>[k,{naturalWidth:1}])),c=>{canvas=c;log.push('make');return film},
    function*(){for(let i=0;i<sides;i++){log.push('type');yield}return {pages:true,width:16,height:9}})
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
  assert.deepEqual((await run(early-1,early)).flat(),[])
  const steps=await run(early,early+1)
  assert.deepEqual(log,['make','part 2','part 1','part 0','stock 48x27','compile 1','compile 2','compile 3','compile 4','compile 5'])
  ready()
  steps.push(...await run(early+1,at.astra))
  assert.deepEqual(log.slice(10),[...[0,1,2,3,4].map(n=>'program '+n),'plate 0','plate 1','plate 2','plate frames',
    ...Array(3).fill('draw exposure 48x27'),...Array(2).fill('draw mirror 48x27'),'draw null 48x27','rehearse','rehearse','type','type','type','pages 48x27'])
  assert.ok(steps.every(s=>s.length<2))
})

test('It has seconds in hand, and leaves the cuts alone',async()=>{
  assert.ok(at.waymo-early>5)
  const {log,run,ready}=screening()
  await run(early,at.waymo-.6)
  ready()
  assert.deepEqual((await run(at.waymo-.59,at.waymo+.59)).flat(),[])
  await run(at.waymo+.61,at.waymo+1.5)
  assert.equal(log.at(-1),'pages 48x27')
})

test('After a jump the rest is prepared before the city is seen',async()=>{
  for(const from of [at.astra-.8,at.astra+1]){
    const {log,run,ready}=screening()
    ready()
    const steps=await run(from,late)
    assert.ok(steps.every((s,i)=>s.length<2&&!(s.length&&Math.abs(from+i*frame-at.astra)<.59)))
    assert.equal(log.filter(e=>e==='rehearse').length,2)
  }
  const {log,run}=screening()
  await run(late,late+1)
  assert.deepEqual(log,[])
})

// The rehearsal settles the order of the see-through parts, and so shows in the
// picture. It comes first and once, wherever the viewer goes.
test('The city is never seen without its rehearsal',async()=>{
  const c={drawImage(){}},see=(insert,t)=>insert.draw({w:1920,h:1080,c,t,low:false})
  for(const steps of [0,5,17,18,40]){
    const {insert,log,run,ready}=screening()
    ready()
    if(steps)await run(early,early+(steps-.5)*frame)
    see(insert,late+20)
    await run(at.astra-2,late)
    see(insert,late+1)
    const [first,...rest]=log.filter(e=>e==='rehearse'||e[0]==='draw').map(String)
    assert.equal(first,'rehearse');assert.equal(rest.filter(e=>e==='rehearse').length,1)
    assert.equal(rest[0],'rehearse');assert.equal(rest.length,3)
  }
})

test('A landing in the listening room does it all, unless there are seconds left',async()=>{
  const see=(insert,t)=>insert.draw({w:1920,h:1080,c:{drawImage(){}},t,low:false})
  // Nobody waits for the browser there: its shaders may never say they are ready.
  const near=screening()
  see(near.insert,late-.3)
  assert.equal(near.log.filter(e=>/^part|^compile/.test(e)).length,8)
  assert.deepEqual(near.log.slice(-7).map(String),['rehearse','rehearse','type','type','type','pages 48x27','draw,'+(late-.3-at.astra)])
  assert.deepEqual((await near.run(late-.3,late)).flat(),[])
  const soon=screening()
  soon.ready()
  see(soon.insert,at.astra+1)
  assert.deepEqual(soon.log.map(String),['make','type','type','type','draw,1'])
  // Playing on is no landing.
  for(let t=at.astra+1;t<late;t+=frame){
    const n=soon.log.length
    see(soon.insert,t);soon.insert.ahead(t,1920,1080)
    assert.ok(soon.log.length<n+3)
  }
  assert.equal(soon.log.filter(e=>e==='rehearse').length,2)
})

test('A phone held upright rehearses its own shape',async()=>{
  const {log,run,ready}=screening()
  ready()
  await run(early,at.astra,1080,1920)
  assert.ok(log.includes('draw mirror 27x48')&&log.includes('stock 27x48')&&!log.some(e=>/48x27/.test(e)))
})

test('A browser without WebGL still rehearses the photographs',async()=>{
  const {log,run}=screening({city:false})
  await run(early,at.astra)
  assert.deepEqual(log,['make','rehearse','rehearse','type','type','type'])
})

test('Leaving early lets go at once, and the next visit starts again',async()=>{
  const {insert,log,run}=screening()
  await run(early,early+1)
  insert.ahead(at.astra-60,1920,1080)
  assert.equal(log.filter(e=>e==='dispose').length,1)
  await run(early,early+1)
  assert.equal(log.filter(e=>e==='make').length,2)
  insert.release()
})

// Four pages of small type, once set in one go, stopped the picture for a
// moment on the cut from Astra's film into the scanner.
test('The scanner’s pages are there before its first frame',async()=>{
  const see=(insert,t,low=false)=>insert.scanner({w:1920,h:1080,c:{drawImage(){}},t,low})
  const played=screening()
  played.ready()
  await played.run(early,at.astra)
  assert.equal(played.log.filter(e=>e==='type').length,sides)
  let n=played.log.length
  await played.run(late,at.scanner)
  see(played.insert,at.scanner)
  assert.deepEqual(played.log.slice(n).filter(e=>e==='type'||/^pages/.test(e)),[])
  // Someone who jumps into Astra's film gets them in the pause of the jump. No
  // frame that plays there carries any of it.
  for(const from of [at.astra+1,late+20]){
    const jumped=screening()
    jumped.ready()
    jumped.insert.draw({w:1920,h:1080,c:{drawImage(){}},t:from,low:false})
    assert.equal(jumped.log.filter(e=>e==='type').length,sides)
    n=jumped.log.length
    await jumped.run(from,at.scanner)
    see(jumped.insert,at.scanner)
    assert.ok(!jumped.log.slice(n).includes('type'))
    assert.equal(jumped.log.filter(e=>/^pages/.test(e)).length,1)
  }
  // Turned round, they are set again at once, for the other shape.
  await played.run(late+20,late+21)
  n=played.log.length
  played.insert.draw({w:1080,h:1920,c:{drawImage(){}},t:late+21,low:false})
  assert.deepEqual(played.log.slice(n).map(String),['type','type','type','pages 27x48','draw,'+(late+21-at.astra)])
})
