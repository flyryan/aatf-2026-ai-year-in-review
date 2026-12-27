import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Mesh,PerspectiveCamera,Scene,ShaderMaterial,PlaneGeometry,Vector3,Vector4} from 'three'
import {compile,proof,slowly} from '../src/overture/shaders.ts'
import {Optics} from '../src/september/optics.ts'
import {Riverside} from '../src/september/riverside.ts'
import {Film as City} from '../src/overture/vortex.ts'

// A renderer that only writes down what would hold up the page.
function card(){
  const log=[],card={ready:false,lost:false,sent:0,reached:true},programs=[],known=new Set()
  let target=null
  const renderer={
    capabilities:{getMaxAnisotropy(){card.asked??=log.length}},info:{programs},getContext:()=>({isContextLost:()=>card.lost,UNSIGNALED:1,fenceSync(){card.sent++;return {}},flush(){},getSyncParameter:()=>card.reached===null?null:card.reached?2:1}),setRenderTarget(to){target=to},
    compile(part,eye,scene){
      assert.equal(target?.for??scene.name,scene.name)
      part.traverse(({material:m})=>{
        if(!m||known.has(m))return
        known.add(m);log.push('compile '+m.name)
        const i=programs.push({isReady:()=>card.ready,getUniforms(){log.push('program '+i)},getAttributes(){}})-1
      })
    },
    // Three.js sorts by a point it works out at the first draw, unless the thing has its own.
    initTexture(t){log.push('picture '+t)},render(what){if(what.geometry&&!what.boundingSphere)what.geometry.computeBoundingSphere();log.push((target?target.for+' ':'')+'render '+(what.material?.name||what.name))}
  }
  return {log,renderer,card}
}
const paint=name=>Object.assign(new ShaderMaterial(),{name})
const set=(name,...paints)=>{
  const s=Object.assign(new Scene(),{name})
  for(const p of paints.length?paints:[paint(name)])s.add(new Mesh(new PlaneGeometry(),p))
  return s
}
// One list per step, waiting at most a hundred times.
function steps(work,log,after=()=>{}){
  const all=[]
  for(let i=0;i<100;i++){const n=log.length,{done}=work.next();all.push(log.slice(n));if(done)break;after(i)}
  return all
}

test('A shader is only used once the browser has finished it',()=>{
  const {log,renderer,card:c}=card(),work=compile(renderer,[[set('sky'),'eye'],[set('sea'),'eye',{for:'sea'}]])
  steps({next:()=>log.length<2?work.next():{done:true}},log)
  assert.deepEqual(log,['compile sky','compile sea'])
  assert.equal(c.asked,0)
  for(let i=0;i<20;i++)assert.equal(work.next().value,'wait')
  assert.equal(log.length,2)
  c.ready=true
  assert.ok(steps(work,log).every(s=>s.length<2))
  assert.deepEqual(log.slice(2),['program 0','program 1'])
})

test('A browser that calls every shader ready is asked nothing before the card has got past them',()=>{
  const {log,renderer,card:c}=card();c.ready=true;c.reached=false
  const work=compile(renderer,[[set('sky'),'eye'],[set('sea'),'eye',{for:'sea'}]])
  steps({next:()=>log.length<2?work.next():{done:true}},log)
  for(let i=0;i<20;i++)assert.equal(work.next().value,'wait')
  assert.deepEqual(log,['compile sky','compile sea']);assert.equal(c.sent,1)
  c.reached=true;steps(work,log)
  assert.deepEqual(log.slice(2),['program 0','program 1'])
  // Nothing new, nothing to wait for.
  c.reached=false;steps(compile(renderer,[]),log);assert.equal(c.sent,1)
})

test('A mark from before the card was lost keeps nobody waiting',()=>{
  const {log,renderer,card:c}=card();c.ready=true;c.reached=false
  const work=compile(renderer,[[set('sky'),'eye']])
  assert.equal(work.next().value,'work');assert.equal(work.next().value,'wait')
  c.reached=null;assert.ok(steps(work,log).length<9)
})

test('A graphics card that drops out does not keep the film waiting',()=>{
  const {log,renderer,card:c}=card();c.lost=true
  assert.ok(steps(compile(renderer,[[set('sky'),'eye']]),log).length<9)
})

test('A jump takes no pauses, but still leaves the browser time to compile',async()=>{
  const {log,renderer,card:c}=card()
  setTimeout(()=>{c.ready=true},20)
  await slowly(compile(renderer,[[set('sky'),'eye']]))
  assert.equal(log.length,2)
})

test('Work for a stage that has gone stops at the next step',async()=>{
  const {log,renderer,card:c}=card();c.ready=true
  await slowly(compile(renderer,[[set('sky',...'abcdefghi'.split('').map(paint)),'eye']]),undefined,()=>log.length<4)
  assert.equal(log.length,4)
})

test('The Thames and the glass stage do one thing at a time',()=>{
  const river=card();river.card.ready=true
  let all=steps(Riverside.prototype.warm.call({renderer:river.renderer,scene:set('river'),camera:'eye',mirror:{for:'river'},images:['shore','belfry','wharf']}),river.log)
  assert.ok(all.every(s=>s.length<2))
  assert.deepEqual(river.log.filter(s=>s.startsWith('picture')),['picture shore','picture belfry','picture wharf'])
  assert.deepEqual(river.log.slice(-2),['render river','river render river'])
  const glass=card();glass.card.ready=true
  all=steps(Optics.prototype.warm.call({renderer:glass.renderer,surface:set('surface'),room:set('room'),dive:set('dive'),wave:set('wave'),vortex:set('vortex'),
    library:{views:[[set('hall'),'eye'],[set('pool'),'eye']]},dome:{glass:{value:'dome'}},hall(t){glass.log.push('draw '+t)}}),glass.log)
  assert.ok(all.every(s=>s.length<2))
  assert.deepEqual(glass.log.slice(-8),[...['surface','room','dive','wave','vortex','hall','pool'].map(s=>'render '+s),'draw 11.7'])
  assert.equal(glass.log.length,7+7+1+7+1)
})

test('One shader a step goes to the browser, however the set is built',()=>{
  const {log,renderer,card:c}=card(),world=set('world',paint('wall'),paint('roof')),crane=new Group();c.ready=true
  // The hook hangs on the arm, and the arm on a group without a shader.
  const arm=new Mesh(new PlaneGeometry(),paint('arm')),hook=new Mesh(new PlaneGeometry(),paint('hook'))
  arm.add(hook);crane.add(arm);world.add(crane,new Mesh(new PlaneGeometry(),arm.material))
  const all=steps(compile(renderer,[[world,'eye']]),log)
  assert.ok(all.every(s=>s.length<2),JSON.stringify(all))
  assert.deepEqual(log.slice(0,4),['compile wall','compile roof','compile arm','compile hook'])
  assert.equal(all.filter(s=>s.length).length,8)
  assert.equal(hook.parent,arm)
})

test('Each shader is drawn once where the film draws it, also a part that is still hidden',()=>{
  const {log,renderer}=card(),world=set('world',paint('wall'),paint('roof')),again=new Mesh(new PlaneGeometry(),world.children[0].material)
  world.children[1].visible=false;world.children[0].add(again)
  const all=steps(proof(renderer,[[world,'eye'],[world,'eye',{for:'mirror'},world.children[1]]]),log)
  assert.deepEqual(log,['render wall','render roof','mirror render wall'])
  assert.ok(all.every(s=>s.length<2))
  assert.equal(world.children[1].visible,false)
  assert.ok(world.children.every(o=>o.geometry.boundingSphere===null&&o.boundingSphere===undefined))
})

test('The opening’s city is prepared one thing at a time',()=>{
  const {log,renderer,card:c}=card();c.ready=true
  const all=steps(City.prototype.warm.call({renderer,scene:set('city',...['sky','walls','trails','panes'].map(paint)),projection:'eye',skyline:'skyline'}),log)
  assert.ok(all.every(s=>s.length<2))
  assert.deepEqual(log.slice(-5),['picture skyline','render sky','render walls','render trails','render panes'])
  assert.equal(log.length,13)
})

test('Only in an upright picture, and only close by, the Thames glints less',()=>{
  // The lines of the shader that turn the swell into light, as sums of luminance.
  const lines=readFileSync(new URL('../src/september/riverside.ts',import.meta.url),'utf8')
    .match(/^  (float near=|h=mix\(h,|float crests=|river[+-]=vec3).*$/gm)
  assert.equal(lines.length,7)
  const light=Function('upright','down','h','c','amber',`
    const sat=x=>Math.min(1,Math.max(0,x)),smoothstep=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)},mix=(a,b,k)=>a+(b-a)*k
    const d={y:-down},depthFade=1;let river=0
    `+lines.join('\n').replaceAll('float ','let ').replace(/vec3\(([.\d]+),([.\d]+),([.\d]+)\)/g,'(.2126*$1+.7152*$2+.0722*$3)')+';return river')
  // From a trough to a crest, in the sun's path and beside it.
  for(const amber of [0,1]){
    const glint=(upright,down)=>light(upright,down,.72,.7,amber)-light(upright,down,.4,.4,amber)
    assert.equal(glint(1,.15),glint(0,.15))
    assert.equal(glint(0,.6),glint(0,.15))
    assert.ok(glint(1,.6)<.65*glint(0,.6),amber+': '+glint(1,.6)/glint(0,.6))
  }
  const said=[],river={renderer:{domElement:{},setSize(){},setRenderTarget(){},render(){said.push(river.values.upright.value)}},
    camera:new PerspectiveCamera(),mirror:{setSize(){}},bridge:new Group(),paper:new Group(),
    values:Object.fromEntries(['elapsed','upright','reflection','reversed'].map(n=>[n,{value:0}]).concat([['paper',{value:new Vector3()}],['step4',{value:new Vector4()}]]))}
  for(const [w,h] of [[720,1280],[1280,720]])Riverside.prototype.render.call(river,w,h,40)
  assert.deepEqual(said,[1,1,0,0])
})
